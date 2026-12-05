// The landing is only shown signed out, so its app links must reach sign-in on this origin. An env-configured
// host (NEXT_PUBLIC_APP_URL=https://app.getkages.com) 308s back to the apex root, which is this landing again:
// a loop nobody can leave. page.tsx is JSX, which node --test cannot load, so the check reads its source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

test("landing app links go to same-origin /login, never an env-configured host", () => {
  assert.doesNotMatch(source, /NEXT_PUBLIC_APP_URL/);
  assert.match(source, /const APP_URL = "\/login";/);
  assert.equal(source.match(/href=\{APP_URL\}/g)?.length, 3, "nav, hero and footer open-app links use APP_URL");
});
