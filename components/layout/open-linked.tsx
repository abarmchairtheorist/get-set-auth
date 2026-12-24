"use client";

import { useEffect } from "react";

/** Opens whatever hides the part of the page that an address or link points to. */
export function OpenLinked() {
  useEffect(() => {
    function open(hash: string) {
      const target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;
      for (let e: Element | null = target; e; e = e.parentElement) {
        if (e instanceof HTMLDetailsElement) e.open = true;
      }
      target.scrollIntoView();
    }
    const onHash = () => open(location.hash);
    // A second click on the same link changes no address, so it needs its own handling.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href^='#']");
      if (link && link.hash === location.hash) open(link.hash);
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
