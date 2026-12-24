"use client";

import { Button } from "./button";
import { useCopy } from "./use-copy";

const buttonText = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyValue({ label, value }: { label: string; value: string }) {
  const { state, copy } = useCopy();

  return (
    <div>
      <div className="mb-1 text-sm text-muted">{label}</div>
      <div className="flex items-start gap-2 rounded-md bg-surface pl-3">
        <code className="min-w-0 flex-1 py-2 font-mono text-[13px] leading-6 break-all whitespace-pre-wrap">
          {value}
        </code>
        <Button
          variant="quiet"
          onClick={() => copy(value)}
          aria-label={`Copy ${label}`}
        >
          {buttonText[state]}
        </Button>
        <span role="status" className="sr-only">
          {state !== "idle" && buttonText[state]}
        </span>
      </div>
    </div>
  );
}
