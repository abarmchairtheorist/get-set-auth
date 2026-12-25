import type { Guide, GuideStep } from "../types/guide.ts";
import { keepUnits } from "./units.ts";

/**
 * The only place setup times come from. A guide saves the type of work, never a time.
 * The minutes are our starting judgment, not measurements. Change them here and every
 * guide and page follows.
 */
export const WORK = {
  setting: {
    name: "Settings",
    text: "Choose options, fill in a form or change a setting. Not forms that ask for approval.",
    minutes: { min: 2, max: 10 },
  },
  keys: { name: "Keys", text: "Copy keys and connect them.", minutes: { min: 5, max: 15 } },
  code: {
    name: "Code",
    text: "Build and test code with an AI assistant.",
    minutes: { min: 15, max: 60 },
  },
  review: {
    name: "Review material",
    text: "Prepare a policy, demo video or review form, or apply for approval. Includes sending the form.",
    minutes: { min: 60, max: 240 },
  },
  business: {
    name: "Business work",
    text: "Depends on your business, such as finding active workspaces or legal work.",
    minutes: null,
  },
} as const;

export type WorkType = keyof typeof WORK;
export const WORK_TYPES = Object.keys(WORK) as [WorkType, ...WorkType[]];

/** Where the pages explain all this. */
export const TIMES_LINK = "/how-it-works#times";

type Range = { min: number; max: number };
type Effort = GuideStep["effort"];

const add = (ranges: Range[]): Range | null =>
  ranges.length === 0
    ? null
    : ranges.reduce((a, b) => ({ min: a.min + b.min, max: a.max + b.max }));

/** A step's time: each type once, added up. Null when none of its types has a time. */
export const stepRange = (effort: Effort): Range | null =>
  add([...new Set(effort?.types)].flatMap((type) => WORK[type].minutes ?? []));

/** Minutes up to 2 hours. Longer ends are rounded to the nearest half hour. */
export function rangeText({ min, max }: Range): string {
  if (max < 120) return keepUnits(`${min} to ${max} min`);
  const high = `${half(max)} hours`;
  if (min < 120 && min % 60 !== 0) return keepUnits(`${min} min to ${high}`);
  return keepUnits(`${half(min)} to ${high}`);
}
const half = (minutes: number) => Math.round(minutes / 30) / 2;

/** The time on a step's row. The open step says what the rest depends on. */
export function stepTime(effort: Effort): string {
  const range = stepRange(effort);
  const varies = effort?.types.includes("business");
  const time = range
    ? `${rangeText(range)}${varies ? ", plus work that varies" : ""}`
    : varies
      ? "Depends on your business"
      : "Not estimated";
  return effort?.optional ? `${time}, if needed` : time;
}

/** Midpoint in minutes. 60 and 240 both count as "About 1 to 4 hours". */
export function totalLabel({ min, max }: Range): string {
  const middle = (min + max) / 2;
  if (middle < 60) return "Under 1 hour";
  return middle <= 240 ? "About 1 to 4 hours" : "More than 4 hours";
}

/** Everything one total rests on. Optional steps are counted but never added. */
export type StageTotal = {
  range: Range | null;
  dependsOn: string[];
  /** Steps that fit no type of work. */
  unmatched: number;
  /** What the steps are for, when all of them are optional. Otherwise empty. */
  onlyFor: string[];
};

/** Null when we can't tell: the stage has no steps, or a step doesn't say which stage it is for. */
export function stageTotal(
  steps: GuideStep[],
  stage: NonNullable<GuideStep["stage"]>,
): StageTotal | null {
  const mine = steps.filter((s) => s.stage === stage);
  if (mine.length === 0 || steps.some((s) => !s.stage)) return null;
  const needed = mine.filter((s) => !s.effort?.optional);
  return {
    range: add(needed.flatMap((s) => stepRange(s.effort) ?? [])),
    dependsOn: [...new Set(needed.flatMap((s) => s.effort?.dependsOn ?? []))],
    unmatched: needed.filter((s) => !s.effort?.types.length).length,
    onlyFor: needed.length === 0 ? [...new Set(mine.map((s) => s.effort?.neededFor ?? s.title))] : [],
  };
}

/** `short` is for cards and tables, which have no room to say what the rest depends on. */
export function totalText(total: StageTotal | null, short = false): string {
  if (!total) return "Unknown";
  const { range, dependsOn, unmatched, onlyFor } = total;
  if (onlyFor.length > 0) return `Only if you need: ${listed(onlyFor, "or")}`;
  const missing = `${unmatched} ${unmatched === 1 ? "step" : "steps"} not estimated`;
  if (!range) {
    if (dependsOn.length === 0) return "Not estimated";
    return `Depends on your business${unmatched && !short ? `, plus ${missing}` : ""}`;
  }
  const rest = short && dependsOn.length ? ["work that varies"] : [...dependsOn, ...(unmatched ? [missing] : [])];
  return keepUnits(`${totalLabel(range)}${rest.length ? `, plus ${listed(rest)}` : ""}`);
}

const listed = (items: string[], last = "and") =>
  items.length < 2 ? items.join() : `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;

/** True when every guide has the same estimate for a test app, so only approval sets them apart. */
export function sameTestTime(guides: Pick<Guide, "steps">[]): boolean {
  const totals = guides.map((g) => stageTotal(g.steps, "test_app"));
  return (
    totals.length > 1 &&
    totals.every((t) => t?.range) &&
    new Set(totals.map((t) => totalText(t, true))).size === 1
  );
}

export const hasOptionalSteps = ({ steps }: Guide) => steps.some((s) => s.effort?.optional);

const SPAN = String.raw`(?:\d+(?:\.\d+)?|an?|one|two|three|half an?|a few|several)(?:\s*(?:to|-|–)\s*\d+)?[\s-]*(?:minutes?|mins?|hours?|hrs?)\b`;
const ANY_TIME = new RegExp(String.raw`\b${SPAN}`, "i");
/** "This step takes about 30 minutes", but not "the token lasts 1 hour". */
const STEP_TIME = new RegExp(
  String.raw`(?:\b(?:step|setup|work|task)\b[^.]{0,20}\btakes?\b|^this\b[^.]{0,10}\btakes?\b|^(?:budget|plan|set aside|spend)\b)[^.]{0,30}?\b${SPAN}`,
  "i",
);
const without = (time: RegExp) => (text: string) =>
  text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !time.test(sentence))
    .join(" ")
    .trim();

/** For text that has no reason to mention minutes or hours. */
export const withoutTimes = without(ANY_TIME);
/** For a step's instructions, where a token's life or a provider's limit must stay. */
export const withoutStepTime = without(STEP_TIME);
