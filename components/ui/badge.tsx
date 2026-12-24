import type { ReactNode } from "react";

const tones = {
  success: "bg-success-bg text-success-ink",
  warning: "bg-warning-bg text-warning-ink",
  info: "bg-info-bg text-info-ink",
  danger: "bg-danger-bg text-danger-ink",
  neutral: "bg-sunken text-muted ring-1 ring-border ring-inset",
};

export type Tone = keyof typeof tones;

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-sm font-medium whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
