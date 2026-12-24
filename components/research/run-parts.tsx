import Link from "next/link";
import type { ReactNode } from "react";
import { SectionHead } from "@/components/layout/page";
import { box, link } from "@/components/ui/box";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Icon } from "@/components/ui/icon";
import type { RunSource } from "@/lib/runs";
import { Elapsed } from "./elapsed";

/** Each of STAGES in a few words, as a heading, and in one sentence. */
const STEPS = [
  {
    name: "Read pages",
    heading: "Finding and reading official pages",
    text: "We look for the provider’s pages about OAuth setup and approval, and read them.",
  },
  {
    name: "Check claims",
    heading: "Checking each claim against its source",
    text: "The AI compares each claim with the page it came from, and narrows or drops any that go too far.",
  },
  {
    name: "Fill gaps",
    heading: "Looking again for missing answers",
    text: "We go back through the saved pages for anything still unanswered.",
  },
  {
    name: "Write guide",
    heading: "Writing the guide",
    text: "The AI turns the checked claims into setup steps, approval notes and blockers.",
  },
  {
    name: "Final check",
    heading: "Checking the guide",
    text: "We check the guide against its sources before you see it.",
  },
];

export const panel = "mt-5 rounded-[10px] border border-border bg-raised px-4 py-[22px] md:px-6";

export function RunTitle({ title, site }: { title: string; site: string }) {
  return (
    <>
      <h1 className="type-page">{title}</h1>
      <p className="my-1.5 text-sm/[21px] text-muted">
        Based on {site}{" "}
        <Link href={`/search?q=${encodeURIComponent(site)}`} className={link}>
          Wrong app?
        </Link>
      </p>
    </>
  );
}

type Words = { done: string; now: string };

const dots = {
  done: "bg-success-bg text-success-ink",
  now: "ring-turning text-accent",
  waiting: "border border-border bg-surface text-muted",
};

/** Steps in a row, or down the page on phones. */
function Stepper({ stage, words }: { stage: number; words: Words }) {
  return (
    <ol className="grid gap-2.5 text-sm md:grid-cols-5 md:gap-0">
      {STEPS.map(({ name }, i) => {
        const state = i < stage ? "done" : i === stage ? "now" : "waiting";
        return (
          <li
            key={name}
            aria-current={state === "now" ? "step" : undefined}
            className={`relative grid grid-cols-[34px_1fr_auto] items-center gap-3 md:grid-cols-1 md:justify-items-center md:gap-0 md:text-center ${state === "now" ? "text-accent" : ""}`}
          >
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-4 right-[calc(50%+24px)] left-[calc(-50%+24px)] hidden border-t-2 md:block ${state === "waiting" ? "border-border" : "border-success-ink"}`}
              />
            )}
            <span className={`grid size-[34px] place-items-center rounded-full font-semibold md:mb-1.5 ${dots[state]}`}>
              {state === "done" ? <Icon name="check" /> : i + 1}
            </span>
            <span className="font-medium">{name}</span>
            <span className={`text-xs ${state === "now" ? "" : "text-muted"}`}>
              {state === "waiting" ? "Waiting" : words[state]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Where the run is now. */
export function Progress({
  stage,
  seconds,
  words,
  children,
}: {
  stage: number;
  seconds: number;
  words: Words;
  /** What to say under the time so far. */
  children?: ReactNode;
}) {
  return (
    <section aria-label="Progress" className={panel}>
      <Stepper stage={stage} words={words} />
      <div className="mt-5 flex flex-col gap-x-6 gap-y-3 border-t border-border pt-[18px] md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="type-section">{STEPS[stage].heading}</h2>
          <p className="text-muted">{STEPS[stage].text}</p>
        </div>
        <div className="shrink-0 text-sm md:max-w-[230px] md:text-right">
          <p className="font-mono text-[18px]/[24px] font-medium">
            <span className="sr-only">Time so far: </span>
            <Elapsed seconds={seconds} />
          </p>
          <p className="text-muted">{children}</p>
        </div>
      </div>
    </section>
  );
}

export function RunSources({ sources, going }: { sources: RunSource[]; going: boolean }) {
  if (sources.length === 0) return null;
  return (
    <section>
      <SectionHead title={going ? "Pages read so far" : "Pages read"} note={sources.length} />
      <ul className={`${box} mb-3.5`}>
        {sources.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-2.5 px-3.5 py-[9px]">
            <a href={s.url} target="_blank" rel="noreferrer" className="min-w-0 hover:text-accent hover:underline">
              {s.title}
            </a>
            <EvidenceLabel label={s.kind} />
          </li>
        ))}
      </ul>
    </section>
  );
}
