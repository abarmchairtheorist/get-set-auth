import { GuideList } from "@/components/guide/guide-list";
import { SearchForm } from "@/components/guide/search-form";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { guides } from "@/lib/guides";

// Planned samples without a guide yet.
const plannedGuides = ["Google", "Notion"];

export default function Home() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px]">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
          Understand OAuth setup before you start.
        </h1>
        <p className="mt-3 max-w-[600px] text-muted">
          Find the requirements, setup steps and approval process for an app.
        </p>

        <div className="mt-8">
          <SearchForm />
        </div>

        <section className="mt-12">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Guides</h2>
          <GuideList guides={guides} planned={plannedGuides} />
        </section>

        <section className="mt-12">
          <h2 className="text-lg font-semibold tracking-tight">
            How claims are labelled
          </h2>
          <p className="mt-1 mb-4 text-muted">
            Every requirement in a guide shows where it came from.
          </p>
          <EvidenceKey />
        </section>
      </div>
    </main>
  );
}
