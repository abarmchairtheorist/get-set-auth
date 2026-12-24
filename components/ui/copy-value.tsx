"use client";

import { Button } from "./button";
import { Icon } from "./icon";
import { useCopy } from "./use-copy";

const buttonText = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyValue({ label, value }: { label: string; value: string }) {
  const { state, copy } = useCopy();

  return (
    <div>
      <div className="mb-1 text-sm text-muted">{label}</div>
      <div className="flex items-start gap-2 rounded-md border border-border bg-surface py-1 pr-1 pl-3">
        <code className="min-w-0 flex-1 py-2 font-mono text-sm break-all whitespace-pre-wrap">
          {value}
        </code>
        <Button
          variant="secondary"
          className="h-10 px-3"
          onClick={() => copy(value)}
          aria-label={`Copy ${label}`}
        >
          <Icon name={state === "copied" ? "check" : "copy"} />
          {buttonText[state]}
        </Button>
        <span role="status" className="sr-only">
          {state !== "idle" && buttonText[state]}
        </span>
      </div>
    </div>
  );
}
