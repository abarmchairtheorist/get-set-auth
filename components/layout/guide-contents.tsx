"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

export type Section = { id: string; title: string };

/** How far down the window a section's heading must be to count as the current one. */
const LINE_PX = 120;

function useCurrentSection(sections: Section[]): string {
  const [current, setCurrent] = useState(sections[0].id);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const passed = sections.filter(
        ({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= LINE_PX,
      );
      // The last sections can be too short to reach the line.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent((atEnd ? sections.at(-1) : passed.at(-1))?.id ?? sections[0].id);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);
  return current;
}

/** A list beside the guide on wide screens, and a menu above it on narrow ones. */
export function GuideContents({ sections, progress }: { sections: Section[]; progress: ReactNode }) {
  const current = useCurrentSection(sections);
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (menu.current) menu.current.open = false;
  };
  const links = (className: string) =>
    sections.map(({ id, title }) => (
      <li key={id}>
        <a
          href={`#${id}`}
          onClick={close}
          aria-current={id === current ? "true" : undefined}
          className={`block border-l-2 pl-3 text-sm transition-colors ${className} ${id === current ? "border-accent font-medium text-accent" : "border-transparent text-muted hover:text-text"}`}
        >
          {title}
        </a>
      </li>
    ));

  return (
    <>
      <aside className="hidden w-[240px] shrink-0 border-r border-border lg:block">
        <div className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto px-4 py-6">
          <nav aria-label="Guide sections">
            <p className="mb-2 text-sm font-medium text-muted">Contents</p>
            <ul className="space-y-1">{links("py-1")}</ul>
          </nav>
          <div className="mt-6 border-t border-border pt-4 text-sm">
            <p className="font-medium text-muted">Setup progress</p>
            <p>{progress}</p>
          </div>
        </div>
      </aside>
      <details
        ref={menu}
        className="group sticky top-0 z-20 border-b border-border bg-raised lg:hidden"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !menu.current?.open) return;
          close();
          menu.current.querySelector("summary")?.focus();
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
        }}
      >
        <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium -outline-offset-2 md:px-6 [&::-webkit-details-marker]:hidden">
          Jump to section
          <span className="min-w-0 flex-1 truncate font-normal text-muted">
            {sections.find(({ id }) => id === current)?.title}
          </span>
          <Icon name="down" className="transition-transform group-open:rotate-180" />
        </summary>
        <nav
          aria-label="Guide sections"
          className="absolute inset-x-0 max-h-[70dvh] overflow-y-auto border-y border-border bg-raised px-4 py-2 md:px-6"
        >
          <ul>{links("py-2.5")}</ul>
        </nav>
      </details>
    </>
  );
}
