import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StatusKey } from "@/components/guide/guide-status";
import { Page, SectionHead } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { box } from "@/components/ui/box";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { RUN_STEPS } from "@/lib/steps";

export const metadata: Metadata = {
  title: "How it works",
  description: "Who does what, what happens during research, and what each label in a guide means.",
};

const parts = [
  {
    who: "You",
    title: "You confirm the site.",
    text: "Research starts only after you choose the right one.",
  },
  {
    who: "AI",
    title: "AI reads and writes.",
    text: "It finds official pages, pulls out facts, checks what each quote means and writes the guide.",
  },
  {
    who: "Fixed rules",
    title: "Code checks the evidence.",
    text: "It confirms every quote is on the page, sets the status, and enforces the time and spending limits.",
  },
];

const next = [
  {
    title: "Community reports.",
    text: "If developers report something that differs from a guide, we would read the official pages again. A report alone would not change an official answer.",
  },
  {
    title: "Access types.",
    text: "We would first work out whether a provider wants you to create an app, apply for access or register automatically. Then we would ask only the questions that fit.",
  },
  { title: "Regular rechecks.", text: "We would read the official pages again from time to time, and update guides that have changed." },
];

export default function HowItWorks() {
  return (
    <Page>
      <h1 className="type-page">How Get Set Auth works</h1>
      <p className="mt-1.5 text-muted">
        We build each guide from the provider’s own pages, plus developer reports that we label as
        such. We show what we couldn’t confirm. We never guess.
      </p>

      <Section title="Who does what">
        <ul className="grid gap-3 md:grid-cols-3">
          {parts.map(({ who, title, text }) => (
            <li key={who} className="rounded-lg border border-border bg-raised px-4 py-3.5">
              <h3 className="text-sm text-muted">{who}</h3>
              <p className="type-name mt-1">{title}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="What happens during research">
        <ol className={box}>
          {RUN_STEPS.map(({ name, heading, text }, i) => (
            <li key={name} className="flex gap-3 px-3.5 py-2.5">
              <span className="font-mono text-sm/[21px] text-muted">{i + 1}</span>
              <div className="min-w-0 sm:flex sm:gap-4">
                <h3 className="font-medium sm:w-[90px] sm:shrink-0">{name}</h3>
                <p>
                  {heading}. <span className="text-muted">{text}</span>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="About the times">
        <ul className={box}>
          <li className="px-3.5 py-2.5">
            <span className="font-medium">Setup times</span>{" "}
            <span className="text-muted">
              are AI estimates of hands-on work. They are rounded, and not measured unless we say so.
            </span>
          </li>
          <li className="px-3.5 py-2.5">
            <span className="font-medium">Approval waits</span>{" "}
            <span className="text-muted">come from providers or developer reports.</span>
          </li>
        </ul>
      </Section>

      <Section title="Guide statuses">
        <StatusKey />
        <p className="mt-2 text-sm text-muted">
          A missing approval time, fee, listing detail or blocker doesn’t change the status. A time the
          provider doesn’t give is shown as Not published, and other gaps as Unknown.
        </p>
      </Section>

      <Section title="Evidence labels">
        <EvidenceKey />
      </Section>

      <Section title="What’s next" badge={<Badge tone="neutral">Not built yet</Badge>}>
        <ul className={box}>
          {next.map(({ title, text }) => (
            <li key={title} className="px-3.5 py-2.5">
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
    <section>
      <SectionHead title={title} note={badge} />
      {children}
    </section>
  );
}
