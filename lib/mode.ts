import type { Guide } from "../types/guide.ts";
import { siteBudget } from "./limits.ts";

/**
 * What happens after someone confirms a site.
 *
 * "off" is what you get unless every condition for another mode is met. "live"
 * needs the setting, a key, a database and a spending limit. "pretend" is for
 * this computer only: it stays off on Railway even if someone sets it there,
 * because Railway always adds its own RAILWAY_ settings to a running site.
 */
export type ResearchMode = "off" | "pretend" | "live";

const onPublicHost = () =>
  Object.keys(process.env).some((name) => name.startsWith("RAILWAY_"));

export function researchMode(): ResearchMode {
  const { RESEARCH_MODE, ANTHROPIC_API_KEY, DATABASE_URL } = process.env;
  if (RESEARCH_MODE === "pretend") return onPublicHost() ? "off" : "pretend";
  if (RESEARCH_MODE !== "live") return "off";
  if (!ANTHROPIC_API_KEY || !DATABASE_URL || siteBudget() === 0) return "off";
  // Made-up results must never reach the public site or its database.
  if (usesStandIns() && !showsMadeUp()) return "off";
  return "live";
}

/** True when replies come from scripts/stand-in-api.ts on this computer, not from Claude. */
export function usesStandIns(): boolean {
  return onThisComputer(process.env.ANTHROPIC_BASE_URL);
}

/** Only a test on this computer, with its own database, may show made-up guides. */
export const showsMadeUp = () =>
  usesStandIns() && !onPublicHost() && onThisComputer(process.env.DATABASE_URL);

/**
 * True for a guide written from stand-in replies. The page titles catch one that
 * was saved before guides carried the mark.
 */
export const isMadeUp = ({ madeUp, sources }: Pick<Guide, "madeUp" | "sources">) =>
  madeUp === true || sources.some((s) => s.title.startsWith("Stand-in page "));

const onThisComputer = (address = "") =>
  URL.canParse(address) && ["127.0.0.1", "localhost"].includes(new URL(address).hostname);

export const RESEARCH_OFF = "Live research is switched off right now.";
