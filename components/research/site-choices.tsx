import { Badge } from "@/components/ui/badge";
import { LetterTile, link } from "@/components/ui/box";
import { Icon } from "@/components/ui/icon";
import type { SiteChoice } from "@/lib/identify";
import { cleanName } from "@/lib/visitor";
import { ConfirmButton } from "./confirm-button";

const KIND = { main: "Main site", developer: "Developer site" };

export function SiteChoices({ sites }: { sites: SiteChoice[] }) {
  return (
    <ul className="space-y-3">
      {sites.map(({ site, name, kind, description, readable, from }) => {
        const askName = (cleanName(name) || site) === site;
        return (
          <li
            key={site}
            className={`flex flex-col gap-4 rounded-lg border border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 ${readable ? "bg-raised" : "bg-surface"}`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <LetterTile name={name} />
                <h3 className="type-name">{name}</h3>
                {kind && <Badge tone="neutral">{KIND[kind]}</Badge>}
              </div>
              <a
                href={`https://${site}`}
                target="_blank"
                rel="noreferrer"
                className={`mt-1.5 inline-block text-sm ${link}`}
              >
                {site}
              </a>
              {from && <p className="text-sm text-muted">{from} leads here.</p>}
              {readable ? (
                <p className="mt-0.5 text-sm text-muted">{description ?? "The site gives no description."}</p>
              ) : (
                <p className="mt-1 flex gap-2 text-sm">
                  <Icon name="warning" className="mt-0.5 text-warning-ink" />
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
