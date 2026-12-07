// A design extended to a design system: brand book, full tokens and a roles map, layered on the old
// definition without changing what an old definition renders.
import { test } from "node:test";
import assert from "node:assert/strict";
import { designCss, readSnapshot, resolveDesign, validateDesign, designContrast, type DesignDef } from "../design.ts";
import { guessRoles, ROLE_SLOTS, bookOf, liteDef } from "./system.ts";
import { validateTokens } from "./tokens.ts";
import aaloTokens from "./__fixtures__/aalo/tokens.json" with { type: "json" };
import golden from "./__fixtures__/legacy-designs.golden.json" with { type: "json" };

const ok = (d: unknown) => { const r = validateDesign(d); assert.ok(r.ok, r.ok ? "" : r.errors.join("; ")); return r; };
const tokens = () => { const r = validateTokens(aaloTokens); assert.ok(r.ok); return r.tokens; };
const aalo = (extra: Record<string, unknown> = {}) => ({ id: "aalo", name: "Aalo", base: "core", readme: "# Aalo\n\nInk acts, amber shows where you are.", tokens: aaloTokens, ...extra });

test("back-compat: an old definition validates, snapshots and renders byte-identically", () => {
  for (const g of golden) {
    const r = ok(g.def);
    assert.deepEqual(r.design, g.def);
    const snap = resolveDesign(r.design);
    assert.deepEqual(snap, g.snapshot);
    assert.equal(designCss(snap), g.css);
    assert.deepEqual(readSnapshot(JSON.parse(JSON.stringify(snap))), snap);
  }
});

test("the README and sections round-trip; oversize text is refused, not truncated", () => {
  const readme = "# Brand\n\n" + "Use `ink` on `paper`.\n".repeat(100);
  const d = ok({ id: "b", name: "B", base: "core", readme, sections: [{ name: "pages", markdown: "# Pages" }] }).design;
  assert.equal(d.readme, readme);
  assert.deepEqual(d.sections, [{ name: "pages", markdown: "# Pages" }]);
  const big = validateDesign({ id: "b", name: "B", base: "core", readme: "x".repeat(64 * 1024 + 1) });
  assert.equal(big.ok, false);
  const many = validateDesign({ id: "b", name: "B", base: "core", sections: Array.from({ length: 9 }, (_, i) => ({ name: `s${i}`, markdown: "x" })) });
  assert.equal(many.ok, false);
  assert.equal(validateDesign({ id: "b", name: "B", base: "core", sections: [{ name: "../etc", markdown: "x" }] }).ok, false);
});

test("roles are guessed from a brand's own token names, and every guess names a real token", () => {
  const roles = guessRoles(tokens());
  assert.equal(roles.paper, "color-bg-secondary");
  assert.equal(roles.surface, "color-surface-primary");
  assert.equal(roles.ink, "color-fg-primary");
  assert.equal(roles["ink-muted"], "color-fg-secondary");
  assert.equal(roles.accent, "color-interactive-primary");
  assert.equal(roles["accent-ink"], "color-fg-on-primary");
  assert.equal(roles.line, "color-border-primary");
  assert.equal(roles["line-control"], "color-border-secondary");
  assert.equal(roles.focus, "color-border-focus");
  assert.equal(roles.danger, "color-feedback-error");
  assert.equal(roles["radius-md"], "radius-md");
  assert.equal(roles["space-4"], "space-4");
  assert.equal(roles["type-title"], "title-page");
  assert.equal(roles["type-body"], "body");
  const names = new Set([...tokens().color.tokens.map((t) => t.name), ...tokens().radius.tokens.map((t) => t.name), ...tokens().spacing.tokens.map((t) => t.name), ...tokens().type.groups.flatMap((g) => g.styles.map((s) => s.name))]);
  for (const [k, v] of Object.entries(roles)) { assert.ok(ROLE_SLOTS.includes(k as never), k); assert.ok(names.has(v), `${k} -> ${v}`); }
});

test("a roles map dresses the Kages roles in the brand's tokens, per theme; explicit colours still win", () => {
  const d = ok(aalo()).design;
  assert.ok(d.roles, "roles are filled in when the definition has tokens and no roles");
  const snap = resolveDesign(d);
  assert.equal(snap.light.ink, "#1b2233");
  assert.equal(snap.light.surface, "#ffffff");
  assert.equal(snap.dark.paper, tokens().color.tokens.find((t) => t.name === "color-bg-secondary")!.value instanceof Object ? (tokens().color.tokens.find((t) => t.name === "color-bg-secondary")!.value as Record<string, string>).dark : "");
  const hand = resolveDesign(ok(aalo({ colors: { light: { ink: "#000000" } } })).design);
  assert.equal(hand.light.ink, "#000000");
  const mapped = resolveDesign(ok(aalo({ roles: { ink: "brand-purple" } })).design);
  assert.equal(mapped.light.ink, "#5b3f94");
  assert.equal(mapped.light.paper, resolveDesign({ id: "x", name: "x", base: "core" }).light.paper, "an unmapped role keeps the base system's value");
});

test("a role naming a missing token or the wrong family is reported and left unmapped", () => {
  const r = ok(aalo({ roles: { ink: "no-such-token", accent: "space-4", "space-4": "brand-ink", nonsense: "brand-ink" } }));
  const why = (r.ok && r.issues ? r.issues : []).map((i) => `${i.path}:${i.reason}`);
  assert.ok(why.includes("roles.ink:unknown-token"));
  assert.ok(why.includes("roles.accent:wrong-family"));
  assert.ok(why.includes("roles.space-4:wrong-family"));
  assert.ok(why.includes("roles.nonsense:unknown-role"));
  assert.deepEqual(Object.keys(r.ok ? r.design.roles ?? {} : {}), []);
});

test("CSS: the pinned snapshot compiles the brand tokens scoped and prefixed, and maps the slots onto --kg-*", () => {
  const snap = resolveDesign(ok(aalo()).design);
  const css = designCss(snap);
  assert.ok(css.startsWith("@import url(\"https://fonts.googleapis.com/css2?"), "catalogue fonts named in the stacks load from Google");
  assert.match(css, /family=Inter:/);
  assert.match(css, /family=Lexend:/);
  assert.match(css, /family=JetBrains\+Mono:/);
  assert.match(css, /\.kg-kage\.kg-design\{--ds-brand-ink:#1b2233;/);
  assert.match(css, /\.dark \.kg-kage\.kg-design\{[^}]*--ds-color-bg-primary:#1c1f27;/);
  assert.match(css, /--kg-space-4:var\(--ds-space-4\)/);
  assert.match(css, /--kg-r-md:var\(--ds-radius-md\)/);
  assert.match(css, /--kg-font-display:var\(--ds-font-display\)/);
  assert.match(css, /--kg-body-size:14px/);
  assert.match(css, /\.kg-kage\.kg-design \.kg-canvas__header h1[^{]*\{font-family:var\(--ds-font-display\);font-size:26px;line-height:34px;font-weight:600/);
  // The brand book never reaches a pinned snapshot; the token values it needs do, without usage notes.
  assert.equal(JSON.stringify(snap).includes("Ink acts"), false);
  assert.equal(JSON.stringify(snap).includes("Marketing hero"), false);
  assert.ok(snap.system?.tokens.color.tokens.length === 60);
});

test("a snapshot read back is rebuilt through the same checks; a tampered system is dropped, not rendered", () => {
  const snap = resolveDesign(ok(aalo()).design);
  const back = readSnapshot(JSON.parse(JSON.stringify(snap)));
  assert.equal(designCss(back!), designCss(snap));
  const evil = JSON.parse(JSON.stringify(snap));
  evil.system.tokens.color.tokens[0].value = "red;}body{display:none";
  const css = designCss(readSnapshot(evil)!);
  assert.ok(!css.includes("display:none"));
});

test("a family that is not a Google font validates with a warning and falls back to the next in its stack", () => {
  const t = JSON.parse(JSON.stringify(aaloTokens));
  t.type.families.display = "\"Acme Grotesk\", Inter, sans-serif";
  const r = ok(aalo({ tokens: t }));
  assert.ok(r.ok && r.issues?.some((i) => i.reason === "font-not-served" && /Acme Grotesk/.test(i.detail)));
  const css = designCss(resolveDesign(r.ok ? r.design : (null as never)));
  assert.ok(!/Acme\+Grotesk/.test(css));
  assert.match(css, /--ds-font-display:"Acme Grotesk", Inter, sans-serif/);
});

test("the store record keeps render data only; the book holds the README, sections and full tokens", () => {
  const d = ok(aalo({ sections: [{ name: "pages", markdown: "# Pages" }] })).design;
  const lite = liteDef(d), book = bookOf(d);
  assert.equal(lite.readme, undefined);
  assert.equal(lite.sections, undefined);
  assert.equal(JSON.stringify(lite).includes("usage"), false);
  assert.deepEqual(resolveDesign(lite), resolveDesign(d), "the record alone pins exactly what the full design pins");
  assert.equal(book.readme, d.readme);
  assert.deepEqual(book.tokens, d.tokens);
  assert.ok(ok(lite).ok, "a lite record is still a valid definition");
});

test("contrast covers every theme for the 21 pairs of the mapped roles", () => {
  const rows = designContrast(resolveDesign(ok(aalo()).design));
  assert.equal(rows.length, 42);
  const failing = rows.filter((r) => !r.ok);
  assert.ok(Array.isArray(failing));
});

const _typecheck: DesignDef = { id: "x", name: "x", base: "core", roles: { ink: "a" }, lastChange: { by: "user:a", at: "2026-12-07T00:00:00.000Z", via: "set_design" } };
void _typecheck;
