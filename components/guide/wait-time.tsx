import { waitInDays } from "@/lib/format";
import type { ApprovalWait, Source } from "@/types/guide";
import { EvidenceDetails } from "./evidence-details";

/** Gives the provider's own times. A total is our arithmetic, and says so. */
export function WaitTime({ wait, sources }: { wait: ApprovalWait; sources: Source[] }) {
  switch (wait.status) {
    case "unknown":
      return "Unknown.";
    case "not_required":
      return "No wait for review.";
    case "not_published":
      return "Not published.";
    case "estimate":
      if (!wait.stages) {
        return [wait.evidence.note ?? waitInDays(wait), wait.covers].filter(Boolean).join(". ");
      }
      return (
        <div className="space-y-2">
          <ol className="space-y-2">
            {wait.stages.map((stage, i) => (
              <li key={stage.name}>
                {i + 1}. {stage.name}: <span className="font-medium">{stage.time}</span>
                {stage.covers && (
                  <div className="pl-4">
                    {stage.covers.text}
                    <EvidenceDetails evidence={stage.covers.evidence} sources={sources} />
                  </div>
                )}
              </li>
            ))}
          </ol>
          {wait.total && (
            <div>
              Our sum: <span className="font-medium">{wait.total.time.toLowerCase()}</span>.{" "}
              {wait.total.longer && (
                <>
                  {wait.total.longer.text}
                  <EvidenceDetails evidence={wait.total.longer.evidence} sources={sources} />
                </>
              )}
            </div>
          )}
        </div>
      );
  }
}
