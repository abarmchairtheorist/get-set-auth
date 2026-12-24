import { isOfficialPage, isOnDomain } from "../evidence.ts";
import type { Page } from "./types.ts";

/**
 * Decides whether another site belongs to the provider.
 *
 * A model may suggest a site, but only a link on an already trusted page can
 * earn trust, and code looks for that link. A separate check in stages.ts then
 * asks whether the page presents the site as the provider's own.
 */

export type TrustedSite = {
  /** What we now trust: one host, or one section of a shared host. */
  site: string;
  url: string;
  linkText: string;
  foundOn: string;
  /** The link with the text around it. */
  context: string;
};

const DEVELOPER_LINK =
  /\b(developers?|docs|documentation|api|apis|reference|sdk|console|dev portal|specification)\b/i;
const NOT_THE_PROVIDERS =
  /\b(partners?|integrations?|blog|community|forum|press|news|careers|follow us|customers?|case stud(y|ies))\b/i;

/** Social and publishing sites never count, whoever links to them. */
const NEVER =
  /(^|\.)(twitter|x|facebook|linkedin|instagram|youtube|youtu|tiktok|reddit|discord|medium|substack|stackoverflow|wikipedia|t|bit)\.(com|be|org|gg|me|ly|co)$/i;

/** Many owners share these hosts, so only the linked section is trusted. */
const SHARED_BY_PATH =
  /^(www\.)?(github\.com|gitlab\.com|bitbucket\.org|postman\.com|documenter\.getpostman\.com|sites\.google\.com|app\.swaggerhub\.com|notion\.so|storage\.googleapis\.com|s3\.amazonaws\.com)$/i;

export function trustScope(url: string): string | null {
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, pathname, port, username } = new URL(url);
  if (protocol !== "https:" || port || username) return null;
  if (!hostname.includes(".") || /^[\d.]+$/.test(hostname)) return null;
  if (NEVER.test(hostname)) return null;
  if (FILE.test(pathname)) return null;
  if (!SHARED_BY_PATH.test(hostname)) return hostname;
  // The owner's section, and the project too where the link names one.
  const section = pathname.split("/").filter(Boolean).slice(0, 2).join("/");
  return section ? `${hostname}/${section}` : null;
}

const FILE = /\.(svg|png|jpe?g|gif|webp|ico|css|js|woff2?|zip|mp4)$/i;

const same = (url: string) => url.replace(/#.*$/, "").replace(/\/$/, "");

/** The site a link leads to, if a trusted page has that link and it looks like developer docs. */
export function findTrustedSite(
  candidate: string,
  pages: Page[],
  domains: string[],
): TrustedSite | null {
  const site = trustScope(candidate);
  if (!site || isOnDomain(candidate, domains)) return null;

  for (const page of pages) {
    if (!isOfficialPage(page.url, domains)) continue;
    for (const link of page.text.matchAll(/\[([^\]]*)\]\((https:\/\/[^\s)]+)[^)]*\)/g)) {
      const [whole, linkText, url] = link;
      if (same(url) !== same(candidate)) continue;
      const about = `${linkText} ${new URL(url).hostname.replace(/\./g, " ")}`;
      if (!DEVELOPER_LINK.test(about) || NOT_THE_PROVIDERS.test(linkText)) continue;
      return {
        site,
        url,
        linkText,
        foundOn: page.url,
        context: page.text.slice(
          Math.max(0, link.index - 300),
          link.index + whole.length + 200,
        ),
      };
    }
  }
  return null;
}
