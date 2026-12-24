import type { ReactNode } from "react";

export function PretendNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="note" className="border-2 border-dashed border-warning bg-surface px-4 py-3">
      <p className="font-semibold text-warning">{title}</p>
      <p className="text-sm">{children}</p>
    </div>
  );
}
