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
    <section id={id} aria-labelledby={`${id}-title`} className="mt-10 scroll-mt-12 border-t border-border pt-8 lg:scroll-mt-14">
      <h2 id={`${id}-title`} className="type-headline">
        {title}
      </h2>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="py-3 sm:flex sm:items-baseline sm:gap-6">
      <dt className="text-sm font-medium text-muted sm:w-[180px] sm:shrink-0">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
