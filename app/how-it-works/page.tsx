import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { StatusKey } from "@/components/guide/guide-status";
import { Page, SectionHead } from "@/components/layout/page";
import { OpenLinked } from "@/components/layout/open-linked";
import { Badge } from "@/components/ui/badge";
import { box, link } from "@/components/ui/box";
import { EvidenceKey } from "@/components/ui/evidence-label";
import { Fold } from "@/components/ui/fold";
import { COMPOSIO_SWITCH } from "@/lib/composio";
import { rangeText, WORK } from "@/lib/effort";
import { MAIN_BLOCKER_RULE } from "@/lib/main-blocker";
import { RESEARCH_OFF, researchMode } from "@/lib/mode";
import { MAX_COPY_AGE_DAYS } from "@/lib/reports";
import { RUN_STEPS } from "@/lib/steps";

export const metadata: Metadata = {
  title: "How it works",
  description: "How to use a guide, what your OAuth app means for your users, and what each label means.",
};

const use: { title: string; text: ReactNode }[] = [
  { title: "Find your app.", text: "Search by name or website." },
  {
    title: "No guide yet?",
    text: (
      <Suspense>
        <NoGuide />
      </Suspense>
    ),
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
    text: "It confirms every quote is on the page, sets the status and setup times, and enforces the run limits.",
  },
];

const next = [
  { title: "Watch five developers", text: "plan a launch with a guide." },
  { title: "Measure how accurate the guides are,", text: "against answers a person looked up." },
  {
    title: "Let developers comment on each guide",
    text: "with questions, corrections and practical problems.",
  },
  { title: "Find the answers we miss:", text: "choose pages by open question." },
  { title: "Ask how a provider gives access first,", text: "then only the questions that apply." },
  { title: "Lower the cost", text: "by using a cheaper model for certain steps." },
  { title: "Recheck old guides on a schedule", text: "before growing to 100." },
];

/** Reads the setting from the running site, so it never promises research that is off. */
async function NoGuide() {
  await connection();
  return researchMode() === "off"
    ? RESEARCH_OFF
    : "Confirm the right site and we research it in about 2 to 3\u00a0minutes.";
}

export default function HowItWorks() {
  return (
    <Page>
      <h1 className="type-page">How Get Set Auth works</h1>
      <p className="mt-1.5 text-muted">
        We build each guide from the provider’s own pages, plus developer reports that we label as
        such. We show what we couldn’t confirm. Provider rules and approval times have sources. Setup
        times are our own estimates.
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
        <Part id="main-blocker" title="Main blocker">
          <p>{MAIN_BLOCKER_RULE}</p>
          <p className="mt-2 text-sm text-muted">
            If we don’t know whether the provider must approve your app, the main blocker says that.
          </p>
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

            <Part id="times" title="How we estimate setup time">
              <p className="mb-2.5">
                The AI only picks the type of work in each step. Our code sets the time from this table.
              </p>
              <div className={`${box} overflow-hidden`}>
                <table className="w-full text-left">
                  <caption className="sr-only">Time for each type of work</caption>
                  <thead className="text-xs text-muted">
                    <tr className="*:px-3.5 *:py-2 *:font-medium">
                      <th scope="col">Type of work</th>
                      <th scope="col">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(WORK).map(([type, { name, text, minutes }]) => (
                      <tr key={type} className="border-t border-border align-top *:px-3.5 *:py-2.5">
                        <th scope="row" className="font-normal">
                          <span className="font-medium">{name}.</span> <span className="text-muted">{text}</span>
                        </th>
                        <td className="w-[38%]">
                          {minutes ? rangeText(minutes) : "No time. We say what it depends on."}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="mt-3 list-disc space-y-1.5 pl-[18px] text-muted">
                <li>
                  Times are for a developer who can code, uses an AI assistant and is setting up this app for the
                  first time.
                </li>
                <li>
                  The ranges are our starting judgment, not measurements. We’ll correct them as we time real setups.
                </li>
                <li>
                  A step with several types counts each type once and adds the times. If no type fits, it says
                  “Not estimated”.
                </li>
                <li>
                  A total adds the low ends and the high ends of its steps, then uses the midpoint. Below
                  60&nbsp;minutes is “Under 1&nbsp;hour”, 60 to 240&nbsp;minutes is “About 1 to 4&nbsp;hours”, and
                  above 240&nbsp;minutes is “More than 4&nbsp;hours”.
                </li>
                <li>Applying or submitting for a provider’s review always counts as review material, including sending the form.</li>
                <li>Steps marked “if needed” stay out of the totals.</li>
                <li>
                  Splitting one job into two steps raises its total, so small differences between guides don’t mean
                  much.
                </li>
                <li>
                  Time spent waiting or watching isn’t setup work. If a provider asks for it, the step shows it
                  separately with its source.
                </li>
                <li>
                  Waiting for approval is never part of a setup time. Approval waits come from providers or
                  developer reports. A report counts only if it has a date and our copy was at most{" "}
                  {MAX_COPY_AGE_DAYS} days old.
                </li>
              </ul>
            </Part>

            <Part id="next" title="What’s next" badge={<Badge tone="neutral">Not built yet</Badge>}>
              <ol className={box}>
                {next.map(({ title, text }, i) => (
                  <li key={title} className="flex gap-2 px-3.5 py-2.5">
                    <span aria-hidden className="text-muted">
                      {i + 1}.
                    </span>
                    <span>
                      <span className="font-medium">{title}</span> <span className="text-muted">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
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
