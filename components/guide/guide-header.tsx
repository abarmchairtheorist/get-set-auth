import type { ReactNode } from "react";
import { LetterTile, link } from "@/components/ui/box";
import { hasOptionalSteps, stageTotal, totalText } from "@/lib/effort";
import {
  approvalWaitSummary,
  formatDate,
  needsPersonReview,
  shortWait,
} from "@/lib/format";
import type { ApprovalWait, Guide } from "@/types/guide";
import { CopyLink } from "./copy-link";
import { EstimateNote } from "./estimate-note";
import { EvidenceDetails } from "./evidence-details";
import { ApprovalTimeWarning, GuideStatusLine, MainBlocker, StatusLabel } from "./guide-status";

/** What a developer needs first. Everything below it is detail. */
export function GuideHeader({ guide }: { guide: Guide }) {
  const testApp = stageTotal(guide.steps, "test_app");
  const launch = stageTotal(guide.steps, "public_launch");
  const [first] = guide.steps;
  const disputed = guide.steps.filter((s) => s.conflict && s.stage === "test_app");
  const [made, reviewed] = [guide.researchedAt, guide.reviewedAt].map((d) => d && formatDate(d));
  const { route } = approvalWaitSummary(guide);
  const { setupTest } = guide;
  // A time with an open question about it says so here, not only in the Approval section.
  const unclear = guide.verification.find(
    (v) => v.audience !== "own_use" && v.wait.status === "estimate" && v.wait.covers,
  );
  const caution =
    unclear?.wait.status === "estimate" &&
    [unclear.wait.covers, unclear.communityWait?.short].filter(Boolean).join(" ");
  const summed = guide.verification.find(
    (v) => v.audience !== "own_use" && v.wait.status === "estimate" && v.wait.total,
  );
  const total = summed?.wait.status === "estimate" ? summed.wait.total : undefined;

  return (
    <header id="summary">
      {needsPersonReview(guide) && (
        <p role="note" className="mb-3.5 rounded-lg bg-warning-bg px-3.5 py-2.5 text-warning-ink">
          Generated with AI. Not read in full by a person yet.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <LetterTile name={guide.appName} />
        <h1 className="type-guide">
          {guide.appName}
          <span className="sr-only"> OAuth setup</span>
        </h1>
        <StatusLabel guide={guide} />
        <span className="ml-auto">
          <CopyLink />
        </span>
      </div>
      <GuideStatusLine guide={guide} />
      {guide.reviewedAt && (
        <p className="text-sm/[21px] text-muted">
          {made === reviewed
            ? `Generated and corrected in AI-assisted review on ${made}.`
            : `Generated on ${made}, then corrected in AI-assisted review on ${reviewed}.`}{" "}
          <a href="#corrections" className={link}>
            See the corrections
          </a>
        </p>
      )}

      <dl className="mt-3.5 grid grid-cols-2 rounded-lg border border-border bg-raised md:grid-cols-[1fr_1fr_1.1fr_1.7fr]">
        <Fact
          term="First step"
          note={
            guide.developerPortal && (
              <a href={guide.developerPortal} target="_blank" rel="noreferrer" className={link}>
                Developer portal
              </a>
            )
          }
        >
          <a href={`#${first.id}`} className={link}>
            {first.title}
          </a>
        </Fact>
        <Fact
          term="Time to a test app"
          note={
            <>
              {testApp?.range && <EstimateNote />}
              {disputed.map((s) => (
                <span key={s.id}>
                  .{" "}
                  <a href={`#${s.id}`} className={link}>
                    {s.conflict?.short}
                  </a>
                </span>
              ))}
              {setupTest?.minutes && (
                <>
                  {testApp?.range && ". "}Our own test took{" "}
                  <a href="#overview" className={link}>
                    about {setupTest.minutes}&nbsp;minutes
                  </a>{" "}
                  with an AI assistant. {setupTest.caveat}
                </>
              )}
            </>
          }
        >
          {totalText(testApp)}
        </Fact>
        <Fact
          term="Extra time to launch"
          note={
            <>
              {launch?.range && <EstimateNote />}
              {guide.launchNote && <>. {guide.launchNote}</>}
            </>
          }
        >
          {totalText(launch)}
        </Fact>
        <Fact
          term="Approval wait"
          note={
            summed && total ? (
              <SummedWait route={summed} total={total} guide={guide} />
            ) : route && route.length <= 45 ? (
              `For: ${route}`
            ) : (
              <a href="#approval" className={link}>
                {caution || "See when approval is needed"}
              </a>
            )
          }
        >
          {shortWait(guide)}
        </Fact>
      </dl>
      {(testApp || launch) && (
        <p className="mt-1.5 text-xs text-muted">
          A test app is a working version that only you use, to try the connection. Extra time to launch is
          the added work before other people can connect. Both add up the step times, without waiting for
          approval{hasOptionalSteps(guide) && " or steps marked “if needed”"}.
        </p>
      )}
      <MainBlocker guide={guide} />
      <ApprovalTimeWarning guide={guide} />
    </header>
  );
}

type Total = NonNullable<Extract<ApprovalWait, { status: "estimate" }>["total"]>;

/** What our sum adds up, why it can be longer, and the way to launch that skips it. */
function SummedWait({ route, total, guide }: { route: Guide["verification"][number]; total: Total; guide: Guide }) {
  return (
    <>
      <span className="block">
        For {route.group ?? route.condition}. {total.parts} The total is our sum.
        {total.longer && (
          <>
            {" "}
            <a href="#approval" className={link}>
              {total.longer.text}
            </a>
          </>
        )}
      </span>
      {total.without && (
        <div className="mt-2">
          {total.without.text}
          {/* Its note is under the same way to launch, in the Approval section. */}
          <EvidenceDetails evidence={{ ...total.without.evidence, note: null }} sources={guide.sources} />
        </div>
      )}
    </>
  );
}

function Fact({ term, note, children }: { term: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 border-border px-3.5 py-3 even:border-l max-md:nth-[n+3]:border-t md:not-first:border-l">
      <dt className="text-xs text-muted">{term}</dt>
      <dd className="font-medium">{children}</dd>
      {note && <dd className="text-xs text-muted">{note}</dd>}
    </div>
  );
}
