import type { Guide } from "../types/guide.ts";
import { findDeveloperSite } from "./developer-site.ts";
import { searchGuides } from "./guides.ts";
import { hostOf } from "./host.ts";
import type { Limit } from "./limits.ts";
import { openSite, siteOf, type OpenedSite } from "./site.ts";

/** One site for the visitor to confirm. */
export type SiteChoice = {
  /** What a run is tied to, such as "spotify.com". */
  site: string;
  name: string;
  /** Null for an address the visitor typed, unless we found its developer site too. */
  kind: "main" | "developer" | null;
  /** From the site itself. Null when the site gave none or could not be read. */
  description: string | null;
  readable: boolean;
  /** The address we started from, when it led to a different site. */
  from: string | null;
};

export type Identified =
  | { kind: "empty" }
  | { kind: "guides"; guides: Guide[] }
  | { kind: "sites"; sites: SiteChoice[] }
  | { kind: "unknown_name" }
  /** The name could not be looked up. A website still works. */
  | { kind: "no_lookup"; reason: Limit | "service" }
  | { kind: "bad_address" }
  | { kind: "site_not_found" };

export type Suggestion = { name: string; site: string; developerSite?: string | null };
export type Suggested = Suggestion[] | { unavailable: Limit | "service" };

type Tools = {
  guides: Guide[];
  /** Turns a name into possible sites. It may cost money, so it is asked last. */
  suggest: (name: string) => Promise<Suggested>;
  open?: (site: string) => Promise<OpenedSite>;
  developer?: typeof findDeveloperSite;
};

/** Works out which site a search means. It never starts research. */
export async function identify(
  query: string,
  { guides, suggest, open = openSite, developer = findDeveloperSite }: Tools,
): Promise<Identified> {
  const text = query.trim();
  if (!text) return { kind: "empty" };

  const known = searchGuides(text, guides);
  if (known.length > 0) return { kind: "guides", guides: known };

  const typedAddress = hostOf(text.toLowerCase()) !== null;
  let wanted: { name: string | null; site: string; developerSite?: string | null }[];
  if (typedAddress) {
    const site = siteOf(text);
    if (!site) return { kind: "bad_address" };
    wanted = [{ name: null, site }];
  } else {
    const suggested = await suggest(text);
    if ("unavailable" in suggested) return { kind: "no_lookup", reason: suggested.unavailable };
    wanted = suggested;
    if (wanted.length === 0) return { kind: "unknown_name" };
  }

  const opened = await Promise.all(
    wanted.map(async ({ name, site, developerSite }): Promise<SiteChoice[]> => {
      const result = await open(site);
      if (result.status === "not_found") return [];
      // spotify.com opens open.spotify.com. Keep the whole site, or the run
      // could not use developer.spotify.com.
      if (result.site.endsWith(`.${site}`)) result.site = site;
      const readable = result.status === "open";
      const home = readable ? result : { name: null, description: null };
      const found = await developer({ ...home, site: result.site, readable }, developerSite);
      const main: SiteChoice = {
        site: result.site,
        kind: typedAddress && !found ? null : "main",
        name: name ?? (result.status === "open" ? result.name : null) ?? result.site,
        description: result.status === "open" ? result.description : null,
        readable: result.status === "open",
        from: result.site === site ? null : site,
      };
      if (!found) return [main];
      const own: SiteChoice = {
        site: found.site,
        kind: "developer",
        name: main.name === main.site ? found.site : main.name,
        description: found.description,
        readable: true,
        from: null,
      };
      // Research on a site that refuses us would find nothing, so it goes last.
      return main.readable ? [main, own] : [own, main];
    }),
  );
  const sites = [...new Map(opened.flat().map((s) => [s.site, s])).values()];
  if (sites.length === 0) return { kind: typedAddress ? "site_not_found" : "unknown_name" };

  // An old address can lead to a site we already have a guide for.
  const led = sites.flatMap((s) => searchGuides(s.site, guides));
  if (typedAddress && led.length > 0) return { kind: "guides", guides: led };
  return { kind: "sites", sites };
}
