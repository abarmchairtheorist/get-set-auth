/** Claude Sonnet 5.6 and web search prices in USD, checked 2026-12-24. */
const PRICE = {
  input: 2 / 1e6,
  cacheWrite: 2.5 / 1e6,
  cacheRead: 0.1 / 1e6,
  output: 10 / 1e6,
  search: 10 / 1000,
};

export type Usage = {
  inputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  searches: number;
  pageReads: number;
};

export function costOf(usage: Usage): number {
  return (
    usage.inputTokens * PRICE.input +
    usage.cacheWriteTokens * PRICE.cacheWrite +
    usage.cacheReadTokens * PRICE.cacheRead +
    usage.outputTokens * PRICE.output +
    usage.searches * PRICE.search
  );
}

export class BudgetError extends Error {}
export class TimeLimitError extends Error {}

/**
 * Every call reserves its worst-case cost before it is sent. A call that could
 * pass a limit is never made, so the limits hold even with calls in parallel.
 */
export class Budget {
  private spent: number;
  private limit: number;
  private reserved = 0;

  /** Limits are for this run and for all runs together. */
  constructor(options: {
    runLimit: number;
    runSpent: number;
    totalLimit: number;
    totalSpent: number;
  }) {
    this.spent = 0;
    this.limit = Math.min(
      options.runLimit - options.runSpent,
      options.totalLimit - options.totalSpent,
    );
  }

  /** `keep` is money this call must leave untouched for later stages. */
  async reserve(worstCase: number, keep = 0): Promise<void> {
    const over = () =>
      this.spent + this.reserved + worstCase + keep > this.limit;
    // Calls in progress usually cost less than they reserved, so wait for them.
    while (over() && this.reserved > 1e-9) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (over()) {
      throw new BudgetError(
        `Stopped before a call that could pass the spending limit ($${this.limit.toFixed(2)} was available, $${this.spent.toFixed(3)} is spent)`,
      );
    }
    this.reserved += worstCase;
  }

  settle(worstCase: number, actual: number): void {
    this.reserved -= worstCase;
    this.spent += actual;
  }

  get spentSoFar(): number {
    return this.spent;
  }
}
