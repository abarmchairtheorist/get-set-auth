"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";

export const iconButton =
  "inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-control bg-raised text-muted transition-colors hover:text-text";

const links = [
  { href: "/#guides", name: "Guides", under: "/guides/" },
  { href: "/how-it-works", name: "How it works", under: "/how-it-works" },
];

export function NavItems({ path }: { path: string }) {
  return links.map(({ href, name, under }) => {
    const current = path.startsWith(under);
    return (
      <Link
        key={href}
        href={href}
        aria-current={current ? (path === href ? "page" : "true") : undefined}
        className={`py-2 text-sm font-medium transition-colors ${current ? "text-accent" : "text-muted hover:text-text"}`}
      >
        {name}
      </Link>
    );
  });
}

export function NavLinks() {
  return <NavItems path={usePathname()} />;
}

/** Home has its own large search, so the header leaves this one out there. */
export function HeaderSearch() {
  if (usePathname() === "/") return null;
  return (
    <>
      <Link href="/search" className={`${iconButton} md:hidden`}>
        <Icon name="search" />
        <span className="sr-only">Search apps</span>
      </Link>
      <Form action="/search" role="search" aria-label="Search apps" className="relative hidden md:block">
        <Icon name="search" className="pointer-events-none absolute top-3 left-3 text-muted" />
        <input
          name="q"
          aria-label="Search apps"
          placeholder="Search apps…"
          maxLength={200}
          autoComplete="off"
          required
          className="h-10 w-44 rounded-md border border-control bg-raised pr-3 pl-9 text-sm placeholder:text-muted"
        />
      </Form>
    </>
  );
}
