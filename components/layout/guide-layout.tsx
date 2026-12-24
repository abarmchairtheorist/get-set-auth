import type { ReactNode } from "react";

type Section = { id: string; title: string };

/** Section navigation beside a readable column. The navigation hides below 1024px. */
export function GuideLayout({
  sections,
  children,
}: {
  sections: Section[];
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-[1200px] gap-12 px-4 py-8 md:px-8">
      <nav
        aria-label="Guide sections"
        className="sticky top-8 hidden w-[220px] shrink-0 self-start lg:block"
      >
        <ul>
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="block py-1 text-sm text-muted hover:text-text"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <main className="w-full min-w-0 max-w-[720px] wrap-anywhere">{children}</main>
    </div>
  );
}
