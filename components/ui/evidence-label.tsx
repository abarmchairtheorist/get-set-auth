import type { EvidenceLabel as Label } from "@/types/guide";
import { Badge, type Mark, type Tone } from "./badge";
import { KeyList } from "./box";

const labels: Record<Label, { name: string; meaning: string; tone: Tone; mark: Mark }> = {
  official: {
    name: "Official",
    meaning: "Stated by the provider in its own documentation.",
    tone: "success",
    mark: "check",
  },
  community: {
    name: "Community-reported",
    meaning: "Reported by developers. The provider has not confirmed it.",
    tone: "warning",
    mark: "speech",
  },
  inferred: {
    name: "Inferred",
    meaning: "Our conclusion from the available evidence.",
    tone: "info",
    mark: "arrow",
  },
  unverified: {
    name: "Unverified",
    meaning: "Found during research but not independently checked.",
    tone: "danger",
    mark: "dashed",
  },
  unknown: {
    name: "Unknown",
    meaning: "No reliable information found.",
    tone: "neutral",
    mark: "dash",
  },
};

export function EvidenceLabel({ label }: { label: Label }) {
  const { name, tone, mark } = labels[label];
  return (
    <Badge tone={tone} mark={mark}>
      {name}
    </Badge>
  );
}

export const EvidenceKey = () => (
  <KeyList
    rows={(Object.keys(labels) as Label[]).map((label) => ({
      id: label,
      term: <EvidenceLabel label={label} />,
      text: labels[label].meaning,
    }))}
  />
);
