import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEvidence, isOnDomain } from "./evidence.ts";
import { GuideSchema } from "./schemas.ts";
import { guide, pages, recognisedDomains, type Draft } from "./test-guide.ts";

/** Every draft must pass the structure check first, as it will in the pipeline. */
function issuesAfter(change: (g: Draft) => void) {
  const draft = guide();
  change(draft);
  return checkEvidence(GuideSchema.parse(draft), { recognisedDomains, pages })
    .map((i) => `${i.path}: ${i.message}`)
    .join("\n");
}

test("accepts correctly sourced claims", () => {
  assert.equal(issuesAfter(() => {}), "");
});

test("accepts an unpublished approval wait", () => {
  const wait = {
    status: "not_published",
    evidence: { label: "unknown", support: [], note: "No timeline found." },
  };
  assert.equal(issuesAfter((g) => Object.assign(g.verification[0], { wait })), "");
});

test("flags an official claim without a source", () => {
  assert.match(
    issuesAfter((g) => (g.prerequisites[0].evidence.support = [])),
    /prerequisites\.0: .*must quote an official source/,
  );
});

test("flags an official claim backed only by a community source", () => {
  assert.match(
    issuesAfter((g) => (g.steps[0].claims[0].evidence.support[0].sourceId = "forum")),
    /steps\.0\.claims\.0: .*must quote an official source/,
  );
});

test("flags an official source outside the provider's domains", () => {
  assert.match(
    issuesAfter((g) => (g.sources[0].url = "https://blog.test/oauth")),
    /sources\.0: .*recognised provider domain/,
  );
});

test("accepts Composio as official only for what Composio offers", () => {
  const useComposio = (g: Draft) => {
    const claim = g.prerequisites[0];
    g.sources[0].url = "https://docs.composio.dev/toolkits/example";
    Object.assign(g, { ownApp: { answer: "No", direct: claim, composio: [claim] } });
  };
  const issues = issuesAfter(useComposio);
  assert.match(issues, /ownApp\.direct\.0: .*must quote an official source/);
  assert.match(issues, /prerequisites\.0: .*must quote an official source/);
  assert.doesNotMatch(issues, /ownApp\.composio|sources\.0/);
});

test("flags evidence citing a source that is not listed", () => {
  assert.match(
    issuesAfter((g) => (g.scopes[0].evidence.support[0].sourceId = "missing")),
    /scopes\.0: .*not in the guide/,
  );
});

test("flags a wait time that is only inferred", () => {
  const evidence = { label: "inferred", support: [], note: "Others take a week." };
  assert.match(
    issuesAfter((g) => (g.verification[0].wait.evidence = evidence)),
    /verification\.0\.wait: A wait time must come from/,
  );
});

test("flags an inference without its reasoning", () => {
  assert.match(
    issuesAfter((g) => (g.prerequisites[0].evidence.label = "inferred")),
    /must explain why/,
  );
});

test("rejects an official claim whose quote is not in the source text", () => {
  assert.match(
    issuesAfter(
      (g) => (g.prerequisites[0].evidence.support[0].quote = "Approval is instant."),
    ),
    /prerequisites\.0: The quote does not appear in the source text/,
  );
});

test("rejects an official claim on a lookalike domain", () => {
  const issues = issuesAfter(
    (g) => (g.sources[0].url = "https://example.com.lookalike.net/oauth"),
  );
  assert.match(issues, /sources\.0: .*recognised provider domain/);
  assert.match(issues, /prerequisites\.0: .*must quote an official source/);
});

test("rejects a ready-to-use item without official confirmation", () => {
  const evidence = {
    label: "community",
    support: [{ sourceId: "forum", quote: "My review took a week." }],
    note: null,
  };
  assert.match(
    issuesAfter((g) => (g.readyToUse.items[0].evidence = evidence)),
    /readyToUse\.items\.0: .*official confirmation/,
  );
});

test("recognises Slack's domain but not lookalikes", () => {
  const slack = ["slack.com"];
  assert.equal(isOnDomain("https://api.slack.com/apps", slack), true);
  assert.equal(isOnDomain("https://slack.com.example.net/apps", slack), false);
  assert.equal(isOnDomain("https://notslack.com/apps", slack), false);
  assert.equal(isOnDomain("https://slack.com@example.net/apps", slack), false);
});

test("matches subdomains but not lookalike domains", () => {
  assert.equal(isOnDomain("https://docs.example.com/a", ["example.com"]), true);
  assert.equal(isOnDomain("https://notexample.com/a", ["example.com"]), false);
  assert.equal(isOnDomain("https://example.com.evil.test", ["example.com"]), false);
});
