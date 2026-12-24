/**
 * Runs the built site on this computer in pretend mode. Free: it never calls the
 * API. It uses Supabase if .env.local has DATABASE_URL, and otherwise a small
 * database kept in the .data folder.
 *
 *   npm run build
 *   npm run local
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { startLocalDb } from "./local-db.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const port = process.env.PORT ?? "3100";
const local = process.env.DATABASE_URL
  ? null
  : await startLocalDb({ folder: ".data/db", port: 54329 });
console.log(`Database: ${local ? "on this computer, in .data/db" : "from DATABASE_URL in .env.local"}`);

const site = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", port],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      RESEARCH_MODE: "pretend",
      DATABASE_URL: local?.url ?? process.env.DATABASE_URL,
    },
  },
);
site.on("exit", async (code) => {
  await local?.stop();
  process.exit(code ?? 1);
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => site.kill());
