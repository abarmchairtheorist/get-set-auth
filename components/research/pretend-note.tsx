import type { ReactNode } from "react";

export function PretendNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      role="note"
      className="mb-5 rounded-lg border border-dashed border-warning-ink bg-warning-bg px-3.5 py-2.5 text-sm text-warning-ink"
    >
      <span className="font-semibold">{title}.</span> {children}
    </div>
  );
}

/** Shown when replies come from scripts/stand-in-api.ts, which only runs on this computer. */
export function StandInNote({ show }: { show: boolean }) {
  return show ? (
    <PretendNote title="Test with stand-in replies">
      The research steps are real code, but the pages and answers are made up. Do not use
      anything here as guidance.
    </PretendNote>
  ) : null;
}

export const MadeUpNote = () => (
  <PretendNote title="Made-up test">
    This guide was written from stand-in replies, not real pages. Do not use anything here as
    guidance.
  </PretendNote>
);
