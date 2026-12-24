import type { ReactNode } from "react";
import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { formatEffort } from "@/lib/format";
import type { Guide, GuideStep } from "@/types/guide";
import { AppliesTo } from "./applies-to";
import { EvidenceDetails } from "./evidence-details";
import { StepFold } from "./step-fold";
import { StepTest } from "./step-test";

type Props = {
  step: GuideStep;
  number: number;
  guide: Guide;
  /** Why the instructions failed their support check, if they did. */
  failure: string | null;
};

export function GuideStepItem({ step, number, guide, failure }: Props) {
  const { sources } = guide;
  const { effort, responsibility, claims, values } = step;
  return (
    <StepFold
      slug={guide.slug}
      id={step.id}
      number={number}
      title={step.title}
      time={`${step.stage === "public_launch" ? "For public launch: " : ""}${effort ? formatEffort(effort) : "Time unknown"}`}
    >
      <AppliesTo guide={guide} products={step.products} />
      <p className="mt-3">{step.description}</p>
      {failure && (
        <div className="mt-2 text-sm">
          <EvidenceLabel label="unverified" />
          <p className="mt-1 text-muted">{failure}</p>
        </div>
      )}

      {values.length > 0 && (
        <div className="mt-4 space-y-3">
          {values.map((v) => (
            <CopyValue key={v.label} {...v} />
          ))}
        </div>
      )}

      <dl className="mt-4 space-y-3">
        <Part term="Agent can">{responsibility.agent ?? "Nothing in this step."}</Part>
        <Part term="Developer must">{responsibility.developer ?? "Nothing in this step."}</Part>
        <Part term="Testing">
          <StepTest guide={guide} step={step} />
        </Part>
        <Part term="Evidence">
          {claims.length > 0 ? (
            <>
              <p className="text-sm text-muted">
                {claims.length === 1
                  ? "1 sourced fact behind this step"
                  : `${claims.length} sourced facts behind this step`}
              </p>
              <ul className="mt-2 space-y-4">
                {claims.map((claim) => (
                  <li key={claim.text}>
                    <p>{claim.text}</p>
                    <EvidenceDetails
                      evidence={claim.evidence}
                      sources={sources}
                      checked={claim.checkedByAbhinav}
                    />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-muted">No source covers this step.</p>
          )}
        </Part>
      </dl>
    </StepFold>
  );
}

function Part({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="sm:flex sm:gap-6">
      <dt className="text-sm leading-[26px] font-medium text-muted sm:w-[120px] sm:shrink-0">{term}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}
