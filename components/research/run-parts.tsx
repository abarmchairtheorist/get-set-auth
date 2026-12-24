import Link from "next/link";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { STAGES } from "@/lib/pretend";
import type { RunSource } from "@/lib/runs";

const link = "text-accent underline underline-offset-4";

export function RunTitle({ title, site }: { title: string; site: string }) {
  return (
    <div>
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-muted">
        Based on {site}.{" "}
        <Link href={`/search?q=${encodeURIComponent(site)}`} className={link}>
          Wrong app?
        </Link>
      </p>
    </div>
  );
}

export function StageList({
  stage,
  words,
}: {
  stage: number;
  words: { done: string; now: string };
}) {
  return (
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
            {i < stage ? words.done : i === stage ? words.now : "Not started"}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function RunSources({ sources }: { sources: RunSource[] }) {
  if (sources.length === 0) return null;
  return (
    <section>
      <h2 className="font-semibold">
        Pages read ({sources.length})
      </h2>
      <ul className="mt-2 divide-y divide-border border-y border-border">
        {sources.map((s) => (
          <li key={s.id} className="py-3 text-sm">
            <EvidenceLabel label={s.kind} />{" "}
            <a href={s.url} target="_blank" rel="noreferrer" className={link}>
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
