import type { ReactNode } from "react";
import type { EvidenceLabel as Label } from "@/types/guide";
import { Badge, type Tone } from "./badge";

/** Each label has its own mark, so meaning never depends on colour alone. */
const labels: Record<
  Label,
  { name: string; meaning: string; tone: Tone; mark: ReactNode }
> = {
  official: {
    name: "Official",
    meaning: "Stated by the provider in its own documentation.",
    tone: "success",
    mark: <path d="M2.5 6.5l2.5 2.5 4.5-6" />,
  },
  community: {
    name: "Community-reported",
    meaning: "Reported by developers. The provider has not confirmed it.",
    tone: "warning",
    mark: <path d="M2 2.5h8v5.5H6L3.5 10V8H2z" />,
  },
  inferred: {
    name: "Inferred",
    meaning: "Our conclusion from the available evidence.",
    tone: "info",
    mark: <path d="M2 6h7M6.5 3L9.5 6l-3 3" />,
  },
  unverified: {
    name: "Unverified",
    meaning: "Found during research but not independently checked.",
    tone: "danger",
    mark: <circle cx="6" cy="6" r="4" strokeDasharray="2 1.6" />,
  },
  unknown: {
    name: "Unknown",
    meaning: "No reliable information found.",
    tone: "neutral",
    mark: <path d="M2.5 6h7" />,
  },
};

export function EvidenceLabel({ label }: { label: Label }) {
  const { name, tone, mark } = labels[label];
  return (
    <Badge tone={tone}>
      <svg
        viewBox="0 0 12 12"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {mark}
      </svg>
      {name}
    </Badge>
  );
}

export function EvidenceKey() {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {(Object.keys(labels) as Label[]).map((label) => (
        <div key={label} className="py-3 sm:flex sm:gap-6">
          <dt className="sm:w-[200px] sm:shrink-0">
            <EvidenceLabel label={label} />
          </dt>
          <dd className="mt-1 sm:mt-0">
            {labels[label].meaning}
          </dd>
        </div>
      ))}
    </dl>
  );
}
