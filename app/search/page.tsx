import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { GuideCards } from "@/components/guide/guide-list";
import { SearchForm, WebsiteForm } from "@/components/guide/search-form";
import { PretendNote, StandInNote } from "@/components/research/pretend-note";
import { SiteChoices } from "@/components/research/site-choices";
import { guides, searchGuides } from "@/lib/guides";
import { identify } from "@/lib/identify";
import { CAPS } from "@/lib/limits";
import { suggestSites } from "@/lib/lookup";
import { RESEARCH_OFF, researchMode, usesStandIns } from "@/lib/mode";
import { pretendSuggest, SAMPLE_NAMES } from "@/lib/pretend";
import { savedGuides } from "@/lib/runs";
import { visitorKey } from "@/lib/visitor";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px]">
        <h1 className="mb-8 text-[28px] leading-9 font-semibold tracking-tight">
          Find an app
        </h1>
        <Suspense fallback={<SearchForm />}>
          <Search searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Search({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q, problem } = await searchParams;
  const typed = Array.isArray(q) ? q[0] : q;
  const query = typed?.trim().slice(0, 200) ?? "";
  const missing = typed !== undefined && !query;

  return (
    <>
      <SearchForm query={query} error={missing ? "Enter an app name or website." : undefined} />
      {typeof problem === "string" && PROBLEMS[problem] && researchMode() !== "off" && (
        <p role="alert" className="mt-6 text-danger">
          {PROBLEMS[problem]}
        </p>
      )}
      {query && (
        <Suspense key={query} fallback={<p className="mt-12 text-muted">Checking the site.</p>}>
          <Results query={query} />
        </Suspense>
      )}
    </>
  );
}

const PROBLEMS: Record<string, string> = {
  start: "We couldn’t start the run because it could not be saved. Try again in a minute.",
  visitor: `You have started ${CAPS.runsPerVisitor} runs in the last 24 hours, which is the limit. You can still read every guide. Try again tomorrow.`,
  total: "New research has reached its spending limit, so no run was started. You can still read every guide.",
};

const NO_LOOKUP = {
  visitor: `You have looked up ${CAPS.lookupsPerVisitor} names in the last 24 hours, which is the limit.`,
  total: "Looking up names has reached its spending limit.",
  service: "We couldn’t look up that name just now.",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12 space-y-6">
      <h2 className="text-lg font-semibold tracking-tight wrap-anywhere">{title}</h2>
      {children}
    </section>
  );
}

async function Results({ query }: { query: string }) {
  // Next also renders this page in the background to speed up later visits. Without
  // this line that second render would open the site and pay for the lookup again.
  await connection();
  const all = [...guides, ...(await savedGuides())];
  if (researchMode() === "off") {
    const found = searchGuides(query, all);
    return found.length > 0 ? (
      <Section title={`Guides for “${query}”`}>
        <GuideCards guides={found} />
      </Section>
    ) : (
      <Section title={`There is no guide for “${query}” yet.`}>
        <p className="text-muted">{RESEARCH_OFF}</p>
        <h3 className="font-semibold">Guides you can read now</h3>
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
            There is no guide for this yet. Research starts only after you confirm, and uses
            only the site you choose.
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
        <Section title={`We don’t know an app called “${query}”.`}>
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
        <Section title={`There is no guide for “${query}” yet.`}>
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
        <Section title={`We can’t find a website at “${query}”.`}>
          <p className="text-muted">Check the address and try again.</p>
          <WebsiteForm label="App’s website" />
        </Section>
      );
  }
}
