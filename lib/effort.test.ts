import assert from "node:assert/strict";
import { test } from "node:test";
import {
  rangeText,
  sameTestTime,
  stageTotal,
  stepRange,
  stepTime,
  totalLabel,
  totalText,
  withoutStepTime,
  withoutTimes,
  WORK,
  type WorkType,
} from "./effort.ts";
import { guides } from "./guides.ts";
import { GuideSchema } from "./schemas.ts";
import { guide } from "./test-guide.ts";
import type { GuideStep } from "../types/guide.ts";

type Effort = NonNullable<GuideStep["effort"]>;
const effort = (types: WorkType[], more: Partial<Effort> = {}): Effort => ({
  types,
  reason: "Because.",
  needs: "An account.",
  ...(types.includes("business") && { dependsOn: "finding 10 active workspaces" }),
  ...more,
});
const [base] = GuideSchema.parse(guide()).steps;
const step = (e: Effort | null, stage: GuideStep["stage"] = "test_app"): GuideStep => ({ ...base, effort: e, stage });
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const total = (efforts: (Effort | null)[], short = false) =>
  plain(totalText(stageTotal(efforts.map((e) => step(e)), "test_app"), short));

test("the table has the agreed times", () => {
  assert.deepEqual(
    Object.values(WORK).map(({ minutes }) => minutes && [minutes.min, minutes.max]),
    [[2, 10], [5, 15], [15, 60], [60, 240], null],
  );
});

test("a step adds up its types, each once", () => {
  assert.deepEqual(stepRange(effort(["setting", "keys", "code"])), { min: 22, max: 85 });
  assert.deepEqual(stepRange(effort(["code", "code"])), { min: 15, max: 60 });
  const time = (e: Effort | null) => plain(stepTime(e));
  assert.equal(time(effort(["setting"])), "2 to 10 min");
  assert.equal(time(effort(["review"])), "1 to 4 hours");
  assert.equal(time(effort(["code", "business"])), "15 to 60 min, plus work that varies");
  assert.equal(time(effort(["business"])), "Depends on your business");
  assert.equal(time(effort([])), "Not estimated");
  assert.equal(time(null), "Not estimated");
  assert.equal(time(effort(["review"], { optional: true })), "1 to 4 hours, if needed");
  assert.equal(plain(rangeText({ min: 75, max: 300 })), "75 min to 5 hours");
});

test("totals change label just below 60 and just above 240 minutes", () => {
  const at = (middle: number) => totalLabel({ min: middle - 1, max: middle + 1 });
  assert.equal(at(59.5), "Under 1 hour");
  assert.equal(at(60), "About 1 to 4 hours");
  assert.equal(at(240), "About 1 to 4 hours");
  assert.equal(at(240.5), "More than 4 hours");
});

test("totals say what they leave out", () => {
  const [code, business, none] = [effort(["code"]), effort(["business"]), effort([])];
  assert.equal(total([code]), "Under 1 hour");
  assert.equal(total([code, code, business]), "About 1 to 4 hours, plus finding 10 active workspaces");
  assert.equal(total([code, code, business], true), "About 1 to 4 hours, plus work that varies");
  assert.equal(total([effort(["code", "business"])]), "Under 1 hour, plus finding 10 active workspaces");
  assert.equal(total([code, none]), "Under 1 hour, plus 1 step not estimated");
  assert.equal(total([code, business, none]), "Under 1 hour, plus finding 10 active workspaces and 1 step not estimated");
  assert.equal(total([business]), "Depends on your business");
  assert.equal(total([business, none]), "Depends on your business, plus 1 step not estimated");
  assert.equal(total([none, null]), "Not estimated");
});

test("optional steps stay out of the totals", () => {
  const optional = effort(["review", "business"], { optional: true });
  assert.equal(total([effort(["code"]), optional]), "Under 1 hour");
  assert.equal(total([optional]), `Only if you need: ${step(null).title}`, "falls back to the title");
  const forOther = ["other regions", "a demo", "a listing"].map((neededFor) => effort(["review"], { optional: true, neededFor }));
  assert.equal(total(forOther.slice(0, 1)), "Only if you need: other regions");
  assert.equal(total(forOther), "Only if you need: other regions, a demo or a listing");
  assert.equal(total([...forOther.slice(1), forOther[2]]), "Only if you need: a demo or a listing", "each reason once");
  assert.equal(total([]), "Unknown");
  assert.equal(stageTotal([step(null), { ...step(null), stage: undefined }], "test_app"), null);
});

test("an older guide opens without its old times", () => {
  const old = guide();
  Object.assign(old.steps[0], {
    stage: "test_app",
    effort: { minMinutes: 10, maxMinutes: 20, assumption: "Account exists" },
  });
  const { steps } = GuideSchema.parse(old);
  assert.equal(steps[0].effort, null);
  assert.equal(totalText(stageTotal(steps, "test_app")), "Not estimated");
});

test("times the AI writes for a step are dropped, and sourced ones stay", () => {
  assert.equal(withoutTimes("You copy a key. Takes 30 minutes."), "You copy a key.");
  assert.equal(withoutTimes("About an hour of work."), "");
  assert.equal(withoutStepTime("Create the app. This step takes about 20 to 30 minutes."), "Create the app.");
  for (const kept of [
    "The code expires after 10 minutes. Access tokens last 1 hour.",
    "The Marketplace review usually takes 24 to 48 hours.",
    "Staging must be green for at least 48 hours.",
  ]) {
    assert.equal(withoutStepTime(kept), kept);
  }
  for (const { steps } of guides) for (const s of steps) assert.equal(withoutStepTime(s.description), s.description);
});

test("every step in the saved guides uses the table, and no old time is left", () => {
  for (const g of guides) {
    for (const s of g.steps) assert.ok(s.effort?.types.length && s.effort.needs, `${g.slug}: ${s.title}`);
    assert.doesNotMatch(JSON.stringify(g), /"(min|max)Minutes"|"assumption"/);
    const logged = g.checkRecord.corrected.filter((c) => c.after.startsWith("Setup times now come from one fixed table"));
    assert.equal(logged.length, 1, g.slug);
  }
  assert.deepEqual(
    guides.map((g) => (["test_app", "public_launch"] as const).map((s) => plain(totalText(stageTotal(g.steps, s))))),
    [
      ["About 1 to 4 hours", "About 1 to 4 hours, plus finding 10 active workspaces"],
      ["About 1 to 4 hours", "About 1 to 4 hours"],
      ["About 1 to 4 hours", "Only if you need: other regions or a Marketplace listing"],
      ["About 1 to 4 hours", "More than 4 hours, plus any agreements you need"],
    ],
  );
});

test("the line about similar work shows only when every test app label matches", () => {
  const app = (types: WorkType[]) => ({ steps: [step(effort(types))] });
  assert.equal(sameTestTime(guides), true);
  assert.equal(sameTestTime([app(["code"]), app(["code"])]), true);
  assert.equal(sameTestTime([app(["code"]), app(["review"])]), false);
  assert.equal(sameTestTime([app(["business"]), app(["business"])]), false, "no time to compare");
  assert.equal(sameTestTime([app(["code"])]), false, "one guide");
});

test("applying is review work, and waiting is kept apart from work", () => {
  const types = guides.map((g) => g.steps.map((s) => s.effort!.types.join("+")).join(", "));
  assert.deepEqual(types, [
    "setting, setting, setting+keys+code, code, setting, business, review",
    "setting, setting, setting, keys, code, code, review, setting, review",
    "setting, setting, keys, code, code, setting+keys+code, review",
    "code, code, code+review+business, review, review, code, setting",
  ]);
  const waits = guides.flatMap((g) => g.steps.flatMap((s, i) => (s.waiting ? [`${g.slug} ${i + 1}: ${s.waiting.text}`] : [])));
  assert.deepEqual(waits, [
    "swiggy 6: Staging must run cleanly for at least 48 hours before you get production access.",
    "swiggy 7: Traffic ramps up over at least 24 hours.",
  ]);
});
