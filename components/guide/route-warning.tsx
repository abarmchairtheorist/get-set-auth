import type { Guide, Source } from "@/types/guide";
import { EvidenceDetails } from "./evidence-details";

type Props = {
  warning: NonNullable<Guide["verification"][number]["warning"]>;
  sources: Source[];
};

export function RouteWarning({ warning, sources }: Props) {
  return (
    <div role="note" className="mt-3 border-l-4 border-warning bg-surface px-4 py-3">
      <p>
        <span className="font-semibold text-warning">Warning: </span>
        <span className="font-medium">{warning.text}</span>
      </p>
      <EvidenceDetails evidence={warning.evidence} sources={sources} />
    </div>
  );
}
