import Link from "next/link";
import { approvalWaitSummary, formatEffort, stageEffort } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { StatusLabel } from "./guide-status";

const card = "block h-full rounded-md border border-border p-4 hover:bg-surface";

export function GuideCards({ guides }: { guides: Guide[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {guides.map((guide) => {
        const testApp = stageEffort(guide.steps, "test_app");
        const { wait, route, advice } = approvalWaitSummary(guide);
        return (
          <li key={guide.slug}>
            <Link href={`/guides/${guide.slug}`} className={card}>
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{guide.appName}</span>
                <span className="text-sm">
                  <StatusLabel guide={guide} />
                </span>
              </span>
              <span className="mt-3 block text-sm text-muted">Working test app</span>
              <span className="block">
                {testApp ? `${formatEffort(testApp)} (our estimate)` : "Unknown"}
              </span>
              <span className="mt-2 block text-sm text-muted">Approval wait</span>
              <span className="block">{wait}</span>
              {advice && <span className="block">{advice} (our advice)</span>}
              {route && <span className="block text-sm text-muted">For: {route}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Apps without a guide. Each opens the site check, never research. */
export function TryCards({ names }: { names: string[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {names.map((name) => (
        <li key={name}>
          <Link href={`/search?q=${encodeURIComponent(name)}`} className={card}>
            <span className="block font-semibold">{name}</span>
            <span className="text-sm text-muted">Not researched yet</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
