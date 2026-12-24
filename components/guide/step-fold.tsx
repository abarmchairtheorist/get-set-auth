"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useStepsDone } from "./steps-done";

/** A setup step that folds down to its title once someone marks it completed. */
export function StepFold({
  slug,
  id,
  number,
  title,
  time,
  children,
}: {
  slug: string;
  id: string;
  number: number;
  title: string;
  time: string;
  children: ReactNode;
}) {
  const { done, toggle } = useStepsDone(slug);
  const folded = done.includes(id);
  return (
    <li id={id} className="scroll-mt-16 py-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="type-title">
            <span className="mr-2 font-mono text-sm font-normal text-muted">{number}.</span>
            {title}
          </h3>
          <p className="text-sm text-muted">{time}</p>
        </div>
        <div className="flex items-center gap-2">
          {folded && (
            <Badge tone="success">
              <Icon name="ready" size={14} />
              Completed
            </Badge>
          )}
          <Button
            variant="secondary"
            className="h-10 px-3"
            onClick={() => toggle(id)}
            aria-label={`${folded ? "Undo" : "Mark completed"}: ${title}`}
          >
            {!folded && <Icon name="circle" />}
            {folded ? "Undo" : "Mark completed"}
          </Button>
        </div>
      </div>
      <div hidden={folded}>{children}</div>
    </li>
  );
}

export function StepCount({ slug, ids }: { slug: string; ids: string[] }) {
  const { done } = useStepsDone(slug);
  return `${ids.filter((id) => done.includes(id)).length} of ${ids.length} steps completed`;
}
