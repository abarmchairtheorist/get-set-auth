import assert from "node:assert/strict";
import { test } from "node:test";
import type { Guide } from "../types/guide.ts";
import { checkEvidence } from "./evidence.ts";
import { stageEffort } from "./format.ts";
import { guides } from "./guides.ts";
import { GuideSchema } from "./schemas.ts";
import { guideStatus, routesWithoutApprovalTime } from "./status.ts";
import { guide, pages, recognisedDomains } from "./test-guide.ts";

const unknown = { label: "unknown" as const, support: [], note: "Not found." };
const quote = { sourceId: "docs", quote: "Register an app to get a client ID." };
const post = { sourceId: "forum", quote: "My review took a week." };

/** The example guide with its access step marked, then changed. */
function changed(change: (g: Guide) => void = () => {}): Guide {
  const g = GuideSchema.parse(guide());
  g.steps[0].access = "self_serve";
  g.steps[0].stage = "test_app";
  g.verification[0].audience = "others";
  change(g);
  return GuideSchema.parse(g);
}
const label = (change?: (g: Guide) => void) => guideStatus(changed(change)).label;

test("ready: access, prerequisites and approval are all supported", () => {
  assert.equal(label(), "ready");
});

test("an inferred answer counts only with a quote", () => {
  const infer = (support: { sourceId: string; quote: string }[]) =>
    label((g) => {
      g.verification[0].evidence = { label: "inferred", support, note: "Our reading." };
    });
  assert.equal(infer([quote]), "ready");
  assert.equal(infer([]), "partial");
});

test("not enough evidence: no verified way to get access", () => {
  const none = "not_enough_evidence";
  assert.equal(label((g) => delete g.steps[0].access), none);
  assert.equal(label((g) => (g.steps[0].claims = [])), none);
  assert.equal(label((g) => (g.steps[0].claims[0].evidence.label = "unverified")), none);
  assert.equal(label((g) => (g.steps[0].claims[0].evidence.label = "community")), none);
  const failed = (g: Guide) =>
    g.checkRecord.unverified.push({ statement: g.steps[0].description, reason: "No." });
  assert.equal(label(failed), none);
});

test("any official way to get access counts", () => {
  for (const access of ["self_serve", "application", "automatic"] as const) {
    assert.equal(label((g) => (g.steps[0].access = access)), "ready", access);
  }
});

test("partial: a prerequisite is missing or not confirmed", () => {
  assert.equal(label((g) => (g.prerequisites = [])), "partial");
  assert.equal(label((g) => (g.prerequisites[0].evidence.label = "unverified")), "partial");
});

test("partial: a setup step is missing or not confirmed", () => {
  const addStep = (g: Guide) =>
    g.steps.push({ ...g.steps[0], id: "next", access: undefined, claims: [] });
  assert.equal(label(addStep), "partial");
  const gap = (affects?: "essential_step") => (g: Guide) =>
    g.checkRecord.unverified.push({ statement: "Where the secret is.", reason: "?", affects });
  assert.equal(label(gap("essential_step")), "partial");
  assert.equal(label(gap()), "ready");
});

test("partial: we don't know whether approval is needed", () => {
  assert.equal(label((g) => (g.verification[0].required = "unknown")), "partial");
  assert.equal(label((g) => (g.verification[0].evidence = unknown)), "partial");
  assert.equal(
    label((g) => (g.verification[0].evidence = { label: "community", support: [post], note: null })),
    "partial",
  );
});

test("own use never changes the status, and cannot stand in for other people", () => {
  const ownRoute = (g: Guide) => ({
    ...g.verification[0],
    audience: "own_use" as const,
    required: "unknown" as const,
    evidence: unknown,
  });
  assert.equal(label((g) => g.verification.push(ownRoute(g))), "ready");
  assert.equal(label((g) => (g.verification = [ownRoute(g)])), "partial");
  assert.equal(
    label((g) => g.verification.push({ ...ownRoute(g), audience: undefined })),
    "partial",
    "a route with no audience is judged",
  );
});

test("missing times, fees, listing details and blockers don't change the status", () => {
  const g = changed((g) => {
    g.verification[0].wait = { status: "not_published", evidence: unknown };
    g.blockers = [];
    g.mainBlockerId = null;
    g.checkRecord.unverified.push({ statement: "The fee amount.", reason: "Not stated." });
  });
  assert.equal(guideStatus(g).label, "ready");
});

test("warns when approval is needed without an official time", () => {
  const warned = (change?: (g: Guide) => void) =>
    routesWithoutApprovalTime(changed(change)).length > 0;
  assert.equal(warned(), false);
  const noTime = (g: Guide) => {
    g.verification[0].wait = { status: "not_published", evidence: unknown };
  };
  assert.equal(warned(noTime), true);
  assert.equal(warned((g) => (g.verification[0].wait.evidence.label = "community")), true);
  assert.equal(warned((g) => (noTime(g), (g.verification[0].required = "no"))), false);
  assert.equal(warned((g) => (noTime(g), (g.verification[0].audience = "own_use"))), false);
});

test("a community estimate needs dated reports quoted from a community page", () => {
  const wait = (support = [post], reports = 1) => ({
    estimate: "About a week",
    note: "One report.",
    reports: Array(reports).fill({ waited: "A week", postedAt: "2026-12-01", support }),
    context: [],
  });
  const issues = (w: ReturnType<typeof wait>) =>
    checkEvidence(changed((g) => (g.verification[0].communityWait = w)), {
      recognisedDomains,
      pages,
    }).map((i) => i.message);
  assert.deepEqual(issues(wait()), []);
  assert.match(issues(wait([quote])).join(), /must cite a community source/);
  assert.match(issues(wait([{ ...post, quote: "It took a day." }])).join(), /does not appear/);
  assert.throws(() => issues(wait([post], 0)));
  assert.throws(() => issues(wait([])));
});

test("hands-on time is totalled separately for each stage", () => {
  const { steps } = changed((g) =>
    g.steps.push({ ...g.steps[0], id: "launch", access: undefined, stage: "public_launch" }),
  );
  const one = { minMinutes: 10, maxMinutes: 20 };
  assert.deepEqual(stageEffort(steps, "test_app"), one);
  assert.deepEqual(stageEffort(steps, "public_launch"), one);
  assert.equal(stageEffort([steps[0], { ...steps[1], effort: null }], "public_launch"), null);
  assert.equal(stageEffort([steps[0], { ...steps[1], stage: undefined }], "test_app"), null);
});

test("saved guides carry the data the status and time totals need", () => {
  for (const { slug, steps, verification, ownApp, composioListing } of guides) {
    assert.ok(steps.some((s) => s.access), slug);
    assert.ok(verification.every((v) => v.audience), slug);
    assert.ok(stageEffort(steps, "test_app") && stageEffort(steps, "public_launch"), slug);
    // Filled in by hand, or looked up by our code. "none" is an answer, "failed" is not.
    assert.ok(ownApp?.directory ?? ["found", "none"].includes(composioListing?.status ?? ""), slug);
  }
});
