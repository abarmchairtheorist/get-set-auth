import { Badge, type Tone } from "@/components/ui/badge";
import { KeyList, link } from "@/components/ui/box";
import { formatDate, testedLine } from "@/lib/format";
import { providerQuestion } from "@/lib/open-items";
import { guideStatus, routesWithoutApprovalTime, statusSummary, type GuideStatus } from "@/lib/status";
import type { CommunityWait, Guide, Source } from "@/types/guide";
import { CheckedMark, Quotes } from "./evidence-details";

type Label = GuideStatus["label"];

const labels: Record<Label, { name: string; tone: Tone; meaning: string }> = {
  ready: {
    name: "Guide ready",
    tone: "success",
    meaning:
      "How to get access, prerequisites and whether approval is needed all have sources. It does not mean we tested the setup.",
  },
  partial: {
    name: "Partial",
    tone: "warning",
    meaning:
      "A prerequisite or essential setup step is missing, or we don’t know whether approval is needed.",
  },
  not_enough_evidence: {
    name: "Not enough evidence",
    tone: "danger",
    meaning: "No official source confirms how to get OAuth access.",
  },
};

const StatusBadge = ({ label }: { label: Label }) => (
  <Badge tone={labels[label].tone}>{labels[label].name}</Badge>
);

export const StatusLabel = ({ guide }: { guide: Guide }) => (
  <StatusBadge label={guideStatus(guide).label} />
);

export const StatusKey = () => (
  <KeyList
    rows={(Object.keys(labels) as Label[]).map((label) => ({
      id: label,
      term: <StatusBadge label={label} />,
      text: labels[label].meaning,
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
            See everything we could not confirm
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

const warning = "mt-2.5 rounded-lg bg-warning-bg px-3.5 py-2.5 text-warning-ink";

export function MainBlocker({ guide }: { guide: Guide }) {
  const blocker = guide.blockers.find((b) => b.id === guide.mainBlockerId);
  return (
    <div role="note" className={`${warning} md:flex md:gap-3`}>
      <p className="font-semibold whitespace-nowrap">Main blocker</p>
      <p>
        {blocker ? (
          <>
            <span className="font-medium">{blocker.title}.</span>{" "}
            {blocker.detail.match(/^.*?\.(?= [A-Z]|$)/)?.[0] ?? blocker.detail}{" "}
            <a href={`#${blockerId(blocker)}`} className="underline underline-offset-[3px]">
              What to do
            </a>
          </>
        ) : (
          "No blocker found in the sources checked."
        )}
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
  return (
    <div role="note" className={warning}>
      <p>
        <span className="font-semibold">Approval time unknown.</span> Don&apos;t commit to a launch
        date until the provider confirms.
      </p>
      <p className="text-sm">Applies to: {routes.map((v) => v.condition).join("; ")}.</p>
      {routes.map(
        (v) =>
          v.communityWait && (
            <CommunityEstimate
              key={v.condition}
              wait={v.communityWait}
              route={v.condition}
              sources={guide.sources}
            />
          ),
      )}
    </div>
  );
}

export function CommunityEstimate({
  wait: { estimate, note, reports, context, advice },
  route,
  sources,
}: {
  wait: CommunityWait;
  route: string;
  sources: Source[];
}) {
  const dates = reports.map((r) => r.postedAt).sort();
  const count = reports.length === 1 ? "1 report" : `${reports.length} reports`;
  const [first, last] = [dates[0], dates[dates.length - 1]].map(formatDate);
  const beside = context.filter((c) => c.prominent);
  const others = context.filter((c) => !c.prominent);
  const post = (text: string, postedAt: string, support: CommunityWait["reports"][number]["support"], checked?: string) => (
    <li key={text}>
      <p>
        {text} <span className="text-muted">(posted {formatDate(postedAt)})</span>
      </p>
      <Quotes support={support} sources={sources} />
      <CheckedMark on={checked} />
    </li>
  );
  return (
    <details className="mt-1.5">
      <summary className="arrow flex items-baseline gap-2.5 py-1">
        <span className="min-w-0 text-sm">
          <span className="font-medium">Community estimate: {estimate}.</span> {count} from
          developers, {first === last ? first : `${first} to ${last}`}. Not confirmed by the provider.
        </span>
      </summary>
      <div className="mt-1.5 space-y-3 rounded-md bg-raised px-3.5 py-3 text-sm text-text">
        {advice && (
          <p>
            <span className="font-medium">Our advice: {advice}</span> This is our suggestion, not a
            provider promise.
          </p>
        )}
        <p className="text-muted">
          For: {route}. {note}
        </p>
        <p className="font-medium">Reports</p>
        <ul className="space-y-3">{reports.map((r) => post(r.waited, r.postedAt, r.support))}</ul>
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
