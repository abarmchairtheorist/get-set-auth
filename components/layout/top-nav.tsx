import Link from "next/link";
import { Suspense } from "react";
import { HeaderSearch, NavItems, NavLinks } from "./nav-links";
import { ThemeSwitch } from "./theme-switch";

export function TopNav() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-raised px-3.5 md:gap-6 md:px-6">
      <Link
        href="/"
        className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-[-0.01em] whitespace-nowrap md:text-[16px]"
      >
        <span
          aria-hidden="true"
          className="size-[22px] rounded-[5px] bg-linear-135 from-glow-1 to-glow-2"
        />
        Get Set Auth
      </Link>
      <nav aria-label="Main" className="flex flex-1 gap-3 md:gap-[18px]">
        {/* A run's address is not known until someone opens it, so these wait for it. */}
        <Suspense fallback={<NavItems path="" />}>
          <NavLinks />
        </Suspense>
      </nav>
      <div className="flex items-center gap-2">
        <Suspense>
          <HeaderSearch />
        </Suspense>
        <ThemeSwitch />
      </div>
    </header>
  );
}
