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
