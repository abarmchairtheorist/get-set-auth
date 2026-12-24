"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { isStepDone, useStepsDone } from "./steps-done";

type Props = {
  slug: string;
  id: string;
  number: number;
  title: string;
  time: string;
  /** Labels at the end of the row. */
  tags: ReactNode;
  children: ReactNode;
};

/** One setup step. Only the first starts open, and marking a step completed closes it. */
export function StepFold({ slug, id, number, title, time, tags, children }: Props) {
  const { done, toggle } = useStepsDone(slug);
  const completed = done.includes(id);
  const row = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (row.current && isStepDone(slug, id)) row.current.open = false;
  }, [slug, id]);

  function mark() {
    toggle(id);
    if (completed || !row.current) return;
    row.current.open = false;
    // The button is hidden now, so keep the keyboard on this step.
    row.current.querySelector("summary")?.focus();
  }

  return (
    <li>
      <details ref={row} id={id} open={number === 1} data-step="">
        <summary className="arrow flex flex-wrap items-center gap-x-2.5 px-3.5 py-2.5 hover:bg-surface md:flex-nowrap">
          <span className="shrink-0 font-mono text-sm text-muted">{completed ? "✓" : number}</span>
          <span
            className={`min-w-0 flex-[1_1_70%] font-medium md:flex-1 ${completed ? "text-muted line-through" : ""}`}
          >
            {title}
          </span>
          {completed && <span className="sr-only">Completed.</span>}
          <span className="flex flex-wrap items-center gap-2.5 max-md:mt-1.5 max-md:basis-full max-md:pl-8">
            <span className="text-sm whitespace-nowrap text-muted">{time}</span>
            {tags}
          </span>
        </summary>
        <div className="max-w-[720px] px-3.5 pt-0.5 pb-3.5 md:pl-[52px]">
          {children}
          <Button
            variant="secondary"
            className="mt-2 border-accent! px-3! py-1! text-accent"
            onClick={mark}
            aria-label={`${completed ? "Undo" : "Mark completed"}: ${title}`}
          >
            {completed ? "Undo" : "Mark completed"}
          </Button>
        </div>
      </details>
    </li>
  );
}

/** Opens or closes every step. */
export function ExpandSteps() {
  const [open, setOpen] = useState(false);
  function all() {
    for (const row of document.querySelectorAll<HTMLDetailsElement>("[data-step]")) row.open = !open;
    setOpen(!open);
  }
  return (
    <Button variant="small" onClick={all}>
      {open ? "Collapse all" : "Expand all"}
    </Button>
  );
}

/** How many steps are done, in words and as a bar. */
export function StepProgress({ slug, ids }: { slug: string; ids: string[] }) {
  const { done } = useStepsDone(slug);
  const count = ids.filter((id) => done.includes(id)).length;
  return (
    <div className="text-xs text-muted">
      <p role="status">
        {count} of {ids.length} steps completed
      </p>
      <div aria-hidden="true" className="mt-1.5 h-1 overflow-hidden rounded-xs bg-border">
        <div
          className="h-full bg-linear-to-r from-glow-1 to-glow-2"
          style={{ width: `${(count / ids.length) * 100}%` }}
        />
      </div>
    </div>
  );
}
