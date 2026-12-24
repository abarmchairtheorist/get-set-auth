import type { ReactNode } from "react";
import { GuideContents, type Section } from "./guide-contents";
import { OpenLinked } from "./open-linked";

/** Section links beside the guide. */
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
    <div className="mx-auto max-w-[1040px] gap-12 px-4 pt-7 pb-12 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:px-6 md:pb-16">
      <GuideContents sections={sections} progress={progress} />
      <main id="content" className="min-w-0 wrap-anywhere">
        {children}
        <OpenLinked />
      </main>
    </div>
  );
}
