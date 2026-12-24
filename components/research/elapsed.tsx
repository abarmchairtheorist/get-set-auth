"use client";

import { useEffect, useState } from "react";
import { formatElapsed } from "@/lib/format";

/** Counts on from the server's figure, so a refresh or a slow clock cannot reset it. */
export function Elapsed({ seconds }: { seconds: number }) {
  const [shown, setShown] = useState(seconds);
  useEffect(() => {
    const began = performance.now();
    const timer = setInterval(() => {
      const now = seconds + Math.floor((performance.now() - began) / 1000);
      // Never backwards, even when an answer from the server was slow to arrive.
      setShown((before) => Math.max(before, now));
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);
  return <>{formatElapsed(shown)} so far.</>;
}
