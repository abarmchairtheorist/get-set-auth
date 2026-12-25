/**
 * Replays the saved Slack and Shopify runs through the current rules. Free: it
 * never calls the API.
 *
 *   npm run replay
 *
 * Real: the pages, claims, first draft and first support checks saved by the
 * paid runs, and every check done by code.
 * Pretend: the model's replies to the questions that did not exist then. They are
 * written below, and an answer is used only if the new code puts a passage
 * containing its quote in front of the model. So this tests our code, not how well
 * the model would do.
 */
import { existsSync, readFileSync } from "node:fs";
import { hasQuote } from "../lib/evidence.ts";
import { looksCutOff } from "../lib/research/look-again.ts";
import type { Asker, Findings } from "../lib/research/stages.ts";
import { findTrustedSite } from "../lib/research/trust.ts";
import type { CheckedClaims, Draft, Verdict } from "../lib/research/types.ts";
import { writeGuide } from "../lib/research/write-guide.ts";
import { guideStatus, routesWithoutApprovalTime } from "../lib/status.ts";

type OldDraft = Omit<Draft, "newQuestions"> & { unknowns: { statement: string }[] };
type Answer = { text: string; quotes: string[]; implied?: string };

type Scenario = {
  run: string;
  /** Question id to the claims that already answer it. */
  byClaims: Record<string, string[]>;
  byPassage: Record<string, Answer>;
  accessStep: number;
  /** The first step that is only for public launch. */
  launchFrom: number;
  /** Which draft route the new approval answer settles. */
  approvalRoute: number;
};

const scenarios: Scenario[] = [
  {
    run: "slack-2026-12-23-20-27-23",
    byClaims: {
      access: ["c1", "c35"],
      prerequisites: ["c2", "c25"],
      redirect: ["c17", "c18"],
      scopes: ["c3", "c4"],
      approval_time: ["c26"],
      launch_material: ["c27", "c28"],
      redirect_rules: ["c17"],
    },
    byPassage: {
      endpoints: {
        text: "The code is exchanged for a token at https://slack.com/api/oauth.v2.access.",
        quotes: [
          "curl -F code=1234 -F client_id=3336676.569200954261 -F client_secret=ABCDEFGH https://slack.com/api/oauth.v2.access",
        ],
      },
      approval: {
        text: "Slack does not review unlisted apps.",
        quotes: [
          "Unlike unlisted distributed apps, apps listed in the Slack Marketplace are reviewed against our requirements & guidelines",
        ],
        implied: "Slack contrasts reviewed Marketplace apps with unlisted ones.",
      },
      token_life: {
        text: "OAuth tokens do not expire.",
        quotes: ["OAuth tokens do not expire. If they are no longer needed, they can be revoked."],
      },
      prefilled: {
        text: "A pre-filled link has the form https://api.slack.com/apps?new_app=1&manifest_json=<manifest_here>.",
        quotes: ["https://api.slack.com/apps?new_app=1&manifest_json=<manifest_here>"],
      },
    },
    accessStep: 0,
    launchFrom: 4,
    approvalRoute: 1,
  },
  {
    run: "shopify-2026-12-24-04-38-41",
    byClaims: {
      access: ["c32"],
      prerequisites: ["c39", "c11"],
      credentials: ["c40"],
      redirect: ["c33", "c34"],
      scopes: ["c25", "c29"],
      launch_material: ["c18"],
    },
    byPassage: {
      endpoints: {
        text: "Merchants are sent to /admin/oauth/authorize on their store's address.",
        quotes: ["const authUrl = `https://${shop}/admin/oauth/authorize?`"],
      },
      approval: {
        text: "Custom distribution does not need approval.",
        quotes: [
          "Authorization or authentication method | Approval required | Limitations",
          "Custom distribution | Installed on a single Shopify store, on multiple stores that belong to the same Plus organization, or on development stores | Custom |",
        ],
      },
    },
    accessStep: 1,
    launchFrom: 5,
    approvalRoute: 2,
  },
];

const load = <T>(run: string, name: string): T =>
  JSON.parse(readFileSync(`research-runs/${run}/${name}.json`, "utf8"));

function savedVerdicts(run: string): Verdict[] {
  const { content } = load<{ content: { type: string; text?: string }[] }>(run, "raw/check-guide-1");
  return JSON.parse(content.findLast((b) => b.type === "text")!.text!).verdicts;
}

/** Stands in for the model. Anything it was not told to expect is an error. */
function standIn(s: Scenario, draft: Draft, found: Set<string>, missed: Set<string>): Asker {
  const implied = new Map<string, string>();
  const settledRoute = [`verification-${s.approvalRoute}`, `wait-${s.approvalRoute}`];

  const reply = (call: string, prompt: string): unknown => {
    if (call === "look-again") {
      const { questions, passages } = JSON.parse(prompt) as {
        questions: { id: string; passageIds: string[] }[];
        passages: { id: string; text: string }[];
      };
      return {
        answers: questions.flatMap(({ id, passageIds }): object[] => {
          const none = { questionId: id, claimIds: [], passageId: null, text: "", quotes: [] };
          const claimIds = s.byClaims[id];
          const answer = s.byPassage[id];
          if (claimIds) return [{ ...none, status: "claims", claimIds }];
          if (!answer) return [{ ...none, status: "not_found" }];
          const passage = passages.find(
            (p) => passageIds.includes(p.id) && answer.quotes.every((q) => hasQuote(p.text, q)),
          );
          (passage ? found : missed).add(id);
          if (!passage) return [{ ...none, status: "not_found" }];
          if (answer.implied) implied.set(answer.text, answer.implied);
          return [{ ...none, ...answer, status: "passage", passageId: passage.id }];
        }),
      };
    }
    // There is no longer copy of a saved page, so this step finds nothing new.
    if (call.startsWith("read-rest")) return { fetched: false };
    if (call === "write") {
      const { claims } = JSON.parse(prompt) as { claims: { id: string; text: string }[] };
      const id = claims.find((c) => c.text === s.byPassage.approval.text)?.id;
      if (id) {
        const route = draft.verification[s.approvalRoute];
        route.required = "no";
        route.claimIds = [id];
        route.wait = { ...route.wait, status: "not_required", note: "", claimIds: [id] };
      }
      return draft;
    }
    const batch = JSON.parse(prompt) as { id: string; text: string }[];
    const saved = new Map(savedVerdicts(s.run).map((v) => [v.id, v]));
    return {
      verdicts: batch.map(({ id, text }): Verdict => {
        const why = implied.get(text);
        if (why) return { id, verdict: "implied", reason: why, corrected: null };
        const first = call.startsWith("check-guide-1") ? saved.get(id) : undefined;
        if (first && !settledRoute.includes(id)) return first;
        const reads = s.byPassage.approval.implied;
        return settledRoute.includes(id) && reads
          ? { id, verdict: "implied", reason: reads, corrected: null }
          : { id, verdict: "supported", reason: "", corrected: null };
      }),
    };
  };
  return {
    ask: async (request) => ({
      data: request.schema.parse(reply(request.call, request.prompt)) as never,
      content: [],
    }),
  };
}

for (const s of scenarios) {
  if (!existsSync(`research-runs/${s.run}/findings.json`)) {
    console.error(`Missing research-runs/${s.run}. Saved runs are not in the repository.`);
    process.exitCode = 1;
    continue;
  }
  const findings = load<Findings>(s.run, "findings");
  const old = load<OldDraft>(s.run, "draft");
  const oldGuide = load<{ checkRecord: { unverified: unknown[] } }>(s.run, "guide");
  const draft: Draft = {
    ...old,
    newQuestions: [],
    blockers: old.blockers.map((b, i) => ({ ...b, products: [], someoneElse: i === 0, stopsEveryone: i === 0 })),
    steps: old.steps.map((step, i) => ({
      ...step,
      // Runs from before types of work existed.
      workTypes: [],
      workReason: "",
      mustExist: "",
      dependsOn: null,
      onlyIfNeeded: false,
      neededFor: null,
      waiting: null,
      products: [],
      stage: i >= s.launchFrom ? "public_launch" : "test_app",
      access: i === s.accessStep ? "self_serve" : null,
    })),
    verification: old.verification.map((v) => ({
      ...v,
      products: [],
      audience: v.condition.startsWith("Use only") ? "own_use" : "others",
    })),
  };
  const found = new Set<string>();
  const missed = new Set<string>();
  const outcome = await writeGuide(
    standIn(s, draft, found, missed),
    findings,
    load<CheckedClaims>(s.run, "checked"),
    "2026-12-24T12:00:00.000Z",
  );

  console.log(`\n=== ${findings.provider.name}: ${outcome.status}`);
  console.log(`Known answers put in front of the model: ${[...found].join(", ") || "none"}`);
  console.log(`Known answers our search missed: ${[...missed].join(", ") || "none"}`);
  console.log(`Pages cut off: ${findings.pages.filter(looksCutOff).map((p) => p.url).join(", ") || "none"}`);
  const links = findings.pages.flatMap((p) => p.text.match(/https:\/\/[^\s)\]>"'`]+/g) ?? []);
  const sites = new Set(
    links.flatMap(
      (url) => findTrustedSite(url, findings.pages, findings.provider.domains)?.site ?? [],
    ),
  );
  console.log(`Other sites that pass the link rule: ${[...sites].join(", ") || "none"}`);

  if (outcome.status !== "written") {
    console.log(outcome);
    process.exitCode = 1;
    continue;
  }
  const { guide } = outcome;
  const { label, reasons } = guideStatus(guide);
  console.log(`Status: ${label}\n  ${reasons.join("\n  ")}`);
  console.log(`Routes without an official time: ${routesWithoutApprovalTime(guide).length}`);
  for (const v of guide.verification) {
    console.log(`Route: ${v.condition} | ${v.required} | ${v.evidence.label} | wait ${v.wait.status}`);
  }
  console.log(`Unknown or unverified: ${oldGuide.checkRecord.unverified.length} before, ${guide.checkRecord.unverified.length} now`);
  for (const u of guide.checkRecord.unverified) console.log(`  - ${u.statement} (${u.reason})`);
  console.log("Narrowed:");
  for (const c of guide.checkRecord.corrected) console.log(`  - ${c.before}\n    -> ${c.after}`);
}
