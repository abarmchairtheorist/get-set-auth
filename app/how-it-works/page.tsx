import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StatusKey } from "@/components/guide/guide-status";
import { Page } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { CAPS } from "@/lib/limits";

export const metadata: Metadata = {
  title: "How it works",
  description: "Who does what in a research run, and what each label in a guide means.",
};

const parts = [
  {
    title: "A person confirms the site",
    text: "Research starts only after someone chooses the right site. Evidence is never mixed between apps.",
  },
  {
    title: "AI reads, checks meaning and writes",
    text: "It finds the pages, pulls out claims, checks that each quote supports its claim, and writes the guide.",
  },
  {
    title: "Code checks quotes, limits and status",
    text: `It confirms that every quote is on the page, works out the guide’s status from fixed rules, and stops a run at ${CAPS.runMinutes} minutes or its spending limit.`,
  },
];

const next = [
  {
    title: "Community reports.",
    text: "If developers report something that differs from a guide, we would read the official pages again. A report alone would not change an official answer.",
  },
  {
    title: "Access types.",
    text: "First work out whether a provider wants you to create an app, apply for access or register automatically. Then ask only the questions that fit.",
  },
  { title: "Regular rechecks.", text: "Read the official pages again from time to time, and update guides that have changed." },
];

export default function HowItWorks() {
  return (
    <Page>
      <h1 className="type-display">How Get Set Auth works</h1>
      <p className="mt-2 text-muted">
        Guides are built from a provider’s own pages, plus developer reports that are labelled as
        such. What we could not confirm is shown, not guessed.
      </p>

      <Section title="Who does what">
        <ol className="grid gap-4 md:grid-cols-3">
          {parts.map(({ title, text }, i) => (
            <li key={title} className="rounded-md border border-border bg-raised p-4">
              <p className="font-mono text-sm text-accent">{i + 1}</p>
              <h3 className="type-title mt-2">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Guide statuses">
        <StatusKey />
        <p className="mt-3 text-sm text-muted">
          Missing approval times, fees, listing details or blockers don’t change the status. They are
          shown as Unknown.
        </p>
      </Section>

      <Section title="Evidence labels">
        <EvidenceKey />
      </Section>

      <Section title="What’s next" badge={<Badge tone="neutral">Not built yet</Badge>}>
        <ul className="list-disc space-y-3 pl-5">
          {next.map(({ title, text }) => (
            <li key={title}>
              <span className="font-medium">{title}</span> <span className="text-muted">{text}</span>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}

function Section({ title, badge, children }: { title: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-10 border-t border-border pt-8">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="type-headline">{title}</h2>
        {badge}
      </div>
      {children}
    </section>
  );
}
