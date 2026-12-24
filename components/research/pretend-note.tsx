import type { ReactNode } from "react";

export function PretendNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="note" className="rounded-md border-2 border-dashed border-warning bg-surface px-4 py-3">
      <p className="font-semibold text-warning">{title}</p>
      <p className="text-sm">{children}</p>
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
