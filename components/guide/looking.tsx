"use client";

import { useSearchParams } from "next/navigation";
import { hostOf } from "@/lib/host";
import { SearchForm } from "./search-form";

/** Shown at once, while a name is looked up or a site is opened. */
export const Looking = ({ query }: { query: string }) => (
  <p role="status" className="mt-8 text-muted">
    {hostOf(query.toLowerCase())
      ? `Checking ${query}. This can take a few seconds.`
      : `Looking for “${query}”. This can take a few seconds.`}
  </p>
);

/** The page until the server answers. The browser already knows what was searched for. */
export function SearchStarting() {
  const query = useSearchParams().get("q")?.trim().slice(0, 200);
  return (
    <>
      <SearchForm query={query} />
      {query && <Looking query={query} />}
    </>
  );
}
