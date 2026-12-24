import { shortNameParts } from "../site.ts";
import type { Page } from "./types.ts";

/**
 * Finds an app's name on its own pages, for when the site's front page gave none.
 * Plain code, so it costs nothing. It returns null instead of guessing.
 */

/** Parts of an address that say what a site is for, not whose it is. */
const GENERIC = new Set(
  "www api apis docs doc dev developer developers mcp app apps help support portal auth account accounts platform open cloud co com net org gov ac".split(" "),
);

const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** What a page calls its site: the publisher, the site name and the parts of its title. */
function labels({ title, text }: Page): string[] {
  const meta = [...text.slice(0, 5000).matchAll(/^meta-(?:publisher|og:site_name|application-name): *(.+)$/gm)];
  return [...meta.map((m) => m[1].trim()), ...shortNameParts(title)];
}

/** The start of a label that the test accepts, so "Swiggy Builders Club" can give "Swiggy". */
function startOf(label: string, accepts: (start: string) => boolean): string | null {
  const words = label.split(/\s+/);
  for (let n = 1; n <= words.length; n++) {
    const start = words.slice(0, n).join(" ");
    if (accepts(letters(start))) return start;
  }
  return null;
}

/** The spelling most pages use. Two pages must agree, unless only one was read. */
function agreed(pages: Page[], accepts: (start: string) => boolean): string | null {
  const official = pages.filter((p) => p.kind === "official");
  const votes = new Map<string, number>();
  const spellings = new Map<string, number>();
  for (const page of official) {
    const found = labels(page).flatMap((label) => startOf(label, accepts) ?? []);
    for (const key of new Set(found.map(letters))) votes.set(key, (votes.get(key) ?? 0) + 1);
    for (const name of new Set(found)) spellings.set(name, (spellings.get(name) ?? 0) + 1);
  }
  const [best] = [...votes].sort((a, b) => b[1] - a[1]);
  if (!best || best[1] < Math.min(2, official.length)) return null;
  const same = [...spellings].filter(([name]) => letters(name) === best[0]);
  return same.sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * The name to use for a site we only know by its address. A name the visitor typed
 * counts only if the site's own pages use it too, because anyone can type anything.
 */
export function appNameFrom(site: string, pages: Page[], typed: string | null): string | null {
  const wanted = letters(typed ?? "");
  const confirmed = wanted ? agreed(pages, (start) => start === wanted) : null;
  if (confirmed) return confirmed;
  const parts = site.split(".").slice(0, -1).map(letters).filter((p) => p.length > 1 && !GENERIC.has(p));
  return agreed(pages, (start) => parts.includes(start));
}
