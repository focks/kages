// / is the landing page for everyone. Its app links go to sign-in on this origin when signed out and to the
// dashboard (/kages) when signed in. Never an env-configured host: app.* 308s back to the apex. page.tsx is
// JSX, which node --test cannot load, so the check reads its source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

test("landing app links go to same-origin /login signed out and /kages signed in", () => {
  assert.doesNotMatch(source, /NEXT_PUBLIC_APP_URL/);
  assert.match(source, /"\/login"/);
  assert.match(source, /"\/kages"/);
  assert.equal(source.match(/href=\{app\.href\}/g)?.length, 3, "nav, hero and footer open-app links use the one app link");
});
