import { looksCutOff } from "./look-again.ts";
import type { Claim, Page } from "./types.ts";

/** The name an item starts with, such as "issues:create" in "- `issues:create` - Allows ...". */
const NAME = /^\s*(?:[|•*+-]\s*|#{1,6}\s+)?[`*]*([A-Za-z][\w:./-]*[\w*])[`*]*\s*(?:[-–—:|(]|$)/;
const nameOf = (item: string) => item.match(NAME)?.[1] ?? null;

/** Names listed together: bullets or table rows in a run, parts of one cell split by <br>, or a page's headings. */
function lists(text: string): string[][] {
  const headings: string[] = [];
  const found: string[][] = [headings, []];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const parts = line.split(/<br\s*\/?>/i);
    const name = nameOf(line);
    if (parts.length > 1) {
      // The first part also holds the rest of its table row.
      parts[0] = parts[0].slice(parts[0].lastIndexOf("|") + 1);
      found.push(parts.flatMap((part) => nameOf(part) ?? []), []);
    } else if (line.startsWith("#")) {
      if (name) headings.push(name);
      found.push([]);
    } else if (name && /^\s*[|•*+`-]/.test(line)) found[found.length - 1].push(name);
    // Anything else ends the list.
    else found.push([]);
  }
  return found;
}

/**
 * True when a list of scopes on an official page was not saved in full: it names a
 * scope the guide lacks, or our copy of the page was cut off. It may be wrong in the
 * safe direction only: the guide then says its list may be incomplete.
 */
export function missesScopes(names: string[], kept: Claim[], pages: Page[]): boolean {
  const known = new Set(names);
  const looksLikeScope = names.some((n) => /[:.]/.test(n)) ? /[:.]|^[a-z]+$/ : /^[a-z][a-z_:.-]*$/;
  return pages.some((page) => {
    if (page.kind !== "official") return false;
    if (looksCutOff(page) && kept.some((c) => c.pageId === page.id && c.topic === "scopes")) return true;
    return lists(page.text).some(
      (list) => list.some((n) => known.has(n)) && list.some((n) => !known.has(n) && looksLikeScope.test(n)),
    );
  });
}
