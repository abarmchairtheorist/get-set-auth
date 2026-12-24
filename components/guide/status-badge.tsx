import { Badge, type Tone } from "@/components/ui/badge";
import type { GuideStatus } from "@/lib/status";

export type StatusName = GuideStatus["label"];

export const statuses: Record<StatusName, { name: string; tone: Tone; meaning: string }> = {
  ready: {
    name: "Guide ready",
    tone: "success",
    meaning:
      "How to get access, what you need first and whether approval is needed all have sources. It doesn’t mean we tested the setup. This covers apps that other people will connect to, not apps only you use.",
  },
  partial: {
    name: "Partial",
    tone: "warning",
    meaning:
      "Something you need first or an essential setup step is missing, or we don’t know whether approval is needed.",
  },
  not_enough_evidence: {
    name: "Not enough evidence",
    tone: "danger",
    meaning: "No official source confirms how to get OAuth access.",
  },
};

export const StatusBadge = ({ label }: { label: StatusName }) => (
  <Badge tone={statuses[label].tone}>{statuses[label].name}</Badge>
);
