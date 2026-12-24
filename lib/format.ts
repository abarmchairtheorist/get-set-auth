import type { Guide, GuideStep } from "../types/guide.ts";

type Range = { minMinutes: number; maxMinutes: number };

export function formatEffort({ minMinutes, maxMinutes }: Range): string {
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

/** Null when any step has no estimate, because the total would be too low. */
export function totalEffort(steps: GuideStep[]): Range | null {
  const total = { minMinutes: 0, maxMinutes: 0 };
  for (const { effort } of steps) {
    if (!effort) return null;
    total.minMinutes += effort.minMinutes;
    total.maxMinutes += effort.maxMinutes;
  }
  return total;
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(iso),
  );

/** Names who decides, so an answer is never a bare "Not required". */
export const approvalAnswer = (guide: Guide, route: Guide["verification"][number]) =>
  route.answer ??
  {
    yes: `${guide.appName} approval required`,
    no: `${guide.appName} approval not required`,
    unknown: `Unknown whether ${guide.appName} approval is required`,
  }[route.required];

/** Why a statement failed its support check, or null if it is not on record. */
export const failedCheck = (guide: Guide, statement: string) =>
  guide.checkRecord.unverified.find((u) => u.statement === statement)?.reason ??
  null;
