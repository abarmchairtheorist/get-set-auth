import { Badge } from "@/components/ui/badge";
import { testContext } from "@/lib/format";
import type { Guide, GuideStep } from "@/types/guide";

type Test = Exclude<GuideStep["testingStatus"], { status: "documentation_only" }>;

const upperFirst = (text: string) => text[0].toUpperCase() + text.slice(1);

export function TestedTag({ step: { testingStatus: test } }: { step: GuideStep }) {
  if (test.status === "attempted") {
    return (
      <Badge tone="tested" mark="check">
        {test.part ? "Partly tested by us" : "Tested by us"}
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
export function StepTest({ guide, test }: { guide: Guide; test: Test }) {
  return (
    <>
      <p className="font-medium">
        {test.status === "attempted" ? `Tested by us${test.part ? ` (${test.part} only)` : ""}` : `${upperFirst(test.read)} read only`},{" "}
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
      {(test.agent || test.person.length > 0) && <WhoDidIt test={test} />}
    </>
  );
}

function WhoDidIt({ test }: { test: Test }) {
  return (
    <>
      <p className="mt-2 font-medium">Who did it</p>
      <ul className="space-y-1">
        {test.agent && <li>AI assistant: {test.agent}</li>}
        {test.person.map((p) => (
          <li key={p.did}>
            Person: {p.did}{p.minutes && <> About {p.minutes}&nbsp;min.</>}
            <p className="text-muted">Why a person: {p.why}</p>
            {p.mistake && <p className="text-muted">{p.mistake}</p>}
          </li>
        ))}
        {test.person.length === 0 && <li className="text-muted">No person was needed.</li>}
      </ul>
    </>
  );
}
