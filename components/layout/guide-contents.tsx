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
      const top = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
      const passed = sections.filter(({ id }) => top(id) <= LINE_PX).at(-1);
      // The last sections can be too short to reach the line, so go by the link that was followed.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const followed = sections.find(
        ({ id }) => `#${id}` === location.hash && top(id) > LINE_PX && top(id) < window.innerHeight,
      );
      setCurrent((atEnd ? (followed ?? sections.at(-1)) : passed)?.id ?? sections[0].id);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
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
      <a
        key={id}
        href={`#${id}`}
        onClick={close}
        aria-current={id === current ? "true" : undefined}
        className={`-ml-px block border-l-2 px-3.5 text-sm/[21px] ${className} ${id === current ? "border-accent font-medium text-accent" : "border-transparent text-muted hover:text-accent"}`}
      >
        {title}
      </a>
    ));

  return (
    <aside className="mb-[18px] md:sticky md:top-[84px] md:mb-0 md:self-start">
      <nav aria-label="Guide sections" className="hidden border-l border-border md:block">
        {links("py-[5px]")}
      </nav>
      <div className="md:mt-5">{progress}</div>
      <details
        ref={menu}
        className="relative mt-[18px] flex items-center text-sm md:hidden"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !menu.current?.open) return;
          close();
          menu.current.querySelector("summary")?.focus();
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
        }}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-muted [&::-webkit-details-marker]:hidden">
          Jump to section
          <span className="flex w-[152px] items-center justify-between gap-2 rounded-md border border-control bg-raised px-2 py-1.5 text-text">
            <span className="truncate">{sections.find(({ id }) => id === current)?.title}</span>
            <Icon name="down" />
          </span>
        </summary>
        <nav
          aria-label="Guide sections"
          className="absolute right-0 z-20 mt-1 rounded-md border border-control bg-raised py-1.5 pl-2"
        >
          {links("py-2")}
        </nav>
      </details>
    </aside>
  );
}
