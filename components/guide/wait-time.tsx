import type { ApprovalWait } from "@/types/guide";

/** Gives the provider's own times. A total in days would be our arithmetic. */
export function WaitTime({ wait }: { wait: ApprovalWait }) {
  switch (wait.status) {
    case "unknown":
      return "Unknown";
    case "not_required":
      return "No wait for review.";
    case "not_published":
      return "Unknown. No published time was found.";
    case "estimate":
      if (!wait.stages) {
        return (
          wait.evidence.note ??
          `${wait.minDays === null ? "Up to" : `${wait.minDays} to`} ${wait.maxDays} days`
        );
      }
      return (
        <ol>
          {wait.stages.map((stage, i) => (
            <li key={stage.name}>
              {i + 1}. {stage.name}: <span className="font-medium">{stage.time}</span>
            </li>
          ))}
        </ol>
      );
  }
}
