"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";

type Theme = "light" | "dark";

const modes: { theme: Theme; icon: "sun" | "moon"; name: string; active: string }[] = [
  { theme: "light", icon: "sun", name: "Light mode", active: "bg-accent text-on-accent dark:bg-transparent dark:text-muted" },
  { theme: "dark", icon: "moon", name: "Dark mode", active: "text-muted dark:bg-accent dark:text-on-accent" },
];

function onThemeChange(changed: () => void) {
  const watcher = new MutationObserver(changed);
  watcher.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}
const shownTheme = () => document.documentElement.dataset.theme;

function choose(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.chosen = "yes";
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage is blocked. The theme still applies to this page view.
  }
}

/**
 * Remembers a choice in this browser. Until then the theme is light, whatever the device
 * uses. The script in app/layout.tsx applies a saved choice. CSS highlights the active
 * half, so it is right before hydration.
 */
export function ThemeSwitch() {
  const shown = useSyncExternalStore(onThemeChange, shownTheme, () => undefined);
  return (
    <div role="group" aria-label="Theme" className="flex rounded-md border border-control p-0.5">
      {modes.map(({ theme, icon, name, active }) => (
        <button
          key={theme}
          type="button"
          aria-label={name}
          title={name}
          aria-pressed={shown ? shown === theme : undefined}
          onClick={() => choose(theme)}
          className={`cursor-pointer rounded-sm px-2 py-[3px] ${active}`}
        >
          <Icon name={icon} />
        </button>
      ))}
    </div>
  );
}
