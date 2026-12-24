import type { Metadata } from "next";
import { Suspense } from "react";
import { GuideList } from "@/components/guide/guide-list";
import { SearchForm } from "@/components/guide/search-form";
import { guides, searchGuides } from "@/lib/guides";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px]">
        <h1 className="mb-8 text-[28px] leading-9 font-semibold tracking-tight">
          Find an app
        </h1>
        <Suspense fallback={<SearchForm />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Results({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 200) ?? "";
  const found = searchGuides(query);

  return (
    <>
      <SearchForm query={query} />
      <section className="mt-12">
        {found.length > 0 ? (
          <>
            <h2 className="mb-3 text-lg font-semibold tracking-tight break-words">
              {found.length === 1 ? "1 guide" : `${found.length} guides`} for “
              {query}”
            </h2>
            <GuideList guides={found} />
          </>
        ) : (
          <>
            {query && (
              <div className="mb-10">
                <h2 className="text-lg font-semibold tracking-tight break-words">
                  There is no guide for “{query}” yet.
                </h2>
                <p className="mt-1 text-muted">
                  Researching a new app is not available on this site yet.
                </p>
              </div>
            )}
            <h2 className="mb-3 text-lg font-semibold tracking-tight">
              Available guides
            </h2>
            <GuideList guides={guides} />
          </>
        )}
      </section>
    </>
  );
}
