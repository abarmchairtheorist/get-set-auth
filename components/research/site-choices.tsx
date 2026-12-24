import { Icon } from "@/components/ui/icon";
import type { SiteChoice } from "@/lib/identify";
import { cleanName } from "@/lib/visitor";
import { ConfirmButton } from "./confirm-button";

const KIND = { main: "Main site", developer: "Developer site" };

export function SiteChoices({ sites }: { sites: SiteChoice[] }) {
  return (
    <ul className="space-y-4">
      {sites.map(({ site, name, kind, description, readable, from }) => {
        const askName = (cleanName(name) || site) === site;
        return (
          <li
            key={site}
            className={`flex flex-col gap-4 rounded-md border border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6 ${readable ? "bg-raised" : "bg-surface"}`}
          >
            <div className="min-w-0">
              {kind && <p className="text-sm font-medium text-accent">{KIND[kind]}</p>}
              <h3 className="type-headline">{name}</h3>
              <a
                href={`https://${site}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-sm text-accent underline underline-offset-4"
              >
                {site}
              </a>
              {from && <p className="text-sm text-muted">{from} leads here.</p>}
              {readable ? (
                <p className="mt-2 text-muted">{description ?? "The site gives no description."}</p>
              ) : (
                <p className="mt-2 flex gap-2">
                  <Icon name="warning" className="mt-1 text-warning" />
                  We could not read this site. Open it to check before you confirm.
                </p>
              )}
              {askName && (
                <p className="mt-1 text-sm text-muted">
                  We will look for the app’s name on its official pages.
                </p>
              )}
            </div>
            <ConfirmButton
              site={site}
              name={cleanName(name) || site}
              askName={askName}
              variant={readable ? "primary" : "secondary"}
            >
              Yes, this one
            </ConfirmButton>
          </li>
        );
      })}
    </ul>
  );
}
