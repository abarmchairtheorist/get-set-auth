import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { startLocalDb } from "../scripts/local-db.ts";
import { checkPublicAccess } from "./db-access.ts";
import { closeDb, db, describeDbError } from "./db.ts";
import { guides } from "./guides.ts";
import {
  beginCost,
  createPretendRun,
  findPages,
  findRun,
  findSavedGuide,
  finishRun,
  savedGuides,
  saveGuide,
  savePages,
  spentOn,
  startRun,
  type Run,
} from "./runs.ts";

// Runs against a real Postgres engine started for this file, never Supabase.
const folder = mkdtempSync(join(tmpdir(), "gsa-db-"));
const port = 40_000 + (process.pid % 20_000);
let local: Awaited<ReturnType<typeof startLocalDb>>;

async function start() {
  local = await startLocalDb({ folder, port });
  process.env.DATABASE_URL = local.url;
}
async function stop() {
  await closeDb();
  await local.stop();
}
before(start);
after(async () => {
  await stop();
  rmSync(folder, { recursive: true, force: true });
});

/** Starts a run with no limit in the way. Limits are tested in research/job.test.ts. */
async function startOrJoinRun(name: string, site: string): Promise<{ run: Run; joined: boolean }> {
  const started = await startRun(name, site, `visitor-${Math.random()}`, 1000);
  assert.ok(started.kind !== "limit");
  return { run: started.run, joined: started.kind === "joined" };
}
async function recordCost(id: string, call: string, usd: number) {
  await (await beginCost(id, call, usd * 2))(usd);
}

const guide = (slug: string) => ({ ...guides[0], slug, appName: `App ${slug}` });
const page = {
  id: "p1",
  url: "https://a.test/docs",
  title: "Docs",
  text: "It's 100% \"quoted\" \u0000 text; drop table app.runs; --",
  retrievedAt: "2026-12-24T10:00:00.000Z",
  kind: "official" as const,
};

test("an opened guide without scopes shows the scope list its saved pages link to", async () => {
  const { run } = await startOrJoinRun("Linked", "linked.test");
  await savePages(run.id, [{ ...page, url: "https://docs.linked.test/oauth", text: "See [scopes](https://docs.linked.test/scopes)." }]);
  const saved = { ...guide("linked"), scopes: [] };
  await saveGuide(run.id, saved);
  assert.deepEqual(await findSavedGuide("linked"), { ...saved, scopeListLink: "https://docs.linked.test/scopes" });
  const [row] = await db()`select guide from app.guides where slug = 'linked'`;
  assert.deepEqual(row.guide, saved, "the saved guide is not changed");
});

test("a guide, its pages and its cost are still there after a restart", async () => {
  const { run } = await startOrJoinRun("Kept", "kept.test");
  await savePages(run.id, [page, { ...page, id: "p10" }, { ...page, id: "p2" }]);
  await recordCost(run.id, "search", 0.05);
  await recordCost(run.id, "write", 0.125);
  assert.equal(await saveGuide(run.id, guide("kept")), true);

  await stop();
  await start();

  assert.deepEqual(await findSavedGuide("kept"), guide("kept"));
  const pages = await findPages(run.id);
  assert.deepEqual(pages.map((p) => p.id), ["p1", "p2", "p10"]);
  assert.deepEqual(pages[0], { ...page, text: page.text.replace("\u0000", "") });
  assert.equal(await spentOn(run.id), 0.175);
  assert.equal((await findRun(run.id))?.status, "ready");
});

test("setting up the tables again keeps what is saved", async () => {
  const before = (await savedGuides()).length;
  const { readFileSync } = await import("node:fs");
  await db().unsafe(readFileSync("db/schema.sql", "utf8")).simple();
  assert.equal((await savedGuides()).length, before);
});

test("a pretend run can never have a guide, a page or a cost", async () => {
  const run = await createPretendRun("Practice", "practice.test");
  assert.equal(run.status, "pretend");
  assert.equal(await saveGuide(run.id, guide("practice")), false);
  await assert.rejects(savePages(run.id, [page]), { code: "23503" });
  await assert.rejects(recordCost(run.id, "search", 0.01), { code: "23503" });
  await assert.rejects(
    db()`insert into app.guides (slug, site, run_id, guide) values ('x', 'practice.test', ${run.id}, '{}')`,
    { code: "23503" },
  );
  assert.equal(await finishRun(run.id, "failed"), false);
});

test("a guide made from stand-in replies carries a mark and stays off a public site", async () => {
  const { run } = await startOrJoinRun("Made up", "made-up.test");
  process.env.ANTHROPIC_BASE_URL = "http://127.0.0.1:9";
  try {
    assert.equal(await saveGuide(run.id, guide("made-up")), true);
    assert.equal((await findSavedGuide("made-up"))?.madeUp, true);
    process.env.RAILWAY_ENVIRONMENT_NAME = "production";
    assert.equal(await findSavedGuide("made-up"), null, "even if stand-ins are set there");
  } finally {
    delete process.env.RAILWAY_ENVIRONMENT_NAME;
    delete process.env.ANTHROPIC_BASE_URL;
  }
  assert.equal(await findSavedGuide("made-up"), null);
  assert.ok((await savedGuides()).every((g) => g.slug !== "made-up"));

  // One saved before the mark existed is caught by its page titles.
  const old = guide("old-made-up");
  old.sources = old.sources.map((s) => ({ ...s, title: "Stand-in page /oauth" }));
  const second = await startOrJoinRun("Old made up", "old-made-up.test");
  await saveGuide(second.run.id, old);
  assert.equal(await findSavedGuide("old-made-up"), null);
});

test("two people starting the same app share one run", async () => {
  const results = await Promise.all(
    Array.from({ length: 5 }, () => startOrJoinRun("Shared", "shared.test")),
  );
  assert.equal(new Set(results.map((r) => r.run.id)).size, 1);
  assert.equal(results.filter((r) => !r.joined).length, 1);
  const other = await startOrJoinRun("Other", "other.test");
  assert.equal(other.joined, false);

  assert.equal(await finishRun(results[0].run.id, "failed", "Stopped"), true);
  assert.equal((await startOrJoinRun("Shared", "shared.test")).joined, false);
});

test("a late result cannot replace a run that already ended", async () => {
  const { run } = await startOrJoinRun("Late", "late.test");
  await finishRun(run.id, "failed", "Took too long");
  assert.equal(await saveGuide(run.id, guide("late")), false);
  assert.equal(await findSavedGuide("late"), null);
  assert.equal((await findRun(run.id))?.problem, "Took too long");
});

test("a guide cannot take another guide's address, and its run is not marked ready", async () => {
  await assert.rejects(saveGuide((await startOrJoinRun("A", "a.test")).run.id, guides[0]), /in the repo/);
  const { run } = await startOrJoinRun("Copy", "copy.test");
  await assert.rejects(saveGuide(run.id, guide("kept")), { code: "23505" });
  assert.equal((await findRun(run.id))?.status, "researching");
});

test("the public roles are kept out, and the check notices when they are not", async () => {
  const { readFileSync } = await import("node:fs");
  await db().unsafe("create role anon; create role authenticated; create role service_role").simple();
  // As if someone had opened everything by hand. Setup must close it again.
  await db().unsafe("grant all on schema app to anon; grant all on all tables in schema app to anon").simple();
  assert.ok((await checkPublicAccess()).problems.length > 0);
  await db().unsafe(readFileSync("db/schema.sql", "utf8")).simple();
  const closed = await checkPublicAccess();
  assert.deepEqual(closed.problems, []);
  assert.equal(closed.tables.length, 6);

  await db().unsafe("alter table app.guides disable row level security").simple();
  assert.match((await checkPublicAccess()).problems.join(), /app\.guides: row level security is off/);
  await db().unsafe("alter table app.guides enable row level security").simple();
  const left = await db()`select 1 from app.runs where site in ('access-check.example', 'x.example')`;
  assert.equal(left.length, 0);
});

test("odd run addresses are simply not found", async () => {
  for (const id of ["", "x", "' or 1=1 --", "00000000-0000-0000-0000-000000000000"]) {
    assert.equal(await findRun(id), null, id);
  }
});

test("a database that never answers does not hold up search", async () => {
  const silent = createServer(() => {}).listen(0, "127.0.0.1");
  await once(silent, "listening");
  const url = process.env.DATABASE_URL;
  const log = console.error;
  console.error = () => {};
  try {
    process.env.DATABASE_URL = `postgres://postgres@127.0.0.1:${(silent.address() as AddressInfo).port}/postgres`;
    const started = Date.now();
    assert.deepEqual(await savedGuides(), []);
    assert.ok(Date.now() - started < 4000);
  } finally {
    console.error = log;
    await closeDb();
    silent.close();
    process.env.DATABASE_URL = url;
  }
});

test("without a working database, guides in the repo still work and nothing leaks", async () => {
  const url = process.env.DATABASE_URL;
  const logged: unknown[] = [];
  const log = console.error;
  console.error = (...args) => logged.push(...args);
  try {
    delete process.env.DATABASE_URL;
    assert.deepEqual(await savedGuides(), []);
    assert.equal(await findSavedGuide("kept"), null);

    for (const bad of [
      "postgres://postgres:hunter2secret@127.0.0.1:1/postgres",
      "postgresql://postgres.ref:[YOUR-DATABASE-PASSWORD]@pooler.test:5432/postgres",
      "hunter2secret",
    ]) {
      process.env.DATABASE_URL = bad;
      assert.deepEqual(await savedGuides(), []);
      const error = await findSavedGuide("kept").then(() => null, (e: unknown) => e);
      assert.ok(error);
      logged.push(describeDbError(error));
    }
    assert.ok(logged.length >= 6);
    assert.doesNotMatch(logged.join(" "), /hunter2|postgres:/);
  } finally {
    console.error = log;
    await closeDb();
    process.env.DATABASE_URL = url;
  }
});
