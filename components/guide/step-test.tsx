import { Badge } from "@/components/ui/badge";
import { testContext } from "@/lib/format";
import type { Guide, GuideStep } from "@/types/guide";

const upperFirst = (text: string) => text[0].toUpperCase() + text.slice(1);

export function TestedTag({ step: { testingStatus: test } }: { step: GuideStep }) {
  if (test.status === "attempted") {
    return (
      <Badge tone="tested" mark="check">
        Tested by us
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" mark="dash">
      {test.status === "read_only" ? `${upperFirst(test.read)} read` : "Not tested"}
    </Badge>
  );
}

/** How many notes StepTest lists. */
export const noteCount = ({ testingStatus: t }: GuideStep) =>
  t.status === "documentation_only"
    ? 0
    : 1 + (t.findings?.length ?? 0) + (t.agent ? 1 : 0) + t.person.length;

/** What happened when we tried a step, who did it, and why a person was needed. */
export function StepTest({ guide, step }: { guide: Guide; step: GuideStep }) {
  const test = step.testingStatus;
  if (test.status === "documentation_only") {
    return (
      <p>
        {guide.setupTest
          ? "Not tried. This step comes from documentation."
          : "From documentation. We have not tried this step."}
      </p>
    );
  }
  return (
    <>
      <p className="font-medium">
        {test.status === "attempted" ? "Tested by us" : `${upperFirst(test.read)} read only`},{" "}
        {testContext(guide)}
      </p>
      <p>{test.result}</p>
      {test.findings && (
        <ul className="mt-1 list-disc space-y-1 pl-[18px]">
          {test.findings.map((finding) => (
            <li key={finding}>{finding}</li>
          ))}
        </ul>
      )}
      <p className="mt-2 font-medium">Who did it</p>
      <ul className="space-y-1">
        {test.agent && <li>Agent: {test.agent}</li>}
        {test.person.map((p) => (
          <li key={p.did}>
            Person: {p.did} About {p.minutes} min.
            <p className="text-muted">Why a person: {p.why}</p>
            {p.mistake && <p className="text-muted">{p.mistake}</p>}
          </li>
        ))}
        {test.person.length === 0 && <li className="text-muted">No person was needed.</li>}
      </ul>
    </>
  );
}
