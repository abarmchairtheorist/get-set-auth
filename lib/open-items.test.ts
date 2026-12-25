import assert from "node:assert/strict";
import { test } from "node:test";
import type { Guide } from "../types/guide.ts";
import { lookUpComposio, matchEntries, readList } from "./composio.ts";
import { approvalNeed, approvalWaitSummary, ownAppAnswer, productAnswer, shortWait, testCoverage, testedLine, testedShare } from "./format.ts";
import { guides } from "./guides.ts";
import { isWayToLaunch } from "./launch.ts";
import { MAIN_BLOCKER_RULE } from "./main-blocker.ts";
import { openItems, providerQuestion } from "./open-items.ts";
import { QUESTIONS } from "./research/look-again.ts";
import { GuideSchema } from "./schemas.ts";
import { guideStatus, statusSummary } from "./status.ts";
import { guide } from "./test-guide.ts";

const unknown = { label: "unknown" as const, support: [], note: "Not found." };
const ask = (id: string) => {
  const q = QUESTIONS.find((q) => q.id === id)!;
  return { statement: q.text, reason: "Not on the pages.", affects: q.affects };
};

/** The example guide: one route that needs approval, with a time. */
function changed(change: (g: Guide) => void): Guide {
  const g = GuideSchema.parse(guide());
  g.steps[0].access = "self_serve";
  g.checkRecord.unverified = [];
  change(g);
  return GuideSchema.parse(g);
}
const addRoute = (g: Guide, condition = "Private link") =>
  g.verification.push({
    condition,
    audience: "others",
    required: "unknown",
    submission: [],
    wait: { status: "unknown", evidence: unknown },
    evidence: unknown,
  });
const statements = (g: Guide) => openItems(g).map((i) => i.statement);

test("a question answered for some routes names only the routes that are left", () => {
  const g = changed((g) => {
    addRoute(g);
    g.checkRecord.unverified = [ask("approval"), ask("approval_time"), ask("launch_material")];
  });
  assert.deepEqual(statements(g), [
    "Whether Example's approval is needed for: private link.",
    "How long approval takes, if it is needed, for: private link.",
  ]);
  assert.match(openItems(g)[0].reason, /answers this for 1 other way to launch\./);
});

test("prerequisites, scopes and partly covered steps are not called unanswered", () => {
  const g = changed((g) => {
    g.steps[0].claims[0].text = "The redirect address must start with https://.";
    g.checkRecord.unverified = [ask("prerequisites"), ask("scopes"), ask("redirect_rules"), ask("fee")];
  });
  const items = openItems(g);
  assert.match(items[0].statement, /anything else before starting/);
  assert.match(items[1].statement, /other than the ones listed/);
  assert.equal(statements(changed((g) => (g.checkRecord.unverified = [ask("scope_list")])))[0], "Whether the list of scopes is complete.");
  assert.match(items[2].reason, /Step 1, "Register the app", covers part of this/);
  assert.equal(items[3].reason, "Not on the pages.");
  assert.ok(items.every((i) => !i.statement.includes("?")), "internal questions are never shown");
});

test("tidying the list never changes the status", () => {
  for (const id of ["approval", "prerequisites", "scopes"]) {
    const g = changed((g) => g.checkRecord.unverified.push(ask(id)));
    assert.equal(guideStatus(g).label, "partial", id);
    assert.equal(openItems(g).length, 1, id);
  }
});

test("the status is explained in one plain sentence", () => {
  const one = changed((g) => {
    addRoute(g, "Standalone app used by other accounts");
    g.checkRecord.unverified = [ask("approval"), ask("prerequisites")];
  });
  assert.equal(
    statusSummary(one),
    "We couldn’t confirm whether Example's approval is needed for 1 of the 2 ways to let other people connect.",
  );
  assert.equal(
    statusSummary(changed((g) => g.checkRecord.unverified.push(ask("credentials")))),
    "We couldn’t confirm where to find the client ID and client secret.",
  );
  for (const { id, affects } of QUESTIONS) {
    const g = changed((g) => g.checkRecord.unverified.push(ask(id)));
    assert.equal(guideStatus(g).label, affects ? "partial" : "ready");
    assert.doesNotMatch(statusSummary(g), /\?|Missing:/, id);
  }
});

test("unknown approval comes with a question to send, and known approval does not", () => {
  const text = providerQuestion(changed((g) => addRoute(g)))!;
  assert.match(text, /connects to Example with OAuth/);
  assert.match(text, /1\. Private link/);
  const shared = providerQuestion(changed((g) => addRoute(g, "Other people use your app")))!;
  assert.match(shared, /1\. Other people use my app/);
  const ownUse = changed((g) => {
    addRoute(g, "Use only in your own account");
    g.verification.at(-1)!.audience = "own_use";
  });
  assert.equal(providerQuestion(ownUse), null, "own use needs no message");
  assert.equal(providerQuestion(changed(() => {})), null);
});

test("certification for a listed app is not counted as a way to launch", () => {
  const listed = "You want your listed app to be certified by Example";
  const g = changed((g) => {
    addRoute(g);
    addRoute(g, listed);
  });
  assert.match(statusSummary(g), /for 1 of the 2 ways to let other people connect/);
  assert.doesNotMatch(providerQuestion(g)!, /certified/);
  assert.equal(isWayToLaunch({ audience: "others", condition: "A badge for an app already published in the store" }), false);
  for (const condition of [
    "People install your app once it is listed, which needs certification",
    "Certified partners install your app",
    "Changes to an app already published in the Marketplace",
  ]) assert.ok(isWayToLaunch({ audience: "others", condition }), condition);
  for (const { slug, verification } of guides) for (const v of verification) assert.equal(isWayToLaunch(v), v.audience !== "own_use", slug);
});

test("a step tried only in part is never counted as tested", () => {
  const g = changed((g) => {
    const step = g.steps[0];
    const tried = { status: "attempted" as const, result: "Worked.", agent: null, person: [{ did: "Approved.", why: "A person must." }] };
    g.setupTest = { testedAt: "2026-12-25T00:00:00.000Z", conditions: "one free workspace", time: "Not timed." };
    g.steps = [
      { ...step, testingStatus: tried },
      { ...step, id: "two", testingStatus: { ...tried, part: "one token refresh" } },
      { ...step, id: "three", testingStatus: { status: "documentation_only" } },
    ];
  });
  assert.equal(testedLine(g), "Step 1 tested by us on December 25, 2026. Step 2 tested in part.");
  assert.equal(testCoverage(g), "Step 1 tested. Step 2: one token refresh only. Step 3 not tried.");
  assert.equal(testedShare(g), "1 of 3 steps, 1 in part");
  g.steps.shift();
  assert.equal(testedLine(g), "Step 1 partly tested by us on December 25, 2026.");
});

test("a missing developer portal is listed as unknown", () => {
  assert.deepEqual(statements(changed((g) => (g.developerPortal = null))), ["The address of the developer portal."]);
  assert.deepEqual(statements(changed(() => {})), []);
});

test("products are shown only when a guide covers several", () => {
  const g = changed(() => {});
  assert.equal(productAnswer(g, undefined), null);
  const many = changed((g) => (g.blockers[0].products = ["Example Mail"]));
  assert.equal(productAnswer(many, ["Example Mail"]), "Product: Example Mail");
  assert.equal(productAnswer(many, ["A", "B"]), "Products: A and B");
  assert.equal(productAnswer(many, []), "Not specific to one Example product");
  assert.match(productAnswer(many)!, /couldn’t confirm which Example product/);
});

test("a card does not pass off one route's wait as the answer for all", () => {
  assert.doesNotMatch(approvalWaitSummary(changed(() => {})).route!, /Unknown/);
  assert.match(approvalWaitSummary(changed((g) => addRoute(g))).route!, /Unknown for 1 other way to launch\.$/);
});

test("the short wait on a card keeps the meaning of the full one", () => {
  const short = (slug: string) => shortWait(guides.find((g) => g.slug === slug)!);
  assert.equal(short("slack"), "Up to 10 business days, then up to 10 weeks");
  assert.equal(short("shopify"), "Not published, plan for about 30 days for App Store apps");
  assert.equal(short("zoho"), "Unknown if approval is needed. CRM extensions: 24 hours to 3 weeks");
  // On a card, the wait names its route when another one needs no approval.
  assert.equal(
    shortWait(guides[0], true),
    "Up to 10 business days, then up to 10 weeks, for a Marketplace listing",
  );
  // Two published times. The longer one must not be hidden.
  assert.equal(short("swiggy"), "Typically a couple of weeks, 4 weeks or more for platform operators and enterprises");
  const card = shortWait(guides.find((g) => g.slug === "swiggy")!, true);
  assert.equal(card, "Typically a couple of weeks, 4 weeks or more for enterprises");
  // A time for one route says so when another route is still unknown.
  assert.doesNotMatch(shortWait(changed(() => {})), /way to launch/);
  assert.match(shortWait(changed((g) => addRoute(g))), /, for one way to launch$/);
  // Not knowing whether approval is needed comes first, as in the main blocker rule.
  const unknown = changed((g) => {
    addRoute(g);
    g.verification = [g.verification.at(-1)!];
  });
  assert.equal(shortWait(unknown), "Unknown if approval is needed");
  const both = changed((g) => {
    addRoute(g);
    g.verification.unshift(g.verification.pop()!);
  });
  assert.match(shortWait(both, true), /^Unknown if approval is needed\. .+, for one way to launch$/);
  both.verification[1].wait = { status: "not_published", evidence: both.verification[1].wait.evidence };
  assert.equal(shortWait(both, true), "Unknown if approval is needed", "no time to add");
});

test("no wording that readers see calls a way to launch a route", () => {
  for (const g of guides) {
    const shown = [statusSummary(g), approvalNeed(g), shortWait(g), shortWait(g, true), approvalWaitSummary(g).route, MAIN_BLOCKER_RULE, ...openItems(g).flatMap((i) => [i.statement, i.reason])];
    assert.doesNotMatch(shown.join(" "), /\broutes?\b/, g.slug);
    assert.doesNotMatch(JSON.stringify([g.steps, g.verification, g.blockers]), /this route/, g.slug);
  }
});

test("guides in the repo keep their status and their own list of unknowns", () => {
  for (const g of guides) {
    assert.equal(guideStatus(g).label, ["zoho", "swiggy"].includes(g.slug) ? "partial" : "ready", g.slug);
    assert.equal(providerQuestion(g) !== null, g.slug === "zoho", g.slug);
    if (["zoho", "swiggy"].includes(g.slug)) continue;
    assert.deepEqual(statements(g), g.checkRecord.unverified.map((u) => u.statement), g.slug);
  }
});

const list = (rows: string[], total = rows.length) =>
  `# Toolkits\n\nComposio supports ${total} toolkits for building AI agents.\n\n| Toolkit | Slug | Tools | Triggers | Auth | Managed App |\n|---|---|---|---|---|---|\n${rows.join("\n")}\n`;
const row = (name: string, slug: string, managed: string) =>
  `| [${name}](/toolkits/${slug}.md) | \`${slug.toUpperCase()}\` | 5 | 0 | OAUTH2 | ${managed} |`;
const page = list([
  row("Acme", "acme", "Yes"),
  row("Acme Mail", "acme_mail", "No"),
  row("Acmeville", "acmeville", "Yes"),
  row("Big Calendar", "bigcalendar", "—"),
]);
const look = (name: string, site: string, text: string | Error = page) =>
  lookUpComposio(name, site, async () => {
    if (text instanceof Error) throw text;
    return text;
  });

test("Composio: finds the entry and its product family, not lookalikes", async () => {
  const rows = readList(page);
  assert.deepEqual(
    matchEntries(rows, "ACME").map((e) => [e.name, e.match, e.managed]),
    [["Acme", "exact", "yes"], ["Acme Mail", "family", "no"]],
  );
  assert.equal(matchEntries(rows, "BigCalendar")[0].managed, "not_oauth");
  // The site's name helps when the app's own name has no entry.
  const found = await look("Acme CRM", "acme.com");
  assert.equal(found.status === "found" && found.searched, "acme");
  assert.equal((await look("Nobody", "nobody.com")).status, "none");
});

test("Composio: anything unexpected is a failed check, never a missing entry", async () => {
  const quiet = console.error;
  console.error = () => {};
  try {
    for (const bad of [
      new Error("offline"),
      "",
      "<html>Sign in</html>",
      page.replace("Managed App", "Managed"),
      list([row("Acme", "acme", "Yes")], 2),
      page.replace("| Yes |", "| Maybe |"),
    ]) {
      assert.equal((await look("Nobody", "nobody.com", bad)).status, "failed");
    }
  } finally {
    console.error = quiet;
  }
});

test("Composio: the overview answer follows the listing", async () => {
  const answer = async (name: string, site: string, text?: Error) => {
    const listing = await look(name, site, text ?? page);
    return ownAppAnswer(changed((g) => (g.composioListing = listing)));
  };
  assert.match(await answer("Acme", "acme.com"), /^Not if you use Composio's managed app/);
  assert.match(await answer("Acme Mail", "x.com"), /lists no managed OAuth app/);
  assert.match(await answer("Nobody", "nobody.com"), /found no Composio entry/);
  assert.match(ownAppAnswer(changed(() => {})), /couldn’t check/);
});
