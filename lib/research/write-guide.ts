import { checkEvidence, type EvidenceIssue } from "../evidence.ts";
import { GuideSchema } from "../schemas.ts";
import type { Guide } from "../../types/guide.ts";
import { BudgetError } from "./budget.ts";
import { buildGuide, draftStatements, type OpenQuestion } from "./build-guide.ts";
import { CLOSED_QUESTION, looksCutOff, QUESTIONS, type Question } from "./look-again.ts";
import {
  accessClaims,
  answerQuestions,
  checkAndNarrow,
  closedClaims,
  writeDraft,
  type Asker,
  type Findings,
} from "./stages.ts";
import type { CheckedClaims, Claim } from "./types.ts";

export type Outcome =
  | { status: "written"; guide: Guide }
  /** The provider says outside developers cannot get OAuth access. */
  | { status: "no_outside_access"; claims: Claim[] }
  | { status: "not_enough_evidence"; reason: string }
  | { status: "failed"; problems: unknown[] | EvidenceIssue[]; guide: unknown };

/** From checked claims to a finished guide, or an honest reason there is none. */
export async function writeGuide(
  claude: Asker,
  { provider, pages }: Findings,
  checked: CheckedClaims,
  researchedAt: string,
  save: (name: string, data: unknown) => void = () => {},
): Promise<Outcome> {
  console.log("Looking through the saved pages again");
  const second = await answerQuestions(claude, "look-again", QUESTIONS, checked.kept, pages);
  const all: CheckedClaims = { ...checked, kept: [...checked.kept, ...second.claims] };

  if (accessClaims(all.kept, pages).length === 0) {
    const closed = await answerQuestions(claude, "look-closed", [CLOSED_QUESTION], all.kept, pages);
    const claims = closedClaims([...all.kept, ...closed.claims], pages);
    save("look-again", { claims: second.claims, open: second.open, closed: claims });
    return claims.length > 0
      ? { status: "no_outside_access", claims }
      : {
          status: "not_enough_evidence",
          reason: "No official source explains how an outside developer gets OAuth access.",
        };
  }

  console.log("Writing the guide");
  const draft = await writeDraft(claude, provider, all, pages, second.open);
  save("draft", draft);

  console.log("Checking the guide against its sources");
  const verdicts = await checkAndNarrow(claude, "check-guide", draftStatements(draft, all.kept));

  // The writer may notice gaps of its own. They get the same second look.
  const asked = draft.newQuestions
    .slice(0, 4)
    .map((q, i): Question & { step: number } => ({
      id: `n${i}`,
      text: q.text,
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
  save("look-again", { claims: [...second.claims, ...third.claims], open: [...second.open, ...third.open] });

  const cutOff = pages.filter(looksCutOff).map((p) => `"${p.title}"`);
  const notFound =
    `We looked again through the ${pages.length} saved pages and found no answer.` +
    (cutOff.length > 0 ? ` Our saved copy was cut off for: ${cutOff.join(", ")}.` : "");
  const open: OpenQuestion[] = [
    ...second.open.map((q) => ({ statement: q.text, reason: notFound, affects: q.affects })),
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
