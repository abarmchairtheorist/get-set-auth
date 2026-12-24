"use client";

import { Button } from "./button";
import { useCopy } from "./use-copy";

const buttonText = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyValue({ label, value }: { label: string; value: string }) {
  const { state, copy } = useCopy();

  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-[3px] flex items-center gap-2 rounded-md border border-border bg-surface py-[5px] pr-1.5 pl-3">
        <code className="min-w-0 flex-1 font-mono text-sm break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
          {value}
        </code>
        <Button variant="small" onClick={() => copy(value)} aria-label={`Copy ${label}`}>
          {buttonText[state]}
        </Button>
        <span role="status" className="sr-only">
          {state !== "idle" && buttonText[state]}
        </span>
      </div>
    </div>
  );
}
