import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CopyLink } from "@/components/guide/copy-link";
import { StatusLabel, TestedLine } from "@/components/guide/guide-status";
import { Page } from "@/components/layout/page";
import { ConfirmButton } from "@/components/research/confirm-button";
import { PretendNote, StandInNote } from "@/components/research/pretend-note";
import { Refresh } from "@/components/research/refresh";
import { Progress, RunSources, RunTitle } from "@/components/research/run-parts";
import { Badge, type Tone } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatDate } from "@/lib/format";
import { CAPS } from "@/lib/limits";
import { researchMode, usesStandIns } from "@/lib/mode";
import { pretendStage, STAGES } from "@/lib/pretend";
import { findRun, findSavedGuide, findWork, runSources, slugOfRun, type Run } from "@/lib/runs";
import { guideStatus, statusSummary } from "@/lib/status";

export const metadata: Metadata = {
  title: "Research run",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4";

/** Most runs finish well before this. */
const LONG_SECONDS = 3 * 60;

export default function RunPage({ params }: PageProps<"/runs/[id]">) {
  return (
    <Page wide>
      <div className="space-y-8">
        <Suspense fallback={<p className="text-muted">Opening the run.</p>}>
          <AnyRun params={params} />
        </Suspense>
      </div>
    </Page>
  );
}

async function AnyRun({ params }: Pick<PageProps<"/runs/[id]">, "params">) {
  const { id } = await params;
  const run = await findRun(id);
  if (!run) notFound();
  if (run.status !== "pretend") return <RealRun run={run} />;
  // This computer and the public site can share a database. Practice runs stay here.
  if (researchMode() !== "pretend") notFound();
  return <PretendRun run={run} />;
}

function PretendRun({ run }: { run: Run }) {
  const stage = pretendStage(run.createdAt, new Date());
  const over = stage === STAGES.length;
  return (
    <>
      <PretendNote title="Pretend run">
        This only shows how a run will look. Nothing is being researched, no sources are read
        and no guide will be made.
      </PretendNote>
      <RunTitle title={`Pretend run for ${run.appName}`} site={run.site} />
      <Announce>{over ? "The pretend run is over. No guide was made." : stepOf(stage)}</Announce>
      {over ? (
        <Outcome tone="neutral" icon="circle" label="Pretend" title="The pretend run is over. No guide was made.">
          <Link href="/" className={buttonClass()}>
            Search again
          </Link>
        </Outcome>
      ) : (
        <Progress
          stage={stage}
          seconds={run.seconds}
          words={{ done: "Pretend, done", now: "Pretend, now" }}
        />
      )}
      {!over && <Refresh everyMs={1500} />}
    </>
  );
}

const stepOf = (stage: number) => `Step ${stage + 1} of ${STAGES.length}: ${STAGES[stage]}.`;

/** For screen readers. It changes only with the step, so the time is never read out. */
function Announce({ children }: { children: string }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  );
}

const ENDED: Record<Exclude<Run["status"], "pretend" | "researching">, string> = {
  ready: "The research is finished. The guide can be opened.",
  no_outside_access: "The research is finished. Outside developers cannot get OAuth access.",
  not_enough_evidence: "The research is finished. There is not enough evidence for a guide.",
  failed: "The run did not finish, so there is no guide.",
};

async function RealRun({ run }: { run: Run }) {
  const sources = await runSources(run.id);
  const going = run.status === "researching";
  return (
    <>
      <StandInNote show={usesStandIns()} />
      <RunTitle
        title={going ? `Preparing your ${run.appName} guide` : `Research on ${run.appName}`}
        site={run.site}
      />
      <Announce>
        {run.status === "researching" || run.status === "pretend" ? stepOf(run.stage) : ENDED[run.status]}
      </Announce>
      {going ? (
        <Progress stage={run.stage} seconds={run.seconds} words={{ done: "Done", now: "Now" }}>
          {run.seconds < LONG_SECONDS
            ? "Usually 2 to 3 minutes."
            : `Taking longer than usual. It stops at ${CAPS.runMinutes} minutes at most.`}
        </Progress>
      ) : (
        <Ending run={run} />
      )}
      <RunSources sources={sources} going={going} />
      {going && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center">
          <p>You can leave and come back to this address.</p>
          <CopyLink />
        </div>
      )}
      {going && <Refresh everyMs={3000} />}
    </>
  );
}

const PROBLEMS: Record<string, string> = {
  time: `It passed the ${CAPS.runMinutes}-minute limit, or the server restarted while it was running.`,
  budget: "It reached the spending limit for one run before the guide was finished.",
  service: "The AI service we use did not answer or refused the request.",
  unreadable: "The site has no pages we could read. It may block automated readers.",
  checks: "A guide was written, but it did not pass our checks against its sources.",
};

/** How a run ended, with one thing to do next. */
function Outcome({
  tone,
  icon,
  label,
  title,
  text,
  children,
}: {
  tone: Tone;
  icon: IconName;
  label: ReactNode;
  title: string;
  text?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-md border border-border bg-raised p-4 md:p-6">
      {typeof label === "string" ? (
        <Badge tone={tone}>
          <Icon name={icon} size={14} />
          {label}
        </Badge>
      ) : (
        label
      )}
      <h2 className="type-headline mt-3">{title}</h2>
      {text && <div className="mt-2 space-y-4">{text}</div>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

async function Ending({ run }: { run: Run }) {
  const date = formatDate((run.finishedAt ?? run.createdAt).toISOString());
  const elsewhere = (
    <Link href={`/search?q=${encodeURIComponent(run.site)}`} className={buttonClass()}>
      Choose another site
    </Link>
  );
  switch (run.status) {
    case "ready": {
      const slug = await slugOfRun(run.id);
      const guide = slug && (await findSavedGuide(slug));
      const title = "The research is finished.";
      // A later run for the same site can replace the guide this one wrote.
      if (!guide) {
        return (
          <Outcome tone="neutral" icon="ready" label="Finished" title={title}>
            <Link href={`/search?q=${encodeURIComponent(run.site)}`} className={buttonClass()}>
              Find the {run.appName} guide
            </Link>
          </Outcome>
        );
      }
      return (
        <Outcome
          tone="success"
          icon="ready"
          label={<StatusLabel guide={guide} />}
          title={guideStatus(guide).label === "ready" ? `${title} Your guide is ready.` : `${title} Some answers are missing.`}
          text={
            <div>
              <p>{statusSummary(guide)}</p>
              <TestedLine guide={guide} />
            </div>
          }
        >
          <Link href={`/guides/${slug}`} className={buttonClass()}>
            Read the {run.appName} guide
          </Link>
        </Outcome>
      );
    }
    case "no_outside_access": {
      const closed = ((await findWork(run.id)).get("closed") ?? []) as Closed[];
      return (
        <Outcome
          tone="warning"
          icon="warning"
          label="No outside access"
          title={`${run.appName} says outside developers cannot get OAuth access.`}
          text={
            <>
              <p className="text-muted">Checked {date}.</p>
              <ul className="space-y-4">
                {closed.map((c) => (
                  <li key={c.quote}>
                    {c.text}
                    <blockquote className="mt-1 border-l-2 border-border pl-3 text-sm text-muted">
                      “{c.quote}”
                    </blockquote>
                    {c.url && (
                      <a href={c.url} target="_blank" rel="noreferrer" className={`text-sm ${link}`}>
                        {c.url}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </>
          }
        >
          {elsewhere}
        </Outcome>
      );
    }
    case "not_enough_evidence":
      return (
        <Outcome
          tone="warning"
          icon="question"
          label="Not enough evidence"
          title="Not enough evidence for a guide."
          text={
            <p>
              We found no official page that explains how an outside developer gets OAuth access to{" "}
              {run.appName}. Checked {date}.
            </p>
          }
        >
          {elsewhere}
        </Outcome>
      );
    default:
      return (
        <Outcome
          tone="danger"
          icon="warning"
          label="Stopped"
          title="The run did not finish, so there is no guide."
          text={<p>{PROBLEMS[run.problem ?? ""] ?? "Something went wrong on our side."}</p>}
        >
          {researchMode() === "live" ? (
            <>
              <ConfirmButton site={run.site} name={run.appName}>
                Try again
              </ConfirmButton>
              <p className="mt-3 text-sm text-muted">
                Within a day, a new try reuses the pages already read. It counts as one of your{" "}
                {CAPS.runsPerVisitor} runs a day.
              </p>
            </>
          ) : (
            <Link href="/" className={buttonClass()}>
              Search again
            </Link>
          )}
        </Outcome>
      );
  }
}

type Closed = { text: string; quote: string; url?: string };
