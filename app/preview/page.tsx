import type { Metadata } from "next";
import { GuideLayout } from "@/components/layout/guide-layout";
import { Button } from "@/components/ui/button";
import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { TextInput } from "@/components/ui/text-input";

// Review page for Phase 1. Delete it when the guide page exists.
export const metadata: Metadata = {
  title: "Component preview",
  robots: { index: false },
};

const sections = [
  { id: "buttons", title: "Buttons" },
  { id: "inputs", title: "Text inputs" },
  { id: "values", title: "Values to copy" },
  { id: "evidence", title: "Evidence labels" },
];

const heading = "mb-4 text-lg font-semibold tracking-tight";

export default function Preview() {
  return (
    <GuideLayout sections={sections}>
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
        Component preview
      </h1>
      <p className="mt-3 text-muted">
        Placeholder content in the guide layout. No provider information is
        shown here.
      </p>
      <div className="mt-8 divide-y divide-border border-t border-border [&>section]:py-8">
        <section id="buttons">
          <h2 className={heading}>Buttons</h2>
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="quiet">Quiet</Button>
            <Button disabled>Disabled</Button>
          </div>
        </section>
        <section id="inputs">
          <h2 className={heading}>Text inputs</h2>
          <div className="space-y-6">
            <TextInput
              id="with-hint"
              label="App name or website"
              hint="For example, example.com"
            />
            <TextInput
              id="with-error"
              label="App name or website"
              defaultValue="htp:/example"
              error="This is not a valid website. Enter an address like example.com."
            />
          </div>
        </section>
        <section id="values">
          <h2 className={heading}>Values to copy</h2>
          <div className="space-y-4">
            <CopyValue
              label="Redirect URI"
              value="https://app.example.com/oauth/callback"
            />
            <CopyValue
              label="Long scope"
              value="https://api.example.com/auth/workspace.documents.readonly.metadata.and.contents"
            />
          </div>
        </section>
        <section id="evidence">
          <h2 className={heading}>Evidence labels</h2>
          <EvidenceKey />
        </section>
      </div>
    </GuideLayout>
  );
}
