import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PretendNote } from "@/components/research/pretend-note";
import { Refresh } from "@/components/research/refresh";
import { researchMode } from "@/lib/mode";
import { pretendStage, STAGES } from "@/lib/pretend";
import { findRun } from "@/lib/runs";

export const metadata: Metadata = {
  title: "Pretend run",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4";

export default function RunPage({ params }: PageProps<"/runs/[id]">) {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <div className="max-w-[720px] space-y-6 wrap-anywhere">
        <Suspense fallback={<p className="text-muted">Opening the run.</p>}>
          <PretendRun params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function PretendRun({ params }: Pick<PageProps<"/runs/[id]">, "params">) {
  const { id } = await params;
  // This computer and the public site can share a database. Practice runs stay here.
  if (researchMode() !== "pretend") notFound();
  const run = await findRun(id);
  // Real runs do not exist yet. Showing one here would mislabel it.
  if (run?.status !== "pretend") notFound();
  const stage = pretendStage(run.createdAt, new Date());
  const over = stage === STAGES.length;

  return (
    <>
      <PretendNote title="Pretend run">
        This only shows how a run will look. Nothing is being researched, no sources are read
        and no guide will be made.
      </PretendNote>
      <div>
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
          Pretend run for {run.appName}
        </h1>
        <p className="mt-1 text-muted">
          Based on {run.site}.{" "}
          <Link href={`/search?q=${encodeURIComponent(run.site)}`} className={link}>
            Wrong app?
          </Link>
        </p>
      </div>
      <ol className="divide-y divide-border border-y border-border">
        {STAGES.map((name, i) => (
          <li
            key={name}
            aria-current={i === stage ? "step" : undefined}
            className="flex justify-between gap-4 py-3"
          >
            <span className={i === stage ? "font-medium" : "text-muted"}>
              {i + 1}. {name}
            </span>
            <span className="shrink-0 text-sm text-muted">
              {i < stage ? "Pretend, done" : i === stage ? "Pretend, now" : "Not started"}
            </span>
          </li>
        ))}
      </ol>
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
      {!over && <Refresh />}
    </>
  );
}
