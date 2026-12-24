import type { ReactNode } from "react";

/** Our own icons, drawn on a 16 by 16 grid. The words beside them carry the meaning. */
const icons = {
  key: (
    <>
      <circle cx="4.5" cy="8" r="2.5" />
      <path d="M7 8h7v2.5M11 8v2" />
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </>
  ),
  moon: <path d="M13.5 9.5A6 6 0 0 1 6.5 2.5a6 6 0 1 0 7 7z" />,
  sun: (
    <>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1" />
    </>
  ),
  right: <path d="M3 8h10M9 4l4 4-4 4" />,
  left: <path d="M13 8H3M7 4L3 8l4 4" />,
  down: <path d="M4 6l4 4 4-4" />,
  check: <path d="M3 8.5l3.5 3.5L13 4.5" />,
  copy: (
    <>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1" />
      <path d="M3.5 10.5h-1v-8h8v1" />
    </>
  ),
  link: <path d="M6.5 5H5a3 3 0 0 0 0 6h1.5M9.5 5H11a3 3 0 0 1 0 6H9.5M5.5 8h5" />,
  flag: <path d="M3.5 14.5v-12h8l-1.5 3 1.5 3h-8" />,
  circle: <circle cx="8" cy="8" r="5.5" />,
  half: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
    </>
  ),
  ready: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M5.5 8.2l1.8 1.8 3.2-3.8" />
    </>
  ),
  question: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M6.5 6.5a1.5 1.5 0 1 1 1.5 1.8v.7M8 11v.01" />
    </>
  ),
  warning: <path d="M8 2.5L14.5 13.5h-13zM8 6.5v3.5M8 11.8v.01" />,
  working: <path d="M8 2.5A5.5 5.5 0 1 1 2.5 8" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 16, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {icons[name]}
    </svg>
  );
}
