"use client";

import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Page>
      <h1 className="type-page">
        We couldn’t load this page.
      </h1>
      <p className="mt-1.5 mb-4 text-muted">
        The problem is on our side. Try again in a minute.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </Page>
  );
}
