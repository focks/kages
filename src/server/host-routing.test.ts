import { test } from "node:test";
import assert from "node:assert/strict";
import { legacyHostRedirect, showsLanding } from "./host-routing.ts";

test("app.getkages.com redirects to the apex keeping path and query", () => {
  assert.equal(legacyHostRedirect("app.getkages.com", new URL("https://app.getkages.com/k/abc?print=1&x=y")), "https://getkages.com/k/abc?print=1&x=y");
  assert.equal(legacyHostRedirect("app.getkages.com", new URL("https://app.getkages.com/")), "https://getkages.com/");
  assert.equal(legacyHostRedirect("app.getkages.com", new URL("http://localhost:3000/api/mcp")), "https://getkages.com/api/mcp");
  for (const host of ["getkages.com", "www.getkages.com", "localhost:3000", "kages-git-x.vercel.app", "evilapp.getkages.com.example"])
    assert.equal(legacyHostRedirect(host, new URL(`https://${host}/a`)), null, host);
});

test("the apex root shows the landing page only to signed-out visitors", () => {
  assert.equal(showsLanding("getkages.com", "/", false), true);
  assert.equal(showsLanding("www.getkages.com", "/", false), true);
  assert.equal(showsLanding("getkages.com", "/", true), false);
  assert.equal(showsLanding("getkages.com", "/artifacts", false), false);
  assert.equal(showsLanding("localhost:3000", "/", false), false);
});
