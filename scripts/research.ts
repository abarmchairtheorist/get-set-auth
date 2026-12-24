/**
 * Researches one provider and writes a guide to research-runs/<run>/guide.json.
 *
 *   npm run research -- smoke
 *   npm run research -- new "Slack" https://slack.com slack.com
 *   npm run research -- resume <run> check|write
 *
 * The last argument of "new" is the provider's official domains, comma separated.
 * "resume" starts a new run from the saved pages of an earlier one, so it makes no
 * searches or page reads and leaves the earlier results as they were.
 */
import { checkEvidence } from "../lib/evidence.ts";
import { GuideSchema } from "../lib/schemas.ts";
import { Budget } from "../lib/research/budget.ts";
import { buildGuide, draftStatements } from "../lib/research/build-guide.ts";
import { Claude } from "../lib/research/claude.ts";
import {
  checkClaims,
  checkSupport,
  missingEvidence,
  readPage,
  research,
  search,
  writeDraft,
  type Findings,
} from "../lib/research/stages.ts";
import { RunStore, spentOn } from "../lib/research/store.ts";
import type { CheckedClaims, Provider } from "../lib/research/types.ts";

const RUN_LIMIT = 0.6;
const TOTAL_LIMIT = 2.35;
const TIME_LIMIT_MS = 10 * 60 * 1000;

const [command, ...args] = process.argv.slice(2);
const startedAt = Date.now();

function open(runId: string, runLimit = RUN_LIMIT) {
  const store = new RunStore(runId);
  const budget = new Budget({
    runLimit,
    runSpent: spentOn(runId),
    totalLimit: TOTAL_LIMIT,
    totalSpent: spentOn(),
  });
  return { store, claude: new Claude(budget, store, startedAt + TIME_LIMIT_MS) };
}

// Every command is its own run with its own spending limit.
const newRunId = (slug: string) =>
  `${slug}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}`;

/** One search and one page read, to prove the key and tools work. */
async function smoke() {
  const { store, claude } = open(newRunId("smoke"), 0.25);
  const slack: Provider = {
    name: "Slack",
    slug: "slack",
    website: "https://slack.com",
    domains: ["slack.com"],
  };
  const pages = await search(claude, slack, {
    call: "search",
    task: "Find the page on creating an app from a manifest.",
    maxSearches: 1,
    maxPages: 1,
    officialOnly: true,
    keep: 0,
  });
  if (!pages[0]) throw new Error("The search returned no usable page");
  const reading = await readPage(claude, slack, pages[0].url, "p1", 0);
  store.save("smoke", reading);
  if ("error" in reading) throw new Error(reading.error);
  console.log(
    `Read ${reading.page.url}: ${reading.page.text.length} characters, ${reading.claims.length} claims`,
  );
}

async function run(runId: string, from: string, provider?: Provider, source?: string) {
  const { store, claude } = open(runId);
  const earlier = source ? new RunStore(source) : store;

  let findings: Findings;
  if (provider) {
    findings = await research(claude, provider);
  } else {
    findings = earlier.load<Findings>("findings");
  }
  store.save("findings", findings);

  let checked: CheckedClaims;
  if (from === "write") {
    checked = earlier.load<CheckedClaims>("checked");
  } else {
    console.log("Checking claims against their quotes");
    checked = await checkClaims(claude, findings);
  }
  store.save("checked", checked);

  const missing = missingEvidence(checked.kept, findings.pages);
  let status: "ready" | "insufficient_evidence" | "failed";
  let problems: unknown[] = missing;

  if (missing.length > 0) {
    status = "insufficient_evidence";
  } else {
    console.log("Writing the guide");
    const draft = await writeDraft(claude, findings.provider, checked, findings.pages);
    store.save("draft", draft);

    console.log("Checking the guide against its sources");
    const verdicts = await checkSupport(
      claude,
      "check-guide",
      draftStatements(draft, checked.kept),
    );
    const guide = buildGuide({
      provider: findings.provider,
      pages: findings.pages,
      checked,
      draft,
      verdicts,
      researchedAt: new Date().toISOString(),
    });

    const structure = GuideSchema.safeParse(guide);
    problems = structure.success
      ? checkEvidence(structure.data, {
          recognisedDomains: findings.provider.domains,
          pages: Object.fromEntries(findings.pages.map((p) => [p.id, p.text])),
        })
      : structure.error.issues;
    status = problems.length === 0 ? "ready" : "failed";
    store.save(status === "ready" ? "guide" : "rejected-guide", guide);
  }

  const report = {
    run: runId,
    resumedFrom: source ?? null,
    status,
    problems,
    seconds: Math.round((Date.now() - startedAt) / 1000),
    usage: claude.usage,
    costThisCommand: claude.spent,
    costOfRun: spentOn(runId),
    pages: findings.pages.length,
    failedReads: findings.failedReads,
    claims: {
      found: findings.claims.length,
      kept: checked.kept.length,
      corrected: checked.corrected.length,
      rejected: checked.rejected.length,
    },
  };
  store.save("report", report);
  console.log(JSON.stringify(report, null, 2));
  if (status === "failed") process.exitCode = 1;
}

try {
  if (command === "smoke") {
    await smoke();
  } else if (command === "new" && args.length === 3) {
    const [name, website, domains] = args;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await run(newRunId(slug), "start", {
      name,
      slug,
      website,
      domains: domains.split(","),
    });
  } else if (command === "resume" && ["check", "write"].includes(args[1])) {
    const slug = args[0].replace(/-\d{4}-\d{2}-\d{2}-.*$/, "");
    await run(newRunId(slug), args[1], undefined, args[0]);
  } else {
    console.error("Usage: see the top of scripts/research.ts");
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : error);
  process.exitCode = 1;
} finally {
  console.log(`Total spent in this phase: $${spentOn().toFixed(4)} of $${TOTAL_LIMIT}`);
}
