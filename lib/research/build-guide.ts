import { withoutStepTime, withoutTimes, WORK } from "../effort.ts";
import { isOnDomain, plainText } from "../evidence.ts";
import { approvalIsUnknown, approvalUnknownTitle } from "../main-blocker.ts";
import type { Evidence, Guide } from "../../types/guide.ts";
import { missesScopes } from "./scope-list.ts";
import type { Statement } from "./stages.ts";
import {
  quotesOf,
  type CheckedClaims,
  type Claim,
  type Draft,
  type Page,
  type Provider,
  type Verdict,
} from "./types.ts";
import { plainGuide } from "./wording.ts";

export type OpenQuestion = Guide["checkRecord"]["unverified"][number];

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

const LONG_QUOTE = 700;

/** The part of a long passage around a name, or all of it if it is short or lacks the name. */
function aroundName(passage: string, name: string): string {
  if (passage.length <= LONG_QUOTE) return passage;
  // Whole names only, in the quote itself: "read" is also inside "issues:read".
  const quote = plainText(passage.slice(passage.indexOf("\nQuote: ") + 1));
  const at = quote.search(new RegExp(`(?<![\\w:./-])${name.replace(/[^\w]/g, "\\$&")}(?![\\w:/-])`));
  return at === -1 ? passage : `Quote: ... ${quote.slice(Math.max(0, at - 200), at + name.length + 300)} ...`;
}

/** Every sentence in the draft that cites a claim, ready for the support check. */
export function draftStatements(draft: Draft, claims: Claim[]): Statement[] {
  const quotes = new Map(
    claims.map((c) => [c.id, `${c.text}\nQuote: ${quotesOf(c).join(" ... ")}`]),
  );
  const statements: Statement[] = [];
  const add = (id: string, text: string | null, ids: string[], exact = false) => {
    const evidence = ids.flatMap((claimId) => quotes.get(claimId) ?? []);
    if (text && evidence.length > 0) {
      statements.push({ id, text, evidence: evidence.join("\n"), exact });
    }
  };

  draft.prerequisites.forEach((p, i) => add(`prerequisite-${i}`, p.text, p.claimIds));
  draft.steps.forEach((s, i) => {
    add(`step-${i}`, s.description, s.claimIds);
    if (s.waiting) add(`step-wait-${i}`, s.waiting.text, s.waiting.claimIds, true);
  });
  // One long quote can back many scopes. Each check gets only the part around its own.
  draft.scopes.forEach((s, i) => {
    const evidence = s.claimIds.flatMap((id) => quotes.get(id) ?? []).map((q) => aroundName(q, s.name));
    if (evidence.length > 0) statements.push({ id: `scope-${i}`, text: `${s.name}: ${s.purpose}`, evidence: evidence.join("\n"), exact: false });
  });
  draft.blockers.forEach((b, i) =>
    add(`blocker-${i}`, `${b.title}. ${b.detail}`, b.claimIds),
  );
  draft.readyToUse.forEach((r, i) =>
    add(
      `ready-${i}`,
      `The provider supports creating an app from ${r.kind === "app_manifest" ? "an app manifest" : "a pre-filled link"}`,
      r.claimIds,
      true,
    ),
  );
  draft.verification.forEach((v, i) => {
    if (v.required !== "unknown") {
      add(
        `verification-${i}`,
        `${v.condition}: provider review is ${v.required === "yes" ? "required" : "not required"}`,
        v.claimIds,
        true,
      );
    }
    // Says who the time is for, so one group's time cannot pass as another's.
    const time = describeWait(v.wait);
    add(
      `wait-${i}`,
      time && v.wait.status === "estimate" ? `Waiting time for ${v.condition}: ${time}` : time,
      v.wait.claimIds,
      true,
    );
  });
  return statements;
}

/**
 * Turns the draft into a guide. Quotes, URLs, dates and labels come from the
 * saved research, never from the draft. An overstated sentence is replaced by the
 * part its evidence supports. A statement that failed its support check is marked
 * unverified, or replaced by "unknown" where that is possible.
 */
export function buildGuide(input: {
  provider: Provider;
  pages: Page[];
  checked: CheckedClaims;
  draft: Draft;
  verdicts: Map<string, Verdict>;
  /** What a second look through the pages did not settle. */
  open?: OpenQuestion[];
  /** Answers to the writer's own questions, shown with the step they concern. */
  stepAnswers?: { step: number; claimId: string }[];
  researchedAt: string;
}): Guide {
  const { provider, pages, checked, draft, verdicts, researchedAt } = input;
  const claims = new Map(checked.kept.map((claim) => [claim.id, claim]));
  const pageById = new Map(pages.map((page) => [page.id, page]));
  const cited = new Set<string>();
  const unverified: OpenQuestion[] = [...(input.open ?? [])];
  const corrected = [...checked.corrected];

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
    const reading = found.flatMap((claim) => claim.inferred ?? []);
    return {
      label: !official ? "community" : reading.length > 0 ? "inferred" : "official",
      support: found.flatMap((claim) =>
        quotesOf(claim).map((quote) => ({ sourceId: claim.pageId, quote })),
      ),
      note: reading.length > 0 ? reading.join(" ") : note,
    };
  };

  /** An answer the quote implies but does not state is ours, so it is labelled Inferred. */
  const asInferred = (id: string, evidence: Evidence): Evidence => {
    const verdict = verdicts.get(id);
    return verdict?.verdict === "implied" && evidence.label === "official"
      ? { ...evidence, label: "inferred", note: verdict.reason || "Our reading of the quote." }
      : evidence;
  };

  /** The wording that passed its check, which may be narrower than the draft's. */
  const worded = (id: string, text: string): string => {
    const verdict = verdicts.get(id);
    if (verdict?.verdict !== "supported" || !verdict.corrected) return text;
    corrected.push({
      before: text,
      after: verdict.corrected,
      reason: verdict.reason || "The first wording said more than its source.",
    });
    return verdict.corrected;
  };

  /** Why a statement failed, or null if it passed or cites nothing to check. */
  const failure = (id: string, evidence: Evidence): string | null => {
    if (evidence.support.length === 0) return null;
    const verdict = verdicts.get(id);
    if (verdict?.verdict === "supported" || verdict?.verdict === "implied") return null;
    return verdict?.reason || "The support check returned no verdict";
  };

  const checkedEvidence = (id: string, text: string, ids: string[]): Evidence => {
    const evidence = evidenceFor(ids, null);
    const reason = failure(id, evidence);
    if (reason === null) return asInferred(id, evidence);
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
          note: `No waiting time was found in the ${pages.length} ${pages.length === 1 ? "page" : "pages"} we read.`,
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
    if (wait.status === "not_required") {
      return { status: "not_required", evidence: asInferred(`wait-${i}`, evidence) };
    }
    // Only a time the provider states counts. A community estimate needs dated
    // reports, which this pipeline does not collect.
    if (evidence.label !== "official" || verdicts.get(`wait-${i}`)?.verdict === "implied") {
      unverified.push({
        statement: `Waiting time: ${wait.note}`,
        reason: "The provider does not state this time. Do not plan around it.",
      });
      return {
        status: "not_published",
        evidence: {
          label: "unknown",
          support: [],
          note: "The official pages we read give no waiting time.",
        },
      };
    }
    if ((wait.minDays === null && wait.maxDays === null) || !wait.note) {
      return unknown("The source gives no usable time.");
    }
    return {
      status: "estimate",
      minDays: wait.minDays,
      maxDays: wait.maxDays,
      evidence,
    };
  };

  /** Keeps the products only if a cited page names every one of them. Otherwise we can't tell. */
  const productsOf = (names: string[], ids: string[]) => {
    const cites = ids.flatMap((id) => pageById.get(claims.get(id)?.pageId ?? "") ?? []);
    const named = (name: string) => {
      const full = name.toLowerCase();
      // "Zoho Connect" may appear only as /connect/ in the page's address.
      const short = full.replace(provider.name.toLowerCase(), "").trim().replace(/\s+/g, "-");
      return cites.some(
        ({ url, title, text }) =>
          `${title}\n${text}`.toLowerCase().includes(full) ||
          (short !== "" && url.toLowerCase().split(/[/.]/).includes(short)),
      );
    };
    const list = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
    return list.every(named) ? { products: list } : {};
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

  /** A blank portal is filled from the step that creates the app, by the same rule as any other address. */
  const portalFromSteps = () => {
    const isPage = new Set(pages.map((page) => page.url.replace(/[#?].*$/, "").replace(/\/$/, "")));
    for (const [i, step] of draft.steps.entries()) {
      if (steps[i].access !== "self_serve") continue;
      const cited = step.claimIds.flatMap((id) => claims.get(id) ?? []);
      const texts = [...step.values.map((v) => v.value), step.description, ...cited.map((c) => c.text)];
      const urls = texts.flatMap((text) => text.match(/https:\/\/[^\s)\]>"'`]+/g) ?? []).map((url) => url.replace(/[.,;:]+$/, ""));
      // A page we read is documentation. A token or authorization address is for code, not people.
      const portal = urls.find(
        (url) => officialUrl(url) && !isPage.has(url.replace(/[#?].*$/, "").replace(/\/$/, "")) && !/\/(authorize|token|access_token|callback)\b/i.test(url),
      );
      if (portal) return portal;
    }
    return null;
  };

  /** A wait is kept only if the provider's own page states it. */
  const waitingIn = ({ waiting }: Draft["steps"][number], i: number) => {
    if (!waiting?.text) return {};
    const evidence = evidenceFor(waiting.claimIds, null);
    const stated = evidence.label === "official" && verdicts.get(`step-wait-${i}`)?.verdict === "supported";
    return stated ? { waiting: { text: waiting.text, evidence } } : {};
  };

  const steps = draft.steps.map((step, i): Guide["steps"][number] => {
    const evidence = evidenceFor(step.claimIds, null);
    const reason = failure(`step-${i}`, evidence);
    const description = withoutStepTime(worded(`step-${i}`, step.description)) || step.title;
    if (reason !== null) unverified.push({ statement: description, reason });
    // The model names the kind of access. An official registration claim must back it.
    const givesAccess = step.claimIds.some((id) => {
      const claim = claims.get(id);
      return (
        claim?.topic === "registration" &&
        pageById.get(claim.pageId)?.kind === "official"
      );
    });
    const answers = (input.stepAnswers ?? [])
      .filter((a) => Math.min(Math.max(a.step, 0), draft.steps.length - 1) === i)
      .map((a) => a.claimId);
    return {
      id: uniqueId(step.title),
      title: step.title,
      description,
      ...productsOf(step.products, step.claimIds),
      stage: step.stage,
      ...(step.access && givesAccess && { access: step.access }),
      effort: effortOf(step, givesAccess),
      ...waitingIn(step, i),
      responsibility: { developer: step.developer, agent: step.agent },
      values: step.values,
      claims: [...new Set([...step.claimIds, ...answers])].flatMap((id) => {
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
    detail: withoutPrefix(
      worded(`blocker-${i}`, `${blocker.title}. ${blocker.detail}`),
      `${blocker.title}. `,
    ),
    ...productsOf(blocker.products, blocker.claimIds),
    resolution: blocker.resolution,
    evidence: checkedEvidence(`blocker-${i}`, blocker.title, blocker.claimIds),
  }));

  const verification = draft.verification.map((item, i) => {
    const evidence = checkedEvidence(
      `verification-${i}`,
      item.condition,
      item.required === "unknown" ? [] : item.claimIds,
    );
    const settled =
      evidence.support.length > 0 &&
      ["official", "community", "inferred"].includes(evidence.label);
    return {
      condition: item.condition,
      ...productsOf(item.products, [...item.claimIds, ...item.wait.claimIds]),
      audience: item.audience,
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

  // The rule is in lib/main-blocker.ts. Not knowing about approval comes before anything else.
  const mainBlocker = draft.blockers.findIndex((b) => b.someoneElse && b.stopsEveryone);
  let mainBlockerId = blockers[mainBlocker]?.id ?? null;
  if (approvalIsUnknown(verification)) {
    const title = approvalUnknownTitle(provider.name);
    mainBlockerId = uniqueId(title);
    blockers.unshift({
      id: mainBlockerId,
      title,
      detail: "The pages we read don't say whether an app that other people connect to needs approval.",
      products: [],
      resolution: `Ask ${provider.name} before you commit to a launch date.`,
      evidence: { label: "unknown", support: [], note: "No source we read settles this." },
    });
  }

  const guide: Omit<Guide, "sources"> = {
    schemaVersion: 1,
    slug: provider.slug,
    appName: provider.name,
    website: provider.website,
    developerPortal: officialUrl(draft.developerPortal) ?? portalFromSteps(),
    oauthDocs: officialUrl(draft.oauthDocs),
    summary: draft.summary,
    ...(draft.scopes.length > 0 &&
      !(input.open ?? []).some((q) => q.question === "scope_list") &&
      !missesScopes(draft.scopes.map((s) => s.name), checked.kept, pages) && { scopeListComplete: true as const }),
    mainBlockerId,
    responsibilitySummary: {
      agent: draft.agentSummary,
      developer: draft.developerSummary,
    },
    researchedAt,
    prerequisites: draft.prerequisites.map((p, i) => ({
      text: worded(`prerequisite-${i}`, p.text),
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
      purpose: withoutPrefix(
        worded(`scope-${i}`, `${scope.name}: ${scope.purpose}`),
        `${scope.name}: `,
      ),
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
      corrected,
      unverified,
    },
  };

  return plainGuide({
    ...guide,
    sources: pages
      .filter((page) => cited.has(page.id))
      .map(({ id, url, title, kind, retrievedAt, savedCopy }) => ({
        id,
        url,
        title,
        kind,
        retrievedAt,
        ...(savedCopy && { savedCopy }),
      })),
  });
}

/** Keeps the types of work the model picked, and drops any time it wrote. */
function effortOf(step: Draft["steps"][number], givesAccess: boolean): Guide["steps"][number]["effort"] {
  // Applying to the provider is always review work, whatever the model picked.
  const applies = step.access === "application" && givesAccess;
  const types = [...new Set([...step.workTypes, ...(applies ? (["review"] as const) : [])])];
  const dependsOn = withoutTimes(step.dependsOn ?? "").replace(/\.$/, "");
  return {
    types,
    reason:
      withoutTimes(step.workReason) ||
      (types.length ? types.map((type) => WORK[type].text).join(" ") : "No type of work fits this step."),
    needs: withoutTimes(step.mustExist) || null,
    ...(types.includes("business") && {
      dependsOn: dependsOn ? dependsOn[0].toLowerCase() + dependsOn.slice(1) : "work specific to your business",
    }),
    ...(step.onlyIfNeeded && { optional: true as const }),
    ...(step.onlyIfNeeded && step.neededFor && { neededFor: step.neededFor.replace(/\.$/, "") }),
  };
}

const withoutPrefix = (text: string, prefix: string) =>
  text.startsWith(prefix) ? text.slice(prefix.length) : text;

function isJson(text: string): boolean {
  try {
    return typeof JSON.parse(text) === "object";
  } catch {
    return false;
  }
}
