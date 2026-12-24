import shopify from "../guides/shopify.json" with { type: "json" };
import slack from "../guides/slack.json" with { type: "json" };
import swiggy from "../guides/swiggy.json" with { type: "json" };
import zoho from "../guides/zoho.json" with { type: "json" };
import type { Guide } from "../types/guide.ts";
import { GuideSchema } from "./schemas.ts";

/** Saved guides, in the order the home page shows them. A malformed file fails the build instead of reaching a page. */
export const guides: Guide[] = [slack, shopify, zoho, swiggy].map((g) => GuideSchema.parse(g));

export const findGuide = (slug: string) => guides.find((g) => g.slug === slug);

/** Matches an app name, or the address of its website or documentation. */
export function searchGuides(query: string, among: Guide[] = guides): Guide[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [];

  const host = hostOf(wanted);
  if (host) return among.filter((g) => hostsOf(g).some((h) => related(host, h)));

  const words = wanted.split(/\s+/);
  return among.filter(({ appName }) => {
    const name = appName.toLowerCase();
    return name.startsWith(wanted) || words.includes(name);
  });
}

/** The one guide a search clearly means: its exact name, or an address only it matches. */
export function guideFor(query: string, among: Guide[] = guides): Guide | null {
  const found = searchGuides(query, among);
  const wanted = query.trim().toLowerCase();
  const exact = hostOf(wanted) ? found : found.filter((g) => g.appName.toLowerCase() === wanted);
  return exact.length === 1 ? exact[0] : null;
}

/** The host in an address, with or without https://. Null for a plain name. */
export function hostOf(text: string): string | null {
  if (/\s/.test(text) || !text.includes(".")) return null;
  const url = /^https?:\/\//.test(text) ? text : `https://${text}`;
  return URL.canParse(url) ? new URL(url).hostname : null;
}

const hostsOf = ({ website, developerPortal, oauthDocs }: Guide) =>
  [website, developerPortal, oauthDocs].flatMap((url) =>
    url ? new URL(url).hostname : [],
  );

/** Same host, or one is a subdomain of the other. */
const related = (a: string, b: string) =>
  a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
