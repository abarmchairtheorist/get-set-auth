import type { Suggestion } from "./identify.ts";
import { RUN_STEPS } from "./steps.ts";

/**
 * Stand-ins used until live research is switched on. They cost nothing and never
 * produce a source, a finding or a guide.
 */

const SAMPLES: Suggestion[] = [
  { name: "Spotify", site: "spotify.com" },
  { name: "Zerodha", site: "zerodha.com" },
  { name: "Notion", site: "notion.com" },
  // One name, two companies.
  { name: "Mercury", site: "mercury.com" },
  { name: "Mercury Insurance", site: "mercuryinsurance.com" },
  // The wrong one for anybody who means the crypto app at rampnetwork.com.
  { name: "Ramp", site: "ramp.com" },
];

export const SAMPLE_NAMES = ["Spotify", "Zerodha", "Notion", "Mercury", "Ramp"];

export async function pretendSuggest(name: string): Promise<Suggestion[]> {
  const wanted = name.trim().toLowerCase();
  return SAMPLES.filter((s) => {
    const sample = s.name.toLowerCase();
    return sample === wanted || sample.startsWith(`${wanted} `);
  });
}

const STAGE_MS = 3000;

/** The stage a pretend run has reached. Equal to RUN_STEPS.length when it is over. */
export const pretendStage = (createdAt: Date, now: Date): number =>
  Math.min(
    RUN_STEPS.length,
    Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / STAGE_MS)),
  );
