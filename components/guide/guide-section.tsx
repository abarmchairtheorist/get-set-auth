import type { ReactNode } from "react";

export function GuideSection({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  /** A button at the end of the heading's line. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-[30px]">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 id={`${id}-title`} className="type-section">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
