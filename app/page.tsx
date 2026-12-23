import { Button } from "@/components/ui/button";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { TextInput } from "@/components/ui/text-input";

export default function Home() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px]">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
          Find OAuth setup requirements
        </h1>
        <p className="mt-3 max-w-[600px] text-muted">
          See how to register an OAuth app with a provider, how much work it
          takes, and what could delay approval.
        </p>

        <div className="mt-8">
          {/* Phase 1: layout only. Search is connected in Phase 4. */}
          <TextInput
            id="app"
            name="app"
            label="App name or website"
            placeholder="slack.com"
            hint="Search is not connected in this build."
            disabled
            action={<Button disabled>Search</Button>}
          />
        </div>

        <section className="mt-16">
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
