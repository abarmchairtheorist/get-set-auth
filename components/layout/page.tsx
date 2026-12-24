import type { ReactNode } from "react";

/** The column every page but a guide uses. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <main
      id="content"
      className="mx-auto w-full max-w-[920px] px-4 pt-7 pb-12 wrap-anywhere md:px-6 md:pt-11 md:pb-16"
    >
      {children}
    </main>
  );
}

export function SectionHead({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <div className="mt-8 mb-2.5 flex items-center justify-between gap-4">
      <h2 className="type-section">{title}</h2>
      {note !== undefined && <p className="text-sm text-muted">{note}</p>}
    </div>
  );
}
