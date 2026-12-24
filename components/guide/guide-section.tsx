import type { ReactNode } from "react";

export function GuideSection({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-12 scroll-mt-6">
      <h2 id={`${id}-title`} className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="py-3 sm:flex sm:items-baseline sm:gap-6">
      <dt className="text-sm font-medium sm:w-[140px] sm:shrink-0">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
