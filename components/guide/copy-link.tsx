"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useCopy } from "@/components/ui/use-copy";

const buttonText = {
  idle: "Copy link",
  copied: "Link copied",
  failed: "Copy failed",
};

/** Copies the address of the current page, without any section anchor. */
export function CopyLink() {
  const { state, copy } = useCopy();

  return (
    <Button
      variant="secondary"
      onClick={() => copy(window.location.origin + window.location.pathname)}
    >
      <Icon name={state === "copied" ? "check" : "link"} />
      <span aria-live="polite">{buttonText[state]}</span>
    </Button>
  );
}
