import { Button } from "@/components/ui/button";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { TextInput } from "@/components/ui/text-input";

// Planned sample guides. Each row becomes a link once its guide exists.
const plannedGuides = ["Google", "Slack", "Notion"];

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
          {/* Phase 1: layout only. Search is connected in Phase 4. */}
          <TextInput
            id="app"
            name="app"
            label="App name or website"
            placeholder="Search an app or enter its developer website."
            hint="Search is not connected in this build."
            disabled
            action={<Button disabled>Find setup requirements</Button>}
          />
        </div>

        <section className="mt-12">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Guides</h2>
          <ul className="divide-y divide-border border-y border-border">
            {plannedGuides.map((name) => (
              <li key={name} className="flex items-baseline justify-between gap-4 py-3">
                <span className="font-medium">{name}</span>
                <span className="text-sm text-muted">Not researched yet</span>
              </li>
            ))}
          </ul>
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
