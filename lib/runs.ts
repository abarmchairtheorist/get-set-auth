import type postgres from "postgres";
import type { Guide } from "../types/guide.ts";
import { db, describeDbError, hasDatabase } from "./db.ts";
import { findGuide } from "./guides.ts";
import type { Suggestion } from "./identify.ts";
import { CAPS, LimitError, siteBudget, type Limit } from "./limits.ts";
import { isMadeUp, showsMadeUp, usesStandIns } from "./mode.ts";
import { scopeListLink } from "./research/scope-link.ts";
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
  /** Why it failed: "time", "budget", "service", "cut_off", "unreadable", "checks" or "other". */
  problem: string | null;
  /** The step it has reached, counting from 0. See RUN_STEPS in lib/steps.ts. */
  stage: number;
  createdAt: Date;
  finishedAt: Date | null;
  /** How long it has taken so far, by the database's clock alone. */
  seconds: number;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const runColumns = () => db()`
  id, app_name as "appName", site, status, problem, stage,
  created_at as "createdAt", finished_at as "finishedAt",
  extract(epoch from coalesce(finished_at, now()) - created_at)::int as seconds`;

export async function createPretendRun(appName: string, site: string): Promise<Run> {
  const [run] = await db()<Run[]>`
    insert into app.runs (app_name, site, status) values (${appName}, ${site}, 'pretend')
    returning ${runColumns()}`;
  return run;
}

export type Started =
  | { kind: "started" | "joined" | "earlier"; run: Run }
  | { kind: "limit"; limit: Limit };

/** One at a time, so two visitors cannot both take the last of the budget. */
const takeTurn = (sql: postgres.TransactionSql) => sql`select pg_advisory_xact_lock(7151)`;

/** Spent so far, plus what active runs have set aside and not used yet. */
async function committed(sql: postgres.TransactionSql): Promise<number> {
  const [{ total }] = await sql<{ total: string }[]>`
    select coalesce((select sum(usd) from app.costs), 0) + coalesce((
      select sum(greatest(0, r.reserved_usd - coalesce(
        (select sum(c.usd) from app.costs c where c.run_id = r.id), 0)))
      from app.runs r where r.status = 'researching'), 0) as total`;
  return Number(total);
}

/** A run cannot outlive its time limit. This also covers runs lost in a restart. */
const expireRuns = (sql: postgres.Sql | postgres.TransactionSql) => sql`
  update app.runs set status = 'failed', problem = 'time', finished_at = now()
  where status = 'researching'
    and created_at < now() - make_interval(mins => ${CAPS.runMinutes}, secs => 30)`;

/**
 * Starts a real run if the limits allow it. A run already going for the site is
 * joined. A recent run that found nothing to write a guide from is shown again.
 */
export async function startRun(
  appName: string,
  site: string,
  visitor: string,
  budget = siteBudget(),
): Promise<Started> {
  return db().begin(async (sql): Promise<Started> => {
    await takeTurn(sql);
    await expireRuns(sql);
    await sql`update app.runs set visitor = null where visitor is not null and created_at < now() - interval '2 days'`;
    await sql`update app.costs set visitor = null where visitor is not null and created_at < now() - interval '2 days'`;

    const [known] = await sql<Run[]>`
      select ${runColumns()} from app.runs where site = ${site} and (
        status = 'researching' or
        (status in ('no_outside_access', 'not_enough_evidence') and created_at > now() - interval '30 days'))
      order by (status = 'researching') desc, created_at desc limit 1`;
    if (known) return { kind: known.status === "researching" ? "joined" : "earlier", run: known };

    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from app.runs
      where visitor = ${visitor} and created_at > now() - interval '24 hours'`;
    if (count >= CAPS.runsPerVisitor) return { kind: "limit", limit: "visitor" };
    if ((await committed(sql)) + CAPS.runUsd > budget) return { kind: "limit", limit: "total" };

    const [run] = await sql<Run[]>`
      insert into app.runs (app_name, site, status, visitor, reserved_usd)
      values (${appName}, ${site}, 'researching', ${visitor}, ${CAPS.runUsd})
      returning ${runColumns()}`;
    return { kind: "started", run };
  }) as Promise<Started>;
}

export async function findRun(id: string): Promise<Run | null> {
  if (!UUID.test(id)) return null;
  await expireRuns(db());
  const [run] = await db()<Run[]>`select ${runColumns()} from app.runs where id = ${id}`;
  return run ?? null;
}

/** Moves a run forward. Never back, and never after it has ended. */
export async function setStage(id: string, stage: number): Promise<void> {
  await db()`
    update app.runs set stage = ${stage}
    where id = ${id} and status = 'researching' and stage < ${stage}`;
}

/** For a run that started with only an address, once its pages gave the app's name. */
export async function nameRun(id: string, appName: string): Promise<void> {
  await db()`update app.runs set app_name = ${appName} where id = ${id} and status = 'researching'`;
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
  // Anything written while stand-ins answer is made up, and says so wherever it goes.
  const checked = GuideSchema.parse({ ...guide, ...(usesStandIns() && { madeUp: true }) });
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

/** An address for a new guide that no other site's guide uses. */
export async function freeSlug(slug: string, site: string): Promise<string> {
  const [taken] = await db()`select 1 from app.guides where slug = ${slug} and site <> ${site}`;
  return taken || findGuide(slug) ? `${slug}-${site.replace(/[^a-z0-9]+/g, "-")}` : slug;
}

/** The address of the guide a run wrote. */
export async function slugOfRun(runId: string): Promise<string | null> {
  const [row] = await db()<{ slug: string }[]>`select slug from app.guides where run_id = ${runId}`;
  return row?.slug ?? null;
}

/** Null when there is none, or no database is set up. */
export async function findSavedGuide(slug: string): Promise<Guide | null> {
  if (!hasDatabase()) return null;
  const [row] = await db()<{ guide: unknown; site: string; runId: string }[]>`
    select guide, site, run_id as "runId" from app.guides where slug = ${slug}`;
  const guide = row ? readGuide(row.guide) : null;
  if (!guide || guide.scopes.length > 0) return guide;
  const scopeList = scopeListLink(await findPages(row.runId), row.site);
  return scopeList ? { ...guide, scopeListLink: scopeList } : guide;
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
  const { success, data: guide } = GuideSchema.safeParse(data);
  if (!success) {
    console.error("A saved guide does not match the current structure.");
    return null;
  }
  return isMadeUp(guide) && !showsMadeUp() ? null : guide;
}

export async function savePages(runId: string, pages: Page[]): Promise<void> {
  if (pages.length === 0) return;
  const rows = pages.map((p) => ({
    run_id: runId,
    id: p.id,
    url: p.url,
    title: p.title,
    kind: p.kind,
    text: storable(p.text),
    retrieved_at: p.retrievedAt,
  }));
  await db()`insert into app.pages ${db()(rows)} 
    on conflict (run_id, id) do update set text = excluded.text, kind = excluded.kind, retrieved_at = excluded.retrieved_at`;
}

/** Postgres cannot hold a null character or half of a character pair. */
const storable = (text: string) =>
  text.replaceAll("\u0000", "").replace(/\p{Surrogate}/gu, "\ufffd");

export type RunSource = Pick<Page, "id" | "url" | "title" | "kind">;

/** What a run has read, without the text. */
export async function runSources(runId: string): Promise<RunSource[]> {
  return db()<RunSource[]>`
    select id, url, title, kind from app.pages where run_id = ${runId} order by length(id), id`;
}

export async function saveWork(runId: string, name: string, data: unknown): Promise<void> {
  const safe = JSON.parse(
    JSON.stringify(data, (_, value) => (typeof value === "string" ? storable(value) : value)),
  );
  await db()`
    insert into app.work (run_id, name, data) values (${runId}, ${name}, ${db().json(safe)})
    on conflict (run_id, name) do update set data = excluded.data`;
}

export async function findWork(runId: string): Promise<Map<string, unknown>> {
  const rows = await db()<{ name: string; data: unknown }[]>`
    select name, data from app.work where run_id = ${runId} order by length(name), name`;
  return new Map(rows.map((r) => [r.name, r.data]));
}

/** What the site's last run worked out, if it failed within a day. */
export async function earlierWork(site: string, notRun: string): Promise<Map<string, unknown>> {
  const [last] = await db()<{ id: string; status: string }[]>`
    select id, status from app.runs
    where site = ${site} and id <> ${notRun} and status <> 'pretend'
      and created_at > now() - interval '24 hours'
    order by created_at desc limit 1`;
  if (last?.status !== "failed") return new Map();
  // Raw replies are only kept to explain a result.
  return new Map([...(await findWork(last.id))].filter(([name]) => !name.startsWith("raw/")));
}

export async function findPages(runId: string): Promise<Page[]> {
  const rows = await db()<(Omit<Page, "retrievedAt"> & { retrievedAt: Date })[]>`
    select id, url, title, kind, text, retrieved_at as "retrievedAt"
    from app.pages where run_id = ${runId} order by length(id), id`;
  return rows.map((row) => ({ ...row, retrievedAt: row.retrievedAt.toISOString() }));
}

/** Corrects the cost once it is known. */
export type Settle = (usd: number) => Promise<void>;

const settle = (id: string): Settle => async (usd) => {
  await db()`update app.costs set usd = ${usd} where id = ${id}`;
};

/**
 * Written before a call is sent, at the most it could cost. If the server stops
 * halfway, the highest cost is what stays on record.
 */
export async function beginCost(runId: string, call: string, worst: number): Promise<Settle> {
  const [{ id }] = await db()<{ id: string }[]>`
    insert into app.costs (run_id, call, usd) values (${runId}, ${call}, ${worst}) returning id`;
  return settle(id);
}

/** The same for a name lookup, which counts towards the total and the visitor's limit. */
export async function beginLookup(
  visitor: string,
  worst: number,
  budget = siteBudget(),
): Promise<Settle> {
  return db().begin(async (sql) => {
    await takeTurn(sql);
    await expireRuns(sql);
    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from app.costs
      where run_id is null and visitor = ${visitor} and created_at > now() - interval '24 hours'`;
    if (count >= CAPS.lookupsPerVisitor) throw new LimitError("visitor");
    if ((await committed(sql)) + worst > budget) throw new LimitError("total");
    const [{ id }] = await sql<{ id: string }[]>`
      insert into app.costs (call, usd, visitor) values ('name lookup', ${worst}, ${visitor}) returning id`;
    return settle(id);
  }) as Promise<Settle>;
}

export async function findName(name: string): Promise<Suggestion[] | null> {
  const [row] = await db()<{ sites: Suggestion[] }[]>`
    select sites from app.names where name = ${name} and created_at > now() - interval '30 days'`;
  return row?.sites ?? null;
}

export async function saveName(name: string, sites: Suggestion[]): Promise<void> {
  await db()`
    insert into app.names (name, sites) values (${name}, ${db().json(sites)})
    on conflict (name) do update set sites = excluded.sites, created_at = now()`;
}

/** Dollars spent by one run, or by all of them. */
export async function spentOn(runId?: string): Promise<number> {
  const [{ total }] = await db()<{ total: string }[]>`
    select coalesce(sum(usd), 0) as total from app.costs
    where ${runId ?? null}::uuid is null or run_id = ${runId ?? null}::uuid`;
  return Number(total);
}
