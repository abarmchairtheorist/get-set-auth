import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { approvalWaitSummary, formatEffort, stageEffort } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { StatusLabel } from "./guide-status";

const card = "group block h-full rounded-md border border-border p-4 transition-colors hover:border-accent";
const name = "type-title transition-colors group-hover:text-accent";

export function GuideCards({ guides }: { guides: Guide[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {guides.map((guide) => {
        const testApp = stageEffort(guide.steps, "test_app");
        const { wait, route, advice } = approvalWaitSummary(guide);
        return (
          <li key={guide.slug}>
            <Link href={`/guides/${guide.slug}`} className={`${card} bg-raised`}>
              <span className="flex items-center justify-between gap-3">
                <span className={name}>{guide.appName}</span>
                <StatusLabel guide={guide} />
              </span>
              <span className="mt-3 grid grid-cols-[2fr_3fr] gap-4 border-t border-border pt-3">
                <span>
                  <span className="block text-sm font-medium text-muted">Time to a test app</span>
                  <span className="mt-1 block">
                    {testApp ? `${formatEffort(testApp)} (our estimate)` : "Unknown"}
                  </span>
                </span>
                <span>
                  <span className="block text-sm font-medium text-muted">Approval wait</span>
                  <span className="mt-1 block">{wait}</span>
                  {advice && <span className="block">{advice} (our advice)</span>}
                  {route && <span className="mt-1 block text-sm text-muted">For: {route}</span>}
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
export function TryCards({ names }: { names: string[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {names.map((app) => (
        <li key={app}>
          <Link href={`/search?q=${encodeURIComponent(app)}`} className={`${card} bg-surface`}>
            <span className="flex items-center justify-between gap-4">
              <span>
                <span className={`block ${name}`}>{app}</span>
                <span className="text-sm text-muted">Not researched yet</span>
              </span>
              <Icon name="right" size={20} className="text-muted" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
