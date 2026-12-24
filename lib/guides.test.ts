import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEvidence } from "./evidence.ts";
import { formatEffort, totalEffort } from "./format.ts";
import { findGuide, guides, searchGuides } from "./guides.ts";

const domains: Record<string, string[]> = {
  shopify: ["shopify.com", "shopify.dev"],
  slack: ["slack.com", "slack.dev"],
};
const found = (query: string) => searchGuides(query).map((g) => g.slug);

// Provider pages are not committed, so quotes are only compared with themselves
// here. This covers labels, citations and official domains.
for (const guide of guides) {
  test(`${guide.slug}: labels match official sources`, () => {
    const pages: Record<string, string> = {};
    JSON.stringify(guide, (_, value) => {
      if (value?.sourceId) pages[value.sourceId] = `${pages[value.sourceId] ?? ""}\n${value.quote}`;
      return value;
    });
    const issues = checkEvidence(guide, {
      recognisedDomains: domains[guide.slug],
      pages,
    });
    assert.deepEqual(issues, []);
  });
}

test("a guide says whether you need your own OAuth app", () => {
  for (const guide of guides) assert.ok(guide.ownApp, guide.slug);
});

test("Slack's review time is given in the two stages Slack publishes", () => {
  const waits = findGuide("slack")!.verification.map((v) => v.wait);
  const stages = waits.flatMap((w) => (w.status === "estimate" ? [w.stages] : []));
  assert.deepEqual(
    stages.map((s) => s?.map((stage) => stage.time)),
    [
      ["Up to 10 business days", "Up to 10 weeks"],
      ["Up to 10 business days", "Up to 6 weeks"],
    ],
  );
});

test("search finds a guide by name", () => {
  for (const q of ["Slack", " slack ", "sla", "slack api"]) assert.deepEqual(found(q), ["slack"], q);
});

test("search finds a guide by address", () => {
  for (const q of ["slack.com", "https://api.slack.com/apps", "slack.dev"]) assert.deepEqual(found(q), ["slack"], q);
  assert.deepEqual(found("https://shopify.dev/docs"), ["shopify"]);
});

test("search does not match other apps or lookalike addresses", () => {
  for (const q of ["", "  ", "Notion", "notslack.com", "slack.com.evil.test", "https://", "."]) assert.deepEqual(found(q), [], q);
});

test("formats hands-on time", () => {
  const f = (minMinutes: number, maxMinutes: number) => formatEffort({ minMinutes, maxMinutes });
  assert.equal(f(5, 15), "5 to 15 min");
  assert.equal(f(10, 60), "10 min to 1 hour");
  assert.equal(f(60, 240), "1 to 4 hours");
  assert.equal(f(0, 30), "0 to 30 min");
});

test("gives no total when a step has no estimate", () => {
  const { steps } = findGuide("slack")!;
  assert.notEqual(totalEffort(steps), null);
  assert.equal(totalEffort([...steps, { ...steps[0], effort: null }]), null);
});
