import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { HeaderSearch, NavItems, NavLinks } from "./nav-links";
import { ThemeSwitch } from "./theme-switch";

/** On phones the links move to a second row, so nothing is squeezed. */
export function TopNav() {
  return (
    <header className="z-30 border-b border-border bg-raised lg:sticky lg:top-0">
      <div className="flex flex-wrap items-center gap-x-4 px-4 sm:h-14 sm:flex-nowrap md:px-6">
        <Link href="/" className="type-title flex h-14 items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-sm bg-text text-raised">
            <Icon name="key" />
          </span>
          Get Set Auth
        </Link>
        <nav
          aria-label="Main"
          className="order-last flex w-full gap-5 pb-1 sm:order-none sm:w-auto sm:border-l sm:border-border sm:pb-0 sm:pl-4"
        >
          {/* A run's address is not known until someone opens it, so these wait for it. */}
          <Suspense fallback={<NavItems path="" />}>
            <NavLinks />
          </Suspense>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Suspense>
            <HeaderSearch />
          </Suspense>
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
