import { Suspense } from "react";
import { GuideCards } from "@/components/guide/guide-list";
import { SearchForm } from "@/components/guide/search-form";
import { NotYet, TryLive } from "@/components/guide/try-live";
import { Page } from "@/components/layout/page";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { guides } from "@/lib/guides";

// Not researched yet. Remove an app from here once it has a guide.
const tryLive = ["Spotify", "Zerodha"];

export default function Home() {
  return (
    <Page wide>
      <h1 className="type-display max-w-[440px]">Understand OAuth setup before you start.</h1>
      <p className="mt-2 max-w-[640px] text-muted">
        Get Set Auth shows developers what an app’s OAuth setup and approval take, with
        sources.
      </p>
      <div className="mt-6">
        <SearchForm large />
      </div>

      <section id="guides" className="mt-8 scroll-mt-14 border-t border-border pt-10">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="type-headline">Guides</h2>
          <p className="text-sm text-muted">{guides.length} apps</p>
        </div>
        <GuideCards guides={guides} />
      </section>

      <section className="mt-10 border-t border-border pt-6">
        <Suspense fallback={<NotYet names={tryLive} />}>
          <TryLive names={tryLive} />
        </Suspense>
      </section>

      <details className="mt-10 border-t border-border pt-6">
        <summary className="w-fit cursor-pointer py-1 text-muted hover:text-text">
          <span className="ml-1 underline underline-offset-4">How claims are labelled</span>
        </summary>
        <div className="mt-3">
          <EvidenceKey />
        </div>
      </details>
    </Page>
  );
}
