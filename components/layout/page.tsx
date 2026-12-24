import type { ReactNode } from "react";

/** The column every page but a guide uses. `wide` is a guide's own width. */
export function Page({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <main
      id="content"
      className={`mx-auto w-full px-4 pt-7 pb-12 wrap-anywhere md:px-6 md:pt-11 md:pb-14 ${wide ? "max-w-[1040px]" : "max-w-[920px]"}`}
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
