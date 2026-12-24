/**
 * Runs the built site on this computer. Free: it never calls Claude's API.
 *
 *   npm run build
 *   npm run local                  pretend runs. Uses Supabase if .env.local has
 *                                  DATABASE_URL, otherwise a database in .data/db
 *   npm run local -- stand-ins     the real research code with made-up replies, and
 *                                  always its own database in .data/stand-ins
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { startLocalDb } from "./local-db.ts";
import { startStandInApi } from "./stand-in-api.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const standIns = process.argv.includes("stand-ins");
const port = process.env.PORT ?? "3100";
const local =
  process.env.DATABASE_URL && !standIns
    ? null
    : await startLocalDb({
        folder: standIns ? ".data/stand-ins" : ".data/db",
        port: standIns ? 54330 : 54329,
      });
// STAND_IN is for trying other behaviour, such as {"closed":true}.
const api = standIns
  ? await startStandInApi({ delayMs: 1500, ...JSON.parse(process.env.STAND_IN ?? "{}") })
  : null;
console.log(`Database: ${local ? "on this computer" : "from DATABASE_URL in .env.local"}`);

const site = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", port],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      // Neither mode needs the real key, so the site never gets it.
      ANTHROPIC_API_KEY: "stand-in",
      ANTHROPIC_BASE_URL: api?.url ?? "http://127.0.0.1:9",
      RESEARCH_MODE: api ? "live" : "pretend",
      RESEARCH_BUDGET_USD: process.env.RESEARCH_BUDGET_USD ?? "5",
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
