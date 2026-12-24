import type { ReactNode } from "react";

const tones = {
  success: "bg-success-bg text-success-ink",
  warning: "bg-warning-bg text-warning-ink",
  info: "bg-info-bg text-info-ink",
  danger: "bg-danger-bg text-danger-ink",
  tested: "bg-tested-bg text-tested-ink",
  neutral: "bg-surface text-muted ring-1 ring-border ring-inset",
};

export type Tone = keyof typeof tones;

/** Small marks on a 24 by 24 grid, so meaning never depends on colour alone. */
const marks = {
  check: <path d="M5 12l5 5 9-10" />,
  arrow: <path d="M5 12h13M13 6l6 6-6 6" />,
  dash: <path d="M6 12h12" />,
  speech: <path d="M4 5h16v11h-8l-5 4v-4H4z" />,
  dashed: <circle cx="12" cy="12" r="8" strokeDasharray="4 4" />,
};

export type Mark = keyof typeof marks;

export function Badge({ tone, mark, children }: { tone: Tone; mark?: Mark; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-[7px] py-0.5 text-xs leading-4 font-medium whitespace-nowrap ${tones[tone]}`}
    >
      {mark && (
        <svg
          viewBox="0 0 24 24"
          width="11"
          height="11"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {marks[mark]}
        </svg>
      )}
      {children}
    </span>
  );
}
