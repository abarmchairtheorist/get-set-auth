import type { ReactNode } from "react";
import { GuideContents, type Section } from "./guide-contents";

/** Section navigation beside a readable column. */
export function GuideLayout({
  sections,
  progress,
  children,
}: {
  sections: Section[];
  progress: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lg:flex">
      <GuideContents sections={sections} progress={progress} />
      <div className="min-w-0 flex-1 px-4 py-8 md:px-6 md:py-10">
        <main id="content" className="mx-auto w-full max-w-[820px] wrap-anywhere">
          {children}
        </main>
      </div>
    </div>
  );
}
