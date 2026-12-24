import type { ReactNode } from "react";

/** A row that opens. `inner` is the lighter version inside another one. */
export function Fold({
  id,
  title,
  count,
  inner = false,
  children,
}: {
  id?: string;
  title: ReactNode;
  count?: number;
  inner?: boolean;
  children: ReactNode;
}) {
  return (
    <details id={id}>
      <summary
        className={`arrow flex items-center gap-2.5 ${inner ? "py-1.5 text-sm" : "px-3.5 py-2.5 hover:bg-surface"}`}
      >
        <span className="min-w-0 flex-1 font-medium">{title}</span>
        {count !== undefined && <span className="text-xs text-muted">{count}</span>}
      </summary>
      <div className={`text-sm ${inner ? "pb-2 pl-4" : "pr-3.5 pb-3 pl-[30px]"}`}>{children}</div>
    </details>
  );
}
