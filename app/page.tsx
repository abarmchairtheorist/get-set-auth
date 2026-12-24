import Link from "next/link";
import { Suspense } from "react";
import { GuideCards } from "@/components/guide/guide-list";
import { HomeSearch } from "@/components/guide/search-form";
import { TryApps, TryLive } from "@/components/guide/try-live";
import { Page, SectionHead } from "@/components/layout/page";
import { link } from "@/components/ui/box";
import { guides } from "@/lib/guides";

// Not researched yet. Remove an app from here once it has a guide.
const tryLive = ["Spotify", "Zerodha"];

export default function Home() {
  return (
    <Page>
      <h1 className="type-hero max-w-[14em]">Understand OAuth setup before you start.</h1>
      <p className="mt-2 mb-[22px] text-[16px]/[24px] text-muted">
        See what an app’s OAuth setup and approval take, with sources.
      </p>
      <HomeSearch />

      <section id="guides">
        <SectionHead
          title="Guides"
          note={
            <Link href="/guides" className={link}>
              See all guides
            </Link>
          }
        />
        <GuideCards guides={guides.slice(0, 4)} />
      </section>

      <section>
        <Suspense fallback={<TryApps names={tryLive} on={false} />}>
          <TryLive names={tryLive} />
        </Suspense>
      </section>
    </Page>
  );
}
