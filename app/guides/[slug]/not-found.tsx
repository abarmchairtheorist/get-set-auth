import Link from "next/link";
import { Page } from "@/components/layout/page";

export default function GuideNotFound() {
  return (
    <Page>
      <h1 className="type-display">
        There is no guide at this address.
      </h1>
      <p className="mt-3 text-muted">
        Check the link, or{" "}
        <Link href="/" className="text-accent underline underline-offset-4">
          search for the app
        </Link>
        .
      </p>
    </Page>
  );
}
