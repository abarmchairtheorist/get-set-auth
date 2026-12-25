import { checkEvidence, type EvidenceIssue } from "../evidence.ts";
import { GuideSchema } from "../schemas.ts";
import { sourceName } from "../source-name.ts";
import type { Guide } from "../../types/guide.ts";
import { BudgetError } from "./budget.ts";
import { buildGuide, draftStatements, type OpenQuestion } from "./build-guide.ts";
import { CLOSED_QUESTION, looksCutOff, QUESTIONS, type Question } from "./look-again.ts";
import {
  accessClaims,
  answerQuestions,
  checkAndNarrow,
  closedClaims,
  KEEP_FOR_GUIDE,
  readRest,
  withoutOldReports,
  writeDraft,
  type Asker,
  type Findings,
  type Hooks,
} from "./stages.ts";
import type { CheckedClaims, Claim, Draft, Page } from "./types.ts";

export type Outcome =
  | { status: "written"; guide: Guide }
  /** The provider says outside developers cannot get OAuth access. */
  | { status: "no_outside_access"; claims: Claim[] }
  | { status: "not_enough_evidence"; reason: string }
  | { status: "failed"; problems: unknown[] | EvidenceIssue[]; guide: unknown };

/** From checked claims to a finished guide, or an honest reason there is none. */
export async function writeGuide(
  claude: Asker,
  { provider, pages: given }: Findings,
  found: CheckedClaims,
  researchedAt: string,
  hooks: Hooks = {},
): Promise<Outcome> {
  const save = async (name: string, data: unknown) => hooks.save?.(name, data);
  const checked = { ...found, kept: withoutOldReports(found.kept, given, researchedAt) };
  const old = found.kept.filter((c) => !checked.kept.includes(c));
  if (old.length > 0) await save("old-reports", old);
  await hooks.stage?.(2);
  console.log("Looking through the saved pages again");
  const first = await answerQuestions(claude, "look-again", QUESTIONS, checked.kept, given);
  const { second, pages } = await lookFurther(claude, first, checked.kept, given);
  if (pages !== given) await save("pages", pages);
  const all: CheckedClaims = { ...checked, kept: [...checked.kept, ...second.claims] };

  if (accessClaims(all.kept, pages).length === 0) {
    const closed = await answerQuestions(claude, "look-closed", [CLOSED_QUESTION], all.kept, pages);
    const claims = closedClaims([...all.kept, ...closed.claims], pages);
    await save("look-again", { claims: second.claims, open: second.open, closed: claims });
    return claims.length > 0
      ? { status: "no_outside_access", claims }
      : {
          status: "not_enough_evidence",
          reason: "No official source explains how an outside developer gets OAuth access.",
        };
  }

  await hooks.stage?.(3);
  console.log("Writing the guide");
  const draft = await writeDraft(claude, provider, all, pages, second.open);
  await save("draft", draft);

  await hooks.stage?.(4);
  console.log("Checking the guide against its sources");
  const verdicts = await checkAndNarrow(claude, "check-guide", draftStatements(draft, all.kept));

  // The writer may notice gaps of its own. They get the same second look.
  const asked = draft.newQuestions
    .slice(0, 4)
    .map((q, i): Question & { step: number } => ({
      id: `n${i}`,
      text: q.text,
      gap: q.text,
      topic: "configuration",
      terms: [],
      step: q.step,
    }));
  let third: Pick<typeof second, "claims" | "open" | "answers"> = {
    claims: [],
    open: asked,
    answers: new Map(),
  };
  let skipped = false;
  if (asked.length > 0) {
    try {
      third = await answerQuestions(claude, "look-new", asked, all.kept, pages);
    } catch (error) {
      if (!(error instanceof BudgetError)) throw error;
      skipped = true;
    }
  }
  await save("look-again", { claims: [...second.claims, ...third.claims], open: [...second.open, ...third.open] });

  // With automatic registration there is no client ID or secret to look up.
  const answered = new Set(clientRegistersItself(draft, all.kept, pages) ? ["credentials"] : []);
  const cutOff = pages.filter(looksCutOff).map((p) => `"${sourceName(p)}"`);
  const notFound =
    `We looked again through the ${pages.length} saved ${pages.length === 1 ? "page" : "pages"} and found no answer.` +
    (cutOff.length > 0 ? ` Our saved copy was cut off for: ${cutOff.join(", ")}.` : "");
  const open: OpenQuestion[] = [
    ...second.open.filter((q) => !answered.has(q.id)).map((q) => ({
      statement: q.text,
      question: q.id,
      reason: notFound,
      affects: q.affects,
    })),
    ...third.open.map((q) => ({
      statement: q.text,
      reason: skipped ? "The spending limit left no room for a second look." : notFound,
    })),
    // Two official pages disagree on whether the door is open. Never hide that.
    ...closedClaims(all.kept, pages).map((c) => ({
      statement: `Whether outside developers can still get access. One official page says: ${c.text}`,
      reason: "Other official pages explain how to get access.",
      affects: "essential_step" as const,
    })),
  ];

  const guide = buildGuide({
    provider,
    pages,
    checked: { ...all, kept: [...all.kept, ...third.claims] },
    draft,
    verdicts,
    open,
    stepAnswers: asked.flatMap((q) =>
      (third.answers.get(q.id) ?? []).map((claim) => ({ step: q.step, claimId: claim.id })),
    ),
    researchedAt,
  });

  const structure = GuideSchema.safeParse(guide);
  const problems = structure.success
    ? checkEvidence(structure.data, {
        recognisedDomains: provider.domains,
        pages: Object.fromEntries(pages.map((p) => [p.id, p.text])),
      })
    : structure.error.issues;
  return structure.success && problems.length === 0
    ? { status: "written", guide: structure.data }
    : { status: "failed", problems, guide };
}

const AUTOMATIC = /dynamic client registration|\bregist\w+ (?:itself|themselves|automatically)|\bautomatic\w* (?:client )?regist/i;
const NOTHING_TO_APPLY_FOR = /\b(?:no|not|don't|without)\b[^.]*\bclient (?:id|identity|identifier|credentials?)\b/i;

/**
 * True when an official page says clients register themselves, so nobody has to
 * find a client ID or secret. False if the guide also has an app to create, or an
 * application that might issue them.
 */
export function clientRegistersItself(draft: Draft, kept: Claim[], pages: Page[]): boolean {
  const official = new Map(accessClaims(kept, pages).filter((c) => !c.inferred).map((c) => [c.id, c]));
  const { steps } = draft;
  if (steps.some((s) => s.access === "self_serve")) return false;
  const automatic = steps.some(
    (s) => s.access === "automatic" && s.claimIds.some((id) => AUTOMATIC.test(official.get(id)?.text ?? "")),
  );
  const mayIssue = steps.some((s) => s.access === "application");
  return automatic && (!mayIssue || [...official.values()].some((c) => NOTHING_TO_APPLY_FOR.test(c.text)));
}

type Answers = Awaited<ReturnType<typeof answerQuestions>>;

/** If an essential answer is missing and a page was cut off, read the rest of that page. */
async function lookFurther(
  claude: Asker,
  first: Answers,
  kept: Claim[],
  pages: Page[],
): Promise<{ second: Answers; pages: Page[] }> {
  const essential = first.open.filter((q) => q.affects);
  const longer = await readRest(claude, first.open, [...kept, ...first.claims], pages);
  if (longer.length === 0) return { second: first, pages };
  const all = pages.map((page) => longer.find((l) => l.id === page.id) ?? page);
  try {
    console.log("Looking through the rest of the cut-off pages");
    const more = await answerQuestions(claude, "look-rest", essential, [], longer, KEEP_FOR_GUIDE);
    const settled = essential.filter((q) => !more.open.includes(q));
    return {
      pages: all,
      second: {
        claims: [...first.claims, ...more.claims],
        open: first.open.filter((q) => !settled.includes(q)),
        answers: new Map([...first.answers, ...more.answers]),
      },
    };
  } catch (error) {
    if (!(error instanceof BudgetError)) throw error;
    return { second: first, pages };
  }
}
