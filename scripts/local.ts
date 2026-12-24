/**
 * Runs the built site on this computer in pretend mode. Free: it never calls the
 * API.
 *
 *   npm run build
 *   npm run local
 */
import { spawn } from "node:child_process";

const port = process.env.PORT ?? "3100";

const site = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", port],
  { stdio: "inherit", env: { ...process.env, RESEARCH_MODE: "pretend" } },
);
site.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => site.kill());
