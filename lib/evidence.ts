import type { Evidence, Guide } from "../types/guide.ts";

/**
 * Evidence validation: is each claim entitled to its label?
 *
 * Run this after GuideSchema has accepted the structure.
 *   1. Provenance: labels match the sources they cite, and official sources
 *      are on a recognised provider domain.
 *   2. Quotes: every quote appears in the text of the page it cites.
 *   3. Support (Phase 2, not built): the quote actually supports the claim.
 *
 * Passing 1 and 2 shows a quote is real and where it came from. It does not
 * show that the claim is correct.
 */

export type EvidenceIssue = { path: string; message: string };

export type EvidenceContext = {
  /** Supplied by our code. Never read from the guide, which a model may have written. */
  recognisedDomains: string[];
  /** Text of each retrieved page, by source id. */
  pages: Record<string, string>;
};

export function isOnDomain(url: string, domains: string[]): boolean {
  const host = new URL(url).hostname;
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

function normalise(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function listEvidence(guide: Guide): [string, Evidence][] {
  const at = (path: string, items: { evidence: Evidence }[]) =>
    items.map((item, i): [string, Evidence] => [`${path}.${i}`, item.evidence]);

  return [
    ...at("prerequisites", guide.prerequisites),
    ...at(
      "readyToUse.items",
      guide.readyToUse.status === "available" ? guide.readyToUse.items : [],
    ),
    ...guide.steps.flatMap((s, i) => at(`steps.${i}.claims`, s.claims)),
    ...at("scopes", guide.scopes),
    ...at("verification", guide.verification),
    ...guide.verification.map((v, i): [string, Evidence] => [
      `verification.${i}.wait`,
      v.wait.evidence,
    ]),
    ...at("blockers", guide.blockers),
  ];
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
      !isOnDomain(source.url, recognisedDomains)
    ) {
      fail(
        `sources.${i}`,
        "An official source must be on a recognised provider domain",
      );
    }
  });

  for (const [path, { label, support, note }] of listEvidence(guide)) {
    const isOfficial = support.some(({ sourceId }) => {
      const source = sources.get(sourceId);
      return (
        source?.kind === "official" && isOnDomain(source.url, recognisedDomains)
      );
    });

    for (const { sourceId, quote } of support) {
      if (!sources.has(sourceId)) {
        fail(path, "Evidence cites a source that is not in the guide");
      } else if (!normalise(pages[sourceId] ?? "").includes(normalise(quote))) {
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

  guide.verification.forEach(({ wait }, i) => {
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
