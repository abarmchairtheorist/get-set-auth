import assert from "node:assert/strict";
import { test } from "node:test";
import { approvalNeed, mainLaunchStep, testedShare } from "./format.ts";
import { guideFor, guides } from "./guides.ts";
import { keepUnits, unbroken } from "./units.ts";

const guide = (slug: string) => guides.find((g) => g.slug === slug)!;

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

test("a wide launch range names the step behind most of it", () => {
  assert.equal(mainLaunchStep(guide("swiggy").steps)?.title, "Prepare production security and data handling");
  assert.equal(mainLaunchStep(guide("slack").steps)?.title, "Get 10 active workspaces");
  assert.equal(mainLaunchStep(guide("shopify").steps), null);
});

test("the Guides table does not turn a mixed answer into a plain one", () => {
  assert.deepEqual(
    guides.map((g) => [g.slug, approvalNeed(g), testedShare(g)]),
    [
      ["slack", "Required for some routes", "4 of 7 steps"],
      ["shopify", "Required for some routes", "Not tested"],
      ["zoho", "Unknown for some routes", "Not tested"],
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
