import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StatusKey } from "@/components/guide/guide-status";
import { Page, SectionHead } from "@/components/layout/page";
import { OpenLinked } from "@/components/layout/open-linked";
import { Badge } from "@/components/ui/badge";
import { box, link } from "@/components/ui/box";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { Fold } from "@/components/ui/fold";
import { COMPOSIO_SWITCH } from "@/lib/composio";
import { RUN_STEPS } from "@/lib/steps";

export const metadata: Metadata = {
  title: "How it works",
  description: "How to use a guide, what your OAuth app means for your users, and what each label means.",
};

const use = [
  { title: "Find your app.", text: "Search by name or website." },
  {
    title: "No guide yet?",
    text: "Confirm the right site and we research it in about 2 to 3\u00a0minutes.",
  },
  {
    title: "Check the time, approval and main blocker",
    text: "before you commit to a launch date.",
  },
  { title: "Follow the steps,", text: "mark them completed, and share the link." },
];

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

      <Section id="use" title="How to use Get Set Auth">
        <ol className={box}>
          {use.map(({ title, text }, i) => (
            <li key={title} className="flex gap-3 px-3.5 py-2.5">
              <span className="font-mono text-sm/[21px] text-muted">{i + 1}</span>
              <p>
                <span className="font-medium">{title}</span> <span className="text-muted">{text}</span>
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="your-app" title="Your OAuth app and your users">
        <p className="max-w-[720px]">
          An OAuth app is how a provider knows which product is asking for access. Each user who
          connects gives access to that one app.{" "}
          <a href={COMPOSIO_SWITCH} target="_blank" rel="noreferrer" className={link}>
            If you start with Composio’s app and later move to your own, existing users must reconnect.
          </a>
        </p>
      </Section>

      <Section id="labels" title="What the labels mean">
        <Part id="statuses" title="Guide statuses">
          <StatusKey />
          <p className="mt-2 text-sm text-muted">
            A missing approval time, fee, listing detail or blocker doesn’t change the status. A time the
            provider doesn’t give is shown as Not published, and other gaps as Unknown.
          </p>
        </Part>
        <Part id="evidence" title="Evidence labels">
          <EvidenceKey />
        </Part>
      </Section>

      <div className={`${box} mt-8`}>
        <Fold id="research" title={<h2 className="type-section">How we research and check guides</h2>}>
          <div className="text-base">
            <Part id="who-does-what" title="Who does what">
              <ul className="grid gap-3 md:grid-cols-3">
                {parts.map(({ who, title, text }) => (
                  <li key={who} className="rounded-lg border border-border bg-raised px-4 py-3.5">
                    <h4 className="text-sm text-muted">{who}</h4>
                    <p className="type-name mt-1">{title}</p>
                    <p className="mt-1 text-sm text-muted">{text}</p>
                  </li>
                ))}
              </ul>
            </Part>

            <Part id="research-steps" title="What happens during research">
              <ol className={box}>
                {RUN_STEPS.map(({ name, heading, text }, i) => (
                  <li key={name} className="flex gap-3 px-3.5 py-2.5">
                    <span className="font-mono text-sm/[21px] text-muted">{i + 1}</span>
                    <div className="min-w-0 sm:flex sm:gap-4">
                      <h4 className="font-medium sm:w-[90px] sm:shrink-0">{name}</h4>
                      <p>
                        {heading}. <span className="text-muted">{text}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Part>

            <Part id="times" title="About the times">
              <ul className={box}>
                <li className="px-3.5 py-2.5">
                  <span className="font-medium">Setup times</span>{" "}
                  <span className="text-muted">
                    are AI estimates of hands-on work. They are rounded, and not measured unless we say so.
                    Each step says what its time assumes. The totals add up the step times, and don’t include
                    waiting for approval.
                  </span>
                </li>
                <li className="px-3.5 py-2.5">
                  <span className="font-medium">New guides</span>{" "}
                  <span className="text-muted">
                    base every setup time on a developer using an AI coding assistant. Most steps in our first
                    4&nbsp;guides don’t say whether one is used.
                  </span>
                </li>
                <li className="px-3.5 py-2.5">
                  <span className="font-medium">Approval waits</span>{" "}
                  <span className="text-muted">come from providers or developer reports.</span>
                </li>
              </ul>
            </Part>

            <Part id="next" title="What’s next" badge={<Badge tone="neutral">Not built yet</Badge>}>
              <ul className={box}>
                {next.map(({ title, text }) => (
                  <li key={title} className="px-3.5 py-2.5">
                    <span className="font-medium">{title}</span> <span className="text-muted">{text}</span>
                  </li>
                ))}
              </ul>
            </Part>
          </div>
        </Fold>
      </div>
      <OpenLinked />
    </Page>
  );
}

type Props = { id: string; title: string; children: ReactNode };

function Section({ id, title, children }: Props) {
  return (
    <section id={id}>
      <SectionHead title={title} />
      {children}
    </section>
  );
}

/** A smaller heading inside a section. */
function Part({ id, title, badge, children }: Props & { badge?: ReactNode }) {
  return (
    <section id={id} className="mt-5 first:mt-0">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h3 className="type-name">{title}</h3>
        {badge}
      </div>
      {children}
    </section>
  );
}
