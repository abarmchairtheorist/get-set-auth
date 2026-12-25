import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { GuideCards } from "@/components/guide/guide-list";
import { Looking, SearchStarting } from "@/components/guide/looking";
import { SearchForm, WebsiteForm } from "@/components/guide/search-form";
import { TryLive } from "@/components/guide/try-live";
import { Page, SectionHead } from "@/components/layout/page";
import { PretendNote, StandInNote } from "@/components/research/pretend-note";
import { SiteChoices } from "@/components/research/site-choices";
import { box } from "@/components/ui/box";
import { Icon } from "@/components/ui/icon";
import { guideFor, guides, searchGuides } from "@/lib/guides";
import { hostOf } from "@/lib/host";
import { identify } from "@/lib/identify";
import { CAPS } from "@/lib/limits";
import { suggestSites } from "@/lib/lookup";
import { RESEARCH_OFF, researchMode, usesStandIns } from "@/lib/mode";
import { pretendSuggest, SAMPLE_NAMES } from "@/lib/pretend";
import { savedGuides } from "@/lib/runs";
import { keepUnits } from "@/lib/units";
import { visitorKey } from "@/lib/visitor";

export const metadata: Metadata = {
  title: "Research an app",
  description: "Find the guide for an app by its name or website.",
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Page>
      <h1 className="type-page">Research an app</h1>
      <p className="mt-1.5 mb-5 max-w-[640px] text-muted">
        Enter an app name or website. If we already have a guide, we’ll open it.{" "}
        <Suspense>
          <NoGuide />
        </Suspense>
      </p>
      <Suspense
        fallback={
          <Suspense fallback={<SearchForm />}>
            <SearchStarting />
          </Suspense>
        }
      >
        <Search searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

/** Reads the setting from the running site, so it never promises research that is off. */
async function NoGuide() {
  await connection();
  return researchMode() === "off" ? (
    <>{RESEARCH_OFF}</>
  ) : (
    <>If not, you confirm the site and we research it in about 2 to 3&nbsp;minutes.</>
  );
}

async function Search({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q, problem } = await searchParams;
  const typed = Array.isArray(q) ? q[0] : q;
  const query = typed?.trim().slice(0, 200) ?? "";
  const missing = typed !== undefined && !query;
  // Read the setting from the running site, not from when it was built.
  await connection();
  const off = researchMode() === "off";

  return (
    <>
      <SearchForm query={query} error={missing ? "Enter an app name or website." : undefined} />
      {typeof problem === "string" && PROBLEMS[problem] && !off && (
        <p role="alert" className="mt-4 text-danger-ink">
          {PROBLEMS[problem]}
        </p>
      )}
      {query ? (
        <Suspense key={query} fallback={<Looking query={query} />}>
          <Results query={query} />
        </Suspense>
      ) : (
        <>
          <TryLive />
          <SectionHead title="What you’ll get" />
          <ul className={`${box} max-w-[640px]`}>
            {GUIDE_HAS.map((item) => (
              <li key={item} className="flex items-center gap-2.5 px-3.5 py-2.5">
                <Icon name="check" className="text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

const GUIDE_HAS = [
  "Your first step",
  "Time to build a working test app",
  "Approval and how long it may take",
  "What your AI assistant can do, and what you need to do yourself",
];

const PROBLEMS: Record<string, string> = {
  start: "We couldn’t start the research because we couldn’t save it. Try again in a minute.",
  visitor: keepUnits(
    `You’ve started ${CAPS.runsPerVisitor} research runs in the last 24 hours, which is the limit. You can still read every guide. Try again tomorrow.`,
  ),
  total: "Research has reached its spending limit, so we didn’t start. You can still read every guide.",
};

const NO_LOOKUP = {
  visitor: keepUnits(
    `You’ve looked up ${CAPS.lookupsPerVisitor} names in the last 24 hours, which is the limit.`,
  ),
  total: "Name lookup has reached its spending limit.",
  service: "We couldn’t look up that name just now.",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="type-page mb-1.5">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

async function Results({ query }: { query: string }) {
  // Next also renders this page in the background to speed up later visits. Without
  // this line that second render would open the site and pay for the lookup again.
  await connection();
  const all = [...guides, ...(await savedGuides())];
  // Our own guide comes first, even if a visitor's guide has the same name.
  const exact = guideFor(query) ?? guideFor(query, all);
  if (exact) redirect(`/guides/${exact.slug}`);
  if (researchMode() === "off") {
    const found = searchGuides(query, all);
    return found.length > 0 ? (
      <Section title={`Guides for “${query}”`}>
        <GuideCards guides={found} />
      </Section>
    ) : (
      <Section title={`We don’t have a guide for “${query}” yet.`}>
        <p className="text-muted">Live research is off, so we can’t make one right now.</p>
        <h3 className="type-section">Guides you can read now</h3>
        <GuideCards guides={guides} />
      </Section>
    );
  }

  const pretend = researchMode() === "pretend";
  const visitor = visitorKey((await headers()).get("x-real-ip"));
  const result = await identify(query, {
    guides: all,
    suggest: pretend ? pretendSuggest : (name) => suggestSites(name, visitor),
  });
  switch (result.kind) {
    case "empty":
      return null;
    case "guides":
      // An old address can lead to a site we already have a guide for.
      if (hostOf(query.toLowerCase()) && result.guides.length === 1) {
        redirect(`/guides/${result.guides[0].slug}`);
      }
      return (
        <Section title={`Guides for “${query}”`}>
          <GuideCards guides={result.guides} />
          <WebsiteForm label="Not the app you meant? Enter its website." />
        </Section>
      );
    case "sites":
      return (
        <Section title={result.sites.length > 1 ? "Which one do you mean?" : "Is this the right site?"}>
          <p className="text-muted">
            We don’t have a guide for this yet. Research starts only after you confirm, and uses
            only the site you choose. It usually takes 2 to 3&nbsp;minutes.
          </p>
          {pretend && (
            <PretendNote title="Pretend mode">
              Suggestions for names are samples. The descriptions come from the sites.
              Confirming starts a pretend run, not real research.
            </PretendNote>
          )}
          <StandInNote show={usesStandIns()} />
          <SiteChoices sites={result.sites} />
          <WebsiteForm label="Not the right site? Enter the app’s website." />
        </Section>
      );
    case "unknown_name":
      return (
        <Section title={`We couldn’t find an app called “${query}”.`}>
          <p className="text-muted">Check the spelling, or enter the app’s website.</p>
          {pretend && (
            <PretendNote title="Pretend mode">
              Only these sample names work for now: {SAMPLE_NAMES.join(", ")}. Any website works.
            </PretendNote>
          )}
          <WebsiteForm label="App’s website" />
        </Section>
      );
    case "no_lookup":
      return (
        <Section title={`We don’t have a guide for “${query}” yet.`}>
          <p className="text-muted">
            {NO_LOOKUP[result.reason]} You can still enter the app’s website.
          </p>
          <WebsiteForm label="App’s website" />
        </Section>
      );
    case "bad_address":
      return (
        <Section title="We can’t use that address.">
          <p className="text-muted">Enter the app’s own public website, such as example.com.</p>
          <WebsiteForm label="App’s website" />
        </Section>
      );
    case "site_not_found":
      return (
        <Section title={`We couldn’t find a website at “${query}”.`}>
          <p className="text-muted">Check the address and try again.</p>
          <WebsiteForm label="App’s website" />
        </Section>
      );
  }
}
