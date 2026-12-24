import { formatDate, formatEffort, stageEffort } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { GuideSection, Row } from "./guide-section";

const link = "break-all text-accent underline underline-offset-4";

export function GuideOverview({ guide }: { guide: Guide }) {
  const launch = stageEffort(guide.steps, "public_launch");
  const { level } = guide.difficulty;
  const tried = guide.steps.filter((s) => s.testingStatus.status === "attempted");

  return (
    <GuideSection id="overview" title="Overview">
      <p className="mb-4 text-muted">{guide.summary}</p>
      <dl className="divide-y divide-border border-y border-border">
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
        <Row term="Difficulty">
          {level[0].toUpperCase() + level.slice(1)}
          <p className="text-sm text-muted">{guide.difficulty.reason}</p>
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
