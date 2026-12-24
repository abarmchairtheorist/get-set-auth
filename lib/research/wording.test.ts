import assert from "node:assert/strict";
import { test } from "node:test";
import { plain, plainGuide } from "./wording.ts";

test("our own words for research notes never reach a reader", () => {
  const cases = [
    ["The claims do not say whether it is reviewed.", "The pages we read do not say whether it is reviewed."],
    ["Unknown, because the claims describe no review.", "Unknown, because the pages we read describe no review."],
    ["The provided claims only mention a form.", "The pages we read only mention a form."],
    ["No claim states a fee.", "No page we read states a fee."],
    ["This is not stated in the claims.", "This is not stated in the pages we read."],
    ["The evidence does not advise this.", "The quotes we used do not advise this."],
    ["The evidence and context give no URL.", "The quotes we used give no URL."],
  ];
  for (const [before, after] of cases) assert.equal(plain(before), after);
});

test("OAuth token claims, quotes and values are left alone", () => {
  for (const text of [
    "The claims include the user's email.",
    "Read the user's name in the claims.",
    "Verify the claims in the ID token.",
  ]) {
    assert.equal(plain(text), text);
  }
  const quote = "The claims do not say who signed in.";
  const given = { note: quote, support: [{ quote }], values: [{ label: "x", value: quote }] };
  assert.deepEqual(plainGuide(given), {
    ...given,
    note: "The pages we read do not say who signed in.",
  });
});

test("new guides follow the house style, but nothing quoted or named is touched", () => {
  const cases = [
    ["Takes 24-48 hours, or 4+ weeks.", "Takes 24 to 48 hours, or 4 weeks or more."],
    ["The code expires after ten minutes.", "The code expires after 10 minutes."],
    ["Your organisation can authorise it. We cancelled it.", "Your organization can authorize it. We canceled it."],
    ["A SOC2 report.", "A SOC 2 report."],
    ['Slack calls it "organisation set-up".', 'Slack calls it "organisation set-up".'],
    ["On 2026-12-24 we read 3 pages.", "On 2026-12-24 we read 3 pages."],
  ];
  for (const [before, after] of cases) assert.equal(plain(before), after);
  const exact = {
    appName: "Colour Centre",
    sources: [{ title: "Organisation set-up in ten minutes" }],
    corrected: [{ before: "24-48 hours", after: "24 to 48 hours" }],
  };
  assert.deepEqual(plainGuide(exact), exact);
});
