import type { SiteChoice } from "@/lib/identify";
import { cleanName } from "@/lib/visitor";
import { ConfirmButton } from "./confirm-button";

const KIND = { main: "Main site. ", developer: "Developer site. " };

export function SiteChoices({ sites }: { sites: SiteChoice[] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {sites.map(({ site, name, kind, description, readable, from }) => (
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
              {kind && KIND[kind]}
              {readable
                ? (description ?? "The site gives no description.")
                : "We could not read this site. Open it to check before you confirm."}
              {(cleanName(name) || site) === site &&
                " We will look for the app’s name on its official pages."}
            </p>
          </div>
          <ConfirmButton site={site} name={cleanName(name) || site} askName={(cleanName(name) || site) === site}>
            Yes, this one
          </ConfirmButton>
        </li>
      ))}
    </ul>
  );
}
