import { startRun } from "@/app/search/actions";
import { Button } from "@/components/ui/button";
import type { SiteChoice } from "@/lib/identify";

export function SiteChoices({ sites }: { sites: SiteChoice[] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {sites.map(({ site, name, description, readable, from }) => (
        <li
          key={site}
          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
        >
          <div className="min-w-0 wrap-anywhere">
            <p className="font-semibold">{name}</p>
            <a
              href={`https://${site}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-accent underline underline-offset-4"
            >
              {site}
            </a>
            {from && <p className="text-sm text-muted">{from} leads here.</p>}
            <p className="mt-1 text-sm text-muted">
              {readable
                ? (description ?? "The site gives no description.")
                : "We could not read this site. Open it to check before you confirm."}
            </p>
          </div>
          <form action={startRun}>
            <input type="hidden" name="site" value={site} />
            <input type="hidden" name="name" value={name} />
            <Button type="submit" aria-label={`Yes, research ${site}`}>
              Yes, this one
            </Button>
          </form>
        </li>
      ))}
    </ul>
  );
}
