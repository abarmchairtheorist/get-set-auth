/** What live research on the website may spend. Every limit is checked on the server. */
export const CAPS = {
  /** Set aside in full before a run starts, so runs side by side cannot pass the total. */
  runUsd: 0.75,
  runMinutes: 6,
  /** The most the whole website can ever be allowed to spend. */
  totalUsd: 5,
  /** Per internet connection, in any 24 hours. Joining a run or reading a guide is not counted. */
  runsPerVisitor: 5,
  lookupsPerVisitor: 10,
};

/**
 * The total for the website, from RESEARCH_BUDGET_USD. Without it nothing may be
 * spent, and a higher number than CAPS.totalUsd is brought down to it.
 */
export function siteBudget(): number {
  const wanted = Number(process.env.RESEARCH_BUDGET_USD);
  return Number.isFinite(wanted) && wanted > 0 ? Math.min(wanted, CAPS.totalUsd) : 0;
}

export type Limit = "visitor" | "total";

export class LimitError extends Error {
  readonly limit: Limit;
  constructor(limit: Limit) {
    super(`Limit reached: ${limit}`);
    this.limit = limit;
  }
}
