import type { ReactNode } from "react";
import { LetterTile, link } from "@/components/ui/box";
import {
  approvalWaitSummary,
  formatDate,
  formatEffort,
  mainLaunchStep,
  needsPersonReview,
  shortWait,
  stageEffort,
} from "@/lib/format";
import type { Guide } from "@/types/guide";
import { CopyLink } from "./copy-link";
import { ApprovalTimeWarning, GuideStatusLine, MainBlocker, StatusLabel } from "./guide-status";

/** What a developer needs first. Everything below it is detail. */
export function GuideHeader({ guide }: { guide: Guide }) {
  const testApp = stageEffort(guide.steps, "test_app");
  const launch = stageEffort(guide.steps, "public_launch");
  const cause = mainLaunchStep(guide.steps);
  const [first] = guide.steps;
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
            guide.developerPortal ? (
              <a href={guide.developerPortal} target="_blank" rel="noreferrer" className={link}>
                Developer portal
              </a>
            ) : (
              "Developer portal: Unknown"
            )
          }
        >
          <a href={`#${first.id}`} className={link}>
            {first.title}
          </a>
        </Fact>
        <Fact term="Time to a test app" note={
            testApp &&
            (setupTest?.minutes ? (
              <>
                Our estimate. Our own test took{" "}
                <a href="#overview" className={link}>
                  about {setupTest.minutes}&nbsp;minutes
                </a>{" "}
                with an AI assistant.
              </>
            ) : (
              "Our estimate"
            ))
          }
        >
          {testApp ? formatEffort(testApp) : "Unknown"}
        </Fact>
        <Fact
          term="Extra time to launch"
          note={
            launch &&
            (cause ? (
              <>
                Our estimate, mostly to{" "}
                <a href={`#${cause.id}`} className={link}>
                  {cause.title[0].toLowerCase() + cause.title.slice(1)}
                </a>
              </>
            ) : (
              "Our estimate"
            ))
          }
        >
          {launch ? formatEffort(launch) : "Unknown"}
        </Fact>
        <Fact
          term="Approval wait"
          note={
            route && route.length <= 45 ? (
              `For: ${route}`
            ) : (
              <a href="#approval" className={link}>
                {caution || "See each route"}
              </a>
            )
          }
        >
          {shortWait(guide)}
        </Fact>
      </dl>
      {(testApp || launch) && (
        <p className="mt-1.5 text-xs text-muted">
          Time to a test app and extra time to launch: Adds up the step times. Doesn’t include waiting
          for approval.
        </p>
      )}
      <MainBlocker guide={guide} />
      <ApprovalTimeWarning guide={guide} />
    </header>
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
