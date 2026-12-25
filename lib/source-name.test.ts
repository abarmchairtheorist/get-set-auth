import assert from "node:assert/strict";
import { test } from "node:test";
import { sourceName } from "./source-name.ts";

test("a source shows its title, or words made from its address", () => {
  const named = (url: string, title = url) => sourceName({ url, title });
  assert.equal(named("https://a.com/x", "Page title"), "Page title");
  assert.equal(named("https://developers.a.com/docs/oauth/working-with-oauth"), "Working with OAuth");
  assert.equal(named("https://a.com/developers/oauth-2-0-authentication"), "OAuth 2.0 authentication");
  assert.equal(named("https://a.com/docs/api_reference.md?x=1#top"), "API reference");
  for (const url of ["https://a.com/", "https://a.com/questions/12345", "https://a.com/%"]) assert.equal(named(url), "a.com", url);
});
