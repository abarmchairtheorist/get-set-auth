"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/guides", name: "Guides", under: ["/guides"] },
  { href: "/search", name: "Research an app", under: ["/search", "/runs"] },
  { href: "/how-it-works", name: "How it works", under: ["/how-it-works"] },
];

export function NavItems({ path }: { path: string }) {
  return links.map(({ href, name, under }) => {
    const current = under.some((start) => path === start || path.startsWith(`${start}/`));
    return (
      <Link
        key={href}
        href={href}
        aria-current={current ? (path === href ? "page" : "true") : undefined}
        className={`flex items-center border-y-2 border-t-transparent text-sm whitespace-nowrap hover:text-accent max-md:py-1.5 ${current ? "border-b-accent font-medium text-accent" : "border-b-transparent text-muted"}`}
      >
        {name}
      </Link>
    );
  });
}

export function NavLinks() {
  return <NavItems path={usePathname()} />;
}
