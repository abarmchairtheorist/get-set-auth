import { isOnDomain } from "../evidence.ts";
import type { Evidence, Guide } from "../../types/guide.ts";
import type { Statement } from "./stages.ts";
import type {
  CheckedClaims,
  Claim,
  Draft,
  Page,
  Provider,
  Verdict,
} from "./types.ts";

type Wait = Draft["verification"][number]["wait"];

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50)
    .replace(/-$/, "") || "item";

/** The published times are checked. The total in days is our arithmetic. */
const describeWait = (wait: Wait) =>
  wait.status === "estimate"
    ? wait.note || null
    : wait.status === "not_required"
      ? "No provider review is needed"
      : null;

/** Every sentence in the draft that cites a claim, ready for the support check. */
export function draftStatements(draft: Draft, claims: Claim[]): Statement[] {
  const quotes = new Map(
    claims.map(({ id, text, quote }) => [id, `${text}\nQuote: ${quote}`]),
  );
  const statements: Statement[] = [];
  const add = (id: string, text: string | null, ids: string[]) => {
    const evidence = ids.flatMap((claimId) => quotes.get(claimId) ?? []);
    if (text && evidence.length > 0) {
      statements.push({ id, text, evidence: evidence.join("\n") });
    }
  };

  draft.prerequisites.forEach((p, i) => add(`prerequisite-${i}`, p.text, p.claimIds));
  draft.steps.forEach((s, i) => add(`step-${i}`, s.description, s.claimIds));
  draft.scopes.forEach((s, i) => add(`scope-${i}`, `${s.name}: ${s.purpose}`, s.claimIds));
  draft.blockers.forEach((b, i) =>
    add(`blocker-${i}`, `${b.title}. ${b.detail}`, b.claimIds),
  );
  draft.readyToUse.forEach((r, i) =>
    add(
      `ready-${i}`,
      `The provider supports creating an app from ${r.kind === "app_manifest" ? "an app manifest" : "a pre-filled link"}`,
      r.claimIds,
    ),
  );
  draft.verification.forEach((v, i) => {
    if (v.required !== "unknown") {
      add(
        `verification-${i}`,
        `${v.condition}: provider review is ${v.required === "yes" ? "required" : "not required"}`,
        v.claimIds,
      );
    }
    add(`wait-${i}`, describeWait(v.wait), v.wait.claimIds);
  });
  return statements;
}

/**
 * Turns the draft into a guide. Quotes, URLs, dates and labels come from the
 * saved research, never from the draft. A statement that failed its support
 * check is marked unverified, or replaced by "unknown" where that is possible.
 */
export function buildGuide(input: {
  provider: Provider;
  pages: Page[];
  checked: CheckedClaims;
  draft: Draft;
  verdicts: Map<string, Verdict>;
  researchedAt: string;
}): Guide {
  const { provider, pages, checked, draft, verdicts, researchedAt } = input;
  const claims = new Map(checked.kept.map((claim) => [claim.id, claim]));
  const pageById = new Map(pages.map((page) => [page.id, page]));
  const cited = new Set<string>();
  const unverified = [...draft.unknowns];

  const evidenceFor = (ids: string[], note: string | null): Evidence => {
    const found = [...new Set(ids)].flatMap((id) => claims.get(id) ?? []);
    if (found.length === 0) {
      return {
        label: "inferred",
        support: [],
        note: note ?? "Our conclusion. No source states this directly.",
      };
    }
    found.forEach((claim) => cited.add(claim.pageId));
    const official = found.every(
      (claim) => pageById.get(claim.pageId)?.kind === "official",
    );
    return {
      label: official ? "official" : "community",
      support: found.map(({ pageId, quote }) => ({ sourceId: pageId, quote })),
      note,
    };
  };

  /** Why a statement failed, or null if it passed or cites nothing to check. */
  const failure = (id: string, evidence: Evidence): string | null => {
    if (evidence.support.length === 0) return null;
    const verdict = verdicts.get(id);
    if (verdict?.verdict === "supported") return null;
    return verdict?.reason || "The support check returned no verdict";
  };

  const checkedEvidence = (id: string, text: string, ids: string[]): Evidence => {
    const evidence = evidenceFor(ids, null);
    const reason = failure(id, evidence);
    if (reason === null) return evidence;
    unverified.push({ statement: text, reason });
    return { ...evidence, label: "unverified", note: reason };
  };

  const buildWait = (
    wait: Wait,
    i: number,
  ): Guide["verification"][number]["wait"] => {
    const evidence = evidenceFor(wait.claimIds, wait.note || null);
    const unknown = (note: string) => ({
      status: "unknown" as const,
      evidence: { label: "unknown" as const, support: [], note },
    });

    if (wait.status === "unknown") return unknown(wait.note || "Not established.");
    if (wait.status === "not_published") {
      return {
        status: "not_published",
        evidence: {
          label: "unknown",
          support: [],
          note: `No waiting time was found in the ${pages.length} pages we read.`,
        },
      };
    }
    if (evidence.support.length === 0) {
      return unknown("No source we read supports a waiting time.");
    }
    const reason = failure(`wait-${i}`, evidence);
    if (reason !== null) {
      unverified.push({ statement: describeWait(wait) ?? "Waiting time", reason });
      return unknown(reason);
    }
    if (wait.status === "not_required") return { status: "not_required", evidence };
    if (wait.maxDays === null || !wait.note) {
      return unknown("The source gives no usable time.");
    }
    return {
      status: "estimate",
      minDays: wait.minDays,
      maxDays: wait.maxDays,
      evidence,
    };
  };

  const usedIds = new Set<string>();
  const uniqueId = (text: string) => {
    const base = slugify(text);
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
    usedIds.add(id);
    return id;
  };

  const officialUrl = (url: string | null) =>
    url &&
    URL.canParse(url) &&
    isOnDomain(url, provider.domains) &&
    pages.some((page) => page.url === url || page.text.includes(url))
      ? url
      : null;

  const steps = draft.steps.map((step, i): Guide["steps"][number] => {
    const evidence = evidenceFor(step.claimIds, null);
    const reason = failure(`step-${i}`, evidence);
    if (reason !== null) unverified.push({ statement: step.description, reason });
    return {
      id: uniqueId(step.title),
      title: step.title,
      description: step.description,
      effort: {
        minMinutes: step.minMinutes,
        maxMinutes: step.maxMinutes,
        assumption: step.effortAssumption,
      },
      responsibility: { developer: step.developer, agent: step.agent },
      values: step.values,
      claims: [...new Set(step.claimIds)].flatMap((id) => {
        const claim = claims.get(id);
        return claim ? [{ text: claim.text, evidence: evidenceFor([id], null) }] : [];
      }),
      testingStatus: { status: "documentation_only" },
    };
  });

  const readyItems = draft.readyToUse.flatMap(
    (item, i): Extract<Guide["readyToUse"], { status: "available" }>["items"] => {
      const evidence = evidenceFor(item.claimIds, null);
      const usable =
        evidence.label === "official" && failure(`ready-${i}`, evidence) === null;
      const common = { title: item.title, instructions: item.instructions, evidence };
      if (usable && item.kind === "app_manifest" && isJson(item.value)) {
        return [
          { ...common, kind: "app_manifest", format: "json", content: item.value },
        ];
      }
      if (
        usable &&
        item.kind === "prefilled_link" &&
        URL.canParse(item.value) &&
        isOnDomain(item.value, provider.domains)
      ) {
        return [{ ...common, kind: "prefilled_link", url: item.value }];
      }
      unverified.push({
        statement: item.title,
        reason: "Left out: support was not confirmed, or the content was not valid.",
      });
      return [];
    },
  );

  const blockers = draft.blockers.map((blocker, i) => ({
    id: uniqueId(blocker.title),
    title: blocker.title,
    detail: blocker.detail,
    resolution: blocker.resolution,
    evidence: checkedEvidence(`blocker-${i}`, blocker.title, blocker.claimIds),
  }));

  const verification = draft.verification.map((item, i) => {
    const evidence = checkedEvidence(
      `verification-${i}`,
      item.condition,
      item.required === "unknown" ? [] : item.claimIds,
    );
    const settled = evidence.label === "official" || evidence.label === "community";
    return {
      condition: item.condition,
      required: settled ? item.required : ("unknown" as const),
      submission: item.submission,
      wait: buildWait(item.wait, i),
      evidence: settled
        ? evidence
        : {
            ...evidence,
            label: "unknown" as const,
            note:
              evidence.support.length > 0 && evidence.note
                ? evidence.note
                : "No source we read settles this.",
          },
    };
  });

  const guide: Omit<Guide, "sources"> = {
    schemaVersion: 1,
    slug: provider.slug,
    appName: provider.name,
    website: provider.website,
    developerPortal: officialUrl(draft.developerPortal),
    oauthDocs: officialUrl(draft.oauthDocs),
    summary: draft.summary,
    mainBlockerId: blockers[0]?.id ?? null,
    responsibilitySummary: {
      agent: draft.agentSummary,
      developer: draft.developerSummary,
    },
    difficulty: draft.difficulty,
    researchedAt,
    prerequisites: draft.prerequisites.map((p, i) => ({
      text: p.text,
      evidence: checkedEvidence(`prerequisite-${i}`, p.text, p.claimIds),
    })),
    readyToUse:
      readyItems.length > 0
        ? { status: "available", items: readyItems }
        : {
            status: "not_confirmed",
            note: "The pages we read did not confirm a manifest or pre-filled link we could prepare.",
          },
    steps,
    scopes: draft.scopes.map((scope, i) => ({
      name: scope.name,
      purpose: scope.purpose,
      requirement: scope.requirement,
      sensitivity: scope.sensitivity,
      evidence: checkedEvidence(`scope-${i}`, scope.name, scope.claimIds),
    })),
    verification,
    blockers,
    checkRecord: {
      checked: checked.kept.map((claim) => ({
        statement: claim.text,
        method: "source",
        checkedAt: researchedAt,
      })),
      corrected: checked.corrected,
      unverified,
    },
  };

  return {
    ...guide,
    sources: pages
      .filter((page) => cited.has(page.id))
      .map(({ id, url, title, kind, retrievedAt }) => ({
        id,
        url,
        title,
        kind,
        retrievedAt,
      })),
  };
}

function isJson(text: string): boolean {
  try {
    return typeof JSON.parse(text) === "object";
  } catch {
    return false;
  }
}
