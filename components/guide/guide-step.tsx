import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { formatDate, formatEffort } from "@/lib/format";
import type { Guide, GuideStep } from "@/types/guide";
import { AppliesTo } from "./applies-to";
import { Quotes } from "./evidence-details";

type Props = {
  step: GuideStep;
  number: number;
  guide: Guide;
  /** Why the instructions failed their support check, if they did. */
  failure: string | null;
};

export function GuideStepItem({ step, number, guide, failure }: Props) {
  const { sources } = guide;
  const { effort, responsibility, testingStatus, claims, values } = step;
  return (
    <li id={step.id} className="scroll-mt-6 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="font-semibold">
          {number}. {step.title}
        </h3>
        <span className="text-sm text-muted">
          {step.stage === "public_launch" && "For public launch: "}
          {effort ? formatEffort(effort) : "Time unknown"}
        </span>
      </div>
      <AppliesTo guide={guide} products={step.products} />
      <p className="mt-2">{step.description}</p>
      {failure && (
        <div className="mt-2 text-sm">
          <EvidenceLabel label="unverified" />
          <p className="text-muted">{failure}</p>
        </div>
      )}

      {values.length > 0 && (
        <div className="mt-4 space-y-3">
          {values.map((v) => (
            <CopyValue key={v.label} {...v} />
          ))}
        </div>
      )}

      <dl className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6">
        <div>
          <dt className="text-sm font-medium">Developer must</dt>
          <dd className="text-muted">
            {responsibility.developer ?? "Nothing in this step."}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium">Agent can</dt>
          <dd className="text-muted">
            {responsibility.agent ?? "Nothing in this step."}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-sm text-muted">
        {testingStatus.status === "attempted"
          ? `Tried by us on ${formatDate(testingStatus.attemptedAt)}. ${testingStatus.result}`
          : "From documentation. We have not tried this step."}
      </p>

      {claims.length > 0 ? (
        <details className="mt-1 text-sm">
          <summary className="w-fit cursor-pointer py-1 text-muted hover:text-text">
            <span className="ml-1 underline underline-offset-4">
              {claims.length === 1
                ? "1 sourced fact behind this step"
                : `${claims.length} sourced facts behind this step`}
            </span>
          </summary>
          <ul className="mt-2 space-y-4">
            {claims.map((claim) => (
              <li key={claim.text}>
                <p>{claim.text}</p>
                <EvidenceLabel label={claim.evidence.label} />
                <Quotes support={claim.evidence.support} sources={sources} />
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="text-sm text-muted">No source covers this step.</p>
      )}
    </li>
  );
}
