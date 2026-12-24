import { randomUUID } from "node:crypto";

export type Run = {
  id: string;
  appName: string;
  /** The confirmed site. A run never uses evidence for another one. */
  site: string;
  pretend: boolean;
  createdAt: Date;
};

// Kept in memory until the database exists, so a restart forgets them.
const store = globalThis as typeof globalThis & { runs?: Map<string, Run> };
const runs = (store.runs ??= new Map());

export async function createRun(input: Pick<Run, "appName" | "site" | "pretend">): Promise<Run> {
  const run = { ...input, id: randomUUID(), createdAt: new Date() };
  runs.set(run.id, run);
  return run;
}

export const findRun = async (id: string): Promise<Run | null> => runs.get(id) ?? null;
