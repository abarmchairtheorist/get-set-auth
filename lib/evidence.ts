import type { CommunityWait, Evidence, Guide } from "../types/guide.ts";
import { reportCounts } from "./reports.ts";

/**
 * Evidence validation: is each claim entitled to its label?
 *
 * Run this after GuideSchema has accepted the structure.
 *   1. Provenance: labels match the sources they cite, and official sources
 *      are on a recognised provider domain.
 *   2. Quotes: every quote appears in the text of the page it cites.
 *
 * Passing both shows a quote is real and where it came from. Whether it
 * supports the claim is a separate model check in lib/research/stages.ts.
 */

export type EvidenceIssue = { path: string; message: string };

export type EvidenceContext = {
  /** Supplied by our code. Never read from the guide, which a model may have written. */
  recognisedDomains: string[];
  /** Text of each retrieved page, by source id. */
  pages: Record<string, string>;
};

/** Composio is the official source for what Composio offers, and for nothing else. */
const COMPOSIO_DOMAINS = ["composio.dev"];
const isComposioClaim = (path: string) =>
  path.startsWith("ownApp.") && !path.startsWith("ownApp.direct.");

/** True when the provider's docs state it, or we inferred it from a quote we can show. */
export const isSupported = ({ label, support }: Evidence) =>
  (label === "official" || label === "inferred") && support.length > 0;

/** An entry is a domain, or one section of a shared host such as "github.com/example". */
export function isOnDomain(url: string, domains: string[]): boolean {
  const { hostname, pathname } = new URL(url);
  return domains.some((entry) => {
    const slash = entry.indexOf("/");
    if (slash === -1) return hostname === entry || hostname.endsWith(`.${entry}`);
    const section = entry.slice(slash);
    return (
      hostname === entry.slice(0, slash) &&
      (pathname === section || pathname.startsWith(`${section}/`))
    );
  });
}

/** Forums and issue trackers on a provider's own domain hold users' posts, not the provider's word. */
const ISSUE_TRACKER =
  /^https?:\/\/(www\.)?(github|gitlab)\.com\/[^/]+\/[^/]+\/(-\/)?(issues|discussions|pull|merge_requests)(\/|$)|^https?:\/\/issuetracker\./i;
const COMMUNITY_URL = /^https?:\/\/(community|forums?|discuss)\.|\/(community|forums?|discuss(ions)?)(\/|$)/i;

export function isOfficialPage(url: string, domains: string[]): boolean {
  return isOnDomain(url, domains) && !COMMUNITY_URL.test(url) && !ISSUE_TRACKER.test(url);
}

/** True when the quote is on the page, ignoring spacing and Markdown marks. */
export function hasQuote(page: string, quote: string): boolean {
  return quoteContext(page, quote, 0) !== null;
}

/** The quote with the text around it, or null if it is not on the page. */
export function quoteContext(
  page: string,
  quote: string,
  characters: number,
): string | null {
  const text = normalise(page);
  const wanted = normalise(quote);
  const start = wanted.length > 0 ? text.indexOf(wanted) : -1;
  if (start === -1) return null;
  return text.slice(
    Math.max(0, start - characters),
    start + wanted.length + characters,
  );
}

/** Drops Markdown links, emphasis, code marks and table line breaks, keeping the words. */
export function plainText(text: string): string {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\*\*|`|\\/g, "");
}

/** Removes marks that differ between a page and an honest copy of its words. */
function normalise(text: string): string {
  return plainText(text)
    .replace(/(^|\s)[-*+•]\s/g, " ")
    .replace(/(^|\s)\d+\.\s/g, " ")
    .replace(/[*[\]]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function listEvidence(guide: Guide): [string, Evidence][] {
  const at = (path: string, items: { evidence: Evidence }[]) =>
    items.map((item, i): [string, Evidence] => [`${path}.${i}`, item.evidence]);

  return [
    ...(guide.ownApp
      ? [
          ...at("ownApp.direct", [guide.ownApp.direct]),
          ...at("ownApp.composio", guide.ownApp.composio),
          ...at("ownApp.directory", guide.ownApp.directory ? [guide.ownApp.directory] : []),
          ...at("ownApp.reasons", guide.ownApp.reasons ?? []),
        ]
      : []),
    ...at("prerequisites", guide.prerequisites),
    ...at(
      "readyToUse.items",
      guide.readyToUse.status === "available" ? guide.readyToUse.items : [],
    ),
    ...guide.steps.flatMap((s, i) => [
      ...at(`steps.${i}.claims`, s.claims),
      ...at(`steps.${i}.waiting`, s.waiting ? [s.waiting] : []),
      ...at(`steps.${i}.conflict`, s.conflict ? [s.conflict] : []),
    ]),
    ...at("scopes", guide.scopes),
    ...at("verification", guide.verification),
    ...guide.verification.map((v, i): [string, Evidence] => [
      `verification.${i}.wait`,
      v.wait.evidence,
    ]),
    ...guide.verification.flatMap(({ wait }, i) => {
      if (wait.status !== "estimate") return [];
      const { stages = [], total } = wait;
      const parts = [...stages.map((s) => s.covers), total?.longer, total?.without];
      return at(`verification.${i}.wait.parts`, parts.filter((p) => p !== undefined));
    }),
    ...guide.verification.flatMap((v, i) => [
      ...at(`verification.${i}.warning`, v.warning ? [v.warning] : []),
      ...at(`verification.${i}.claims`, v.claims ?? []),
      ...at(
        `verification.${i}.communityWait`,
        [...(v.communityWait?.reports ?? []), ...(v.communityWait?.context ?? [])].map(
          ({ support }) => ({ evidence: { label: "community", support, note: null } }),
        ),
      ),
    ]),
    ...at("blockers", guide.blockers),
  ];
}

/** The reports that may count, going by their dates. A later review of the guide is research too. */
export function countedReports(
  { sources, researchedAt, reviewedAt }: Pick<Guide, "sources" | "researchedAt" | "reviewedAt">,
  { reports }: CommunityWait,
): CommunityWait["reports"] {
  const copied = new Map(sources.map((s) => [s.id, s.retrievedAt]));
  return reports.filter(({ postedAt, support }) =>
    support.every(({ sourceId }) =>
      reportCounts({ postedAt, copiedAt: copied.get(sourceId) ?? null }, reviewedAt ?? researchedAt),
    ),
  );
}

export function checkEvidence(
  guide: Guide,
  { recognisedDomains, pages }: EvidenceContext,
): EvidenceIssue[] {
  const issues: EvidenceIssue[] = [];
  const fail = (path: string, message: string) => issues.push({ path, message });

  const sources = new Map(guide.sources.map((s) => [s.id, s]));

  guide.sources.forEach((source, i) => {
    if (
      source.kind === "official" &&
      !isOfficialPage(source.url, [...recognisedDomains, ...COMPOSIO_DOMAINS])
    ) {
      fail(
        `sources.${i}`,
        "An official source must be on a recognised provider domain, outside its forums",
      );
    }
  });

  for (const [path, { label, support, note }] of listEvidence(guide)) {
    const domains = isComposioClaim(path) ? COMPOSIO_DOMAINS : recognisedDomains;
    const isOfficial = support.some(({ sourceId }) => {
      const source = sources.get(sourceId);
      return (
        source?.kind === "official" &&
        isOfficialPage(source.url, domains)
      );
    });

    for (const { sourceId, quote } of support) {
      if (!sources.has(sourceId)) {
        fail(path, "Evidence cites a source that is not in the guide");
      } else if (!hasQuote(pages[sourceId] ?? "", quote)) {
        fail(path, "The quote does not appear in the source text");
      }
    }
    if (label === "official" && !isOfficial) {
      fail(path, "An official claim must quote an official source");
    }
    if (label === "community" && support.length === 0) {
      fail(path, "A community-reported claim must quote a source");
    }
    if ((label === "inferred" || label === "unknown") && note === null) {
      fail(path, `A claim labelled ${label} must explain why in its note`);
    }
  }

  guide.verification.forEach(({ wait, communityWait }, i) => {
    const posts = [...(communityWait?.reports ?? []), ...(communityWait?.context ?? [])];
    if (posts.flatMap((p) => p.support).some((s) => sources.get(s.sourceId)?.kind === "official")) {
      fail(`verification.${i}.communityWait`, "A community report must cite a community source");
    }
    if (communityWait && countedReports(guide, communityWait).length < communityWait.reports.length) {
      fail(`verification.${i}.communityWait`, "A counted report needs a date, and a copy at most 7 days older than the research");
    }
    if (
      wait.status === "estimate" &&
      wait.evidence.label !== "official" &&
      wait.evidence.label !== "community"
    ) {
      fail(
        `verification.${i}.wait`,
        "A wait time must come from an official or community source",
      );
    }
  });

  if (guide.readyToUse.status === "available") {
    guide.readyToUse.items.forEach(({ evidence }, i) => {
      if (evidence.label !== "official") {
        fail(
          `readyToUse.items.${i}`,
          "Ready-to-use items need official confirmation that the provider supports them",
        );
      }
    });
  }

  return issues;
}
