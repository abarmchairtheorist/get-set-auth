"use client";

import { Button } from "@/components/ui/button";
import { useCopy } from "@/components/ui/use-copy";

const buttonText = {
  idle: "Copy link",
  copied: "Link copied",
  failed: "Copy failed",
};

/** Copies the address of the current guide, without any section anchor. */
export function CopyLink() {
  const { state, copy } = useCopy();

  return (
    <Button
      variant="secondary"
      onClick={() => copy(window.location.origin + window.location.pathname)}
    >
      <span aria-live="polite">{buttonText[state]}</span>
    </Button>
  );
}
