import Anthropic from "@anthropic-ai/sdk";
import { lookUpComposio } from "../composio.ts";
import { CAPS } from "../limits.ts";
import {
  beginCost,
  earlierWork,
  findRun,
  findWork,
  finishRun,
  freeSlug,
  nameRun,
  saveGuide,
  savePages,
  saveWork,
  setStage,
  type Run,
} from "../runs.ts";
import { RUN_STEPS } from "../steps.ts";
import { cleanName } from "../visitor.ts";
import { appNameFrom } from "./app-name.ts";
import { Budget, BudgetError, TimeLimitError } from "./budget.ts";
import { Claude, StoppedEarlyError } from "./claude.ts";
import { checkClaims, research, type Findings, type Reading } from "./stages.ts";
import type { CheckedClaims, Page, Provider } from "./types.ts";
import { writeGuide } from "./write-guide.ts";

/** Where a name typed by the visitor is kept until the pages can confirm it. */
export const TYPED_NAME = "typed-name";

/** Works through one real run and always ends it, with a guide or an honest reason. */
export async function runJob(
  run: Run,
  minutes = CAPS.runMinutes,
  lookUp = lookUpComposio,
): Promise<void> {
  try {
    // Timed by this server's clock alone. The database's clock can differ by minutes.
    await work(run, Date.now() + minutes * 60_000, lookUp);
  } catch (error) {
    const problem = reasonFor(error);
    const status = error instanceof Anthropic.APIError ? ` ${error.status ?? "no response"}` : "";
    // Never the message: it can repeat page text or an address.
    console.error(`Run ${run.id} failed: ${problem} (${(error as Error)?.name ?? "Error"}${status})`);
    // If the database is what failed, the time limit ends the run instead.
    await finishRun(run.id, "failed", problem).catch(() => {});
    // The details stay in the private database.
    const stage = (await findRun(run.id).catch(() => null))?.stage;
    await saveWork(run.id, "error", {
      message: String(error),
      step: stage === undefined ? null : RUN_STEPS[stage]?.name,
      ...(error instanceof StoppedEarlyError && { call: error.call }),
    }).catch(() => {});
  }
}

function reasonFor(error: unknown): string {
  if (error instanceof TimeLimitError) return "time";
  if (error instanceof BudgetError) return "budget";
  // Any other early stop is a refusal by the service.
  if (error instanceof StoppedEarlyError) return error.cutOff ? "cut_off" : "service";
  return error instanceof Anthropic.AnthropicError ? "service" : "other";
}

async function work(run: Run, deadline: number, lookUp: typeof lookUpComposio): Promise<void> {
  // Kept to explain a result later. Losing a note must not lose a paid run.
  const keepNote = (name: string, data: unknown) =>
    saveWork(run.id, name, data).catch(() => console.error(`Could not keep ${name}`));
  // The whole amount was set aside when the run started, so only its own cap matters here.
  const claude = new Claude(
    new Budget({ runLimit: CAPS.runUsd, runSpent: 0, totalLimit: Infinity, totalSpent: 0 }),
    { begin: (call, worst) => beginCost(run.id, call, worst), save: keepNote },
    deadline,
  );
  const earlier = await earlierWork(run.site, run.id);
  const readings = [...earlier].flatMap(([name, data]) =>
    name.startsWith("reading-") ? [data as Reading] : [],
  );
  const keep = async (reading: Reading) => {
    await savePages(run.id, [reading.page]);
    await saveWork(run.id, `reading-${reading.page.id}`, reading);
  };
  for (const reading of readings) await keep(reading);

  const given: Provider = {
    name: run.appName,
    slug: slugify(run.site),
    website: `https://${run.site}`,
    domains: [run.site],
  };
  const typed = (await findWork(run.id)).get(TYPED_NAME) ?? earlier.get(TYPED_NAME);
  if (typeof typed === "string") await saveWork(run.id, TYPED_NAME, typed);
  const found =
    (earlier.get("findings") as Findings | undefined) ??
    (await research(claude, given, { reading: keep }, readings));
  // The front page gave no name, so take it from the pages we read.
  const name =
    (run.appName === run.site &&
      appNameFrom(run.site, found.pages, typeof typed === "string" ? typed : null)) ||
    run.appName;
  if (name !== run.appName) await nameRun(run.id, cleanName(name));
  const slug = await freeSlug(slugify(name) || given.slug, run.site);
  const findings: Findings = { ...found, provider: { ...found.provider, name, slug } };
  // Free, and never holds up or fails the run.
  const listing = lookUp(name, run.site);
  if (findings.pages.length === 0) {
    // The site was readable, but no answer about it was usable.
    if (findings.failedReads.some((f) => f.cutOff)) throw new StoppedEarlyError("read", "max_tokens");
    await finishRun(run.id, "failed", "unreadable");
    return;
  }
  await savePages(run.id, findings.pages);
  await saveWork(run.id, "findings", findings);

  await setStage(run.id, 1);
  const checked =
    (earlier.get("checked") as CheckedClaims | undefined) ?? (await checkClaims(claude, findings));
  await saveWork(run.id, "checked", checked);

  const outcome = await writeGuide(claude, findings, checked, new Date().toISOString(), {
    stage: (stage) => setStage(run.id, stage),
    save: async (what, data) => {
      if (what === "pages") await savePages(run.id, data as Page[]);
      else await keepNote(what, data);
    },
  });
  switch (outcome.status) {
    case "written":
      await saveGuide(run.id, { ...outcome.guide, composioListing: await listing });
      return;
    case "no_outside_access": {
      const urls = new Map(findings.pages.map((p) => [p.id, p.url]));
      await saveWork(
        run.id,
        "closed",
        outcome.claims.map((c) => ({ text: c.text, quote: c.quote, url: urls.get(c.pageId) })),
      );
      await finishRun(run.id, "no_outside_access");
      return;
    }
    case "not_enough_evidence":
      await finishRun(run.id, "not_enough_evidence");
      return;
    case "failed":
      console.error(`Run ${run.id}: the guide failed ${outcome.problems.length} checks`);
      await keepNote("rejected-guide", outcome);
      await finishRun(run.id, "failed", "checks");
  }
}

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
