import assert from "node:assert/strict";
import { test } from "node:test";
import { approvalNeed, testedShare } from "./format.ts";
import { guideFor, guides } from "./guides.ts";
import { keepUnits, unbroken } from "./units.ts";

test("a number stays on one line with its unit, and quotes are untouched", () => {
  assert.equal(keepUnits("Up to 10 business days, then 4 weeks"), "Up to 10\u00a0business days, then 4\u00a0weeks");
  assert.equal(keepUnits("10 active workspaces"), "10 active workspaces");
  for (const g of guides) {
    const shown = unbroken(g);
    assert.deepEqual(shown.sources, g.sources);
    const quotes = (data: unknown) => JSON.stringify(data).match(/"quote":"(?:[^"\\]|\\.)*"/g);
    assert.deepEqual(quotes(shown), quotes(g));
    // The page compares these two texts, so both must change in the same way.
    assert.equal(JSON.stringify(shown).replaceAll("\u00a0", " "), JSON.stringify(g).replaceAll("\u00a0", " "));
  }
});

test("the Guides table does not turn a mixed answer into a plain one", () => {
  assert.deepEqual(
    guides.map((g) => [g.slug, approvalNeed(g), testedShare(g)]),
    [
      ["slack", "Required for some ways to launch", "4 of 7 steps"],
      ["shopify", "Required for some ways to launch", "Not tested"],
      ["zoho", "Unknown for some ways to launch", "Not tested"],
      ["swiggy", "Required", "Not tested"],
    ],
  );
});

test("a search opens a guide only when it clearly means that app", () => {
  assert.equal(guideFor(" Slack ")?.slug, "slack");
  assert.equal(guideFor("shopify.dev")?.slug, "shopify");
  assert.equal(guideFor("Zoho Mail"), null);
  assert.equal(guideFor("s"), null);
  assert.equal(guideFor("unknown"), null);
});

test("our own guide opens even if a visitor's guide has the same name", () => {
  const visitors = { ...guides[1], slug: "slack-example-com", appName: "Slack", website: "https://slack.example.com" };
  const all = [...guides, visitors];
  assert.equal(guideFor("Slack", all), null, "two guides with one name are not a clear match");
  // The same line as app/search/page.tsx.
  const open = (query: string) => guideFor(query) ?? guideFor(query, all);
  assert.equal(open("Slack")?.slug, "slack");
  assert.equal(open("slack.com")?.slug, "slack");
  assert.equal(open("slack.example.com")?.slug, "slack-example-com");
});
