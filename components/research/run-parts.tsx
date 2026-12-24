import Link from "next/link";
import type { ReactNode } from "react";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Icon } from "@/components/ui/icon";
import { STAGES } from "@/lib/pretend";
import type { RunSource } from "@/lib/runs";
import { Elapsed } from "./elapsed";

const link = "text-accent underline underline-offset-4";

/** What each of STAGES does, in one sentence. */
const DOING = [
  "We look for the provider’s pages about OAuth setup and approval, and read them.",
  "The AI compares each claim with the page it came from, and narrows or drops any that go too far.",
  "We go back through the saved pages for anything still unanswered.",
  "The AI turns the checked claims into setup steps, approval notes and blockers.",
  "We check the guide against its sources before you see it.",
];

export function RunTitle({ title, site }: { title: string; site: string }) {
  return (
    <div>
      <h1 className="type-display">{title}</h1>
      <p className="mt-2 text-muted">
        Based on <span className="font-mono text-sm">{site}</span>.{" "}
        <Link href={`/search?q=${encodeURIComponent(site)}`} className={link}>
          Wrong app?
        </Link>
      </p>
    </div>
  );
}

type Words = { done: string; now: string };

const circle = {
  done: "border-success bg-success-bg text-success-ink",
  now: "border-accent bg-accent text-on-accent",
  waiting: "border-control bg-sunken text-muted",
};

/** Steps in a row, or down the page on phones. */
function Stepper({ stage, words }: { stage: number; words: Words }) {
  return (
    <ol className="md:grid md:grid-cols-5">
      {STAGES.map((name, i) => {
        const state = i < stage ? "done" : i === stage ? "now" : "waiting";
        return (
          <li
            key={name}
            aria-current={state === "now" ? "step" : undefined}
            className="relative flex gap-3 pb-5 last:pb-0 md:flex-col md:items-center md:gap-2 md:px-2 md:pb-0 md:text-center"
          >
            {i < STAGES.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute top-9 bottom-1 left-4 border-l-2 md:top-4 md:bottom-auto md:left-[calc(50%+22px)] md:w-[calc(100%-44px)] md:border-t-2 md:border-l-0 ${state === "done" ? "border-success" : "border-dashed border-border"}`}
              />
            )}
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm ${circle[state]}`}
            >
              {state === "done" ? <Icon name="check" /> : i + 1}
            </span>
            <span className="text-sm">
              <span className={`block font-medium ${state === "waiting" ? "text-muted" : state === "now" ? "text-accent" : ""}`}>
                {name}
              </span>
              <span className={state === "done" ? "text-success" : state === "now" ? "text-accent" : "text-muted"}>
                {state === "waiting" ? "Waiting" : words[state]}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Where the run is now. The moving mark stands still for people who prefer less motion. */
export function Progress({
  stage,
  seconds,
  words,
  children,
}: {
  stage: number;
  seconds: number;
  words: Words;
  /** What to say beside the time so far. */
  children?: ReactNode;
}) {
  return (
    <section aria-label="Progress" className="rounded-md border border-border bg-raised p-4 md:p-6">
      <Stepper stage={stage} words={words} />
      <div className="mt-6 flex gap-4 border-t border-border pt-6">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-info-bg text-info-ink">
          <Icon name="working" className="motion-safe:animate-[spin_2.4s_linear_infinite]" />
        </span>
        <div>
          <h2 className="type-headline">
            Step {stage + 1} of {STAGES.length}: {STAGES[stage]}
          </h2>
          <p className="mt-1">{DOING[stage]}</p>
          <p className="mt-3 text-sm text-muted">
            <Elapsed seconds={seconds} /> {children}
          </p>
        </div>
      </div>
    </section>
  );
}

export function RunSources({ sources, going }: { sources: RunSource[]; going: boolean }) {
  if (sources.length === 0) return null;
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="type-title">{going ? "Pages read so far" : "Pages read"}</h2>
        <p className="text-sm text-muted">
          {sources.length} {sources.length === 1 ? "page" : "pages"}
        </p>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {sources.map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border border-border bg-raised p-4"
          >
            <div className="min-w-0 flex-1 basis-48">
              <a href={s.url} target="_blank" rel="noreferrer" className={link}>
                {s.title}
              </a>
              <p className="font-mono text-sm break-all text-muted">
                {s.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </p>
            </div>
            <EvidenceLabel label={s.kind} />
          </li>
        ))}
      </ul>
    </section>
  );
}
