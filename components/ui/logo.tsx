/** The same drawing as app/icon.svg. app/apple-icon.png has square corners, because phones round them. */
export const Logo = () => (
  <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true" className="shrink-0">
    <defs>
      <linearGradient id="logo-fill" x2="1" y2="1">
        <stop stopColor="#1D4ED8" />
        <stop offset="1" stopColor="#7C4DFF" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="7" fill="url(#logo-fill)" />
    <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="16" r="4.5" />
      <path d="M15.5 16H26v4.5M21 16v3.5" />
    </g>
  </svg>
);
