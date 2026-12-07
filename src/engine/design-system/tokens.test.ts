// The tokens.json grammar (Claude Artifacts' design-system format): every drop reason, aliases and theme
// inheritance, and the compiled stylesheet. A token file is untrusted input, so the tests lean on the
// hostile cases: nothing an author types may reach CSS except through a re-serialised value.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateTokens, resolveColors, compileTokensCss, type TokenIssue } from "./tokens.ts";
import { parseColor } from "./color.ts";
import aalo from "./__fixtures__/aalo/tokens.json" with { type: "json" };

const base = (extra: Record<string, unknown> = {}) => ({ name: "T", version: 1, color: { themes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }], tokens: [] }, type: { fonts: [], families: {}, groups: [] }, spacing: { tokens: [] }, radius: { tokens: [] }, ...extra });
const col = (tokens: unknown[], extra: Record<string, unknown> = {}) => base({ color: { themes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }], tokens }, ...extra });
const reasons = (issues: TokenIssue[]) => issues.map((i) => i.reason);
const valid = (input: unknown) => { const r = validateTokens(input); assert.ok(r.ok, r.ok ? "" : r.error); return r; };

test("colour grammar: hex, rgb, hsl and oklch parse and re-serialise; var(), color-mix(), named colours and junk do not", () => {
  assert.equal(parseColor("#ABC")?.css, "#aabbcc");
  assert.equal(parseColor("rgba(27, 34, 51, 0.07)")?.css, "rgb(27 34 51 / 0.07)");
  assert.equal(parseColor("hsl(210 40% 50%)")?.css, "hsl(210 40% 50%)");
  assert.deepEqual(parseColor("oklch(1 0 0)")?.rgb.map(Math.round), [255, 255, 255]);
  assert.deepEqual(parseColor("oklch(0 0 0)")?.rgb.map(Math.round), [0, 0, 0]);
  for (const v of ["var(--x)", "color-mix(in srgb, red, blue)", "red", "rgb(1 2 calc(3))", "#12345", "rgb(1 2 3);}body{x:y", "hsl(10% 2% 3%)", "hsl(1e999 50% 50%)", "oklch(0.5 1e999 30)", "", 7, null])
    assert.equal(parseColor(v), null, String(v));
});

test("each drop reason is reported with its path, and the dropped token is gone", () => {
  const r = valid(col([
    { name: "ok", value: "#112233", usage: "fine" },
    { name: "-bad", value: "#112233", usage: "x" },
    { name: "ok", value: "#445566", usage: "dupe" },
    { name: "v", value: "var(--brand)", usage: "x" },
    { name: "mix", value: "color-mix(in srgb, red, blue)", usage: "x" },
    { name: "named", value: "rebeccapurple", usage: "x" },
    { name: "ghost", value: "{nowhere}", usage: "x" },
    { name: "loop-a", value: "{loop-b}", usage: "x" },
    { name: "loop-b", value: "{loop-a}", usage: "x" },
    { name: "themed", value: { light: "#ffffff", sepia: "#eeddcc" }, usage: "x" },
    { name: "bare", value: "#000000" },
  ], { spacing: { tokens: [{ name: "s1", value: "4px", usage: "x" }, { name: "s2", value: "4 parsecs", usage: "x" }, { name: "ok", value: "8px", usage: "name taken by a colour" }] } }));
  const names = r.tokens.color.tokens.map((t) => t.name);
  assert.deepEqual(names, ["ok", "themed", "bare"]);
  assert.deepEqual(r.tokens.spacing.tokens.map((t) => t.name), ["s1"]);
  const by = (path: string) => r.issues.filter((i) => i.path === path).map((i) => i.reason);
  assert.deepEqual(by("color.tokens[1]"), ["bad-name"]);
  assert.deepEqual(by("color.tokens[2]"), ["duplicate-name"]);
  assert.deepEqual(by("color.tokens[3]"), ["bad-color"]);
  assert.deepEqual(by("color.tokens[4]"), ["bad-color"]);
  assert.deepEqual(by("color.tokens[5]"), ["bad-color"]);
  assert.deepEqual(by("color.tokens[6]"), ["unknown-alias"]);
  assert.ok(by("color.tokens[7]").includes("alias-cycle"));
  assert.deepEqual(by("color.tokens[9].value.sepia"), ["unknown-theme"]);
  assert.deepEqual(by("color.tokens[10]"), ["missing-usage"]);
  assert.deepEqual(by("spacing.tokens[1]"), ["bad-value"]);
  assert.deepEqual(by("spacing.tokens[2]"), ["duplicate-name"]);
  // A missing usage note is advice: the token stays.
  assert.equal(r.issues.find((i) => i.reason === "missing-usage")?.dropped, false);
  assert.ok(r.issues.filter((i) => i.reason !== "missing-usage" && i.reason !== "unknown-theme").every((i) => i.dropped));
});

test("caps: themes, colours, type groups and styles, other families", () => {
  const themes = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, name: `T${i}` }));
  const many = valid(base({ color: { themes, tokens: Array.from({ length: 610 }, (_, i) => ({ name: `c${i}`, value: "#000000", usage: "u" })) } }));
  assert.equal(many.tokens.color.themes.length, 8);
  assert.equal(many.tokens.color.tokens.length, 600);
  assert.ok(reasons(many.issues).includes("too-many"));
  const styles = Array.from({ length: 90 }, (_, i) => ({ name: `s${i}`, fontSize: "12px", lineHeight: "16px", fontWeight: 400, usage: "u" }));
  const groups = Array.from({ length: 14 }, (_, i) => ({ name: `G${i}`, family: "sans", styles: i ? [] : styles }));
  const t = valid(base({ type: { fonts: [], families: { sans: "Inter, sans-serif" }, groups } }));
  assert.equal(t.tokens.type.groups.length, 12);
  assert.equal(t.tokens.type.groups.flatMap((g) => g.styles).length, 80);
  const other = valid(base({ size: { tokens: Array.from({ length: 70 }, (_, i) => ({ name: `z${i}`, value: "1px", usage: "u" })) } }));
  assert.equal((other.tokens.size as { tokens: unknown[] }).tokens.length, 60);
});

test("type: unknown family and malformed styles are dropped; font stacks are re-serialised", () => {
  const r = valid(base({ type: { fonts: [], families: { sans: "Inter, -apple-system, \"Segoe UI\", sans-serif", evil: "x;}body{display:none" }, groups: [
    { name: "Text", family: "sans", styles: [
      { name: "body", fontSize: "14px", lineHeight: "20px", fontWeight: 400, usage: "u" },
      { name: "huge", fontSize: "url(x)", lineHeight: "20px", fontWeight: 400, usage: "u" },
      { name: "heavy", fontSize: "14px", lineHeight: 1.4, fontWeight: 1200, usage: "u" },
    ] },
    { name: "Ghost", family: "nope", styles: [{ name: "g", fontSize: "1rem", lineHeight: 1.5, fontWeight: 400, usage: "u" }] },
  ] } }));
  assert.deepEqual(Object.keys(r.tokens.type.families), ["sans"]);
  assert.deepEqual(r.tokens.type.groups.map((g) => g.name), ["Text"]);
  assert.deepEqual(r.tokens.type.groups[0].styles.map((s) => s.name), ["body"]);
  assert.ok(reasons(r.issues).includes("bad-font-stack"));
  assert.ok(reasons(r.issues).includes("unknown-family"));
  assert.equal(reasons(r.issues).filter((x) => x === "bad-type-style").length, 2);
});

test("aliases resolve per theme and a missing theme value inherits the first theme", () => {
  const r = valid(col([
    { name: "blue", value: { light: "#0000ff", dark: "#8888ff" }, usage: "u" },
    { name: "link", value: "{blue}", usage: "u" },
    { name: "paper", value: { light: "#ffffff" }, usage: "u" },
  ]));
  const c = resolveColors(r.tokens);
  assert.equal(c.light.link.css, "#0000ff");
  assert.equal(c.dark.link.css, "#8888ff");
  assert.equal(c.dark.paper.css, "#ffffff");
});

test("the Aalo tokens validate with no drops and compile to the Artifacts tokens.css layout", () => {
  const r = valid(aalo);
  assert.deepEqual(r.issues.filter((i) => i.dropped), []);
  assert.equal(r.tokens.color.tokens.length, 60);
  const css = compileTokensCss(r.tokens);
  assert.match(css, /^:root,\[data-theme="light"\]\{--brand-ink:#1b2233;/);
  assert.match(css, /\[data-theme="dark"\]\{[^}]*--color-bg-primary:#1c1f27;/);
  assert.match(css, /:root\{[^}]*--space-1:4px;[^}]*--radius-lg:12px;[^}]*--font-display:Lexend, Inter, -apple-system/);
  assert.match(css, /\.display-xl\{font-family:var\(--font-display\);font-size:48px;line-height:52px;font-weight:600;letter-spacing:-0\.02em\}/);
  assert.match(css, /--shadow-sm:0 1px 2px 0 rgb\(27 34 51 \/ 0\.07\)/);
  // Inside a Kage every brand variable is prefixed, so `--space-1` or `--paper` cannot restyle the system itself.
  const scoped = compileTokensCss(r.tokens, { scope: ".kg-kage.kg-design", dark: ".dark .kg-kage.kg-design", prefix: "ds-" });
  assert.match(scoped, /^\.kg-kage\.kg-design\{--ds-brand-ink:#1b2233;/);
  assert.match(scoped, /\.dark \.kg-kage\.kg-design\{[^}]*--ds-color-bg-primary:#1c1f27;/);
  assert.match(scoped, /\.kg-kage\.kg-design \.ds-display-xl\{font-family:var\(--ds-font-display\)/);
  assert.ok(!/[{;]--space-1:/.test(scoped));
});

test("hostile names and values never reach the compiled CSS", () => {
  const evil = ["red;}body{display:none", "</style><script>alert(1)</script>", "url(https://evil.test/x)", "expression(alert(1))"];
  const r = valid(col(evil.map((v, i) => ({ name: `e${i}`, value: v, usage: "u" })).concat([{ name: "a.b", value: "#123456", usage: "u" }]), {
    shadow: { tokens: evil.map((v, i) => ({ name: `sh${i}`, value: `0 1px 2px ${v}`, usage: "u" })) },
  }));
  const css = compileTokensCss(r.tokens);
  for (const v of evil) assert.ok(!css.includes(v), v);
  assert.ok(!/[<>{}]\s*(script|body)/i.test(css));
  assert.match(css, /--a\\\.b:#123456/);
});

test("a DTCG-style map or a non-object is refused with a reason, never half-read", () => {
  assert.equal(validateTokens(null).ok, false);
  assert.equal(validateTokens({ color: { brand: { $value: "#fff" } } }).ok, false);
});
