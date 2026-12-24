"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

const links = [
  // The logo also leads home, so the narrowest phones can leave this one out.
  { href: "/#guides", name: "Guides", under: "/guides/", className: "max-[359px]:hidden" },
  { href: "/how-it-works", name: "How it works", under: "/how-it-works", className: "" },
];

export function NavItems({ path }: { path: string }) {
  return links.map(({ href, name, under, className }) => {
    const current = path.startsWith(under);
    return (
      <Link
        key={href}
        href={href}
        aria-current={current ? (path === href ? "page" : "true") : undefined}
        className={`text-sm whitespace-nowrap hover:text-accent ${current ? "text-accent" : "text-muted"} ${className}`}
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
      <Link href="/search" className={buttonClass("small", "px-[5px]! md:hidden")}>
        <Icon name="search" />
        <span className="sr-only">Search apps</span>
      </Link>
      <Form action="/search" role="search" aria-label="Search apps" className="hidden md:block">
        <input
          name="q"
          aria-label="Search apps"
          placeholder="Search apps"
          maxLength={200}
          autoComplete="off"
          required
          className="w-40 rounded-md border border-control bg-raised px-2.5 py-1 text-xs leading-4 placeholder:text-muted"
        />
      </Form>
    </>
  );
}
