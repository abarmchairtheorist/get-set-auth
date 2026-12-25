import assert from "node:assert/strict";
import { test } from "node:test";
import { isOfficialPage, isOnDomain } from "../evidence.ts";
import { guideStatus } from "../status.ts";
import { findPassages, looksCutOff, QUESTIONS } from "./look-again.ts";
import { checkAndNarrow, research, trustSites, type Asker, type Findings } from "./stages.ts";
import { findTrustedSite, trustScope } from "./trust.ts";
import type { CheckedClaims, Claim, Page, Provider } from "./types.ts";
import { writeGuide } from "./write-guide.ts";

// "Example" is an invented provider. No test here calls the API.
const provider: Provider = {
  name: "Example",
  slug: "example",
  website: "https://example.com",
  domains: ["example.com"],
};
const page = (text: string, url = "https://example.com/start", id = "p1"): Page => ({
  id,
  url,
  title: "Start",
  text,
  retrievedAt: "2026-12-24T10:00:00.000Z",
  kind: isOfficialPage(url, provider.domains) ? "official" : "community",
});

/** Replies by call name. A missing reply fails the test. */
function scripted(replies: Record<string, (prompt: string) => unknown>, calls: string[] = []): Asker {
  return {
    ask: async ({ call, prompt, schema }) => {
      calls.push(call);
      const reply = Object.entries(replies).find(([name]) => call.startsWith(name));
      if (!reply) throw new Error(`Unexpected call: ${call}`);
      return { data: schema.parse(reply[1](prompt)) as never, content: [] };
    },
  };
}
const verdict = (id: string, verdict: string, corrected: string | null = null, reason = "Why") => ({
  id,
  verdict,
  reason,
  corrected,
});
const all = (kind: string) => (prompt: string) => ({
  verdicts: JSON.parse(prompt).map((s: { id: string }) => verdict(s.id, kind)),
});

// ---------------------------------------------------------------- trust

test("trusts a developer site that a trusted page links to", () => {
  const pages = [page("Read the [API documentation](https://docs.example-setu.in/guide).")];
  const found = findTrustedSite("https://docs.example-setu.in/guide", pages, provider.domains);
  assert.equal(found?.site, "docs.example-setu.in");
  assert.equal(found?.foundOn, "https://example.com/start");
});

test("does not trust partner, social, blog, image or unlinked addresses", () => {
  const links = [
    "[Partner docs](https://docs.partner.test/api)",
    "[Developer blog](https://dev.blog.test/)",
    "[Developers on X](https://x.com/example)",
    "[Docs](https://cdn.test/docs/logo.svg)",
    "[Pricing](https://pricing.test/)",
    "[API docs](http://docs.plain.test/)",
  ];
  const pages = [page(links.join("\n"))];
  for (const [, url] of links.join("\n").matchAll(/\((.*?)\)/g)) {
    assert.equal(findTrustedSite(url, pages, provider.domains), null, url);
  }
  assert.equal(findTrustedSite("https://docs.nowhere.test/", pages, provider.domains), null);
});

test("a link on an untrusted page earns nothing", () => {
  const pages = [
    page("[API docs](https://docs.evil.test/)", "https://blog.test/post"),
    page("[API docs](https://docs.evil.test/)", "https://community.example.com/t/1"),
  ];
  assert.equal(findTrustedSite("https://docs.evil.test/", pages, provider.domains), null);
});

test("trusts only the linked section of a shared host", () => {
  assert.equal(trustScope("https://github.com/example/docs/blob/main/a.md"), "github.com/example/docs");
  assert.equal(trustScope("https://github.com/"), null);
  assert.equal(trustScope("https://example.github.io/docs"), "example.github.io");
  assert.equal(trustScope("https://digilocker.gov.in/x"), "digilocker.gov.in");
  const domains = ["github.com/example/docs"];
  assert.equal(isOnDomain("https://github.com/example/docs/readme", domains), true);
  assert.equal(isOnDomain("https://github.com/example/docs-fake", domains), false);
  assert.equal(isOnDomain("https://github.com/other/docs", domains), false);
  assert.equal(isOnDomain("https://github.com/example/docs/../../evil", domains), false);
  assert.equal(isOnDomain("https://other.gov.in/", ["digilocker.gov.in"]), false);
});

test("a site also needs the separate check to call it the provider's own", async () => {
  const pages = [page("[API docs](https://docs.other.test/)")];
  const ask = (kind: string) =>
    trustSites(scripted({ trust: all(kind) }), "trust", provider, ["https://docs.other.test/"], pages);
  assert.equal((await ask("supported")).length, 1);
  assert.equal((await ask("unsupported")).length, 0);
  assert.deepEqual(await trustSites(scripted({}), "trust", provider, ["https://made-up.test/"], pages), []);
});

// ---------------------------------------------------------------- second look

test("finds a table row together with its header", () => {
  const filler = Array.from({ length: 30 }, (_, i) => `Paragraph ${i} is about something else entirely, at length.`);
  const text = [
    ...filler,
    `| Model |${" ".repeat(900)} Approval required |`,
    "| --- | --- |",
    ...Array.from({ length: 12 }, (_, i) => `| Kind ${i} with a long description of what it covers and who uses it | Maybe |`),
    "| Custom distribution | No |",
  ].join("\n");
  const approval = QUESTIONS.find((q) => q.id === "approval")!;
  const hit = findPassages(approval, [page(text)]).find((p) => p.text.includes("Custom distribution"));
  assert.match(hit?.text ?? "", /Approval required/);
});

test("notices a page that was cut off", () => {
  assert.equal(looksCutOff(page(`${"word ".repeat(5000)}and the next`)), true);
  assert.equal(looksCutOff(page(`${"word ".repeat(5000)}and the end.`)), false);
  assert.equal(looksCutOff(page("short and")), false);
});

// ---------------------------------------------------------------- narrowing

test("replaces an overstated sentence only when the narrower one passes", async () => {
  const statements = [{ id: "a", text: "Everyone needs HTTPS.", evidence: "Public apps need HTTPS." }];
  const narrow = (second: string, exact = false) =>
    checkAndNarrow(
      scripted({
        "x-narrowed": all(second),
        x: () => ({ verdicts: [verdict("a", "overstated", "Public apps need HTTPS.")] }),
      }),
      "x",
      statements.map((s) => ({ ...s, exact })),
    ).then((m) => m.get("a")!);
  const good = await narrow("supported");
  assert.deepEqual([good.verdict, good.corrected], ["supported", "Public apps need HTTPS."]);
  assert.equal((await narrow("unsupported")).verdict, "overstated");
  assert.equal((await narrow("supported", true)).verdict, "overstated");
});

// ---------------------------------------------------------------- whole flow

const TEXT =
  "Create an app in the portal. Copy the client ID. Unlike unlisted apps, listed apps are reviewed. Outside developers cannot get access.";
const claim = (id: string, topic: Claim["topic"], quote: string): Claim => ({
  id,
  topic,
  text: quote,
  quote,
  pageId: "p1",
});
const access = claim("c1", "registration", "Create an app in the portal.");

const draft = (claimIds: string[]) => ({
  summary: "Create an app.",
  developerPortal: null,
  oauthDocs: null,
  difficulty: { level: "low", reason: "One step." },
  agentSummary: "Checks settings.",
  developerSummary: "Creates the app.",
  prerequisites: [{ text: "Portal access", claimIds: ["c1"] }],
  readyToUse: [],
  steps: [
    {
      title: "Create the app",
      description: "Create an app in the portal.",
      products: [],
      workTypes: ["setting"],
      workReason: "You fill in a form.",
      mustExist: "You have an account.",
      dependsOn: null,
      onlyIfNeeded: false,
      developer: "Create it",
      agent: null,
      stage: "test_app",
      access: "self_serve",
      values: [],
      claimIds: ["c1"],
    },
  ],
  scopes: [],
  verification: [
    {
      condition: "Unlisted app",
      products: [],
      audience: "others",
      required: "no",
      submission: [],
      claimIds,
      wait: { status: "not_required", minDays: null, maxDays: null, note: "", claimIds },
    },
  ],
  blockers: [],
  newQuestions: [],
});

type Answer = { questionId: string; status: string; claimIds?: string[]; quotes?: string[]; text?: string };

function run(kept: Claim[], answers: Answer[], more: Record<string, (p: string) => unknown> = {}) {
  const findings: Findings = { provider, pages: [page(TEXT)], claims: kept, failedReads: [] };
  const checked: CheckedClaims = { kept, rejected: [], corrected: [] };
  const answer = (prompt: string) => {
    const { questions, passages } = JSON.parse(prompt);
    return {
      answers: questions.flatMap((q: { id: string }) => {
        const found = answers.filter((a) => a.questionId === q.id);
        return found.map((a) => ({ claimIds: [], quotes: [], text: "", passageId: passages[0]?.id ?? null, ...a }));
      }),
    };
  };
  const claude = scripted({
    ...more,
    "look-again-check": more["look-again-check"] ?? all("supported"),
    "look-closed-check": all("supported"),
    "look-new-check": all("supported"),
    look: answer,
    write: more.write ?? ((prompt) =>
      draft(JSON.parse(prompt).claims.filter((c: { text: string }) => c.text.startsWith("No review")).map((c: { id: string }) => c.id))),
    check: more.check ?? all("supported"),
  });
  return writeGuide(claude, findings, checked, "2026-12-24T10:00:00.000Z");
}
const settled = QUESTIONS.filter((q) => q.affects && q.id !== "approval").map((q) => ({
  questionId: q.id,
  status: "claims",
  claimIds: ["c1"],
}));
const review = {
  questionId: "approval",
  status: "passage",
  text: "No review for unlisted apps.",
  quotes: ["Unlike unlisted apps, listed apps are reviewed."],
};

test("an implied approval answer is Inferred, with its quote and reason", async () => {
  const outcome = await run([access], [...settled, review], {
    "look-again-check": (p) => ({
      verdicts: JSON.parse(p).map((s: { id: string; text: string }) =>
        verdict(s.id, s.text.startsWith("No review") ? "implied" : "supported"),
      ),
    }),
  });
  assert.ok(outcome.status === "written");
  const { required, evidence } = outcome.guide.verification[0];
  assert.deepEqual([required, evidence.label, evidence.note], ["no", "inferred", "Why"]);
  assert.equal(evidence.support[0].quote, review.quotes[0]);
  assert.equal(guideStatus(outcome.guide).label, "ready");
});

test("an answer with an invented quote stays unknown, and the guide is Partial", async () => {
  const outcome = await run([access], [...settled, { ...review, quotes: ["Unlisted apps need no review."] }]);
  assert.ok(outcome.status === "written");
  assert.equal(outcome.guide.verification[0].required, "unknown");
  assert.ok(outcome.guide.checkRecord.unverified.some((u) => u.affects === "approval"));
  assert.equal(guideStatus(outcome.guide).label, "partial");
});

test("the writer's own question gets a second look before it is unknown", async () => {
  const ask = (quote: string) =>
    run([access], [...settled, review, { questionId: "n0", status: "passage", text: "Copy it from the portal.", quotes: [quote] }], {
      write: (p) => ({
        ...draft(JSON.parse(p).claims.filter((c: { text: string }) => c.text.startsWith("No review")).map((c: { id: string }) => c.id)),
        newQuestions: [{ text: "How is the client ID copied?", step: 7 }],
      }),
    });
  const found = await ask("Copy the client ID.");
  assert.ok(found.status === "written");
  assert.ok(found.guide.steps[0].claims.some((c) => c.text === "Copy it from the portal."));
  const missing = await ask("Click the copy icon.");
  assert.ok(missing.status === "written");
  assert.ok(missing.guide.checkRecord.unverified.some((u) => u.statement.startsWith("How is the client ID")));
});

test("says so when the provider offers no access to outside developers", async () => {
  const closed = (quote: string) =>
    run([], [{ questionId: "closed", status: "passage", text: "Closed.", quotes: [quote] }]);
  assert.equal((await closed("Outside developers cannot get access.")).status, "no_outside_access");
  assert.equal((await closed("We are closed.")).status, "not_enough_evidence");
  assert.equal((await run([], [])).status, "not_enough_evidence");
});

test("official pages that disagree about access make the guide Partial", async () => {
  const shut = claim("c2", "no_outside_access", "Outside developers cannot get access.");
  const outcome = await run([access, shut], [...settled, review]);
  assert.ok(outcome.status === "written");
  assert.equal(guideStatus(outcome.guide).label, "partial");
  assert.match(guideStatus(outcome.guide).reasons.join(), /still get access/);
});

test("the extra search asks for missing essentials first", async () => {
  const prompts: string[] = [];
  await research(
    scripted({ search: (p) => (prompts.push(p), { pages: [] }) }),
    provider,
  );
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /Essential topics with nothing found: registration, prerequisites/);
});
