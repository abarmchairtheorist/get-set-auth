"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

/**
 * Remembers a choice in this browser. Until then the theme follows the device, which
 * the script in app/layout.tsx handles. CSS picks the visible icon, so the button
 * matches the theme before hydration.
 */
export function ThemeSwitch() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    root.dataset.chosen = "yes";
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage is blocked. The theme still applies to this page view.
    }
  }

  return (
    <Button variant="small" onClick={toggle} className="max-sm:px-[5px]!">
      <Icon name="moon" className="sm:hidden dark:hidden" />
      <Icon name="sun" className="hidden dark:max-sm:block" />
      <span className="max-sm:sr-only">
        Theme<span className="sr-only">: switch to </span>
        <span className="sr-only dark:hidden">dark</span>
        <span className="hidden dark:inline dark:sr-only">light</span>
      </span>
    </Button>
  );
}
