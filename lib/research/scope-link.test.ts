import assert from "node:assert/strict";
import { test } from "node:test";
import { scopeListLink } from "./scope-link.ts";

const find = (text: string, kind: "official" | "community" = "official") =>
  scopeListLink([{ url: "https://docs.acme.com/oauth", kind, text }], "acme.com");

test("finds the provider's own scope list among a page's links", () => {
  assert.equal(find("See [scopes](https://docs.acme.com/auth/scopes.md#types)."), "https://docs.acme.com/auth/scopes");
  assert.equal(find("See the [scope reference](https://docs.acme.com/reference/permissions)."), "https://docs.acme.com/reference/permissions");
  assert.equal(find("See [scopes](https://api.acme.com/scopes.md)."), "https://api.acme.com/scopes.md", "another host may have no other copy");
});

test("does not take another link for a scope list", () => {
  for (const text of [
    "[scopes](#scopes) and no address: https://docs.acme.com/scopes",
    "[scopes](https://elsewhere.com/scopes)",
    "[scopes](https://docs.acme.com/oauth#scopes)",
    "![available scopes](https://docs.acme.com/scopes.png)",
    "[configured](https://docs.acme.com/app-configuration.md#scopes)",
  ]) assert.equal(find(text), null, text);
  assert.equal(find("[scopes](https://docs.acme.com/scopes)", "community"), null);
});
