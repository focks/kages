import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { legacyHostRedirect, authCodeRedirect, homeRedirect, callbackNext, DASHBOARD } from "./host-routing.ts";

test("app.getkages.com redirects to the apex keeping path and query", () => {
  assert.equal(legacyHostRedirect("app.getkages.com", new URL("https://app.getkages.com/k/abc?print=1&x=y")), "https://getkages.com/k/abc?print=1&x=y");
  assert.equal(legacyHostRedirect("app.getkages.com", new URL("https://app.getkages.com/")), "https://getkages.com/");
  assert.equal(legacyHostRedirect("app.getkages.com", new URL("http://localhost:3000/api/mcp")), "https://getkages.com/api/mcp");
  for (const host of ["getkages.com", "www.getkages.com", "localhost:3000", "kages-git-x.vercel.app", "evilapp.getkages.com.example"])
    assert.equal(legacyHostRedirect(host, new URL(`https://${host}/a`)), null, host);
});

test("the dashboard lives at /kages and the root route is the landing page, signed in or out", () => {
  assert.equal(DASHBOARD, "/kages");
  // Route files decide what / renders: no session check can turn it into the dashboard again.
  assert.equal(existsSync(new URL("../app/(app)/page.tsx", import.meta.url)), false, "(app)/page.tsx would claim /");
  assert.equal(existsSync(new URL("../app/(app)/kages/page.tsx", import.meta.url)), true);
  assert.equal(existsSync(new URL("../app/(landing)/page.tsx", import.meta.url)), true);
  assert.equal(homeRedirect(new URL("https://getkages.com/")), null);
});

test("an OAuth code that Supabase dropped on a non-callback path is sent to the callback", () => {
  const at = (u: string, signedIn = false) => authCodeRedirect(new URL(u), signedIn);
  assert.equal(at("https://getkages.com/?code=x"), "https://getkages.com/auth/callback?code=x");
  assert.equal(at("https://getkages.com/?code=x&next=%2Fsettings"), "https://getkages.com/auth/callback?code=x&next=%2Fsettings");
  assert.equal(at("http://localhost:3000/gallery?code=x"), "http://localhost:3000/auth/callback?code=x");
  // An unsafe next is not carried; the callback would refuse it anyway.
  assert.equal(at("https://getkages.com/?code=x&next=%2F%2Fevil.test"), "https://getkages.com/auth/callback?code=x");
  assert.equal(at("https://getkages.com/?code=x", true), null, "a signed-in visitor has no code to exchange");
  assert.equal(at("https://getkages.com/auth/callback?code=x"), null, "the callback itself is left alone");
  assert.equal(at("https://getkages.com/api/x?code=x"), null, "API query params are not OAuth codes");
  assert.equal(at("https://getkages.com/"), null);
});

test("old ?id= deep links on / move to the dashboard", () => {
  assert.equal(homeRedirect(new URL("https://getkages.com/?id=a")), "https://getkages.com/kages?id=a");
  assert.equal(homeRedirect(new URL("https://getkages.com/?id=a&v=2")), "https://getkages.com/kages?id=a&v=2");
  assert.equal(homeRedirect(new URL("https://getkages.com/gallery?id=a")), null);
});

test("the OAuth callback sends a sign-in without next to the dashboard", () => {
  assert.equal(callbackNext(new URLSearchParams("code=x")), "/kages");
  assert.equal(callbackNext(new URLSearchParams("code=x&next=%2Fsettings")), "/settings");
  assert.equal(callbackNext(new URLSearchParams("code=x"), "/onboarding"), "/onboarding");
  assert.equal(callbackNext(new URLSearchParams("code=x&next=%2Fsettings"), "/onboarding"), "/settings");
  assert.equal(callbackNext(new URLSearchParams("code=x&next=%2F%2Fevil.test"), "/onboarding"), "/onboarding");
  assert.equal(callbackNext(new URLSearchParams("code=x"), "//evil.test"), "/kages");
});
