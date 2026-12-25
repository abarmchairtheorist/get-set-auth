import Link from "next/link";
import { LetterTile } from "@/components/ui/box";
import { stageTotal, totalText } from "@/lib/effort";
import { shortWait } from "@/lib/format";
import { keepUnits } from "@/lib/units";
import type { Guide } from "@/types/guide";
import { StatusLabel } from "./guide-status";

const grid = "grid gap-3 md:grid-cols-2";

/** Short values only. The guide has the full wording. */
export function GuideCards({ guides }: { guides: Guide[] }) {
  return (
    <ul className={grid}>
      {guides.map((guide) => {
        const testApp = totalText(stageTotal(guide.steps, "test_app"), true);
        return (
          <li key={guide.slug}>
            <Link
              href={`/guides/${guide.slug}`}
              className="block h-full rounded-lg border border-border bg-raised px-4 py-3.5 hover:border-accent"
            >
              <span className="flex items-center gap-2.5">
                <LetterTile name={guide.appName} />
                <span className="type-name min-w-0 flex-1">{guide.appName}</span>
                <StatusLabel guide={guide} />
              </span>
              <span className="mt-2.5 grid grid-cols-[1fr_1.9fr] sm:grid-cols-[1fr_2.4fr] gap-3 text-sm leading-[18px]">
                <span>
                  <span className="block text-xs leading-[18px] text-muted">Time to a test app</span>
                  {testApp}
                </span>
                <span>
                  <span className="block text-xs leading-[18px] text-muted">Approval wait</span>
                  {keepUnits(shortWait(guide, true))}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Apps without a guide. Each opens the site check, never research. */
export function TryCards({ names, on }: { names: string[]; on: boolean }) {
  return (
    <ul className={grid}>
      {names.map((app) => {
        const row = (
          <>
            <LetterTile name={app} />
            <span className="type-name">{app}</span>
            <span className="ml-auto text-sm text-muted">Not researched yet</span>
          </>
        );
        const shape = "flex items-center gap-2.5 rounded-lg px-3.5 py-2.5";
        return (
          <li key={app}>
            {on ? (
              <Link
                href={`/search?q=${encodeURIComponent(app)}`}
                className={`${shape} border border-border bg-surface hover:border-accent`}
              >
                {row}
              </Link>
            ) : (
              // No box, so it does not look like something to click.
              <div className={shape}>{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
