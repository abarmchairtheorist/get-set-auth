import type { Guide } from "../types/guide.ts";
import { db, describeDbError, hasDatabase } from "./db.ts";
import { findGuide } from "./guides.ts";
import type { Page } from "./research/types.ts";
import { GuideSchema } from "./schemas.ts";

/** Everything the site saves: runs, the pages they read, what they cost, and guides. */

export type RunStatus =
  | "pretend"
  | "researching"
  | "ready"
  | "no_outside_access"
  | "not_enough_evidence"
  | "failed";

export type Run = {
  id: string;
  appName: string;
  /** The confirmed site. A run never uses evidence for another one. */
  site: string;
  status: RunStatus;
  problem: string | null;
  createdAt: Date;
  finishedAt: Date | null;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const runColumns = () => db()`
  id, app_name as "appName", site, status, problem,
  created_at as "createdAt", finished_at as "finishedAt"`;

export async function createPretendRun(appName: string, site: string): Promise<Run> {
  const [run] = await db()<Run[]>`
    insert into app.runs (app_name, site, status) values (${appName}, ${site}, 'pretend')
    returning ${runColumns()}`;
  return run;
}

/** Starts a real run, or joins the one already going for this site. */
export async function startOrJoinRun(
  appName: string,
  site: string,
): Promise<{ run: Run; joined: boolean }> {
  // A run can finish between the two steps, so try again once or twice.
  for (let attempt = 0; attempt < 3; attempt++) {
    const [started] = await db()<Run[]>`
      insert into app.runs (app_name, site, status) values (${appName}, ${site}, 'researching')
      on conflict (site) where status = 'researching' do nothing
      returning ${runColumns()}`;
    if (started) return { run: started, joined: false };
    const [active] = await db()<Run[]>`
      select ${runColumns()} from app.runs where site = ${site} and status = 'researching'`;
    if (active) return { run: active, joined: true };
  }
  throw new Error("Could not start or join a run");
}

export async function findRun(id: string): Promise<Run | null> {
  if (!UUID.test(id)) return null;
  const [run] = await db()<Run[]>`select ${runColumns()} from app.runs where id = ${id}`;
  return run ?? null;
}

/** Ends a run once. False if it was already over, so a late result changes nothing. */
export async function finishRun(
  id: string,
  status: Exclude<RunStatus, "pretend" | "researching" | "ready">,
  problem: string | null = null,
): Promise<boolean> {
  const ended = await db()`
    update app.runs set status = ${status}, problem = ${problem}, finished_at = now()
    where id = ${id} and status = 'researching' returning id`;
  return ended.length === 1;
}

/** Saves the guide and ends its run together, or does neither. */
export async function saveGuide(runId: string, guide: Guide): Promise<boolean> {
  const checked = GuideSchema.parse(guide);
  if (findGuide(checked.slug)) throw new Error(`"${checked.slug}" belongs to a guide in the repo`);
  return db().begin(async (sql) => {
    const [run] = await sql<{ site: string }[]>`
      update app.runs set status = 'ready', finished_at = now()
      where id = ${runId} and status = 'researching' returning site`;
    if (!run) return false;
    await sql`
      insert into app.guides (slug, site, run_id, guide)
      values (${checked.slug}, ${run.site}, ${runId}, ${sql.json(checked)})
      on conflict (site) do update
      set slug = excluded.slug, run_id = excluded.run_id, guide = excluded.guide, updated_at = now()`;
    return true;
  });
}

/** Null when there is none, or no database is set up. */
export async function findSavedGuide(slug: string): Promise<Guide | null> {
  if (!hasDatabase()) return null;
  const [row] = await db()<{ guide: unknown }[]>`
    select guide from app.guides where slug = ${slug}`;
  return row ? readGuide(row.guide) : null;
}

const PATIENCE_MS = 3000;

/** Guides for search. A slow or broken database leaves the guides in the repo working. */
export async function savedGuides(): Promise<Guide[]> {
  if (!hasDatabase()) return [];
  let timer: NodeJS.Timeout | undefined;
  try {
    const query = db()<{ guide: unknown }[]>`
      select guide from app.guides order by updated_at desc limit 200`;
    const tooSlow = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(Object.assign(new Error("Too slow"), { code: "TOO_SLOW" })),
        PATIENCE_MS,
      );
    });
    const rows = await Promise.race([query, tooSlow]);
    return rows.flatMap((row) => readGuide(row.guide) ?? []);
  } catch (error) {
    console.error("Saved guides are unavailable.", describeDbError(error));
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function readGuide(data: unknown): Guide | null {
  const result = GuideSchema.safeParse(data);
  if (!result.success) console.error("A saved guide does not match the current structure.");
  return result.success ? result.data : null;
}

export async function savePages(runId: string, pages: Page[]): Promise<void> {
  if (pages.length === 0) return;
  const rows = pages.map((p) => ({
    run_id: runId,
    id: p.id,
    url: p.url,
    title: p.title,
    kind: p.kind,
    // Postgres text cannot hold a null character.
    text: p.text.replaceAll("\u0000", ""),
    retrieved_at: p.retrievedAt,
  }));
  await db()`insert into app.pages ${db()(rows)} on conflict (run_id, id) do nothing`;
}

export async function findPages(runId: string): Promise<Page[]> {
  const rows = await db()<(Omit<Page, "retrievedAt"> & { retrievedAt: Date })[]>`
    select id, url, title, kind, text, retrieved_at as "retrievedAt"
    from app.pages where run_id = ${runId} order by length(id), id`;
  return rows.map((row) => ({ ...row, retrievedAt: row.retrievedAt.toISOString() }));
}

export async function recordCost(runId: string, call: string, usd: number): Promise<void> {
  await db()`insert into app.costs (run_id, call, usd) values (${runId}, ${call}, ${usd})`;
}

/** Dollars spent by one run, or by all of them. */
export async function spentOn(runId?: string): Promise<number> {
  const [{ total }] = await db()<{ total: string }[]>`
    select coalesce(sum(usd), 0) as total from app.costs
    where ${runId ?? null}::uuid is null or run_id = ${runId ?? null}::uuid`;
  return Number(total);
}
