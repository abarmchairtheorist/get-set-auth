import assert from "node:assert/strict";
import { test } from "node:test";
import { formatElapsed } from "./format.ts";
import { problemReport } from "./links.ts";

test("a problem report names the guide and links to it", () => {
  const url = new URL(problemReport({ appName: "A & B #1", slug: "a-b" }));
  assert.equal(url.pathname, "/abarmchairtheorist/get-set-auth/issues/new");
  assert.equal(url.searchParams.get("title"), "Problem with the A & B #1 guide");
  assert.match(url.searchParams.get("body") ?? "", /^Guide: A & B #1\nLink: https:\/\/\S+\/guides\/a-b\n/);
});

test("time so far is given in minutes and seconds", () => {
  assert.deepEqual([0, 59, 60, 72, 360].map(formatElapsed).map((t) => t.replaceAll("\u00a0", "_")), ["0_s", "59_s", "1_min 0_s", "1_min 12_s", "6_min 0_s"]);
});
