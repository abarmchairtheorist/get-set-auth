import type { Guide, GuideStep } from "../types/guide.ts";
import { keepUnits } from "./units.ts";

type Range = { minMinutes: number; maxMinutes: number };

export const formatEffort = (range: Range): string => keepUnits(effortText(range));

function effortText({ minMinutes, maxMinutes }: Range): string {
  // Only some developers need this work, so the shortest time is none.
  if (minMinutes === 0) {
    return `Up to ${maxMinutes < 60 ? `${maxMinutes} min` : hours(maxMinutes)}, if needed`;
  }
  if (maxMinutes < 60) {
    return minMinutes === maxMinutes
      ? `${maxMinutes} min`
      : `${minMinutes} to ${maxMinutes} min`;
  }
  if (minMinutes < 60) return `${minMinutes} min to ${hours(maxMinutes)}`;
  const [min, max] = [roundHours(minMinutes), roundHours(maxMinutes)];
  return min === max ? hours(maxMinutes) : `${min} to ${hours(maxMinutes)}`;
}

const roundHours = (minutes: number) => Math.round(minutes / 30) / 2;
const hours = (minutes: number) =>
  `${roundHours(minutes)} ${roundHours(minutes) === 1 ? "hour" : "hours"}`;

/**
 * Hands-on time for one stage. Null when the total would be too low: a step has
 * no estimate, or we have not said which stage every step belongs to.
 */
export function stageEffort(
  steps: GuideStep[],
  stage: NonNullable<GuideStep["stage"]>,
): Range | null {
  if (steps.some((s) => !s.stage)) return null;
  const total = { minMinutes: 0, maxMinutes: 0 };
  for (const { effort } of steps.filter((s) => s.stage === stage)) {
    if (!effort) return null;
    total.minMinutes += effort.minMinutes;
    total.maxMinutes += effort.maxMinutes;
  }
  return total;
}

/**
 * The step behind most of a wide launch range, going by the step times. Null when
 * the range is not wide or no single step explains it.
 */
export function mainLaunchStep(steps: GuideStep[]): GuideStep | null {
  const total = stageEffort(steps, "public_launch");
  if (!total || total.maxMinutes < 480 || total.maxMinutes < total.minMinutes * 4) return null;
  const spread = (r: Range) => r.maxMinutes - r.minMinutes;
  return (
    steps.find(
      (s) => s.stage === "public_launch" && s.effort && spread(s.effort) > spread(total) / 2,
    ) ?? null
  );
}

/** What a step's time rests on. Some saved assumptions already start with "Assumes". */
export function effortNote({ assumption }: { assumption: string }): string {
  const given = assumption.trim().replace(/^assumes?:?\s+(that\s+)?/i, "");
  return given ? `Our estimate. Assumes: ${given[0].toUpperCase()}${given.slice(1)}` : "Our estimate.";
}

/** A published time as days. Either end may be missing, and that is said. */
export const waitInDays = ({ minDays, maxDays }: { minDays: number | null; maxDays: number | null }) =>
  keepUnits(
    maxDays === null
      ? `At least ${minDays} days`
      : `${minDays === null ? "Up to" : `${minDays} to`} ${maxDays} days`,
  );

const lowerStart = (text: string) => text[0].toLowerCase() + text.slice(1).replace(/\.$/, "");

/** One line for a card. Never a time the provider did not state, unless labelled. */
export function approvalWaitSummary(guide: Guide): {
  wait: string;
  route: string | null;
  advice: string | null;
} {
  const routes = guide.verification.filter((v) => v.audience !== "own_use");
  const reviewed = routes.find((v) => v.required === "yes");
  if (!reviewed) {
    const clear = routes.length > 0 && routes.every((v) => v.required === "no");
    return { wait: clear ? "No review needed" : "Unknown", route: null, advice: null };
  }
  const { wait, communityWait } = reviewed;
  // One route's time must not look like the answer for all of them.
  const open = routes.filter((v) => v.required === "unknown").length;
  const condition =
    open === 0
      ? reviewed.condition
      : `${reviewed.condition}. Unknown for ${open} other ${open === 1 ? "route" : "routes"}.`;
  if (wait.status === "estimate") {
    const published = wait.stages
      ? wait.stages.map((s, i) => (i === 0 ? s.time : s.time.toLowerCase())).join(", then ")
      : (wait.evidence.note ?? waitInDays(wait));
    return { wait: published, route: condition, advice: null };
  }
  // A time for another route is shown with its name, never as this route's time.
  const timed = routes.find((v) => v.required === "yes" && v.wait.status === "estimate");
  const other =
    timed?.wait.status === "estimate"
      ? ` ${timed.condition}: ${lowerStart(timed.wait.evidence.note ?? waitInDays(timed.wait))}.`
      : "";
  const noTime = wait.status === "unknown" ? "Unknown" : "Not published";
  return {
    wait: communityWait
      ? `${noTime}. Community estimate: ${communityWait.estimate.toLowerCase()}`
      : noTime,
    route: other ? `${condition.replace(/\.$/, "")}.${other}` : condition,
    advice: communityWait?.advice?.replace(/\.$/, "") ?? null,
  };
}

/** The provider's own words are used while they fit beside a label. */
const SHORT = 45;

/** One route's wait in a few words. The guide shows the full wording under the route. */
export function routeWait({ wait }: Guide["verification"][number], appName: string): string {
  switch (wait.status) {
    case "not_required":
      return "No wait for review";
    case "not_published":
      return "Not published";
    case "unknown":
      return "Unknown";
    case "estimate": {
      const { stages, evidence } = wait;
      if (stages) return stages.map((s, i) => (i === 0 ? s.time : s.time.toLowerCase())).join(", then ");
      const note = evidence.note?.replace(/\.$/, "").replace(`${appName} `, "");
      return note && note.length <= SHORT ? note : waitInDays(wait);
    }
  }
}

/**
 * The wait for a card. Anything left out must not change the meaning, so it says
 * when a time covers only some routes. A card uses a group's shorter name if it has one.
 */
export function shortWait(guide: Guide, card = false): string {
  const routes = guide.verification.filter((v) => v.audience !== "own_use");
  const needed = routes.filter((v) => v.required === "yes");
  if (needed.length === 0) return approvalWaitSummary(guide).wait;
  const timed = needed.filter((v) => v.wait.status === "estimate");
  if (timed.length === 0) {
    const advice = needed.flatMap((v) => v.communityWait?.advice ?? [])[0];
    return advice ? `Not published, ${lowerStart(advice)}` : "Not published";
  }
  const [first] = needed;
  if (first.wait.status !== "estimate") {
    if (first.group) return `Not published for ${first.group}`;
    return `Not published for ${needed.length - timed.length} of ${needed.length} routes`;
  }
  const time = routeWait(first, guide.appName);
  const { maxDays } = first.wait;
  // Another group's published time can be longer than this one.
  const longer = timed.find(
    ({ wait, group }) => group && wait.status === "estimate" && maxDays && (wait.minDays ?? 0) > maxDays,
  );
  if (longer) {
    const other = lowerStart(routeWait(longer, guide.appName));
    const its = /^typically /i.test(time) ? other.replace(/^typically /, "") : other;
    return `${time}, ${its} for ${(card && longer.shortGroup) || longer.group}`;
  }
  const open = routes.some((v) => v.required === "unknown") || timed.length < needed.length;
  // The provider's note names what it covers. A bare time does not.
  return open && !time.includes(":") ? `${time}, one route` : time;
}

/** Time a run has taken, such as "1 min 12 s". */
export const formatElapsed = (seconds: number) =>
  keepUnits(seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(iso),
  );

/** Fits a table column, such as "Dec 24, 2026". */
export const formatShortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));

/** When and where we tried the setup, such as "December 24, 2026, 1 free workspace". */
export const testContext = ({ setupTest }: Guide) =>
  setupTest ? `${formatDate(setupTest.testedAt)}, ${setupTest.conditions}` : null;

/** "Steps 1 to 4", "Steps 6 and 7" or "Steps 1, 3 and 4". */
function stepNumbers(numbers: number[]): string {
  const last = numbers[numbers.length - 1];
  if (numbers.length === 1) return `Step ${last}`;
  const inARow = last - numbers[0] === numbers.length - 1;
  return `Steps ${inARow && numbers.length > 2 ? `${numbers[0]} to ${last}` : listed.format(numbers.map(String))}`;
}

/** Which steps we tried, only looked at, or did not try. */
export function testCoverage({ steps }: Guide): string {
  const numbers = (status: GuideStep["testingStatus"]["status"]) =>
    steps.flatMap((s, i) => (s.testingStatus.status === status ? [i + 1] : []));
  const tested = numbers("attempted");
  const untried = numbers("documentation_only");
  if (untried.length === steps.length) return "We haven’t tested this setup.";
  return [
    tested.length > 0 && `${stepNumbers(tested)} tested.`,
    ...steps.map(
      ({ testingStatus: t }, i) => t.status === "read_only" && `Step ${i + 1}: ${t.read} read only.`,
    ),
    untried.length > 0 && `${stepNumbers(untried)} not tried.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** How much of the setup we tried, for a table. */
export function testedShare({ steps }: Guide): string {
  const tested = steps.filter((s) => s.testingStatus.status === "attempted").length;
  return tested === 0 ? "Not tested" : `${tested} of ${steps.length} steps`;
}

/** Whether other people can connect without the provider's approval, in a few words. */
export function approvalNeed({ verification }: Guide): string {
  const answers = new Set(
    verification.filter((v) => v.audience !== "own_use").map((v) => v.required),
  );
  if (answers.size === 0) return "Unknown";
  if (answers.has("unknown")) return answers.size === 1 ? "Unknown" : "Unknown for some routes";
  if (answers.size > 1) return "Required for some routes";
  return answers.has("yes") ? "Required" : "Not required";
}

/** The steps we tried and when, in one sentence. Each step says the rest. */
export function testedLine({ steps, setupTest }: Guide): string {
  const tested = steps.flatMap((s, i) => (s.testingStatus.status === "attempted" ? [i + 1] : []));
  if (!setupTest || tested.length === 0) return "We haven’t tested this setup.";
  return `${stepNumbers(tested)} tested by us on ${formatDate(setupTest.testedAt)}.`;
}

/** Names who decides, so an answer is never a bare "Not required". */
export const approvalAnswer = (guide: Guide, route: Guide["verification"][number]) =>
  route.answer ??
  {
    yes: `${guide.appName} approval required`,
    no: `${guide.appName} approval not required`,
    unknown: `We don’t know if ${guide.appName} approval is required`,
  }[route.required];

/** The same answer beside the app's own name, where repeating it adds nothing. */
export function shortAnswer(guide: Guide, route: Guide["verification"][number]): string {
  if (route.required === "unknown") return "We don’t know if approval is needed";
  const answer = approvalAnswer(guide, route).replace(`${guide.appName} `, "");
  return answer[0].toUpperCase() + answer.slice(1);
}

const listed = new Intl.ListFormat("en-GB", { type: "conjunction" });

/** Which product an item is about. Null when the guide covers only one. */
export function productAnswer(guide: Guide, products?: string[]): string | null {
  const all = [...guide.steps, ...guide.verification, ...guide.blockers];
  if (!all.some((item) => item.products?.length)) return null;
  if (!products) return `We couldn’t confirm which ${guide.appName} product this applies to.`;
  if (products.length === 0) return `Not specific to one ${guide.appName} product`;
  return `${products.length === 1 ? "Product" : "Products"}: ${listed.format(products)}`;
}

/** True until a person has read the whole guide, however it was made. AI-assisted review is not enough. */
export const needsPersonReview = ({ personReviewedAt }: Guide) => !personReviewedAt;

/** Whether Composio lists an app of its own that a developer could start with. */
export const hasManagedApp = ({ ownApp, composioListing: listing }: Guide): boolean =>
  ownApp
    ? ownApp.directory?.text === "Composio-managed OAuth available"
    : listing?.status === "found" && listing.entries.some((e) => e.managed === "yes");

/** Why a statement failed its support check, or null if it is not on record. */
export const failedCheck = (guide: Guide, statement: string) =>
  guide.checkRecord.unverified.find((u) => u.statement === statement)?.reason ??
  null;

/** Whether the developer must register an app, going only by what Composio lists. */
export function ownAppAnswer({ appName, ownApp, composioListing: listing }: Guide): string {
  if (ownApp) return ownApp.answer;
  if (!listing || listing.status === "failed") return "Unknown. We couldn’t check Composio's directory.";
  const direct = `if you connect to ${appName} directly`;
  if (listing.status === "none") return `Yes ${direct}. We found no Composio entry.`;
  const exact = listing.entries.filter((e) => e.match === "exact");
  if (exact.some((e) => e.managed === "yes")) {
    return `Not if you use Composio's managed app. Yes ${direct}.`;
  }
  return exact.length > 0
    ? `Yes ${direct}. Composio lists no managed OAuth app for it.`
    : `Yes ${direct}. Through Composio, it depends on the product.`;
}
