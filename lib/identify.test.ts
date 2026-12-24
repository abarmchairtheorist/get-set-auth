import assert from "node:assert/strict";
import { test } from "node:test";
import { approvalWaitSummary } from "./format.ts";
import { findGuide, guides } from "./guides.ts";
import { identify } from "./identify.ts";
import { researchMode } from "./mode.ts";
import { pretendStage, pretendSuggest, STAGES } from "./pretend.ts";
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
const find = (query: string) => identify(query, { guides, suggest: pretendSuggest, open });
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
  assert.deepEqual([at(-5), at(0), at(4), at(3600)], [0, 0, 1, STAGES.length]);
});

test("cards give the provider's wait, or say it is unknown", () => {
  assert.equal(approvalWaitSummary(findGuide("slack")!).wait, "Up to 10 business days, then up to 10 weeks");
  assert.equal(approvalWaitSummary(findGuide("slack")!).advice, null);
  assert.equal(approvalWaitSummary(findGuide("shopify")!).advice, "Plan for about 30 days");
  assert.match(approvalWaitSummary(findGuide("shopify")!).wait, /^Unknown\. Community estimate: about/);
});
