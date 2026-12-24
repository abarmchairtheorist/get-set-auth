"use client";

import { Icon } from "@/components/ui/icon";
import { iconButton } from "./nav-links";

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
    <button type="button" onClick={toggle} className={iconButton}>
      <span className="dark:hidden">
        <Icon name="moon" />
        <span className="sr-only">Dark theme</span>
      </span>
      <span className="hidden dark:inline">
        <Icon name="sun" />
        <span className="sr-only">Light theme</span>
      </span>
    </button>
  );
}
