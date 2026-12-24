import type { ReactNode } from "react";

/** The column every page but a guide uses. */
export function Page({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <main
      id="content"
      className={`mx-auto w-full px-4 py-8 wrap-anywhere md:px-6 md:py-10 ${wide ? "max-w-[920px]" : "max-w-[788px]"}`}
    >
      {children}
    </main>
  );
}
