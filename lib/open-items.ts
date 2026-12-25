import type { Guide } from "../types/guide.ts";
import { isWayToLaunch } from "./launch.ts";
import { QUESTIONS } from "./research/look-again.ts";

/**
 * What is still unknown, in plain words and without contradicting the guide.
 *
 * A question stays on record when its answer covers only some cases. Listing it
 * as unanswered would then be wrong, so this names only what is left. It never
 * changes the guide's status, which lib/status.ts works out from the record.
 */

type Unverified = Guide["checkRecord"]["unverified"][number];
export type OpenItem = {
  statement: string;
  /** What the statement is about, when it names several routes. */
  list?: string[];
  reason: string;
};

type Route = Guide["verification"][number];
const REST = "The pages we read did not settle the rest.";

const upperFirst = (text: string) => text[0].toUpperCase() + text.slice(1);
/** "Private extension" reads as "private extension" mid-sentence. "OAuth" and "iOS" stay. */
const lowerFirst = (text: string, appName: string) =>
  /^[A-Z][a-z]+\b/.test(text) && !text.startsWith(appName) && !/^\w*[A-Z]/.test(text.slice(1).split(/\s/)[0])
    ? text[0].toLowerCase() + text.slice(1)
    : text;

/** One route goes into the sentence. Several become a list under it. */
function about(guide: Guide, sentence: string, routes: Route[]): Pick<OpenItem, "statement" | "list"> {
  return routes.length === 1
    ? { statement: `${sentence}: ${lowerFirst(routes[0].condition, guide.appName)}.` }
    : { statement: `${sentence}:`, list: routes.map((r) => r.condition) };
}

const forOthers = (guide: Guide) => guide.verification.filter(isWayToLaunch);
const unknownRoutes = (routes: Route[]) => routes.filter((r) => r.required === "unknown");

/** Routes for other people where we could not tell whether approval is needed. */
export const routesWithoutAnswer = (guide: Guide) => unknownRoutes(forOthers(guide));

export const questionOf = (item: Unverified) =>
  QUESTIONS.find((q) => q.id === item.question || q.text === item.statement);

export const isOpen = (guide: Guide, id: string) =>
  guide.checkRecord.unverified.some((u) => questionOf(u)?.id === id);

/** Values such as "ZohoMail.accounts.READ" that a step gives as examples of scopes. */
export const exampleScopes = (guide: Guide) =>
  guide.steps.flatMap((step) =>
    step.values.filter((v) => /\bscopes?\b/i.test(v.label)).map((v) => ({ step, value: v.value })),
  );

/** The first step whose sourced facts deal with the question's subject. */
function stepAbout(guide: Guide, about?: RegExp) {
  if (!about) return null;
  const i = guide.steps.findIndex((s) => s.claims.some((c) => about.test(c.text)));
  return i === -1 ? null : { number: i + 1, title: guide.steps[i].title };
}

/** What is left of one question. Null when the guide answers all of it elsewhere. */
function remaining(guide: Guide, item: Unverified): OpenItem | null {
  const question = questionOf(item);
  if (!question) return { statement: item.statement, reason: item.reason };
  const others = forOthers(guide);
  const { appName } = guide;

  switch (question.id) {
    case "approval": {
      const open = unknownRoutes(others);
      const known = others.length - open.length;
      if (known === 0) break;
      return {
        ...(open.length > 0
          ? about(guide, `Whether ${appName}'s approval is needed for`, open)
          : { statement: `Whether any other way of sharing your app needs ${appName}'s approval.` }),
        reason: `The guide answers this for ${known === 1 ? "1 other way to launch" : `${known} other ways to launch`}. ${REST}`,
      };
    }
    case "own_use": {
      const own = guide.verification.filter((v) => v.audience === "own_use");
      if (own.length > 0 && unknownRoutes(own).length === 0) return null;
      break;
    }
    case "approval_time": {
      const needed = guide.verification.filter((v) => v.required === "yes");
      const without = needed.filter((v) => v.wait.status !== "estimate");
      if (needed.length === without.length) break;
      const open = [...without, ...unknownRoutes(guide.verification)];
      if (open.length === 0) return null;
      return {
        ...about(guide, "How long approval takes, if it is needed, for", open),
        reason: `The guide gives a time for ${needed.length - without.length} of the ${needed.length - without.length + open.length} cases that need or may need approval. ${REST}`,
      };
    }
    case "launch_material": {
      const needed = others.filter((v) => v.required === "yes");
      const without = needed.filter((v) => v.submission.length === 0);
      if (needed.length === without.length) break;
      if (without.length === 0) return null;
      return {
        ...about(guide, "What you must submit for", without),
        reason: item.reason,
      };
    }
    case "prerequisites":
      if (guide.prerequisites.length === 0) break;
      return {
        statement: "Whether you need anything else before starting, such as an account, plan or business documents.",
        reason: `The guide lists what we found under "Before you start". ${REST}`,
      };
    case "scopes":
      if (guide.scopes.length === 0) break;
      return {
        statement: "Whether your app needs scopes other than the ones listed.",
        reason: item.reason,
      };
    case "scope_list":
      if (guide.scopes.length === 0) break;
      return { statement: "Whether the list of scopes is complete.", reason: item.reason };
    case "prefilled":
      if (guide.readyToUse.status === "available") return null;
  }

  const step = stepAbout(guide, question.about);
  return {
    statement: `${upperFirst(question.gap)}.`,
    reason: step
      ? `Step ${step.number}, "${step.title}", covers part of this. ${REST}`
      : item.reason,
  };
}

export const openItems = (guide: Guide): OpenItem[] => [
  ...guide.checkRecord.unverified.flatMap((item) => remaining(guide, item) ?? []),
  ...(guide.developerPortal
    ? []
    : [{ statement: "The address of the developer portal.", reason: "We saved no link to it from the pages we read." }]),
];

/**
 * A short message the developer can send when we could not tell whether approval
 * is needed for other people to connect. Own use never needs one.
 */
export function providerQuestion(guide: Guide): string | null {
  const routes = routesWithoutAnswer(guide);
  if (routes.length === 0) return null;
  const { appName } = guide;
  return [
    `Hello, I am building an app that connects to ${appName} with OAuth. Do I need ${appName}'s review or approval in ${routes.length === 1 ? "this case" : "any of these cases"}?`,
    // The developer is speaking here, so "your own account" is theirs.
    ...routes.map(
      (r, i) =>
        `${i + 1}. ${r.condition.replace(/\byour\b/g, "my").replace(/\byou\b/g, "I")}`,
    ),
    "If so, how do I apply, and how long does it usually take?",
  ].join("\n");
}
