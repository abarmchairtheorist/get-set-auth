import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/research/confirm-button";
import { PretendNote, StandInNote } from "@/components/research/pretend-note";
import { Refresh } from "@/components/research/refresh";
import { RunSources, RunTitle, StageList } from "@/components/research/run-parts";
import { formatDate } from "@/lib/format";
import { CAPS } from "@/lib/limits";
import { researchMode, usesStandIns } from "@/lib/mode";
import { pretendStage, STAGES } from "@/lib/pretend";
import { findRun, findWork, runSources, slugOfRun, type Run } from "@/lib/runs";

export const metadata: Metadata = {
  title: "Research run",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4";

export default function RunPage({ params }: PageProps<"/runs/[id]">) {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px] space-y-6 wrap-anywhere">
        <Suspense fallback={<p className="text-muted">Opening the run.</p>}>
          <AnyRun params={params} />
        </Suspense>
      </div>
    </main>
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
      <StageList stage={stage} words={{ done: "Pretend, done", now: "Pretend, now" }} />
      <div role="status">
        {over && (
          <p>
            <span className="font-semibold">The pretend run is over. No guide was made.</span>{" "}
            <Link href="/" className={link}>
              Search again
            </Link>
          </p>
        )}
      </div>
      {!over && <Refresh everyMs={1500} />}
    </>
  );
}

async function RealRun({ run }: { run: Run }) {
  const sources = await runSources(run.id);
  const going = run.status === "researching";
  return (
    <>
      <StandInNote show={usesStandIns()} />
      <RunTitle
        title={going ? `Researching ${run.appName}` : `Research on ${run.appName}`}
        site={run.site}
      />
      <div role="status">
        {going ? (
          <p>
            Step {run.stage + 1} of {STAGES.length}: {STAGES[run.stage]}. This can take up to{" "}
            {CAPS.runMinutes} minutes. You can leave and come back to this address.
          </p>
        ) : (
          <Ending run={run} />
        )}
      </div>
      {going && <StageList stage={run.stage} words={{ done: "Done", now: "Now" }} />}
      <RunSources sources={sources} />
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

async function Ending({ run }: { run: Run }) {
  const date = formatDate((run.finishedAt ?? run.createdAt).toISOString());
  switch (run.status) {
    case "ready": {
      const slug = await slugOfRun(run.id);
      return (
        <p>
          <span className="font-semibold">The research is finished.</span>{" "}
          {slug && (
            <Link href={`/guides/${slug}`} className={link}>
              Read the {run.appName} guide
            </Link>
          )}
        </p>
      );
    }
    case "no_outside_access": {
      const closed = ((await findWork(run.id)).get("closed") ?? []) as Closed[];
      return (
        <div className="space-y-4">
          <p className="font-semibold">
            {run.appName} says outside developers cannot get OAuth access. Checked {date}.
          </p>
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
        </div>
      );
    }
    case "not_enough_evidence":
      return (
        <p>
          <span className="font-semibold">Not enough evidence for a guide.</span> We found no
          official page that explains how an outside developer gets OAuth access to{" "}
          {run.appName}. Checked {date}.
        </p>
      );
    default:
      return (
        <div className="space-y-4">
          <p>
            <span className="font-semibold">The run did not finish, so there is no guide.</span>{" "}
            {PROBLEMS[run.problem ?? ""] ?? "Something went wrong on our side."}
          </p>
          {researchMode() === "live" && (
            <>
              <ConfirmButton site={run.site} name={run.appName}>
                Try again
              </ConfirmButton>
              <p className="text-sm text-muted">
                Within a day, a new try reuses the pages already read. It counts as one of your{" "}
                {CAPS.runsPerVisitor} runs a day.
              </p>
            </>
          )}
        </div>
      );
  }
}

type Closed = { text: string; quote: string; url?: string };
