import { plainText } from "../evidence.ts";
import type { Guide } from "../../types/guide.ts";
import type { Page, Topic } from "./types.ts";

/**
 * Finds passages on saved pages that may answer an open question. This is plain
 * code, so it costs nothing. A model then reads only those passages.
 */

type Affects = Guide["checkRecord"]["unverified"][number]["affects"];

export type Question = {
  id: string;
  text: string;
  topic: Topic;
  /** Words to look for, besides those in the question. */
  terms: string[];
  /** Set when a guide without the answer cannot be Ready. Never set by a model. */
  affects?: Affects;
};

/** Asked for every provider before anything may be called unknown. */
export const QUESTIONS: Question[] = [
  { id: "access", topic: "registration", affects: "essential_step", text: "How does an outside developer get OAuth access: by creating an app, applying for access, or automatic client registration?", terms: ["create app", "create an app", "register", "new app", "dynamic client registration", "apply", "request access", "onboarding"] },
  { id: "prerequisites", topic: "prerequisites", affects: "prerequisite", text: "What does a developer need before starting, such as an account, plan or business documents?", terms: ["account", "you need", "requirements", "prerequisites", "permission", "plan", "sign up"] },
  { id: "credentials", topic: "credentials", affects: "essential_step", text: "Where does a developer find the client ID and client secret?", terms: ["client id", "client_id", "client secret", "client_secret", "api key", "credentials", "found"] },
  { id: "redirect", topic: "redirect_uri", affects: "essential_step", text: "How is the redirect address set?", terms: ["redirect url", "redirect uri", "redirect_uri", "callback", "add"] },
  { id: "scopes", topic: "scopes", affects: "essential_step", text: "How does a developer choose or request scopes?", terms: ["scope", "scopes", "permissions", "add"] },
  { id: "endpoints", topic: "credentials", affects: "essential_step", text: "What are the authorization and token exchange addresses?", terms: ["authorize", "/oauth", "access_token", "token endpoint", "exchange", "post", "https://"] },
  { id: "approval", topic: "verification", affects: "approval", text: "Is the provider's approval needed before other people can connect? Answer for each kind of distribution, including unlisted and custom.", terms: ["approval", "approval required", "review", "reviewed", "submit", "distribution", "unlisted", "verification", "listed"] },
  { id: "own_use", topic: "verification", text: "Is approval needed when the developer uses the app only on their own account or organization?", terms: ["own", "internal", "organization", "workspace", "approval", "review"] },
  { id: "approval_time", topic: "approval_time", text: "How long does approval take?", terms: ["business days", "days", "weeks", "review takes", "up to"] },
  { id: "launch_material", topic: "verification", text: "What must be submitted for approval or public launch?", terms: ["checklist", "submit", "video", "privacy policy", "listing", "test account"] },
  { id: "restricted_access", topic: "scopes", text: "How does a developer request restricted scopes or sensitive data?", terms: ["request access", "restricted", "sensitive", "protected", "approval required", "approve"] },
  { id: "redirect_rules", topic: "redirect_uri", text: "Must redirect addresses use HTTPS, and is localhost allowed?", terms: ["https", "localhost", "http://", "redirect", "must use"] },
  { id: "token_life", topic: "credentials", text: "Do access tokens expire, and how are they renewed?", terms: ["expire", "expires", "expires_in", "refresh", "rotation", "refresh_token"] },
  { id: "fee", topic: "restriction", text: "Is there a fee for access, approval or launch, and how much is it?", terms: ["fee", "cost", "price", "pay", "one-time", "free", "usd", "$"] },
  { id: "prefilled", topic: "ready_to_use", text: "Does the provider support an app manifest or a pre-filled link, and what is its format?", terms: ["manifest", "manifest_json", "manifest_yaml", "new_app=1", "template", "pre-filled"] },
];

/** Asked only when no way to get access was found. */
export const CLOSED_QUESTION: Question = {
  id: "closed",
  topic: "no_outside_access",
  text: "Does the provider say that outside developers cannot get OAuth access?",
  terms: ["not available", "no longer", "not accepting", "closed", "only partners", "invite", "third-party", "public api"],
};

export type Passage = { pageId: string; text: string };

const WINDOW = 900;
const COMMON = new Set(
  "about after also anything before being does each find from have into kind long many much must need needed only other people provider should such than that their them then there they this used uses what when where whether which while will with without would your developer developers".split(" "),
);

const tidy = (line: string) => plainText(line).replace(/[ \t]+/g, " ").trim();

/** Pieces of a page in reading order. Table rows carry their header. */
function windows(page: Page): Passage[] {
  const pieces: string[] = [];
  let current = "";
  let header = "";
  let previous = "";
  const flush = () => {
    if (current.trim()) pieces.push(current);
    current = "";
  };
  for (const raw of page.text.split("\n")) {
    const row = raw.trimStart().startsWith("|");
    if (/^\s*\|[\s|:-]+\|?\s*$/.test(raw)) header = tidy(previous);
    else if (!row && raw.trim()) header = "";
    // Page menus are mostly links, so what is left after dropping them is short.
    const line = tidy(raw);
    previous = raw;
    if (!line || (/^\s*[-*]\s*\[/.test(raw) && line.length < 60)) continue;
    for (let at = 0; at < line.length; at += WINDOW) {
      const part = line.slice(at, at + WINDOW);
      if (current.length + part.length > WINDOW) flush();
      if (!current && row && header && line !== header) current = `${header}\n`;
      current += `${part}\n`;
    }
  }
  flush();
  return pieces.map((text) => ({ pageId: page.id, text }));
}

function termsFor({ text, terms }: Pick<Question, "text" | "terms">): string[] {
  const words = text.toLowerCase().match(/[a-z_]{4,}/g) ?? [];
  return [...new Set([...terms.map((t) => t.toLowerCase()), ...words.filter((w) => !COMMON.has(w))])];
}

/** The passages most likely to answer the question, best first. Rare words count for more. */
export function findPassages(
  question: Pick<Question, "text" | "terms" | "affects">,
  pages: Page[],
  limit = question.affects ? 8 : 5,
): Passage[] {
  const all = pages.flatMap(windows).map((p) => ({ ...p, lower: p.text.toLowerCase() }));
  const weighted = termsFor(question).map((term) => {
    const found = all.filter((p) => p.lower.includes(term)).length;
    return { term, weight: found ? Math.log(1 + all.length / found) : 0 };
  });
  return all
    .map((p) => ({
      ...p,
      score: weighted.reduce((sum, t) => sum + (p.lower.includes(t.term) ? t.weight : 0), 0),
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ pageId, text }) => ({ pageId, text }));
}

/** A long page that stops mid-sentence was probably shortened when we read it. */
export const looksCutOff = ({ text }: Page): boolean =>
  text.length > 20_000 && !/[.!?)|:"'\]]\s*$/.test(text);
