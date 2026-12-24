import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/layout/page";
import { link } from "@/components/ui/box";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Page>
      <h1 className="type-page">There’s no page at this address.</h1>
      <p className="mt-1.5 text-muted">
        Check the link, see{" "}
        <Link href="/guides" className={link}>
          all guides
        </Link>{" "}
        or{" "}
        <Link href="/search" className={link}>
          research an app
        </Link>
        .
      </p>
    </Page>
  );
}
