import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

/**
 * Opens a website a visitor named, to show its name and description before they
 * confirm it. The address comes from a stranger, so only public https sites are
 * opened, every redirect is checked again, and time and size are limited.
 */

export type OpenedSite =
  | { status: "open"; site: string; name: string | null; description: string | null }
  /** The site exists but would not let us read it. */
  | { status: "unreadable"; site: string; code?: number }
  | { status: "not_found" };

const TIMEOUT_MS = 8000;
const MAX_CHARACTERS = 500_000;
const MAX_REDIRECTS = 5;

/** Reserved for private networks and tests. */
const PRIVATE_NAME = /\.(local|localhost|internal|intranet|lan|home|corp|test|invalid|example|onion|arpa)$/;
/** Shared by many owners, so confirming one would trust all of them. */
const SHARED_NAME =
  /^((gov|govt|co|com|org|net|ac|edu|nic)\.[a-z]{2}|github\.io|gitlab\.io|vercel\.app|netlify\.app|pages\.dev|workers\.dev|herokuapp\.com|web\.app)$/;

/** The site an address belongs to, without "www.". Null if we should not open it. */
export function siteOf(address: string): string | null {
  const text = address.trim();
  const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  if (/\s/.test(text) || !URL.canParse(url)) return null;
  const { hostname, port, username, password } = new URL(url);
  const host = hostname.replace(/\.$/, "").replace(/^www\./, "");
  if (port || username || password) return null;
  if (!host.includes(".") || isIP(host) || host.startsWith("[")) return null;
  if (PRIVATE_NAME.test(host) || SHARED_NAME.test(host)) return null;
  return host;
}

const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]] as const) {
  blocked.addSubnet(address, prefix, "ipv6");
}
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) return !blocked.check(address, "ipv4");
  if (isIP(address) !== 6) return false;
  return publicV6.check(address, "ipv6") && !blocked.check(address, "ipv6");
}

/** Checked at connection time, so a name cannot change its address after a check. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, found) => {
    const addresses = (found ?? []) as LookupAddress[];
    if (error) return callback(error, "", 0);
    if (addresses.length === 0 || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new Error("Not a public address"), "", 0);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

export type Fetched = { status: number; location?: string; html: string };

/** One request to a public address. Reads only the kind of file asked for. */
export function fetchPublic(
  url: string,
  signal: AbortSignal,
  accept: "text/html" | "application/json" = "text/html",
): Promise<Fetched> {
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        lookup: publicLookup,
        signal,
        agent: false,
        headers: {
          accept,
          "accept-encoding": "identity",
          "accept-language": "en",
          "user-agent": "Mozilla/5.0 (compatible; SitePreview/1.0)",
        },
      },
      (response) => {
        const { statusCode: status = 0, headers } = response;
        let html = "";
        const done = () => {
          resolve({ status, location: headers.location, html });
          response.destroy();
        };
        const wanted = accept === "text/html" ? "html" : "json";
        if (headers.location || !(headers["content-type"] ?? "").includes(wanted)) return done();
        response.setEncoding("utf8");
        response.on("data", (chunk: string) => {
          html += chunk;
          if (html.length > MAX_CHARACTERS || /<\/head>/i.test(html)) done();
        });
        response.on("end", done);
        response.on("error", reject);
      },
    );
    req.on("error", reject);
    req.end();
  });
}

export async function openSite(site: string, fetchPage: typeof fetchPublic = fetchPublic, timeoutMs = TIMEOUT_MS): Promise<OpenedSite> {
  const signal = AbortSignal.timeout(timeoutMs);
  let url = `https://${site}/`;
  let current = site;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const page = await fetchPage(url, signal);
      if (page.status >= 300 && page.status < 400 && page.location) {
        const next = new URL(page.location, url);
        const nextSite = siteOf(next.href);
        if (!nextSite) return { status: "unreadable", site: current };
        next.protocol = "https:";
        url = next.href;
        current = nextSite;
        continue;
      }
      if (page.status !== 200) return { status: "unreadable", site: current, code: page.status };
      const { name, description } = describe(page.html);
      return { status: "open", site: current, name: name && shortName(name, current), description };
    }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOTFOUND" || (error as Error).message === "Not a public address") {
      return { status: "not_found" };
    }
  }
  return { status: "unreadable", site: current };
}

/** The parts of a page title, such as "Pricing" and "Example" in "Pricing | Example". */
export const shortNameParts = (title: string) =>
  title.split(/\s+[|·•–—-]\s+|:\s+/).filter(Boolean);

/** "Ramp Network | Buy crypto" becomes "Ramp Network". Prefers the part the address repeats. */
export function shortName(title: string, site: string): string {
  const parts = shortNameParts(title);
  const letters = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const address = letters(site);
  return (
    parts.find((part) => letters(part) && address.includes(letters(part))) ?? parts[0] ?? title
  );
}

/** The site's own name and description. Shown as plain text only. */
export function describe(html: string): { name: string | null; description: string | null } {
  const meta = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const attribute = (name: string) =>
      tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
    const key = attribute("property") ?? attribute("name");
    const value = attribute("content");
    if (key && value) {
      const id = (key[2] ?? key[3]).toLowerCase();
      if (!meta.has(id)) meta.set(id, value[2] ?? value[3]);
    }
  }
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  return {
    name: tidy(meta.get("og:site_name") || title, 60),
    description: tidy(meta.get("description") || meta.get("og:description"), 160),
  };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function tidy(text: string | undefined, limit: number): string | null {
  const plain = (text ?? "")
    .replace(/&#(x?)([0-9a-f]{1,6});/gi, (whole, hex, code) => {
      const point = parseInt(code, hex ? 16 : 10);
      return point > 31 && point <= 0x10ffff ? String.fromCodePoint(point) : whole;
    })
    .replace(/&(\w+);/g, (whole, name) => ENTITIES[name] ?? whole)
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return null;
  return plain.length > limit ? `${plain.slice(0, limit - 1).trimEnd()}…` : plain;
}
