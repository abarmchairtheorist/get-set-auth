import Link from "next/link";
import { Suspense } from "react";
import { NavItems, NavLinks } from "./nav-links";
import { ThemeSwitch } from "./theme-switch";

/** One row. On phones the links get a row of their own. */
export function TopNav() {
  return (
    <header className="z-30 flex flex-wrap items-center gap-x-3 border-b border-border bg-raised px-4 max-md:pt-2.5 md:sticky md:top-0 md:h-14 md:gap-6 md:px-6">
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
      <nav aria-label="Main" className="flex gap-[18px] max-md:order-last max-md:basis-full md:h-full md:flex-1">
        {/* A run's address is not known until someone opens it, so these wait for it. */}
        <Suspense fallback={<NavItems path="" />}>
          <NavLinks />
        </Suspense>
      </nav>
      <div className="ml-auto">
        <ThemeSwitch />
      </div>
    </header>
  );
}
