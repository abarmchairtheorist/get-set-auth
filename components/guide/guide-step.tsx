import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Fold } from "@/components/ui/fold";
import { stepRange, stepTime, WORK } from "@/lib/effort";
import type { Guide, GuideStep } from "@/types/guide";
import { AppliesTo } from "./applies-to";
import { Claims, EvidenceDetails } from "./evidence-details";
import { EstimateNote } from "./estimate-note";
import { StepFold } from "./step-fold";
import { noteCount, StepTest, TestedTag } from "./step-test";

type Props = {
  step: GuideStep;
  number: number;
  guide: Guide;
  /** Why the instructions failed their support check, if they did. */
  failure: string | null;
};

export function GuideStepItem({ step, number, guide, failure }: Props) {
  const { effort, responsibility, claims, values } = step;
  return (
    <StepFold
      slug={guide.slug}
      id={step.id}
      number={number}
      title={step.title}
      time={stepTime(effort)}
      tags={
        <>
          {failure && <EvidenceLabel label="unverified" />}
          {/* A guide with no test at all says so once, at the top. */}
          {guide.setupTest && <TestedTag step={step} />}
        </>
      }
    >
      {/* First in the open step, right under its time. */}
      <StepEffort effort={effort} />
      {step.stage === "public_launch" && <p className="text-sm text-muted">For public launch</p>}
      <AppliesTo guide={guide} products={step.products} />
      {step.conflict && (
        <div role="note" className="mt-1 mb-2 rounded-md bg-warning-bg px-3 py-2 text-sm text-warning-ink">
          <p>{step.conflict.text}</p>
          <EvidenceDetails evidence={step.conflict.evidence} sources={guide.sources} />
        </div>
      )}
      <p>{step.description}</p>
      {failure && <p className="mt-1 text-sm text-muted">{failure}</p>}
      {step.waiting && (
        <div className="mt-1.5 text-sm">
          <p>
            <span className="font-medium">Waiting, not setup work:</span> {step.waiting.text}
          </p>
          <EvidenceDetails evidence={step.waiting.evidence} sources={guide.sources} />
        </div>
      )}
      {values.map((v) => (
        <div key={v.label} className="mt-2.5">
          <CopyValue {...v} />
        </div>
      ))}
      <dl className="mt-3 mb-2 grid gap-x-5 gap-y-3 text-sm/[19px] sm:grid-cols-2">
        {[
          ["Your AI assistant can", responsibility.agent],
          ["You must", responsibility.developer],
        ].map(
          // A side with nothing specific to say is left out.
          ([term, text]) =>
            text && (
              <div key={term}>
                <dt className="font-medium text-accent">{term}</dt>
                <dd>{text}</dd>
              </div>
            ),
        )}
      </dl>
      {step.testingStatus.status !== "documentation_only" && (
        <Fold inner title="Test notes" count={noteCount(step)}>
          <StepTest guide={guide} test={step.testingStatus} />
        </Fold>
      )}
      {claims.length > 0 ? (
        <Fold inner title="Sources for this step" count={claims.length}>
          <Claims claims={claims} sources={guide.sources} />
        </Fold>
      ) : (
        <p className="text-sm text-muted">No source covers this step.</p>
      )}
    </StepFold>
  );
}

/** What the time on the step's row rests on. */
function StepEffort({ effort }: { effort: GuideStep["effort"] }) {
  if (!effort) return null;
  const { types, reason, needs, dependsOn } = effort;
  const timed = stepRange(effort) !== null;
  return (
    <div className="mb-1.5 text-sm text-muted">
      <p>
        {timed && (
          <>
            <EstimateNote />.{" "}
          </>
        )}
        {needs && `Assumes: ${needs}`}
      </p>
      {dependsOn && (
        <p>
          {timed ? "Also depends on" : "Depends on"}: {dependsOn}.
        </p>
      )}
      <p>
        {types.length > 0 && `Type of work: ${types.map((type) => WORK[type].name.toLowerCase()).join(", ")}. `}
        {reason}
      </p>
    </div>
  );
}
