"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
        We couldn’t load this page.
      </h1>
      <p className="mt-3 mb-6 text-muted">
        The problem is on our side. Try again in a minute.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
