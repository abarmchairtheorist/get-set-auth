import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The most all paid research on this computer may cost, local website runs included. */
export const PROJECT_LIMIT = 3.6;
/** Marks ledger entries copied from runs made on the local website. */
export const LOCAL_SITE = "local-site";

const ROOT = "research-runs";
const LEDGER = join(ROOT, "ledger.json");

type LedgerEntry = { at: string; run: string; call: string; usd: number };

/** One folder per run. Not committed: it holds copies of provider pages. */
export class RunStore {
  readonly id: string;

  constructor(id: string) {
    this.id = id;
    mkdirSync(join(ROOT, id, "raw"), { recursive: true });
  }

  save(name: string, data: unknown): void {
    writeFileSync(
      join(ROOT, this.id, `${name}.json`),
      JSON.stringify(data, null, 2),
    );
  }

  load<T>(name: string): T {
    return JSON.parse(readFileSync(join(ROOT, this.id, `${name}.json`), "utf8"));
  }

  has(name: string): boolean {
    return existsSync(join(ROOT, this.id, `${name}.json`));
  }

  /** The ledger is written only once a cost is known. */
  async begin(call: string): Promise<(usd: number) => Promise<void>> {
    return async (usd) => {
      if (usd > 0) this.recordCost(call, usd);
    };
  }

  private recordCost(call: string, usd: number): void {
    const entry = { at: new Date().toISOString(), run: this.id, call, usd };
    writeFileSync(LEDGER, JSON.stringify([...readLedger(), entry], null, 2));
  }
}

function readLedger(): LedgerEntry[] {
  return existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : [];
}

export function spentOn(run?: string): number {
  return readLedger()
    .filter((entry) => run === undefined || entry.run === run)
    .reduce((sum, entry) => sum + entry.usd, 0);
}
