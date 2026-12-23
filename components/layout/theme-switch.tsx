"use client";

import { Button } from "@/components/ui/button";

/** CSS picks the visible label, so the button matches the theme before hydration. */
export function ThemeSwitch() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage is blocked. The theme still applies to this page view.
    }
  }

  return (
    <Button variant="quiet" onClick={toggle}>
      <span className="dark:hidden">Dark theme</span>
      <span className="hidden dark:inline">Light theme</span>
    </Button>
  );
}
