import { EvidenceLabel } from "@/components/ui/evidence-label";
import { approvalAnswer, formatEffort, stageEffort } from "@/lib/format";
import { hostOf } from "@/lib/guides";
import { providerQuestion } from "@/lib/open-items";
import type { Guide } from "@/types/guide";
import { CopyLink } from "./copy-link";
import { Row } from "./guide-section";
import { ApprovalTimeWarning, GuideStatusLine } from "./guide-status";
import { RouteWarning } from "./route-warning";
import { WaitTime } from "./wait-time";

const link = "text-accent underline underline-offset-4";

/** What a developer needs first, in the order they need it. */
export function GuideHeader({ guide }: { guide: Guide }) {
  const { developerPortal, verification } = guide;
  const blocker = guide.blockers.find((b) => b.id === guide.mainBlockerId);
  const testApp = stageEffort(guide.steps, "test_app");
  const first = guide.steps[0];

  return (
    <header>
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
            {guide.appName} OAuth setup
          </h1>
          <p className="text-sm text-muted">Based on {hostOf(guide.website)?.replace(/^www\./, "")}</p>
        </div>
        <CopyLink />
      </div>
      <GuideStatusLine guide={guide} />
      <dl className="mt-6 divide-y divide-border border-y border-border">
        <Row term="First step">
          <a href={`#${first.id}`} className="font-medium hover:underline">
            {first.title}
          </a>
          <p>
            {developerPortal ? (
              <a href={developerPortal} target="_blank" rel="noreferrer" className={link}>
                Open the developer portal
              </a>
            ) : (
              <span className="text-muted">Developer portal: Unknown</span>
            )}
          </p>
        </Row>
        <Row term="Time to a working test app">
          {testApp ? formatEffort(testApp) : "Unknown"}
          {testApp && <p className="text-sm text-muted">Our estimate</p>}
        </Row>
        <Row term="Approval and wait">
          <ul className="space-y-4">
            {verification.map((v) => (
              <li key={v.condition}>
                <span className="text-muted">{v.condition}</span>
                <div className="flex flex-wrap items-center gap-x-3">
                  <span className="font-medium">{approvalAnswer(guide, v)}</span>
                  <EvidenceLabel label={v.evidence.label} />
                </div>
                {v.required === "yes" && (
                  <div className="text-sm">
                    <span className="text-muted">Wait: </span>
                    <WaitTime wait={v.wait} />
                  </div>
                )}
                {v.warning && <RouteWarning warning={v.warning} sources={guide.sources} />}
              </li>
            ))}
          </ul>
          {providerQuestion(guide) && (
            <p className="mt-4">
              <a href="#ask-provider" className={link}>
                Next step: ask {guide.appName} about approval
              </a>
            </p>
          )}
          <ApprovalTimeWarning guide={guide} />
        </Row>
        <Row term="Main blocker">
          {blocker ? (
            <>
              <div className="flex flex-wrap items-center gap-x-3">
                <span className="font-medium">{blocker.title}</span>
                <EvidenceLabel label={blocker.evidence.label} />
              </div>
              <p className="text-muted">{blocker.detail}</p>
            </>
          ) : (
            "No blocker found in the sources checked."
          )}
        </Row>
        <Row term="Agent does">{guide.responsibilitySummary.agent}</Row>
        <Row term="Developer does">{guide.responsibilitySummary.developer}</Row>
      </dl>
    </header>
  );
}
