import assert from "node:assert/strict";
import { test } from "node:test";
import { GuideSchema } from "./schemas.ts";
import { guide, type Draft } from "./test-guide.ts";

/** Applies one change to a valid guide and checks why the structure is rejected. */
function rejects(name: string, change: (g: Draft) => void, reason: RegExp) {
  test(name, () => {
    const draft = guide();
    change(draft);
    const result = GuideSchema.safeParse(draft);
    assert.equal(result.success, false);
    assert.match(result.error!.issues.map((i) => i.message).join("\n"), reason);
  });
}

test("accepts a valid guide", () => {
  const result = GuideSchema.safeParse(guide());
  assert.equal(result.success, true, result.error?.message);
});

test("does not judge evidence", () => {
  const draft = guide();
  draft.prerequisites[0].evidence.support = [];
  assert.equal(GuideSchema.safeParse(draft).success, true);
});

rejects(
  "rejects business work that does not say what it depends on",
  (g) => (g.steps[0].effort.types = ["business"]),
  /says what it depends on/,
);
rejects(
  "rejects a type of work listed twice",
  (g) => (g.steps[0].effort.types = ["code", "code"]),
  /List each type of work once/,
);
rejects(
  "rejects a reversed approval wait",
  (g) => (g.verification[0].wait.minDays = 30),
  /minDays cannot be greater/,
);
rejects(
  "rejects duplicate step ids",
  (g) => g.steps.push(g.steps[0]),
  /Ids in steps must be unique/,
);
rejects(
  "rejects a source link that is not a web address",
  (g) => (g.sources[0].url = "javascript:alert(1)"),
  /Invalid URL/,
);
test("expresses unknown information without a URL, quote or number", () => {
  const draft = guide();
  const unknown = { label: "unknown", support: [], note: "Not documented." };
  Object.assign(draft, {
    developerPortal: null,
    oauthDocs: null,
    readyToUse: { status: "not_confirmed", note: "No official page found." },
    verification: [
      {
        condition: "Any use",
        required: "unknown",
        submission: [],
        wait: { status: "unknown", evidence: unknown },
        evidence: unknown,
      },
    ],
  });
  Object.assign(draft.steps[0], { effort: null });
  const result = GuideSchema.safeParse(draft);
  assert.equal(result.success, true, result.error?.message);
});

test("expresses requirements that depend on a condition", () => {
  const draft = guide();
  draft.verification.unshift({
    ...draft.verification[0],
    condition: "Only your own organisation uses the app",
    required: "no",
    submission: [],
  });
  const result = GuideSchema.parse(draft);
  assert.deepEqual(
    result.verification.map((v) => v.required),
    ["no", "yes"],
  );
});

rejects(
  "rejects a testing status that says who acts",
  (g) => (g.steps[0].testingStatus.status = "requires_developer"),
  /Invalid/,
);
rejects(
  "rejects a step that nobody carries out",
  (g) => (g.steps[0].responsibility.developer = null),
  /needs a developer or an agent action/,
);
rejects(
  "rejects a guide without a check record",
  (g) => Reflect.deleteProperty(g, "checkRecord"),
  /Invalid input/,
);
test("accepts a guide with no known blockers", () => {
  const draft = guide();
  draft.blockers = [];
  draft.mainBlockerId = null;
  assert.equal(GuideSchema.safeParse(draft).success, true);
});

rejects(
  "rejects a main blocker that is not listed",
  (g) => (g.mainBlockerId = "missing"),
  /main blocker must be one of/,
);
test("accepts blockers when none of them follows the main blocker rule", () => {
  assert.equal(GuideSchema.safeParse({ ...guide(), mainBlockerId: null }).success, true);
});

test("an older guide with a difficulty rating still opens, without it", () => {
  const old = { ...guide(), difficulty: { level: "medium", reason: "Public use needs a review." } };
  assert.equal("difficulty" in GuideSchema.parse(old), false);
});
rejects(
  "rejects a guide with no steps",
  (g) => (g.steps = []),
  /Too small/,
);

rejects(
  "rejects a tested step without the date and conditions of the test",
  (g) => Object.assign(g.steps[0].testingStatus, { status: "attempted", result: "Worked.", agent: null, person: [] }),
  /needs the date and conditions/,
);
