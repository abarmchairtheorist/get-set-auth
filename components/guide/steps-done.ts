"use client";

import { useSyncExternalStore } from "react";

/** Which steps someone has marked completed. Kept only in their browser. */

const keyOf = (slug: string) => `steps-done:${slug}`;
const listeners = new Set<() => void>();
/** Used when the browser blocks storage, so the button still works on this page. */
const fallback = new Map<string, string>();

function read(slug: string): string {
  try {
    return localStorage.getItem(keyOf(slug)) ?? fallback.get(slug) ?? "";
  } catch {
    return fallback.get(slug) ?? "";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const parse = (saved: string) => saved.split(",").filter(Boolean);

export function useStepsDone(slug: string) {
  const done = parse(useSyncExternalStore(subscribe, () => read(slug), () => ""));

  function toggle(id: string) {
    const now = parse(read(slug));
    const next = (now.includes(id) ? now.filter((d) => d !== id) : [...now, id]).join(",");
    fallback.set(slug, next);
    try {
      localStorage.setItem(keyOf(slug), next);
    } catch {
      // Storage is blocked or full. The fallback keeps it for this visit.
    }
    for (const listener of listeners) listener();
  }

  return { done, toggle };
}
