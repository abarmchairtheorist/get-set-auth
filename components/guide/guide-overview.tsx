import { EvidenceLabel } from "@/components/ui/evidence-label";
import { approvalAnswer, formatDate, formatEffort, stageEffort } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { GuideSection, Row } from "./guide-section";
import { RouteWarning } from "./route-warning";
import { WaitTime } from "./wait-time";

const link = "break-all text-accent underline underline-offset-4";

export function GuideOverview({ guide }: { guide: Guide }) {
  const testApp = stageEffort(guide.steps, "test_app");
  const launch = stageEffort(guide.steps, "public_launch");
  const reviewed = guide.verification.find((v) => v.required === "yes");
  const tried = guide.steps.filter((s) => s.testingStatus.status === "attempted");

  return (
    <GuideSection id="overview" title="Overview">
      <dl className="divide-y divide-border border-y border-border">
        <Row term="Time to a working test app">
          {testApp ? formatEffort(testApp) : "Unknown"}
          {testApp && <p className="text-sm text-muted">Our estimate</p>}
        </Row>
        <Row term="Extra time to prepare for public launch">
          {launch ? formatEffort(launch) : "Unknown"}
          {launch && (
            <p className="text-sm text-muted">
              Our estimate. Waiting for approval is not included.
            </p>
          )}
        </Row>
        <Row term="Own OAuth app?">
          {guide.ownApp?.answer ?? "Unknown"}{" "}
          <a href="#own-app" className={link}>
            Why
          </a>
        </Row>
        <Row term="Approval">
          <ul className="space-y-4">
            {guide.verification.map((v) => (
              <li key={v.condition}>
                <span className="text-muted">{v.condition}</span>
                <div className="flex flex-wrap items-center gap-x-3">
                  <span className="font-medium">{approvalAnswer(guide, v)}</span>
                  <EvidenceLabel label={v.evidence.label} />
                </div>
                {v.warning && (
                  <RouteWarning warning={v.warning} sources={guide.sources} />
                )}
              </li>
            ))}
          </ul>
        </Row>
        <Row term="Approval time">
          {reviewed ? (
            <>
              <WaitTime wait={reviewed.wait} />
              <p className="text-sm text-muted">For: {reviewed.condition}</p>
              {reviewed.communityWait && (
                <p className="text-sm text-muted">
                  Community estimate: {reviewed.communityWait.estimate} (
                  {reviewed.communityWait.reports.length}{" "}
                  {reviewed.communityWait.reports.length === 1 ? "report" : "reports"})
                  {reviewed.communityWait.advice &&
                    `. Our advice: ${reviewed.communityWait.advice}`}
                </p>
              )}
            </>
          ) : (
            "Unknown"
          )}
        </Row>
        <Row term="Difficulty">
          <span className="capitalize">{guide.difficulty.level}</span>
          <p className="text-sm text-muted">{guide.difficulty.reason}</p>
        </Row>
        <Row term="Developer portal">
          {guide.developerPortal ? (
            <a href={guide.developerPortal} target="_blank" rel="noreferrer" className={link}>
              {guide.developerPortal}
            </a>
          ) : (
            "Unknown"
          )}
        </Row>
        <Row term="OAuth docs">
          {guide.oauthDocs ? (
            <a href={guide.oauthDocs} target="_blank" rel="noreferrer" className={link}>
              {guide.oauthDocs}
            </a>
          ) : (
            "Unknown"
          )}
        </Row>
        <Row term="Researched">
          {formatDate(guide.researchedAt)}
          <p className="text-sm text-muted">
            {tried.length === 0
              ? "From documentation only. We have not tried these steps."
              : `We tried ${tried.length} of ${guide.steps.length} steps.`}
          </p>
        </Row>
      </dl>
    </GuideSection>
  );
}
