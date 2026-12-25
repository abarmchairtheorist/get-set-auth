import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEvidence, countedReports, isOfficialPage } from "./evidence.ts";
import { guides } from "./guides.ts";
import { approvalIsUnknown, approvalUnknownTitle, MAIN_BLOCKER_RULE } from "./main-blocker.ts";
import { reportCounts } from "./reports.ts";
import { readPage, withoutOldReports, writeDraft, type Asker } from "./research/stages.ts";
import type { Claim, Page, Provider } from "./research/types.ts";

// Every reply and page here is made up.
const NOW = "2026-12-25T10:00:00.000Z";
const provider: Provider = { name: "Example", slug: "example", website: "https://example.com", domains: ["example.com"] };
const ISSUE = "https://github.com/example/server/issues/7";
const FORUM = "https://community.example.com/t/review/12";
const DOCS = "https://docs.example.com/oauth";

test("a report counts only with both dates and a copy at most 7 days older than the research", () => {
  const counts = (postedAt: string | null, copiedAt: string | null) => reportCounts({ postedAt, copiedAt }, NOW);
  assert.equal(counts("2026-10-04", NOW), true, "an old post in a fresh copy");
  assert.equal(counts("2026-10-04", "2026-12-18T10:00:00.000Z"), true, "exactly 7 days");
  assert.equal(counts("2026-10-04", "2026-12-18T09:59:59.000Z"), false, "just over 7 days");
  assert.equal(counts(null, NOW), false, "no post date");
  assert.equal(counts("2026-10-04", null), false, "no copy date");
  assert.equal(counts("last month", NOW), false, "a date we can't read");
  assert.equal(counts("2026-12-30", NOW), false, "posted after the copy");
});

test("issue trackers and forums are developer reports, even on a provider's own site", () => {
  const official = (url: string) => isOfficialPage(url, ["example.com", "github.com", "gitlab.com"]);
  assert.equal(official(DOCS), true);
  assert.equal(official("https://github.com/example/server/blob/main/README.md"), true);
  for (const url of [ISSUE, FORUM, "https://github.com/example/server/discussions/3", "https://gitlab.com/a/b/-/issues/1"]) {
    assert.equal(official(url), false, url);
  }
});

const post = { topic: "approval_time", text: "It took 58 days.", quote: "It took 58 days." };
type Tool = { type: string; use_cache?: boolean };
async function read(url: string, copied: string | undefined, dates: object = { postedAt: "2026-10-04", state: "open" }) {
  let tool: Tool | undefined;
  const claude = {
    ask: async ({ tools }: { tools: Tool[] }) => {
      [tool] = tools;
      const document = { title: "Page", source: { type: "text", data: "It took 58 days." } };
      return {
        data: { claims: [{ ...post, ...dates }], links: [], ownSites: [] },
        content: [
          { type: "web_fetch_tool_result", content: { type: "web_fetch_result", url, retrieved_at: copied, content: document } },
        ],
      };
    },
  } as unknown as Asker;
  const reading = await readPage(claude, provider, url, "p1");
  assert.ok("page" in reading);
  return { tool, page: reading.page, claim: { id: "c1", ...reading.claims[0] } as Claim };
}

test("every page is asked for fresh, and only official pages may fall back to a saved copy", async () => {
  for (const url of [ISSUE, FORUM, DOCS]) {
    const { tool } = await read(url, NOW);
    assert.equal(tool?.type, "web_fetch_20260318");
    assert.equal(tool?.use_cache, false, url);
  }
  const triesFor = async (url: string) => {
    const tries: (boolean | undefined)[] = [];
    const claude = {
      ask: async ({ tools }: { tools: Tool[] }) => {
        tries.push(tools[0].use_cache);
        const content = { type: "web_fetch_tool_result_error", error_code: "too_many_requests" };
        return { data: { claims: [], links: [], ownSites: [] }, content: [{ type: "web_fetch_tool_result", content }] };
      },
    } as unknown as Asker;
    assert.deepEqual(await readPage(claude, provider, url, "p1"), { url, error: "too_many_requests" });
    return tries;
  };
  assert.deepEqual(await triesFor(DOCS), [false, undefined]);
  for (const url of [ISSUE, FORUM]) assert.deepEqual(await triesFor(url), [false], url);
});

test("a report keeps its date, our copy's date and its state", async () => {
  const { claim } = await read(ISSUE, NOW);
  assert.deepEqual(claim.report, { postedAt: "2026-10-04", copiedAt: NOW, state: "open" });
  assert.equal((await read(ISSUE, undefined)).claim.report?.copiedAt, null, "a missing copy date stays missing");
  assert.equal((await read(ISSUE, NOW, { postedAt: null, state: null })).claim.report?.state, "unknown");
  assert.equal((await read(DOCS, NOW)).claim.report, undefined);
});

test("a wait from an old or undated report never reaches the writer", async () => {
  const left = async (...args: Parameters<typeof read>) => {
    const { claim, page } = await read(...args);
    return withoutOldReports([claim], [page], NOW).length;
  };
  assert.equal(await left(ISSUE, NOW), 1);
  assert.equal(await left(ISSUE, "2026-10-07T00:00:00.000Z"), 0, "old copy");
  assert.equal(await left(ISSUE, undefined), 0, "no copy date");
  assert.equal(await left(ISSUE, NOW, { postedAt: null, state: "resolved" }), 0, "no post date");
  assert.equal(await left(DOCS, "2026-10-07T00:00:00.000Z"), 1, "the provider's own time");
  const { claim, page } = await read(ISSUE, undefined);
  assert.equal(withoutOldReports([{ ...claim, topic: "restriction" }], [page], NOW).length, 1, "only waits are left out");
});

test("the writer is given each report's dates and state, and the rules for them", async () => {
  const { claim, page } = await read(ISSUE, NOW, { postedAt: "2026-10-15", state: "resolved" });
  let sent = { system: "", prompt: "" };
  const claude = { ask: async (body: typeof sent) => ((sent = body), { data: {} }) } as unknown as Asker;
  await writeDraft(claude, provider, { kept: [claim], rejected: [], corrected: [] }, [page] as Page[]);
  assert.match(sent.prompt, /"postedAt": ?"2026-10-15"/);
  assert.match(sent.prompt, /"state": ?"resolved"/);
  assert.match(sent.prompt, /"copiedAt": ?"2026-12-25/);
  assert.match(sent.system, /Never give an open case as a finished wait/);
  assert.match(sent.system, /Never add a rating, score or judgment/);
  assert.ok(sent.system.includes(MAIN_BLOCKER_RULE));
  assert.match(sent.system, /stopsEveryone is true only when it stops everyone/);
  assert.match(sent.system, /if a small launch is open but a wider one needs the provider's review, stopsEveryone is also true/);
  assert.match(sent.system, /Certification or a badge for an app that is already listed is not a way/);
});

test("saved guides count only fresh, dated reports, and a stale copy fails the check", () => {
  const withReports = guides.filter((g) => g.verification.some((v) => v.communityWait));
  assert.deepEqual(withReports.map((g) => g.slug), ["shopify", "swiggy"]);
  for (const g of withReports) {
    const { communityWait } = g.verification.find((v) => v.communityWait)!;
    assert.equal(countedReports(g, communityWait!).length, communityWait!.reports.length, g.slug);
    const old = structuredClone(g);
    for (const s of old.sources) s.retrievedAt = "2026-10-07T00:00:00.000Z";
    assert.ok(countedReports(old, communityWait!).length < communityWait!.reports.length);
    const issues = checkEvidence(old, { recognisedDomains: [], pages: new Map() } as never).map((i) => i.message);
    assert.match(issues.join(), /at most 7 days older/);
  }
});

test("every guide's main blocker follows the one rule", () => {
  assert.deepEqual(
    guides.map((g) => g.blockers.find((b) => b.id === g.mainBlockerId)?.title),
    [
      "You need 10 active workspaces for a Marketplace listing",
      "Public apps must pass App Store review",
      approvalUnknownTitle("Zoho"),
      "You can't go live until Swiggy approves your application",
    ],
  );
  for (const g of guides) {
    assert.equal(g.blockers[0].id, g.mainBlockerId, g.slug);
    assert.equal(approvalIsUnknown(g.verification), g.slug === "zoho", g.slug);
  }
  assert.equal(guides[2].blockers[1].id, "data-center-mismatch");
  assert.ok(guides[0].blockers.some((b) => b.title === "Some workspaces limit which apps people can install"));
});
