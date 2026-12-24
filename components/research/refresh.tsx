"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Asks the server for the latest state while a run is going. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 1500);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
