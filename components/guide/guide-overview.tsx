import { EvidenceLabel } from "@/components/ui/evidence-label";
import { approvalAnswer, formatDate, formatEffort, totalEffort } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { GuideSection, Row } from "./guide-section";
import { RouteWarning } from "./route-warning";
import { WaitTime } from "./wait-time";

const link = "break-all text-accent underline underline-offset-4";

export function GuideOverview({ guide }: { guide: Guide }) {
  const effort = totalEffort(guide.steps);
  const reviewed = guide.verification.find((v) => v.required === "yes");
  const tried = guide.steps.filter((s) => s.testingStatus.status === "attempted");

  return (
    <GuideSection id="overview" title="Overview">
      <dl className="divide-y divide-border border-y border-border">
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
            </>
          ) : (
            "Unknown"
          )}
        </Row>
        <Row term="Hands-on time">
          {effort ? formatEffort(effort) : "Unknown"}
          <p className="text-sm text-muted">
            {effort && "Our estimate for all steps. "}Waiting for approval is not
            included.
          </p>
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
