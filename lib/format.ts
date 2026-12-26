import type { Guide, GuideStep } from "../types/guide.ts";
import { isWayToLaunch } from "./launch.ts";
import { approvalIsUnknown } from "./main-blocker.ts";
import { keepUnits } from "./units.ts";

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
  const routes = guide.verification.filter(isWayToLaunch);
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
      : `${reviewed.condition}. Unknown for ${open} other ${open === 1 ? "way" : "ways"} to launch.`;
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
  const routes = guide.verification.filter(isWayToLaunch);
  const needed = routes.filter((v) => v.required === "yes");
  if (approvalIsUnknown(routes)) {
    // A time for something else comes second, so it can't pass as the answer.
    const timed = needed.find((v) => v.wait.status === "estimate");
    const time = timed && routeWait(timed, guide.appName);
    return ["Unknown if approval is needed", time && (time.includes(":") ? time : `${time}, for one way to launch`)]
      .filter(Boolean)
      .join(". ");
  }
  if (needed.length === 0) return approvalWaitSummary(guide).wait;
  const timed = needed.filter((v) => v.wait.status === "estimate");
  if (timed.length === 0) {
    const advice = needed.flatMap((v) => v.communityWait?.advice ?? [])[0];
    return advice ? `Not published, ${lowerStart(advice)}` : "Not published";
  }
  const [first] = needed;
  if (first.wait.status !== "estimate") {
    if (first.group) return `Not published for ${first.group}`;
    return `Not published for ${needed.length - timed.length} of ${needed.length} ways to launch`;
  }
  const { maxDays, total, stages } = first.wait;
  const time =
    total && stages
      ? `${total.time}${card ? ` (${stages.length} reviews)` : ""}`
      : routeWait(first, guide.appName);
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
  if (open) return time.includes(":") ? time : `${time}, for one way to launch`;
  // A card has no room to name the route elsewhere, so it says when another needs no approval.
  const skippable = routes.some((v) => v.required === "no");
  return card && skippable && first.group ? `${time}, for ${first.group}` : time;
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

/** Numbers of the steps we tried from start to end, or only in part. */
const wholeSteps = (steps: GuideStep[], partly = false) =>
  steps.flatMap(({ testingStatus: t }, i) => (t.status === "attempted" && !t.part !== partly ? [i + 1] : []));

/** Which steps we tried, only looked at, or did not try. */
export function testCoverage({ steps }: Guide): string {
  const numbers = (status: GuideStep["testingStatus"]["status"]) =>
    steps.flatMap((s, i) => (s.testingStatus.status === status ? [i + 1] : []));
  const tested = wholeSteps(steps);
  const untried = numbers("documentation_only");
  if (untried.length === steps.length) return "We haven’t tested this setup.";
  return [
    tested.length > 0 && `${stepNumbers(tested)} tested.`,
    ...steps.map(
      ({ testingStatus: t }, i) =>
        (t.status === "read_only" && `Step ${i + 1}: ${t.read} read only.`) ||
        (t.status === "attempted" && t.part && `Step ${i + 1}: ${t.part} only.`),
    ),
    untried.length > 0 && `${stepNumbers(untried)} not tried.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** How much of the setup we tried, for a table. */
export function testedShare({ steps }: Guide): string {
  const tested = wholeSteps(steps).length;
  const partly = wholeSteps(steps, true).length;
  if (tested + partly === 0) return "Not tested";
  return `${tested} of ${steps.length} steps${partly ? `, ${partly} in part` : ""}`;
}

/** Whether other people can connect without the provider's approval, in a few words. */
export function approvalNeed({ verification }: Guide): string {
  const answers = new Set(
    verification.filter(isWayToLaunch).map((v) => v.required),
  );
  if (answers.size === 0) return "Unknown";
  if (answers.has("unknown")) return answers.size === 1 ? "Unknown" : "Unknown for some ways to launch";
  if (answers.size > 1) return "Required for some ways to launch";
  return answers.has("yes") ? "Required" : "Not required";
}

/** The steps we tried and when, in one sentence. Each step says the rest. */
export function testedLine({ steps, setupTest }: Guide): string {
  const tested = wholeSteps(steps);
  const partly = wholeSteps(steps, true);
  if (!setupTest || tested.length + partly.length === 0) return "We haven’t tested this setup.";
  const on = `tested by us on ${formatDate(setupTest.testedAt)}`;
  if (tested.length === 0) return `${stepNumbers(partly)} partly ${on}.`;
  return `${stepNumbers(tested)} ${on}.${partly.length ? ` ${stepNumbers(partly)} tested in part.` : ""}`;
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
