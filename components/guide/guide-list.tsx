import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { Guide } from "@/types/guide";

type Props = {
  guides: Guide[];
  /** Apps we plan to cover. Listed without a link. */
  planned?: string[];
};

export function GuideList({ guides, planned = [] }: Props) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {guides.map((guide) => (
        <li key={guide.slug}>
          <Link
            href={`/guides/${guide.slug}`}
            className="flex flex-wrap items-baseline justify-between gap-x-4 py-3 hover:bg-surface"
          >
            <span className="font-medium text-accent underline underline-offset-4">
              {guide.appName} OAuth setup
            </span>
            <span className="text-sm text-muted">
              Researched {formatDate(guide.researchedAt)}
            </span>
          </Link>
        </li>
      ))}
      {planned.map((name) => (
        <li
          key={name}
          className="flex flex-wrap items-baseline justify-between gap-x-4 py-3"
        >
          <span className="font-medium">{name}</span>
          <span className="text-sm text-muted">Not researched yet</span>
        </li>
      ))}
    </ul>
  );
}
