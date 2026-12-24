import { fetchPublic, openSite, siteOf, type OpenedSite } from "./site.ts";

/**
 * Looks for a company's own developer site, on the same domain as its main site.
 * Free: it only opens public addresses, with the same checks as any other site.
 * The same few addresses are tried for every company.
 */

const USUAL = ["developers", "developer", "docs", "api", "mcp"];

/** An extra site must not keep the visitor waiting. */
const PATIENCE_MS = 4000;

const NAMED_FOR_DEVELOPERS = /^developers?\./;
const FOR_DEVELOPERS = /\b(developers?|apis?|sdks?|oauth|mcp|documentation|api reference)\b/i;

export type DeveloperSite = { site: string; description: string | null };

/** What we already know about the main site. */
type Main = { site: string; readable: boolean; name: string | null; description: string | null };

type Tools = {
  open?: (site: string) => Promise<OpenedSite>;
  /** True if the site publishes OAuth details for apps, at the standard address. */
  signIn?: (site: string) => Promise<boolean>;
};

const within = (site: string, main: string) => site.endsWith(`.${main}`);

/** `suggested` is only a hint. It has to pass the same checks as the usual addresses. */
export async function findDeveloperSite(
  { site: main, ...home }: Main,
  suggested: string | null = null,
  { open = (site) => openSite(site, undefined, PATIENCE_MS), signIn = publishesSignIn }: Tools = {},
): Promise<DeveloperSite | null> {
  const hint = suggested ? siteOf(suggested) : null;
  const candidates = [...new Set([hint, ...USUAL.map((part) => `${part}.${main}`)])].filter(
    (site): site is string => site !== null && within(site, main),
  );
  const checked = await Promise.all(
    candidates.map(async (candidate): Promise<DeveloperSite | null> => {
      const result = await open(candidate);
      if (result.status === "not_found" || !within(result.site, main)) return null;
      if (result.status === "open") {
        const { name, description } = result;
        // Some companies answer every address with their home page.
        const sameAsHome = home.readable && name === home.name && description === home.description;
        return !sameAsHome &&
          (NAMED_FOR_DEVELOPERS.test(result.site) ||
            FOR_DEVELOPERS.test(`${name ?? ""} ${description ?? ""}`))
          ? { site: result.site, description }
          : null;
      }
      // Sign-in details alone are weak proof, so they count only when the main site,
      // which usually has the documentation too, cannot be read.
      if (home.readable) return null;
      // 401 and 404 only mean there is no public front page. Anything else, such as
      // 403, is a refusal, so we ask that site for nothing more.
      if (result.code !== 401 && result.code !== 404) return null;
      return (await signIn(result.site))
        ? { site: result.site, description: "It publishes sign-in details for apps." }
        : null;
    }),
  );
  return checked.find((site) => site !== null) ?? null;
}

/** RFC 8414 and RFC 9728: public details that a service publishes for apps to read. */
async function publishesSignIn(site: string): Promise<boolean> {
  for (const file of ["oauth-authorization-server", "oauth-protected-resource"]) {
    try {
      const page = await fetchPublic(
        `https://${site}/.well-known/${file}`,
        AbortSignal.timeout(5000),
        "application/json",
      );
      if (page.status !== 200) continue;
      const data = JSON.parse(page.html);
      if (typeof (data.authorization_endpoint ?? data.resource) === "string") return true;
    } catch {
      // No details there, or not readable.
    }
  }
  return false;
}
