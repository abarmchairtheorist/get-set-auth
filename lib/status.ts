import type { Guide } from "../types/guide.ts";
import { isSupported } from "./evidence.ts";
import { questionOf, routeName, routesWithoutAnswer } from "./open-items.ts";

/**
 * How far a guide can be relied on, worked out from its data.
 *
 * It judges the route where other people connect to the developer's app. Missing
 * approval times, fees, listing details and blockers are shown as unknown but
 * never change the status. "Ready" means supported by sources, not tested by us.
 */

export type GuideStatus = {
  label: "ready" | "partial" | "not_enough_evidence";
  reasons: string[];
};

const forOthers = (guide: Guide) =>
  guide.verification.filter((v) => v.audience !== "own_use");

export function guideStatus(guide: Guide): GuideStatus {
  const { steps, prerequisites, checkRecord } = guide;
  const failed = (statement: string) =>
    checkRecord.unverified.some((u) => u.statement === statement);

  // Creating an app, applying for access and automatic registration all count.
  const hasAccess = steps.some(
    (s) =>
      s.access &&
      !failed(s.description) &&
      s.claims.some((c) => isSupported(c.evidence)),
  );
  if (!hasAccess) {
    return {
      label: "not_enough_evidence",
      reasons: ["No official source confirms how to get OAuth access."],
    };
  }

  const gaps: string[] = [];

  if (prerequisites.length === 0) gaps.push("No prerequisites were found.");
  for (const p of prerequisites) {
    if (!isSupported(p.evidence)) gaps.push(`Prerequisite not confirmed: ${p.text}`);
  }

  for (const s of steps) {
    const supported =
      s.claims.length > 0 && s.claims.every((c) => isSupported(c.evidence));
    if (!supported || failed(s.description)) {
      gaps.push(`Setup step not fully confirmed: ${s.title}.`);
    }
  }

  const routes = forOthers(guide);
  if (routes.length === 0) {
    gaps.push("We don't know whether approval is needed when other people connect.");
  }
  for (const v of routes) {
    if (v.required === "unknown" || !isSupported(v.evidence)) {
      gaps.push(`We don't know whether approval is needed: ${v.condition}.`);
    }
  }

  for (const { statement, affects } of checkRecord.unverified) {
    if (affects) gaps.push(`Missing: ${statement}`);
  }

  return gaps.length > 0
    ? { label: "partial", reasons: gaps }
    : {
        label: "ready",
        reasons: [
          "How to get access, prerequisites and whether approval is needed all have sources.",
        ],
      };
}

/** The reason for the label in one plain sentence, starting with what matters most. */
export function statusSummary(guide: Guide): string {
  const { label, reasons } = guideStatus(guide);
  if (label !== "partial") return reasons[0];
  const { prerequisites, steps, checkRecord } = guide;
  const missing = (kind: string) => checkRecord.unverified.find((u) => u.affects === kind);
  const say = (gap: string) => `We couldn’t confirm ${gap}.`;

  const routes = routesWithoutAnswer(guide);
  if (routes.length > 0) {
    return say(
      `whether ${guide.appName}'s approval is needed for ${
        routes.length === 1
          ? `this route: ${routeName(guide, routes[0])}`
          : `${routes.length} of the ${forOthers(guide).length} ways to let other people connect`
      }`,
    );
  }
  if (forOthers(guide).length === 0 || missing("approval")) {
    return say(`whether every way of sharing your app needs ${guide.appName}'s approval`);
  }
  const step = missing("essential_step");
  if (step) {
    const gap = questionOf(step)?.gap;
    return gap ? say(gap) : "Official pages disagree on part of the setup.";
  }
  const unclear = steps.find(
    (s) =>
      s.claims.length === 0 ||
      !s.claims.every((c) => isSupported(c.evidence)) ||
      checkRecord.unverified.some((u) => u.statement === s.description),
  );
  if (unclear) return say(`every part of the step "${unclear.title}"`);
  return say(
    prerequisites.length > 0
      ? "whether you need anything else before starting"
      : "what you need before starting",
  );
}

/** Routes for other people that need approval with no time from the provider. */
export const routesWithoutApprovalTime = (guide: Guide) =>
  forOthers(guide).filter(
    (v) =>
      v.required === "yes" &&
      !(v.wait.status === "estimate" && v.wait.evidence.label === "official"),
  );
