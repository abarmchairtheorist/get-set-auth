import { Suspense } from "react";
import { GuideCards } from "@/components/guide/guide-list";
import { SearchForm } from "@/components/guide/search-form";
import { NotYet, TryLive } from "@/components/guide/try-live";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { guides } from "@/lib/guides";

// Not researched yet. Remove an app from here once it has a guide.
const tryLive = ["Spotify", "Zerodha"];

const heading = "mb-3 text-lg font-semibold tracking-tight";

export default function Home() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px]">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
          Understand OAuth setup before you start.
        </h1>
        <p className="mt-3 text-muted">
          Get Set Auth shows developers what an app’s OAuth setup and approval take, with
          sources.
        </p>

        <div className="mt-8">
          <SearchForm large />
        </div>

        <section className="mt-12">
          <h2 className={heading}>Ready guides</h2>
          <GuideCards guides={guides} />
        </section>

        <section className="mt-10">
          <Suspense fallback={<NotYet names={tryLive} />}>
            <TryLive names={tryLive} />
          </Suspense>
        </section>

        <details className="mt-10">
          <summary className="w-fit cursor-pointer py-1 text-muted hover:text-text">
            <span className="ml-1 underline underline-offset-4">How claims are labelled</span>
          </summary>
          <div className="mt-3">
            <EvidenceKey />
          </div>
        </details>
      </div>
    </main>
  );
}
