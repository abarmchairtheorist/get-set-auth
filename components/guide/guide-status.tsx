import { Badge, type Tone } from "@/components/ui/badge";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatDate, testContext, testCoverage } from "@/lib/format";
import { guideStatus, routesWithoutApprovalTime, statusSummary, type GuideStatus } from "@/lib/status";
import type { CommunityWait, Guide, Source } from "@/types/guide";
import { CheckedMark, Quotes } from "./evidence-details";

type Label = GuideStatus["label"];

const labels: Record<Label, { name: string; tone: Tone; icon: IconName; meaning: string }> = {
  ready: {
    name: "Guide ready",
    tone: "success",
    icon: "ready",
    meaning:
      "How to get access, prerequisites and whether approval is needed all have sources. It does not mean we tested the setup.",
  },
  partial: {
    name: "Partial",
    tone: "warning",
    icon: "half",
    meaning:
      "A prerequisite or essential setup step is missing, or we don’t know whether approval is needed.",
  },
  not_enough_evidence: {
    name: "Not enough evidence",
    tone: "danger",
    icon: "question",
    meaning: "No official source confirms how to get OAuth access.",
  },
};

function StatusBadge({ label }: { label: Label }) {
  const { name, tone, icon } = labels[label];
  return (
    <Badge tone={tone}>
      <Icon name={icon} size={14} />
      {name}
    </Badge>
  );
}

export const StatusLabel = ({ guide }: { guide: Guide }) => (
  <StatusBadge label={guideStatus(guide).label} />
);

/** Goes with every status: Ready means supported by sources, not tested by us. */
export function TestedLine({ guide }: { guide: Guide }) {
  const context = testContext(guide);
  return (
    <p className="mt-1 text-sm text-muted">
      Based on sources. {context && `Tested by us, ${context}. `}
      {testCoverage(guide)}
    </p>
  );
}

export function StatusKey() {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {(Object.keys(labels) as Label[]).map((label) => (
        <div key={label} className="py-3 sm:flex sm:gap-6">
          <dt className="sm:w-[200px] sm:shrink-0">
            <StatusBadge label={label} />
          </dt>
          <dd className="mt-1 sm:mt-0">{labels[label].meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

export function GuideStatusLine({ guide }: { guide: Guide }) {
  const { label } = guideStatus(guide);
  return (
    <div className="mt-4">
      <p>
        {statusSummary(guide)}{" "}
        {label !== "ready" && (
          <a href="#unknowns" className="text-accent underline underline-offset-4">
            See everything we could not confirm
          </a>
        )}
      </p>
      <TestedLine guide={guide} />
    </div>
  );
}

/** Shown at the top when approval is needed and the provider gives no time. */
export function ApprovalTimeWarning({ guide }: { guide: Guide }) {
  const routes = routesWithoutApprovalTime(guide);
  if (routes.length === 0) return null;
  return (
    <div role="note" className="mt-6 border-l-4 border-warning bg-surface px-4 py-3">
      <p className="font-medium">
        <span className="font-semibold text-warning">Approval time unknown.</span>{" "}
        Don&apos;t commit to a launch date until the provider confirms.
      </p>
      <p className="mt-1 text-sm text-muted">Applies to:</p>
      <ul className="list-disc pl-5 text-sm text-muted">
        {routes.map((v) => (
          <li key={v.condition}>{v.condition}</li>
        ))}
      </ul>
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
  route?: string;
  sources: Source[];
}) {
  const dates = reports.map((r) => r.postedAt).sort();
  const count = reports.length === 1 ? "1 report" : `${reports.length} reports`;
  const beside = context.filter((c) => c.prominent);
  const others = context.filter((c) => !c.prominent);
  const [first, last] = [dates[0], dates[dates.length - 1]].map(formatDate);
  return (
    <div className="mt-3 text-sm">
      <p>
        <span className="font-medium">Community estimate: {estimate}</span>
        <br />
        <span className="text-muted">
          {count} from developers, {first === last ? first : `${first} to ${last}`}.
          Not confirmed by the provider.
        </span>
      </p>
      {beside.map((c) => (
        <div key={c.text} className="mt-2">
          <p className="font-medium">{c.text}</p>
          <p className="text-muted">
            Forum post, {formatDate(c.postedAt)}. Not counted as a report.
          </p>
          <CheckedMark on={c.checkedByAbhinav} />
        </div>
      ))}
      {advice && (
        <p className="mt-2">
          <span className="font-medium">Our advice: {advice}</span>
          <br />
          <span className="text-muted">This is our suggestion, not a provider promise.</span>
        </p>
      )}
      {route && <p className="mt-2 text-muted">For: {route}</p>}
      <p className="text-muted">{note}</p>
      <details className="mt-1">
        <summary className="w-fit cursor-pointer py-1 text-muted hover:text-text">
          <span className="ml-1 underline underline-offset-4">See the reports</span>
        </summary>
        <ul className="mt-2 space-y-3">
          {beside.map((c) => (
            <li key={c.text}>
              <p>
                {c.text}{" "}
                <span className="text-muted">
                  (posted {formatDate(c.postedAt)}, not counted)
                </span>
              </p>
              <Quotes support={c.support} sources={sources} />
            </li>
          ))}
          {reports.map((r) => (
            <li key={r.waited}>
              <p>
                {r.waited}{" "}
                <span className="text-muted">(posted {formatDate(r.postedAt)})</span>
              </p>
              <Quotes support={r.support} sources={sources} />
            </li>
          ))}
        </ul>
        {others.length > 0 && (
          <>
            <p className="mt-3 font-medium">Other forum posts, not counted</p>
            <ul className="mt-2 space-y-3">
              {others.map((c) => (
                <li key={c.text}>
                  <p>
                    {c.text}{" "}
                    <span className="text-muted">(posted {formatDate(c.postedAt)})</span>
                  </p>
                  <Quotes support={c.support} sources={sources} />
                </li>
              ))}
            </ul>
          </>
        )}
      </details>
    </div>
  );
}
