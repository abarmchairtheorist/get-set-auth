"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Asks the server for the latest state while a run is going. */
export function Refresh({ everyMs }: { everyMs: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(timer);
  }, [router, everyMs]);
  return null;
}
