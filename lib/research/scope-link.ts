import { isOnDomain } from "../evidence.ts";
import type { Page } from "./types.ts";

const PATH = /^(?:(?:oauth|api)[-_])?scopes?(?:[-_](?:list|reference))?(?:\.md|\.html?)?$/i;
const TEXT = /\bscopes? (?:list|reference)\b|\b(?:list of|all|available) scopes\b/i;
const bare = (url: string) => url.replace(/[#?].*$/, "").replace(/\/$/, "");

/** The provider's own scope list, when an official page we read links to it. */
export function scopeListLink(pages: Pick<Page, "url" | "kind" | "text">[], site: string): string | null {
  for (const page of pages) {
    if (page.kind !== "official") continue;
    // An image looks like a link too, so what "!" starts is skipped.
    for (const [, text, address] of page.text.matchAll(/(?<!!)\[([^\][]*)\]\((https:\/\/[^)\s]+)\)/g)) {
      if (!URL.canParse(address) || !isOnDomain(address, [site])) continue;
      const url = bare(address);
      if (url === bare(page.url) || /\.(png|jpe?g|svg|gif)$/i.test(url)) continue;
      const last = new URL(url).pathname.split("/").at(-1) ?? "";
      if (!PATH.test(last) && !TEXT.test(text)) continue;
      // Some docs link to a plain text copy, "scopes.md", of a page people read without the ".md".
      return new URL(url).host === new URL(page.url).host && !/\.md$/i.test(bare(page.url)) ? url.replace(/\.md$/i, "") : url;
    }
  }
  return null;
}
