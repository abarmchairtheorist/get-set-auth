import { isWayToLaunch } from "./launch.ts";

/** The one rule for every guide's main blocker. The pages, the AI's instructions and our code all use it. */
export const MAIN_BLOCKER_RULE =
  "When you launch to other people, the first thing outside your control that stops everyone from connecting. Limits that affect only some users go under Blockers. If a small launch is open but a wider one needs the provider's review, the main blocker is the first thing outside your control on the way to the wider launch, with the limit stated.";

type Route = { audience?: "others" | "own_use"; condition?: string; required: "yes" | "no" | "unknown" };

/**
 * True when we can't say whether the provider must approve the app. That is then the
 * main blocker. Judged on the first route for other people, which guides list first.
 */
export function approvalIsUnknown(routes: Route[]): boolean {
  const [first] = routes.filter(isWayToLaunch);
  return !first || first.required === "unknown";
}

export const approvalUnknownTitle = (appName: string) =>
  `We couldn't confirm whether ${appName} must approve your app`;
