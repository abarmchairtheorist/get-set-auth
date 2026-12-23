import type { ReactNode } from "react";
import type { EvidenceLabel as Label } from "@/types/guide";

/** Each label has its own mark, so meaning never depends on colour alone. */
const labels: Record<
  Label,
  { name: string; meaning: string; color: string; mark: ReactNode }
> = {
  official: {
    name: "Official",
    meaning: "Stated by the provider in its own documentation.",
    color: "text-success",
    mark: <path d="M2.5 6.5l2.5 2.5 4.5-6" />,
  },
  community: {
    name: "Community-reported",
    meaning: "Reported by developers. The provider has not confirmed it.",
    color: "text-text",
    mark: <path d="M2 2.5h8v5.5H6L3.5 10V8H2z" />,
  },
  inferred: {
    name: "Inferred",
    meaning: "Our conclusion from the available evidence.",
    color: "text-text",
    mark: <path d="M2 6h7M6.5 3L9.5 6l-3 3" />,
  },
  unverified: {
    name: "Unverified",
    meaning: "Found during research but not independently checked.",
    color: "text-warning",
    mark: <circle cx="6" cy="6" r="4" strokeDasharray="2 1.6" />,
  },
  unknown: {
    name: "Unknown",
    meaning: "No reliable information found.",
    color: "text-warning",
    mark: <path d="M2.5 6h7" />,
  },
};

export function EvidenceLabel({ label }: { label: Label }) {
  const { name, color, mark } = labels[label];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap ${color}`}
    >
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
    </span>
  );
}

export function EvidenceKey() {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {(Object.keys(labels) as Label[]).map((label) => (
        <div key={label} className="py-3 sm:flex sm:gap-6">
          <dt className="sm:w-[180px] sm:shrink-0">
            <EvidenceLabel label={label} />
          </dt>
          <dd className="text-sm leading-6 text-muted">
            {labels[label].meaning}
          </dd>
        </div>
      ))}
    </dl>
  );
}
