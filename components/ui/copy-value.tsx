"use client";

import { useEffect, useState } from "react";
import { Button } from "./button";

const buttonText = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyValue({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState<keyof typeof buttonText>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div>
      <div className="mb-1 text-sm text-muted">{label}</div>
      <div className="flex items-start gap-2 rounded-md bg-surface pl-3">
        <code className="min-w-0 flex-1 py-2 font-mono text-[13px] leading-6 break-all">
          {value}
        </code>
        <Button variant="quiet" onClick={copy} aria-label={`Copy ${label}`}>
          {buttonText[state]}
        </Button>
        <span role="status" className="sr-only">
          {state !== "idle" && buttonText[state]}
        </span>
      </div>
    </div>
  );
}
