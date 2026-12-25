type Route = { audience?: "others" | "own_use"; condition?: string };

const LISTED = String.raw`(?:(?:listed|published) (?:app|integration|extension)|already (?:listed|published))`;
const BADGE = String.raw`(?:certif(?:y|ied|ication)|badge)`;
const EXTRA_FOR_LISTED = new RegExp(`\\b${LISTED}s?\\b.{0,60}\\b${BADGE}|\\b${BADGE}\\b.{0,60}\\b${LISTED}`, "i");

/**
 * True for a way to let other people connect. Own use isn't one. Nor is certification
 * or a badge for an app that is already listed, because people can already connect to it.
 */
export const isWayToLaunch = ({ audience, condition = "" }: Route) =>
  audience !== "own_use" && !EXTRA_FOR_LISTED.test(condition);
