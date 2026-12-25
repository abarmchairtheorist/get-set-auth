import assert from "node:assert/strict";
import { test } from "node:test";
import { approvalWaitSummary } from "./format.ts";
import { findDeveloperSite } from "./developer-site.ts";
import { findGuide, guides } from "./guides.ts";
import { identify } from "./identify.ts";
import { researchMode } from "./mode.ts";
import { pretendStage, pretendSuggest } from "./pretend.ts";
import { RUN_STEPS } from "./steps.ts";
import { describe, isPublicAddress, openSite, shortName, siteOf, type OpenedSite } from "./site.ts";

// No test here opens a real website.
const open = async (site: string): Promise<OpenedSite> => {
  if (site.includes("missing")) return { status: "not_found" };
  if (site === "refuses.com") return { status: "unreadable", site };
  if (site === "old-slack.com") return { status: "open", site: "slack.com", name: "Slack", description: null };
  if (site === "spotify.com") return { status: "open", site: "open.spotify.com", name: "Spotify", description: null };
  if (site === "old.com") return { status: "open", site: "new.com", name: "New", description: "Moved." };
  return { status: "open", site, name: `Name of ${site}`, description: "What it does." };
};
const none = async () => null;
const find = (query: string) => identify(query, { guides, suggest: pretendSuggest, open, developer: none });
const sites = async (query: string) => {
  const result = await find(query);
  assert.ok(result.kind === "sites", `${query}: ${result.kind}`);
  return result.sites;
};

test("a clear name gives one site to confirm", async () => {
  const [site, ...others] = await sites(" spotify ");
  // The site opens open.spotify.com, but the run must cover all of spotify.com.
  assert.deepEqual([site.name, site.site, site.from, others.length], ["Spotify", "spotify.com", null, 0]);
});

test("a name two companies share gives both", async () => {
  assert.deepEqual((await sites("Mercury")).map((s) => s.site), ["mercury.com", "mercuryinsurance.com"]);
});

test("a website gives that site, wherever on it the address points", async () => {
  for (const q of ["example-app.com", "https://www.example-app.com/docs?x=1", "HTTP://EXAMPLE-APP.COM"]) {
    assert.equal((await sites(q))[0].site, "example-app.com", q);
  }
});

test("a wrong suggestion can be replaced by typing the right website", async () => {
  assert.deepEqual((await sites("Ramp")).map((s) => s.site), ["ramp.com"]);
  assert.deepEqual((await sites("rampnetwork.com")).map((s) => s.site), ["rampnetwork.com"]);
});

test("an unknown app is never guessed", async () => {
  assert.equal((await find("Qwxzy")).kind, "unknown_name");
  assert.equal((await find("missing.com")).kind, "site_not_found");
});

test("an empty search asks for nothing else", async () => {
  for (const q of ["", "   "]) assert.equal((await find(q)).kind, "empty");
});

test("an app with a guide opens the guide, also through an old address", async () => {
  for (const q of ["Slack", "api.slack.com", "old-slack.com"]) assert.equal((await find(q)).kind, "guides", q);
});

test("says when an address leads elsewhere or cannot be read", async () => {
  const [moved] = await sites("old.com");
  assert.deepEqual([moved.site, moved.from], ["new.com", "old.com"]);
  const [refused] = await sites("refuses.com");
  assert.deepEqual([refused.readable, refused.description], [false, null]);
});

test("does not open private, shared or disguised addresses", async () => {
  for (const q of [
    "127.0.0.1", "https://2130706433.", "0x7f.1", "169.254.169.254", "https://[::1]/a.b", "router.local",
    "db.internal", "example.com:8080", "https://user:pw@example.com", "gov.in", "co.uk", "github.io",
  ]) assert.equal(siteOf(q), null, q);
  assert.equal(siteOf("digilocker.gov.in"), "digilocker.gov.in");
  assert.equal((await find("127.0.0.1")).kind, "bad_address");
});

test("tells public network addresses from private ones", () => {
  for (const a of ["10.0.0.1", "127.0.0.1", "169.254.169.254", "172.20.0.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fc00::1", "::ffff:127.0.0.1", "64:ff9b::7f00:1", "2002:7f00:1::", "nonsense"]) {
    assert.equal(isPublicAddress(a), false, a);
  }
  for (const a of ["1.1.1.1", "172.32.0.1", "2606:4700::1111"]) assert.equal(isPublicAddress(a), true, a);
});

test("checks every redirect and stops at a private one", async () => {
  const visited: string[] = [];
  const hop = (location: string) => async (url: string) => {
    visited.push(url);
    return url.includes("start.com") ? { status: 302, location, html: "" } : { status: 200, html: "<title>End</title>" };
  };
  assert.deepEqual(await openSite("start.com", hop("http://www.end.com/x")), {
    status: "open", site: "end.com", name: "End", description: null,
  });
  assert.equal(visited[1], "https://www.end.com/x");
  visited.length = 0;
  assert.equal((await openSite("start.com", hop("http://169.254.169.254/"))).status, "unreadable");
  assert.equal(visited.length, 1);
  assert.equal((await openSite("start.com", hop("https://start.com/"))).status, "unreadable");
});

test("reads a site's own name and description as plain text", () => {
  const html = `<title>Long &amp; short</title><meta content='It&#x27;s "good"' name="description">`;
  assert.deepEqual(describe(html), { name: "Long & short", description: `It's "good"` });
  assert.deepEqual(describe("<p>nothing"), { name: null, description: null });
  assert.equal(describe(`<title>${"a".repeat(500)}</title>`).name?.length, 60);
});

test("shortens a page title to the app's name", () => {
  assert.equal(shortName("Ramp Network | Buy & Sell Crypto", "rampnetwork.com"), "Ramp Network");
  assert.equal(shortName("Online brokerage - Zerodha", "zerodha.com"), "Zerodha");
  assert.equal(shortName("Drop-in audio", "example.com"), "Drop-in audio");
});

test("research is off unless pretend mode is asked for", () => {
  const before = process.env.RESEARCH_MODE;
  delete process.env.RESEARCH_MODE;
  assert.equal(researchMode(), "off");
  process.env.RESEARCH_MODE = "live";
  assert.equal(researchMode(), "off");
  process.env.RESEARCH_MODE = "pretend";
  assert.equal(researchMode(), "pretend");
  process.env.RAILWAY_ENVIRONMENT_NAME = "production";
  assert.equal(researchMode(), "off", "must stay off on the public site");
  delete process.env.RAILWAY_ENVIRONMENT_NAME;
  if (before === undefined) delete process.env.RESEARCH_MODE;
  else process.env.RESEARCH_MODE = before;
});

test("a pretend run moves through its stages and ends", () => {
  const start = new Date("2026-12-24T10:00:00Z");
  const at = (seconds: number) => pretendStage(start, new Date(start.getTime() + seconds * 1000));
  assert.deepEqual([at(-5), at(0), at(4), at(3600)], [0, 0, 1, RUN_STEPS.length]);
});

test("cards give the provider's wait, or say it is unknown", () => {
  assert.equal(approvalWaitSummary(findGuide("slack")!).wait, "Up to 10 business days, then up to 10 weeks");
  assert.equal(approvalWaitSummary(findGuide("slack")!).advice, null);
  assert.equal(approvalWaitSummary(findGuide("shopify")!).advice, "Plan for about 30 days for App Store apps");
  assert.match(approvalWaitSummary(findGuide("shopify")!).wait, /^Not published\. Community estimate: about/);
});

// ---------------------------------------------------------------- developer sites

/** A made-up web: each site's answer, and which ones publish sign-in details. */
const web = (sites: Record<string, OpenedSite>, signIn: string[] = []) => {
  const asked: string[] = [];
  const openIt = async (site: string) => sites[site] ?? { status: "not_found" as const };
  const developer: typeof findDeveloperSite = (main, hint) =>
    findDeveloperSite(main, hint, {
      open: openIt,
      signIn: async (site) => (asked.push(site), signIn.includes(site)),
    });
  return { open: openIt, developer, asked };
};
const page = (site: string, name: string, description: string | null = null): OpenedSite => ({
  status: "open", site, name, description,
});
const refused = (site: string, code: number): OpenedSite => ({ status: "unreadable", site, code });
const choose = async (tools: ReturnType<typeof web>, developerSite: string | null = null, query = "Acme") => {
  const result = await identify(query, {
    guides: [], suggest: async () => [{ name: "Acme", site: "acme.com", developerSite }], ...tools,
  });
  assert.ok(result.kind === "sites", result.kind);
  return result.sites.map((s) => [s.site, s.developerSite, s.name, s.readable]);
};

test("a name offers the main site once and says which developer site it includes", async () => {
  const tools = web({ "acme.com": page("acme.com", "Acme"), "developers.acme.com": page("developers.acme.com", "Acme Developers") });
  assert.deepEqual(await choose(tools), [
    ["acme.com", "developers.acme.com", "Acme", true],
  ]);
});

test("one company's sites are offered once, and different companies stay apart", async () => {
  const offered = async (...names: string[]) => {
    const result = await identify("Acme", { guides: [], suggest: async () => names.map((site) => ({ name: "Acme", site })), open, developer: none });
    assert.ok(result.kind === "sites");
    return result.sites.map((s) => s.site);
  };
  assert.deepEqual(await offered("developers.acme.com", "acme.com"), ["acme.com"]);
  assert.deepEqual(await offered("acme.com", "acmeinsurance.com", "notacme.com"), ["acme.com", "acmeinsurance.com", "notacme.com"]);
  assert.deepEqual(await offered("mail.acme.com", "docs.acme.com"), ["mail.acme.com", "docs.acme.com"], "no main site among them");
});

test("a refusing main site is offered when its developer site can be read, and is not asked again", async () => {
  const tools = web({ "acme.com": refused("acme.com", 202), "mcp.acme.com": refused("mcp.acme.com", 401) }, ["mcp.acme.com"]);
  assert.deepEqual(await choose(tools), [
    ["acme.com", "mcp.acme.com", "Acme", true],
  ]);
  assert.deepEqual(tools.asked, ["mcp.acme.com"]);
});

test("a developer address that refuses us is left alone", async () => {
  for (const code of [202, 403, 429, 503]) {
    const tools = web({ "acme.com": refused("acme.com", 403), "api.acme.com": refused("api.acme.com", code) }, ["api.acme.com"]);
    assert.deepEqual(await choose(tools), [["acme.com", null, "Acme", false]], String(code));
    assert.deepEqual(tools.asked, []);
  }
});

test("only a site for developers on the company's own domain is offered", async () => {
  const main = page("acme.com", "Acme");
  // Not about developers, leads back to the main site, leads to another company.
  for (const other of [page("docs.acme.com", "Acme handbook"), main, page("docs.elsewhere.com", "Developer docs")]) {
    assert.equal((await choose(web({ "acme.com": main, "docs.acme.com": other })))[0][1], null);
  }
  // Its name is enough, unless it only repeats the home page.
  const named = (name: string) => web({ "acme.com": main, "developer.acme.com": page("developer.acme.com", name) });
  assert.equal((await choose(named("Home")))[0][1], "developer.acme.com");
  assert.equal((await choose(named("Acme")))[0][1], null);
  // Sign-in details alone are not enough when the main site can be read.
  const bare = web({ "acme.com": main, "mcp.acme.com": refused("mcp.acme.com", 404) }, ["mcp.acme.com"]);
  assert.equal((await choose(bare))[0][1], null);
  // A suggestion passes the same checks, and cannot name another domain.
  const build = web({ "acme.com": main, "build.acme.com": page("build.acme.com", "Acme API"), "evil.com": page("evil.com", "Acme API") });
  assert.equal((await choose(build, "build.acme.com"))[0][1], "build.acme.com");
  assert.equal((await choose(build, "evil.com"))[0][1], null);
  assert.equal((await choose(build, "notacme.com"))[0][1], null);
});

test("typing the main address finds the developer site too, and a typed subdomain is kept", async () => {
  const tools = web({ "acme.com": refused("acme.com", 403), "docs.acme.com": page("docs.acme.com", "Acme API documentation") });
  assert.deepEqual((await choose(tools, null, "acme.com")).map((s) => s.slice(0, 2)), [["acme.com", "docs.acme.com"]]);
  assert.deepEqual((await choose(tools, null, "docs.acme.com")).map((s) => s.slice(0, 2)), [["docs.acme.com", null]]);
});
