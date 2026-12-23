import { EvidenceLabel } from "@/components/ui/evidence-label";
import type { Guide } from "@/types/guide";
import { CopyLink } from "./copy-link";

type GuideHeaderProps = {
  guide: Pick<
    Guide,
    | "appName"
    | "summary"
    | "blockers"
    | "mainBlockerId"
    | "responsibilitySummary"
  >;
};

const row = "py-4 sm:flex sm:items-baseline sm:gap-6";
const term = "text-sm font-medium sm:w-[140px] sm:shrink-0";

export function GuideHeader({ guide }: GuideHeaderProps) {
  const blocker = guide.blockers.find((b) => b.id === guide.mainBlockerId);

  return (
    <header>
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
          {guide.appName} OAuth setup
        </h1>
        <CopyLink />
      </div>
      <p className="mt-3 text-muted">{guide.summary}</p>
      <dl className="mt-6 divide-y divide-border border-y border-border">
        <div className={row}>
          <dt className={term}>Main blocker</dt>
          <dd>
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
          </dd>
        </div>
        <div className={row}>
          <dt className={term}>Agent does</dt>
          <dd>{guide.responsibilitySummary.agent}</dd>
        </div>
        <div className={row}>
          <dt className={term}>Developer does</dt>
          <dd>{guide.responsibilitySummary.developer}</dd>
        </div>
      </dl>
    </header>
  );
}
