import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEvidence } from "./evidence.ts";
import { hasManagedApp, needsPersonReview, shortAnswer, testContext, testCoverage, testedLine } from "./format.ts";
import { findGuide, guides, searchGuides } from "./guides.ts";

const domains: Record<string, string[]> = {
  shopify: ["shopify.com", "shopify.dev"],
  slack: ["slack.com", "slack.dev"],
  zoho: ["zoho.com"],
  swiggy: ["mcp.swiggy.com"],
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
  for (const guide of guides) assert.ok(guide.ownApp ?? guide.composioListing, guide.slug);
});

test("every guide says nobody has read it in full, until a person has", () => {
  // Abhinav has not confirmed reading any guide in full. AI-assisted review and our own test don't count.
  for (const g of guides) assert.equal(needsPersonReview(g), true, g.slug);
  assert.equal(needsPersonReview({ ...findGuide("zoho")!, personReviewedAt: "2026-12-25" }), false);
});

test("the warning about switching apps shows only where Composio has a managed app", () => {
  assert.deepEqual(guides.filter(hasManagedApp).map((g) => g.slug), ["slack", "zoho"]);
});

test("Swiggy's own time says that it doesn't name who it covers", () => {
  const [, individual, enterprise] = findGuide("swiggy")!.verification;
  assert.ok(individual.wait.status === "estimate" && enterprise.wait.status === "estimate");
  assert.match(individual.wait.covers!, /doesn't say who “a couple of weeks” covers/);
  assert.equal(individual.wait.evidence.label, "official");
  assert.equal(individual.communityWait?.reports.length, 1);
  assert.equal(enterprise.wait.evidence.note, "Typically 4 weeks or more");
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

test("Slack's total is labeled as our sum, with Slack's own times and quotes beside it", () => {
  const guide = findGuide("slack")!;
  const { wait } = guide.verification.find((v) => v.condition === "Marketplace listing")!;
  assert.ok(wait.status === "estimate" && wait.total);
  assert.equal(wait.total.time, "Up to about 12 weeks");
  for (const { time } of wait.stages!) assert.ok(wait.total.parts.includes(time.toLowerCase()), time);
  assert.match(wait.total.longer!.evidence.support[0].quote, /your place in the queue is reset each time you resubmit/);
  assert.equal(wait.total.without!.evidence.label, "inferred");
  assert.ok(wait.stages!.every((s) => s.covers!.evidence.support.length > 0));
  // No other checked-in guide has a total.
  const withTotal = guides.filter((g) => g.verification.some((v) => v.wait.status === "estimate" && v.wait.total));
  assert.deepEqual(withTotal.map((g) => g.slug), ["slack"]);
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

test("Slack's page says exactly what we tested", () => {
  const slack = findGuide("slack")!;
  assert.equal(testContext(slack), "December 24, 2026, 1 free workspace");
  assert.equal(testCoverage(slack), "Steps 1 to 4 tested. Step 5: checklist read only. Steps 6 and 7 not tried.");
  assert.equal(testCoverage(findGuide("shopify")!), "We haven’t tested this setup.");
  assert.equal(testedLine(slack), "Steps 1 to 4 tested by us on December 24, 2026.");
  assert.equal(testedLine(findGuide("shopify")!), "We haven’t tested this setup.");
  assert.deepEqual(
    slack.verification.map((v) => shortAnswer(slack, v)),
    ["We don’t know if approval is needed", "Review not required", "Review required", "Review required"],
  );
  const own = slack.verification.find((v) => v.audience === "own_use")!;
  assert.equal(own.required, "unknown");
  assert.match(own.tested!, /not Slack's rule/);
});

test("a correction from the setup test matches what the guide now says", () => {
  const slack = findGuide("slack")!;
  const fixes = slack.checkRecord.corrected.filter((c) => c.foundBy === "setup_test");
  assert.equal(fixes.length, 10);
  const texts = [...slack.prerequisites.map((p) => p.text), ...slack.steps.map((s) => s.description)];
  for (const { before } of fixes) assert.ok(!texts.includes(before), before);
});

test("every guide with logged corrections says it was corrected in review", () => {
  for (const g of guides) {
    assert.ok(g.checkRecord.corrected.length > 0, g.slug);
    assert.ok(g.reviewedAt, g.slug);
    assert.equal(g.personReviewedAt, undefined, g.slug);
  }
});

test("only the five claims Abhinav confirmed are marked as checked by Abhinav", () => {
  const marked = guides.flatMap((guide) => {
    const found = new Set<string>();
    JSON.stringify(guide, (_, value) => {
      if (value?.checkedByAbhinav) {
        assert.equal(value.checkedByAbhinav, "2026-12-24");
        found.add(`${guide.slug}: ${value.text ?? `${value.name} managed ${value.managed}`}`);
      }
      return value;
    });
    return [...found];
  });
  assert.deepEqual(marked.sort(), [
    "shopify: Shopify staff said to expect about 30 days.",
    "slack: Slack reviews Marketplace apps, unlike unlisted distributed apps.",
    "slack: You need at least 10 installs on active workspaces, and must stay at 10 or more throughout the review.",
    "zoho: By default, each data center has its own client secret. You can choose to use one shared secret instead.",
    "zoho: Zoho managed yes",
  ]);
  const unlisted = findGuide("slack")!.verification.find((v) => v.condition === "Unlisted distribution")!;
  assert.equal(unlisted.evidence.label, "inferred");
});
