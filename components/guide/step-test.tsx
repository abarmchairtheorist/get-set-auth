import { testContext } from "@/lib/format";
import type { Guide, GuideStep } from "@/types/guide";

/** What happened when we tried a step, who did it, and why a person was needed. */
export function StepTest({ guide, step }: { guide: Guide; step: GuideStep }) {
  const test = step.testingStatus;
  if (test.status === "documentation_only") {
    return (
      <p className="mt-4 text-sm text-muted">
        {guide.setupTest
          ? "Not tried. This step comes from documentation."
          : "From documentation. We have not tried this step."}
      </p>
    );
  }
  return (
    <div className="mt-4 rounded-md border border-border bg-surface px-4 py-3 text-sm">
      <p className="font-medium">
        {test.status === "attempted"
          ? "Tested by us"
          : `${test.read[0].toUpperCase()}${test.read.slice(1)} read only`}
        , {testContext(guide)}
      </p>
      <p className="mt-1">{test.result}</p>
      {test.findings && (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {test.findings.map((finding) => (
            <li key={finding}>{finding}</li>
          ))}
        </ul>
      )}
      <p className="mt-3 font-medium">Who did it</p>
      <ul className="mt-1 space-y-2">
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
    </div>
  );
}

/** Our own result beside an answer, kept apart from what the provider says. */
export function TestedNote({ guide, text }: { guide: Guide; text?: string }) {
  if (!text) return null;
  return (
    <p className="mt-1 text-sm">
      <span className="font-medium">Tested by us, {testContext(guide)}:</span> {text}
    </p>
  );
}
