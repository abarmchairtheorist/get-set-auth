/**
 * Runs the built site on this computer. Free, except for "live".
 *
 *   npm run build
 *   npm run local                  pretend runs. Uses Supabase if .env.local has
 *                                  DATABASE_URL, otherwise a database in .data/db
 *   npm run local -- stand-ins     the real research code with made-up replies, and
 *                                  always its own database in .data/stand-ins
 *   npm run local -- live          COSTS MONEY. Real research, with what is left of
 *                                  PROJECT_LIMIT. Always its own database in
 *                                  .data/live, so nothing reaches the public site
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { LOCAL_SITE, PROJECT_LIMIT, spentOn } from "../lib/research/store.ts";
import { startLocalDb } from "./local-db.ts";
import { startStandInApi } from "./stand-in-api.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const standIns = process.argv.includes("stand-ins");
const live = !standIns && process.argv.includes("live");
const folder = standIns ? "stand-ins" : live ? "live" : "db";
// The live database already counts its own runs, so leave their ledger copies out.
const left = PROJECT_LIMIT - (spentOn() - spentOn(LOCAL_SITE));
const port = process.env.PORT ?? "3100";
const local =
  process.env.DATABASE_URL && !standIns && !live
    ? null
    : await startLocalDb({
        folder: `.data/${folder}`,
        port: { db: 54329, "stand-ins": 54330, live: 54331 }[folder],
      });
// STAND_IN is for trying other behaviour, such as {"closed":true}.
const api = standIns
  ? await startStandInApi({ delayMs: 1500, ...JSON.parse(process.env.STAND_IN ?? "{}") })
  : null;
console.log(`Database: ${local ? "on this computer" : "from DATABASE_URL in .env.local"}`);

if (live) console.log(`REAL RESEARCH, COSTS MONEY. At most $${left.toFixed(3)} in this database.`);

const site = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", port],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      // Only live mode gets the real key and the real address.
      ANTHROPIC_API_KEY: live ? process.env.ANTHROPIC_API_KEY : "stand-in",
      ANTHROPIC_BASE_URL: live ? undefined : (api?.url ?? "http://127.0.0.1:9"),
      RESEARCH_MODE: api || live ? "live" : "pretend",
      // STAND_IN_BUDGET is for seeing what a used-up budget looks like.
      RESEARCH_BUDGET_USD: live ? String(left) : (process.env.STAND_IN_BUDGET ?? "5"),
      DATABASE_URL: local?.url ?? process.env.DATABASE_URL,
    },
  },
);
site.on("exit", async (code) => {
  await api?.stop();
  await local?.stop();
  process.exit(code ?? 1);
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => site.kill());
