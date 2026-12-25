import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEvidence, hasQuote, isOfficialPage } from "../evidence.ts";
import { WORK, WORK_TYPES } from "../effort.ts";
import { waitInDays } from "../format.ts";
import { GuideSchema } from "../schemas.ts";
import { appNameFrom } from "./app-name.ts";
import { Budget, BudgetError, costOf } from "./budget.ts";
import { buildGuide, draftStatements, type OpenQuestion } from "./build-guide.ts";
import { QUESTIONS } from "./look-again.ts";
import { accessClaims, LIMITS, readPage, writeDraft, type Asker } from "./stages.ts";
import { DraftSchema, type CheckedClaims, type Claim, type Draft, type Page, type Provider, type Verdict } from "./types.ts";
import { clientRegistersItself } from "./write-guide.ts";

// "Example" is an invented provider.
const provider: Provider = {
  name: "Example",
  slug: "example",
  website: "https://example.com",
  domains: ["example.com"],
};
const page = (id: string, url: string, kind: Page["kind"], text: string): Page => ({
  id,
  url,
  title: id,
  text,
  retrievedAt: "2026-12-24T10:00:00.000Z",
  kind,
});
const pages = [
  page(
    "p1",
    "https://docs.example.com/oauth",
    "official",
    "Create an app to get a client ID. Redirect URIs must use HTTPS. Request scopes you need. Public apps are reviewed.",
  ),
  page("p2", "https://blog.test/review", "community", "Our review took 5 days."),
];
const claim = (id: string, topic: Claim["topic"], quote: string, pageId = "p1"): Claim => ({
  id,
  topic,
  text: quote,
  quote,
  pageId,
});
const checked: CheckedClaims = {
  kept: [
    claim("c1", "registration", "Create an app to get a client ID."),
    claim("c2", "redirect_uri", "Redirect URIs must use HTTPS."),
    claim("c3", "scopes", "Request scopes you need."),
    claim("c4", "verification", "Public apps are reviewed."),
    claim("c5", "approval_time", "Our review took 5 days.", "p2"),
  ],
  rejected: [],
  corrected: [],
};
const draft = (): Draft => ({
  summary: "Create an app, then get it reviewed.",
  developerPortal: "https://made-up.example.com/portal",
  oauthDocs: "https://docs.example.com/oauth",
  agentSummary: "Drafts the listing.",
  developerSummary: "Creates the app.",
  prerequisites: [{ text: "An account", claimIds: [] }],
  readyToUse: [],
  steps: [
    {
      title: "Create the app",
      description: "Create an app to get a client ID.",
      products: [],
      workTypes: ["setting"],
      workReason: "You fill in a form.",
      mustExist: "You have an account.",
      dependsOn: null,
      onlyIfNeeded: false,
      neededFor: null,
      waiting: null,
      developer: "Create it",
      agent: null,
      stage: "test_app",
      access: "self_serve",
      values: [],
      claimIds: ["c1", "c2"],
    },
  ],
  scopes: [],
  verification: [
    {
      condition: "Public app",
      products: [],
      audience: "others",
      required: "yes",
      submission: [],
      claimIds: ["c4"],
      wait: { status: "estimate", minDays: 5, maxDays: 5, note: "One report.", claimIds: ["c5"] },
    },
  ],
  blockers: [
    { title: "Review", detail: "Public apps are reviewed.", products: [], resolution: null, someoneElse: true, stopsEveryone: true, claimIds: ["c4"] },
  ],
  newQuestions: [],
});

function build(d: Draft, failing: string[] = [], from = pages, open: OpenQuestion[] = []) {
  const verdicts = new Map<string, Verdict>(
    draftStatements(d, checked.kept).map(({ id }) => [
      id,
      {
        id,
        verdict: failing.includes(id) ? "unsupported" : "supported",
        reason: "Not in the quote",
        corrected: null,
      },
    ]),
  );
  const guide = GuideSchema.parse(
    buildGuide({ provider, pages: from, open, checked, draft: d, verdicts, researchedAt: "2026-12-24T10:00:00.000Z" }),
  );
  const issues = checkEvidence(guide, {
    recognisedDomains: provider.domains,
    pages: Object.fromEntries(from.map((p) => [p.id, p.text])),
  });
  assert.deepEqual(issues, []);
  return guide;
}

test("builds a guide that passes both validators", () => {
  const guide = build(draft());
  assert.equal(guide.blockers[0].evidence.label, "official");
  assert.equal(guide.steps[0].access, "self_serve");
  assert.equal(guide.prerequisites[0].evidence.label, "inferred");
  assert.equal(guide.oauthDocs, "https://docs.example.com/oauth");
});

test("names a product only if a cited page does", () => {
  const products = (names: string[]) => {
    const d = draft();
    d.steps[0].products = names;
    return build(d).steps[0].products;
  };
  assert.deepEqual(products([]), []);
  assert.deepEqual(products([`${provider.name} OAuth`]), [`${provider.name} OAuth`], "in the address");
  assert.deepEqual(products(["client ID"]), ["client ID"], "in the text");
  assert.equal(products([`${provider.name} Mail`]), undefined);
});

test("internal wording from the writer or the checker is replaced", () => {
  const d = draft();
  d.summary = "The claims do not say who reviews it.";
  assert.equal(build(d).summary, "The pages we read do not say who reviews it.");
});

test("drops a portal address that no page contains", () => {
  assert.equal(build(draft()).developerPortal, null);
});

test("replaces unsupported answers with unknown", () => {
  const guide = build(draft(), ["wait-0", "verification-0", "blocker-0"]);
  assert.equal(guide.verification[0].wait.status, "unknown");
  assert.equal(guide.verification[0].required, "unknown");
  assert.equal(guide.blockers.at(-1)?.evidence.label, "unverified");
  assert.equal(guide.checkRecord.unverified.length, 3);
});

test("the main blocker follows the rule, whatever the writer put first", () => {
  const mainOf = (change: (d: Draft) => void, refuted: string[] = []) => {
    const d = draft();
    change(d);
    const g = build(d, refuted);
    return g.blockers.find((b) => b.id === g.mainBlockerId)?.title ?? null;
  };
  const own = { ...draft().blockers[0], title: "You can't change it later", someoneElse: false };
  assert.equal(mainOf((d) => d.blockers.unshift(own)), draft().blockers[0].title);
  const some = { ...draft().blockers[0], title: "Some workspaces block installs", stopsEveryone: false };
  assert.equal(mainOf((d) => d.blockers.unshift(some)), draft().blockers[0].title, "affects only some users");
  assert.equal(mainOf((d) => (d.blockers = [own, some])), null, "nothing outside your control stops everyone");
  const wider = { ...draft().blockers[0], title: "You can't pass 25 installs without the provider's review" };
  assert.equal(mainOf((d) => (d.blockers = [own, some, wider])), wider.title, "a wider launch needs review");
  const unknown = "We couldn't confirm whether Example must approve your app";
  assert.equal(mainOf(() => {}, ["verification-0"]), unknown);
});

test("a wait inside a step needs the provider's own page and a passed check", () => {
  const waiting = (claimIds: string[], refuted: string[] = []) => {
    const d = draft();
    d.steps[0].waiting = { text: "Staging must run for 48 hours.", claimIds };
    return build(d, refuted).steps[0].waiting?.text;
  };
  assert.equal(waiting(["c1"]), "Staging must run for 48 hours.");
  assert.equal(waiting(["c1"], ["step-wait-0"]), undefined, "not supported");
  assert.equal(waiting(["c5"]), undefined, "a developer's report");
  assert.equal(waiting([]), undefined, "no source");
});

test("applying to the provider is review work, whatever type the writer picked", () => {
  const d = draft();
  d.steps[0].access = "application";
  assert.deepEqual(build(d).steps[0].effort?.types, ["setting", "review"]);
});

test("never shows a developer's report as the provider's waiting time", () => {
  const guide = build(draft());
  assert.equal(guide.verification[0].wait.status, "not_published");
  assert.match(guide.checkRecord.unverified[0].statement, /Waiting time: One report/);
});

test("ignores an access step that no official registration claim backs", () => {
  const d = draft();
  d.steps[0].claimIds = ["c2"];
  assert.equal(build(d).steps[0].access, undefined);
});

test("keeps a published maximum when there is no minimum", () => {
  const d = draft();
  d.verification[0].wait.claimIds = ["c4"];
  d.verification[0].wait.minDays = null;
  d.verification[0].wait.maxDays = 70;
  const { wait } = build(d).verification[0];
  assert.equal(wait.status === "estimate" && wait.maxDays, 70);
});

test("ignores citations to claims that do not exist", () => {
  const d = draft();
  d.blockers[0].claimIds = ["c99"];
  assert.equal(build(d).blockers[0].evidence.label, "inferred");
});

test("leaves out a manifest that is not valid JSON", () => {
  const d = draft();
  d.readyToUse = [
    { kind: "app_manifest", title: "Manifest", instructions: "Paste it", value: "{oops", claimIds: ["c1"] },
  ];
  assert.equal(build(d).readyToUse.status, "not_confirmed");
});

test("only an official page can show how to get access", () => {
  assert.equal(accessClaims(checked.kept, pages).length, 1);
  assert.equal(accessClaims(checked.kept.slice(1), pages).length, 0);
  const forumOnly = pages.map((p) => ({ ...p, kind: "community" as const }));
  assert.equal(accessClaims(checked.kept, forumOnly).length, 0);
});

test("shows the AI our questions before it reads a page, and keeps at most 8 facts", async () => {
  let system = "";
  const facts = Array.from({ length: 11 }, (_, i) => ({
    topic: "registration", text: `Fact ${i + 1}`, quote: "Create an app", postedAt: null, state: null,
  }));
  const url = "https://docs.example.com/oauth";
  const document = { title: "OAuth", source: { type: "text", data: "Create an app" } };
  const asker = {
    ask: async (request: { system: string }) => {
      system = request.system;
      return {
        data: { claims: facts, links: [], ownSites: [] },
        content: [{ type: "web_fetch_tool_result", content: { type: "web_fetch_result", url, content: document } }],
      };
    },
  } as unknown as Asker;
  const reading = await readPage(asker, provider, url, "p1");
  assert.equal(QUESTIONS.length, 16);
  const places = QUESTIONS.map((q) => system.indexOf(q.text));
  assert.ok(places.every((at) => at > 0), "every question, from the one shared list");
  assert.ok(Math.max(...places) < system.indexOf("then anything else important"));
  assert.match(system, /Return at most 8 claims: first the ones that answer a question above/);
  assert.match(system, /copied word for word/);
  assert.ok("claims" in reading);
  assert.deepEqual(reading.claims.map((c) => c.text), facts.slice(0, LIMITS.factsPerPage).map((f) => f.text));
});

test("asks for types of work with an example of each, and never for a time", async () => {
  let sent = "";
  const asker = {
    ask: async ({ system }: { system: string }) => {
      sent = system;
      return { data: draft() };
    },
  } as unknown as Asker;
  await writeDraft(asker, provider, checked, pages);
  for (const type of WORK_TYPES) assert.match(sent, new RegExp(`"${type}": .+ Example: `));
  assert.match(sent, /Never give a time for a step/);
  assert.match(sent, /mustExist: what must already exist/);
});

test("ignores any time the AI invents for a step", () => {
  const d = draft();
  Object.assign(d.steps[0], {
    minMinutes: 500,
    maxMinutes: 900,
    description: "Create an app to get a client ID. This step takes 3 hours.",
    workTypes: ["setting", "business", "setting"],
    workReason: "It takes 3 hours.",
    mustExist: "You have an account. Allow 2 hours.",
    dependsOn: "Finding 10 customers.",
    onlyIfNeeded: true,
    neededFor: "other regions.",
  });
  const read = DraftSchema.parse(d);
  assert.doesNotMatch(JSON.stringify(read), /Minutes/);
  const [step] = build(read).steps;
  assert.equal(step.description, "Create an app to get a client ID.");
  assert.deepEqual(step.effort, {
    types: ["setting", "business"],
    reason: `${WORK.setting.text} ${WORK.business.text}`,
    needs: "You have an account.",
    dependsOn: "finding 10 customers",
    optional: true,
    neededFor: "other regions",
  });
});

test("treats forums on a provider's domain as community sources", () => {
  assert.equal(isOfficialPage("https://docs.example.com/oauth", ["example.com"]), true);
  assert.equal(isOfficialPage("https://community.example.com/t/1", ["example.com"]), false);
  assert.equal(isOfficialPage("https://example.com/forum/1", ["example.com"]), false);
});

test("finds quotes through Markdown marks but not altered words", () => {
  const text = "You **must** use [HTTPS](https://example.com) for `redirect_uri`.";
  assert.equal(hasQuote(text, "You must use HTTPS for redirect_uri."), true);
  assert.equal(hasQuote(text, "You should use HTTPS"), false);
  assert.equal(hasQuote(text, " "), false);
  assert.equal(hasQuote("1. Open the app.\n2. Click [Save](#s).", "Open the app. Click [Save]."), true);
  assert.equal(hasQuote("1. Open the app.\n2. Click Save.", "Open the app. 2. Click Save."), true);
  assert.equal(hasQuote("It counts if it is:\n- Waiting\n- Paused", "if it is: - Waiting - Paused"), true);
  assert.equal(hasQuote("Do not use `admin.*` scopes.", "Do not use admin.* scopes."), true);
});

test("quotes match text with round bullets", () => {
  // Linear's app manifest page. Its 6 facts were real, but were dropped in the live run on Dec 25, 2026.
  const text = [
    "distribution\n\nWhether the app should be available only in the current workspace or installable by other workspaces.\n\n  • Allowed values: private, public\n  • Default: private",
    "oauth.client_name\n\n  • Required for a complete setup\n  • Min length: 2\n  • Max length: 80\n  • Must not contain Linear\n  • Must not contain http:// or https://",
    "oauth.client_uri\n\nThe homepage or documentation URL for the application.\n\n  • Format: absolute HTTP or HTTPS URL\n  • Required for a complete setup",
    "oauth.redirect_uris\n\n  • Format: absolute HTTP or HTTPS URL\n  • Required for a complete setup\n  • Repeatable: yes\n  • Minimum items: 1\n  • Maximum items: 32\n  • Values must be unique",
    "oauth.grant_types\n\n  • Allowed values: authorization_code, client_credentials\n  • Repeatable: yes\n  • authorization_code is always required",
    "webhook.url\n\n  • Format: absolute HTTPS URL\n  • Must use https://\n  • The host must not be a loopback host, private-network host, or linear.app",
  ].join("\n\n");
  for (const quote of [
    "Whether the app should be available only in the current workspace or installable by other workspaces. Allowed values: private, public Default: private",
    "Format: absolute HTTP or HTTPS URL Required for a complete setup Repeatable: yes Minimum items: 1 Maximum items: 32 Values must be unique",
    "Allowed values: authorization_code, client_credentials Repeatable: yes authorization_code is always required",
    "Required for a complete setup Min length: 2 Max length: 80 Must not contain Linear Must not contain http:// or https://",
    "The homepage or documentation URL for the application. Format: absolute HTTP or HTTPS URL Required for a complete setup",
    "Must use https:// The host must not be a loopback host, private-network host, or linear.app",
  ]) {
    assert.equal(hasQuote(text, quote), true, quote);
  }
  assert.equal(hasQuote(text, "Allowed values: private Default: private"), false, "a changed quote still fails");
});

test("fills a blank portal from the step that creates the app, and only with an official link", () => {
  const portal = "https://example.com/settings/api/applications/new";
  const from = (change: (d: Draft) => void, text = `Create an [app](${portal}).`) => {
    const d = draft();
    d.developerPortal = null;
    d.steps[0].values = [{ label: "Create app page", value: portal }];
    change(d);
    return build(d, [], [...pages, page("p3", "https://docs.example.com/start", "official", text)]).developerPortal;
  };
  assert.equal(from(() => {}), portal);
  assert.equal(from((d) => (d.steps[0].access = null)), null, "not the step that creates the app");
  assert.equal(from(() => {}, "No link here."), null, "no page shows it");
  const value = (url: string) => from((d) => (d.steps[0].values[0].value = url), url);
  assert.equal(value("https://portal.other.test/apps"), null, "another site");
  assert.equal(value("https://example.com/oauth/authorize"), null, "an address for code");
  assert.equal(value("https://docs.example.com/oauth"), null, "a page we read is documentation");
  assert.equal(from((d) => (d.steps[0].values = [])), null);
});

test("says a scope list may be incomplete unless nothing seems to be missing", () => {
  const listed = "| Name | Description |\n| --- | --- |\n| `scope` | (required) List of scopes:<br>`read` - Read access.<br>`write` - Write access.<br>`issues:create` - Creates issues. |\n| `state` | (optional) |";
  const complete = (names: string[], text = listed, open: OpenQuestion[] = []) => {
    const d = draft();
    d.scopes = names.map((name) => ({ name, purpose: "Access.", requirement: "optional", sensitivity: "unknown", claimIds: ["c3"] }));
    return build(d, [], [...pages, page("p3", "https://docs.example.com/scopes", "official", text)], open).scopeListComplete;
  };
  const all = ["read", "write", "issues:create"];
  assert.equal(complete(all), true);
  assert.equal(complete(["read"]), undefined, "the page lists 2 more, as Linear's did");
  assert.equal(complete(all, listed, [{ statement: "Scopes", reason: "Not found", question: "scope_list" }]), undefined, "still an open question");
  assert.equal(complete([]), undefined);
  assert.equal(complete(all, "- `read`: reads\n- `write`: writes\n- `issues:create`: creates\n- `admin`: everything"), undefined);
  const cutOff = pages[0].text;
  pages[0].text = `${cutOff} ${"More words ".repeat(2000)}and`;
  try {
    assert.equal(complete(all), undefined, "the page was cut off");
  } finally {
    pages[0].text = cutOff;
  }
});

test("each scope is checked against its own part of a long list", () => {
  const list = Array.from({ length: 60 }, (_, i) => `thing${i}:read - Reads thing ${i}.`).join(" ") + " read - Reads everything.";
  const kept = [{ ...claim("c1", "scopes", list), text: "The scopes." }];
  const d = draft();
  d.scopes = ["thing30:read", "read"].map((name) => ({ name, purpose: "Reads.", requirement: "optional", sensitivity: "unknown", claimIds: ["c1"] }));
  const [one, two] = draftStatements(d, kept).filter((s) => s.id.startsWith("scope-"));
  assert.match(one.evidence, /thing30:read - Reads thing 30/);
  assert.match(two.evidence, / read - Reads everything/);
  assert.ok(one.evidence.length < 600 && two.evidence.length < 600);
});

test("prices a call", () => {
  const usage = {
    inputTokens: 1_000_000,
    cacheWriteTokens: 0,
    cacheReadTokens: 0,
    outputTokens: 100_000,
    searches: 8,
    pageReads: 12,
  };
  assert.equal(costOf(usage).toFixed(2), "3.08");
});

test("refuses a call that could pass the run or total limit", async () => {
  const run = new Budget({ runLimit: 0.6, runSpent: 0, totalLimit: 2, totalSpent: 0 });
  await run.reserve(0.5);
  run.settle(0.5, 0.45);
  await assert.rejects(run.reserve(0.2), BudgetError);
  await assert.rejects(run.reserve(0.1, 0.1), BudgetError);
  await run.reserve(0.1);

  const total = new Budget({ runLimit: 0.6, runSpent: 0, totalLimit: 2, totalSpent: 1.95 });
  await assert.rejects(total.reserve(0.1), BudgetError);
});

test("keeps a published minimum when there is no maximum, and checks who it is for", () => {
  const d = draft();
  d.verification[0].condition = "Enterprise partner";
  d.verification[0].wait = { status: "estimate", minDays: 28, maxDays: null, note: "Typically 4+ weeks", claimIds: ["c4"] };
  const { wait } = build(d).verification[0];
  assert.ok(wait.status === "estimate");
  assert.deepEqual([wait.minDays, wait.maxDays, wait.evidence.note], [28, null, "Typically 4 weeks or more"]);
  const checkedText = draftStatements(d, checked.kept).find((s) => s.id === "wait-0")!.text;
  assert.equal(checkedText, "Waiting time for Enterprise partner: Typically 4+ weeks");
  assert.equal(waitInDays(wait), "At least 28\u00a0days");

  d.verification[0].wait.minDays = null;
  assert.equal(build(d).verification[0].wait.status, "unknown");
});

test("automatic client registration leaves no client ID or secret to find", () => {
  const says = (text: string, topic: Claim["topic"] = "registration"): Claim => ({
    id: "c1", topic, text, quote: "Create an app to get a client ID.", pageId: "p1",
  });
  const only = (access: Draft["steps"][number]["access"][], claim: Claim, from = pages) => {
    const d = draft();
    d.steps = access.map((a) => ({ ...d.steps[0], access: a, claimIds: ["c1"] }));
    return clientRegistersItself(d, [claim], from);
  };
  const automatic = says("The client registers itself via Dynamic Client Registration.");
  const nothing = says("Your MCP client registers itself via Dynamic Client Registration, so there is no client identifier to apply for.");
  assert.equal(only(["automatic"], automatic), true);
  assert.equal(only(["automatic", "application"], nothing), true);
  assert.equal(only(["automatic", "application"], automatic), false, "the application may issue them");
  assert.equal(only(["automatic", "self_serve"], nothing), false, "an app you create has its own");
  assert.equal(only(["automatic"], says("Create an app to get a client ID.")), false, "the page must say so");
  assert.equal(only(["automatic"], { ...automatic, inferred: "Our reading" }), false);
  const forum = pages.map((p) => ({ ...p, kind: "community" as const }));
  assert.equal(only(["automatic"], automatic, forum), false);
});

test("takes a missing app name from the app's own pages, or says it is unsure", () => {
  const page = (id: string, title: string, meta: string[] = [], kind: Page["kind"] = "official"): Page => ({
    id, url: `https://mcp.acme.com/${id}`, title, kind, retrievedAt: "2026-12-24T10:00:00.000Z",
    text: `---\n${meta.join("\n")}\n---\nText`,
  });
  const acme = [
    page("a", "Quickstart · Acme Builders", ["meta-publisher: Acme", "meta-og:site_name: Acme Builders"]),
    page("b", "Sign in · Acme Builders"),
  ];
  assert.equal(appNameFrom("mcp.acme.com", acme, null), "Acme");
  // Generic parts of an address never become the name.
  assert.equal(appNameFrom("developer.x1.com", [page("a", "Developer"), page("b", "Developer")], null), null);
  // One page out of several is not enough, and other sites do not count.
  assert.equal(appNameFrom("acme.com", [acme[0], page("b", "Home"), page("c", "Docs")], null), null);
  assert.equal(appNameFrom("acme.com", acme.map((p) => ({ ...p, kind: "community" as const })), null), null);
  // A typed name needs the pages to agree.
  assert.equal(appNameFrom("getpay.io", [page("a", "Docs | Paywise"), page("b", "API | Paywise")], "paywise"), "Paywise");
  assert.equal(appNameFrom("mcp.acme.com", acme, "Bank of Nowhere"), "Acme");
  assert.equal(appNameFrom("getpay.io", [page("a", "Docs"), page("b", "API")], "Bank of Nowhere"), null);
});
