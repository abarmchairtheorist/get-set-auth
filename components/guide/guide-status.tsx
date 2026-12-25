import { KeyList, link } from "@/components/ui/box";
import { countedReports } from "@/lib/evidence";
import { formatDate, testedLine } from "@/lib/format";
import { providerQuestion } from "@/lib/open-items";
import { guideStatus, routesWithoutApprovalTime, statusSummary } from "@/lib/status";
import type { ReportState } from "@/lib/reports";
import type { CommunityWait, Guide } from "@/types/guide";
import { CheckedMark, Quotes } from "./evidence-details";
import { StatusBadge, statuses, type StatusName } from "./status-badge";

export const StatusLabel = ({ guide }: { guide: Guide }) => (
  <StatusBadge label={guideStatus(guide).label} />
);

export const StatusKey = () => (
  <KeyList
    rows={(Object.keys(statuses) as StatusName[]).map((label) => ({
      id: label,
      term: <StatusBadge label={label} />,
      text: statuses[label].meaning,
    }))}
  />
);

/**
 * Goes with every status: the reason for it, and what we tested. Ready means
 * supported by sources, never that we tried the setup.
 */
export function StatusReason({ guide }: { guide: Guide }) {
  const reason =
    guideStatus(guide).label === "ready" ? "Main answers have sources." : statusSummary(guide);
  return `${reason} ${testedLine(guide)}`;
}

export function GuideStatusLine({ guide }: { guide: Guide }) {
  return (
    <p className="mt-1.5 text-sm/[21px] text-muted">
      <StatusReason guide={guide} />
      {guideStatus(guide).label !== "ready" && (
        <>
          {" "}
          <a href="#unknowns" className={link}>
            See everything we couldn’t confirm
          </a>
        </>
      )}
      {providerQuestion(guide) && (
        <>
          {" "}
          <a href="#ask-provider" className={link}>
            Ask {guide.appName} about approval
          </a>
        </>
      )}
    </p>
  );
}

const note = "mt-2.5 rounded-lg px-3.5 py-2.5";
const warning = `${note} bg-warning-bg text-warning-ink`;
const neutral = `${note} border border-border bg-surface text-muted`;

export function MainBlocker({ guide }: { guide: Guide }) {
  const blocker = guide.blockers.find((b) => b.id === guide.mainBlockerId);
  if (!blocker) return <p className={neutral}>We found no main blocker in the pages we read.</p>;
  return (
    <div role="note" className={`${warning} md:flex md:gap-3`}>
      <p className="font-semibold whitespace-nowrap">Main blocker</p>
      <p>
        <span className="font-medium">{blocker.title}.</span>{" "}
        {blocker.detail.match(/^.*?\.(?= [A-Z]|$)/)?.[0] ?? blocker.detail}{" "}
        <a href={`#${blockerId(blocker)}`} className="underline underline-offset-[3px]">
          What to do
        </a>
      </p>
    </div>
  );
}

/** A blocker's address. Its own id could match a step's. */
export const blockerId = ({ id }: Guide["blockers"][number]) => `blocker-${id}`;

/** Shown at the top when approval is needed and the provider gives no time. */
export function ApprovalTimeWarning({ guide }: { guide: Guide }) {
  const routes = routesWithoutApprovalTime(guide);
  if (routes.length === 0) return null;
  const unpublished = routes.every((v) => v.wait.status !== "unknown");
  return (
    <div role="note" className={warning}>
      <p>
        <span className="font-semibold">
          {unpublished ? "Approval time not published." : "Approval time unknown."}
        </span>{" "}
        Don’t commit to a launch date until the provider confirms.
      </p>
      {routes.length === 1 ? (
        <p className="text-sm">This applies to: {routes[0].condition}.</p>
      ) : (
        <>
          <p className="text-sm">This applies to:</p>
          <ul className="list-disc pl-[18px] text-sm">
            {routes.map((v) => (
              <li key={v.condition}>{v.condition}</li>
            ))}
          </ul>
        </>
      )}
      {routes.map(
        (v) =>
          v.communityWait && (
            <CommunityEstimate
              key={v.condition}
              wait={v.communityWait}
              route={v.condition}
              guide={guide}
            />
          ),
      )}
    </div>
  );
}

const stateNames: Record<ReportState, string> = {
  open: "still open when we read it",
  resolved: "resolved",
  unknown: "outcome unknown",
};

export function CommunityEstimate({
  wait,
  route,
  guide,
}: {
  wait: CommunityWait;
  route: string;
  guide: Guide;
}) {
  const { estimate, note, context, advice } = wait;
  const { sources } = guide;
  const reports = countedReports(guide, wait);
  if (reports.length === 0) return null;
  const dates = reports.map((r) => r.postedAt).sort();
  const count = reports.length === 1 ? "1 developer report" : `${reports.length} developer reports`;
  const [first, last] = [dates[0], dates[dates.length - 1]].map(formatDate);
  const beside = context.filter((c) => c.prominent);
  const others = context.filter((c) => !c.prominent);
  const post = (text: string, postedAt: string, support: CommunityWait["reports"][number]["support"], checked?: string, state?: ReportState) => (
    <li key={text}>
      <p>
        {text} <span className="text-muted">(posted {formatDate(postedAt)}{state && `, ${stateNames[state]}`})</span>
      </p>
      <Quotes support={support} sources={sources} />
      <CheckedMark on={checked} />
    </li>
  );
  return (
    <details className="mt-1.5">
      <summary className="arrow flex items-baseline gap-2.5 py-1">
        <span className="min-w-0 text-sm">
          <span className="font-medium">Community estimate: {estimate}.</span> {count},{" "}
          {first === last ? first : `${first} to ${last}`}. The provider hasn’t confirmed it.
        </span>
      </summary>
      <div className="mt-1.5 space-y-3 rounded-md bg-raised px-3.5 py-3 text-sm text-text">
        {advice && (
          <p>
            <span className="font-medium">Our advice: {advice}</span> This is our suggestion. The
            provider hasn’t promised it.
          </p>
        )}
        <p className="text-muted">
          For: {route}. {note}
        </p>
        <p className="font-medium">Reports</p>
        <ul className="space-y-3">{reports.map((r) => post(r.waited, r.postedAt, r.support, undefined, r.state))}</ul>
        {context.length > 0 && (
          <>
            <p className="font-medium">Other forum posts, not counted</p>
            <ul className="space-y-3">
              {[...beside, ...others].map((c) => post(c.text, c.postedAt, c.support, c.checkedByAbhinav))}
            </ul>
          </>
        )}
      </div>
    </details>
  );
}
