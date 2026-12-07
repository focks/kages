// A design system's tokens, in the tokens.json grammar Claude Artifacts uses for its Design System type:
// every family is a LIST of {name, value, usage}, colours carry a value per theme, type is families + groups
// of named styles. Keeping that exact shape is what makes import and export lossless.
//
// The file is untrusted input. validateTokens never throws and never half-accepts a token: each one is either
// kept whole or dropped with a reason and a path, so an importer can list exactly what did not make it
// ("unplaceable values are listed, never invented"). Values are STORED as the author wrote them (export is
// then exact) but only ever COMPILED from their parsed, re-serialised form, so no author text reaches CSS.
import { parseColor, type Color } from "./color.ts";

export const TOKEN_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
export const LIMITS = { themes: 8, colors: 600, groups: 12, styles: 80, perFamily: 60, otherFamilies: 8, families: 12, fonts: 40, usage: 600, sample: 200, meta: 8192 } as const;

export type Themed = string | Record<string, string>;
export interface Theme { id: string; name: string }
export interface Token { name: string; value: Themed; usage?: string }
export interface TypeStyle { name: string; fontSize: string; lineHeight: string | number; fontWeight: number; letterSpacing?: string; sample?: string; usage?: string }
export interface TypeGroup { name: string; family: string; styles: TypeStyle[] }
export interface FontFile { family: string; file: string; weight?: number | string; style?: string }
export interface Family { tokens: Token[] }
export interface Tokens {
  name: string;
  version: number | string;
  color: { themes: Theme[]; tokens: Token[] };
  type: { fonts: FontFile[]; families: Record<string, string>; groups: TypeGroup[] };
  spacing: Family;
  radius: Family;
  shadow?: Family;
  meta?: Record<string, unknown>;
  /** Any further family (size, zIndex, motion…): plain values, compiled to custom properties only. */
  [family: string]: unknown;
}
/** `dropped: false` is advice (a missing usage note, an unknown theme key removed from a kept token). */
export interface TokenIssue { path: string; reason: string; detail: string; dropped: boolean }
export type TokensResult = { ok: true; tokens: Tokens; issues: TokenIssue[] } | { ok: false; error: string };

const CORE_KEYS = new Set(["name", "version", "color", "type", "spacing", "radius", "shadow", "meta"]);
const isObj = (v: unknown): v is Record<string, unknown> => v != null && typeof v === "object" && !Array.isArray(v);
const ALIAS = /^\{([A-Za-z0-9][A-Za-z0-9_.-]{0,63})\}$/;
// Lengths a token may hold. A bare number is allowed for unitless values (z-index, line-height, opacity).
const LENGTH = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|%)?$/;
const OTHER_VALUE = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|%|ms|s|vh|vw|ch|fr|deg)?$/;

/** A length re-serialised from its number and unit ("4px", "0.5rem", "0"); null when it is anything else. */
export function cssLength(v: unknown, re: RegExp = LENGTH): string | null {
  const s = typeof v === "number" && Number.isFinite(v) ? String(v) : typeof v === "string" ? v.trim() : "";
  const m = re.exec(s);
  return m ? String(Number(m[1])) + (m[2] ?? "") : null;
}

/** A font stack re-serialised name by name: quoted where it has a space, refused if any name holds anything
 *  but letters, digits, spaces, dots, hyphens and underscores. */
export function fontStack(v: unknown): string | null {
  if (typeof v !== "string" || !v.trim() || v.length > 300) return null;
  const out: string[] = [];
  for (const raw of v.split(",")) {
    const p = raw.trim();
    const q = /^(["'])(.*)\1$/.exec(p);
    const name = q ? q[2].trim() : p;
    if (!name || !/^[A-Za-z0-9 _.-]+$/.test(name) || (!q && /\s{2,}/.test(name))) return null;
    out.push(/\s/.test(name) ? `"${name}"` : name);
  }
  return out.join(", ");
}
/** The family names of a stack, unquoted, in order. */
export const stackNames = (stack: string) => stack.split(",").map((s) => s.trim().replace(/^"(.*)"$/, "$1"));

/** A box-shadow list re-serialised from parsed parts: [inset] 2-4 lengths and one colour per shadow. */
export function cssShadow(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 400) return null;
  const shadows: string[] = [];
  let depth = 0, cur = "";
  const parts: string[] = [];
  for (const ch of v) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (depth < 0) return null;
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  if (v.trim().toLowerCase() === "none") return "none";
  for (const part of parts) {
    const words = part.trim().match(/[a-z]+\([^()]*\)|[^\s]+/gi) ?? [];
    let inset = false, color: Color | null = null;
    const lengths: string[] = [];
    for (const w of words) {
      if (w.toLowerCase() === "inset" && !inset) { inset = true; continue; }
      const len = cssLength(w);
      if (len !== null && !color) { lengths.push(len); continue; }
      const c = parseColor(w);
      if (c && !color) { color = c; continue; }
      return null;
    }
    if (lengths.length < 2 || lengths.length > 4) return null;
    shadows.push([inset ? "inset" : "", ...lengths, color?.css ?? ""].filter(Boolean).join(" "));
  }
  return shadows.length ? shadows.join(", ") : null;
}

// --- validation ------------------------------------------------------------------------------------------------

type Ctx = { issues: TokenIssue[]; seen: Set<string> };
const issue = (c: Ctx, path: string, reason: string, detail: string, dropped = true) => { c.issues.push({ path, reason, detail, dropped }); };
const usageOf = (c: Ctx, t: Record<string, unknown>, path: string): string | undefined => {
  if (typeof t.usage === "string" && t.usage.trim()) return t.usage.trim().slice(0, LIMITS.usage);
  issue(c, path, "missing-usage", "every token needs a usage note naming where it goes", false);
  return undefined;
};
/** Name checks shared by every family: the grammar, then uniqueness across ALL families (a type style named like
 *  a colour would compile two custom properties with one name). */
function claimName(c: Ctx, t: Record<string, unknown>, path: string): string | null {
  const name = t.name;
  if (typeof name !== "string" || !TOKEN_NAME.test(name)) { issue(c, path, "bad-name", `'${String(name).slice(0, 40)}' is not 1-64 letters, digits, '.', '_' or '-' starting with a letter or digit`); return null; }
  if (c.seen.has(name)) { issue(c, path, "duplicate-name", `'${name}' is already used by another token`); return null; }
  return name;
}
function cap<T>(c: Ctx, list: T[], max: number, path: string, what: string): T[] {
  if (list.length > max) issue(c, path, "too-many", `${list.length} ${what}; the first ${max} are kept`);
  return list.slice(0, max);
}

function validateColors(c: Ctx, input: unknown): Tokens["color"] {
  const color = isObj(input) ? input : {};
  const rawThemes = Array.isArray(color.themes) ? color.themes : [];
  const themes: Theme[] = [];
  rawThemes.forEach((t, i) => {
    if (!isObj(t) || typeof t.id !== "string" || !TOKEN_NAME.test(t.id) || themes.some((x) => x.id === t.id)) { issue(c, `color.themes[${i}]`, "bad-theme", "a theme is {id, name} with a unique id"); return; }
    themes.push({ id: t.id, name: typeof t.name === "string" && t.name.trim() ? t.name.trim().slice(0, 40) : t.id });
  });
  const kept = cap(c, themes, LIMITS.themes, "color.themes", "themes");
  if (!kept.length) kept.push({ id: "light", name: "Light" });
  const ids = new Set(kept.map((t) => t.id));

  type Pending = { i: number; token: Token; values: Record<string, string> };
  const pending: Pending[] = [];
  const rows = cap(c, Array.isArray(color.tokens) ? color.tokens : [], LIMITS.colors, "color.tokens", "colours");
  rows.forEach((t, i) => {
    const path = `color.tokens[${i}]`;
    if (!isObj(t)) { issue(c, path, "bad-token", "a token is {name, value, usage}"); return; }
    const name = claimName(c, t, path);
    if (!name) return;
    const values: Record<string, string> = {};
    let stored: Themed;
    if (typeof t.value === "string") { values[kept[0].id] = t.value.trim(); stored = t.value.trim(); }
    else if (isObj(t.value)) {
      const obj: Record<string, string> = {};
      for (const [k, v] of Object.entries(t.value)) {
        if (!ids.has(k)) { issue(c, `${path}.value.${k}`, "unknown-theme", `no theme '${k}'; that value is ignored`, false); continue; }
        if (typeof v !== "string") { issue(c, path, "bad-color", `the ${k} value is not text`); return; }
        obj[k] = v.trim(); values[k] = v.trim();
      }
      if (!Object.keys(obj).length) { issue(c, path, "bad-color", "no value for any theme"); return; }
      stored = obj;
    } else { issue(c, path, "bad-color", "value is a colour or {theme: colour}"); return; }
    for (const v of Object.values(values)) {
      if (!ALIAS.test(v) && !parseColor(v)) { issue(c, path, "bad-color", `'${v.slice(0, 40)}' is not hex, rgb(), hsl() or oklch() with plain numbers (no var(), color-mix() or named colours)`); return; }
    }
    c.seen.add(name);
    const usage = usageOf(c, t, path);
    pending.push({ i, token: { name, value: stored, ...(usage ? { usage } : {}) }, values });
  });

  // Aliases: a kept token may point at another kept token. A chain into nothing or into itself drops every
  // token on it, repeated until stable (dropping one may orphan another).
  let live = new Map(pending.map((p) => [p.token.name, p]));
  for (let changed = true; changed;) {
    changed = false;
    for (const p of [...live.values()]) {
      for (const v of Object.values(p.values)) {
        const reason = aliasProblem(v, live);
        if (reason) { issue(c, `color.tokens[${p.i}]`, reason, `'${v}' ${reason === "alias-cycle" ? "refers back to itself" : "names no kept colour"}`); live.delete(p.token.name); c.seen.delete(p.token.name); changed = true; break; }
      }
    }
  }
  live = new Map([...live].sort((a, b) => a[1].i - b[1].i));
  return { themes: kept, tokens: [...live.values()].map((p) => p.token) };
}
function aliasProblem(v: string, live: Map<string, { values: Record<string, string> }>): string | null {
  const seen = new Set<string>();
  let cur = v;
  for (let m = ALIAS.exec(cur); m; m = ALIAS.exec(cur)) {
    if (seen.has(m[1])) return "alias-cycle";
    seen.add(m[1]);
    const target = live.get(m[1]);
    if (!target) return "unknown-alias";
    cur = Object.values(target.values)[0];
  }
  return null;
}

function validateType(c: Ctx, input: unknown): Tokens["type"] {
  const type = isObj(input) ? input : {};
  const families: Record<string, string> = {};
  for (const [k, v] of Object.entries(isObj(type.families) ? type.families : {}).slice(0, LIMITS.families)) {
    const stack = fontStack(v);
    if (!TOKEN_NAME.test(k) || !stack) { issue(c, `type.families.${k.slice(0, 40)}`, "bad-font-stack", "a family is a comma-separated list of font names"); continue; }
    families[k] = stack;
  }
  const fonts: FontFile[] = [];
  (Array.isArray(type.fonts) ? type.fonts : []).slice(0, LIMITS.fonts).forEach((f, i) => {
    if (!isObj(f) || typeof f.family !== "string" || !f.family.trim() || f.family.length > 80 || typeof f.file !== "string" || !/^[A-Za-z0-9_./-]{1,200}$/.test(f.file) || f.file.includes("..")) { issue(c, `type.fonts[${i}]`, "bad-font", "a font is {family, file, weight, style} with a relative file path"); return; }
    fonts.push({ family: f.family.trim(), file: f.file, ...(typeof f.weight === "number" || typeof f.weight === "string" ? { weight: f.weight } : {}), ...(typeof f.style === "string" ? { style: f.style.slice(0, 20) } : {}) });
  });
  const groups: TypeGroup[] = [];
  let styleCount = 0;
  cap(c, Array.isArray(type.groups) ? type.groups : [], LIMITS.groups, "type.groups", "type groups").forEach((g, gi) => {
    const path = `type.groups[${gi}]`;
    if (!isObj(g) || typeof g.name !== "string" || !g.name.trim()) { issue(c, path, "bad-type-group", "a group is {name, family, styles}"); return; }
    if (typeof g.family !== "string" || !Object.hasOwn(families, g.family)) { issue(c, path, "unknown-family", `family '${String(g.family).slice(0, 40)}' is not in type.families`); return; }
    const styles: TypeStyle[] = [];
    (Array.isArray(g.styles) ? g.styles : []).forEach((s, si) => {
      const sp = `${path}.styles[${si}]`;
      if (styleCount >= LIMITS.styles) { issue(c, sp, "too-many", `at most ${LIMITS.styles} type styles`); return; }
      if (!isObj(s)) { issue(c, sp, "bad-type-style", "a style is {name, fontSize, lineHeight, fontWeight}"); return; }
      const style = typeStyle(s);
      if (!style) { issue(c, sp, "bad-type-style", "fontSize and letterSpacing are lengths, lineHeight a number or length, fontWeight 1-1000"); return; }
      const name = claimName(c, s, sp);
      if (!name) return;
      c.seen.add(name);
      const usage = usageOf(c, s, sp);
      styles.push({ ...style, name, ...(typeof s.sample === "string" && s.sample ? { sample: s.sample.slice(0, LIMITS.sample) } : {}), ...(usage ? { usage } : {}) });
      styleCount++;
    });
    groups.push({ name: g.name.trim().slice(0, 60), family: g.family, styles });
  });
  return { fonts, families, groups };
}
function typeStyle(s: Record<string, unknown>): Omit<TypeStyle, "name"> | null {
  const weight = typeof s.fontWeight === "string" ? Number(s.fontWeight) : s.fontWeight;
  if (!cssLength(s.fontSize) || !(typeof s.lineHeight === "number" ? Number.isFinite(s.lineHeight) && s.lineHeight > 0 : cssLength(s.lineHeight))) return null;
  if (typeof weight !== "number" || !Number.isInteger(weight) || weight < 1 || weight > 1000) return null;
  if (s.letterSpacing !== undefined && !cssLength(s.letterSpacing)) return null;
  return { fontSize: String(s.fontSize).trim(), lineHeight: typeof s.lineHeight === "number" ? s.lineHeight : String(s.lineHeight).trim(), fontWeight: weight, ...(s.letterSpacing !== undefined ? { letterSpacing: String(s.letterSpacing).trim() } : {}) };
}

/** A plain family (spacing, radius, shadow, size…). Only shadows may differ per theme. */
function validateFamily(c: Ctx, key: string, input: unknown, check: (v: unknown) => string | null, themed: Set<string> | null): Family {
  const rows = isObj(input) && Array.isArray(input.tokens) ? input.tokens : [];
  const tokens: Token[] = [];
  cap(c, rows, LIMITS.perFamily, `${key}.tokens`, `${key} tokens`).forEach((t, i) => {
    const path = `${key}.tokens[${i}]`;
    if (!isObj(t)) { issue(c, path, "bad-token", "a token is {name, value, usage}"); return; }
    const name = claimName(c, t, path);
    if (!name) return;
    let value: Themed;
    if (themed && isObj(t.value)) {
      const obj: Record<string, string> = {};
      for (const [k, v] of Object.entries(t.value)) {
        if (!themed.has(k)) { issue(c, `${path}.value.${k}`, "unknown-theme", `no theme '${k}'; that value is ignored`, false); continue; }
        if (typeof v !== "string" || !check(v)) { issue(c, path, "bad-value", `the ${k} value '${String(v).slice(0, 40)}' does not parse`); return; }
        obj[k] = v.trim();
      }
      if (!Object.keys(obj).length) { issue(c, path, "bad-value", "no value for any theme"); return; }
      value = obj;
    } else {
      const raw = typeof t.value === "number" ? String(t.value) : t.value;
      if (typeof raw !== "string" || !check(raw)) { issue(c, path, "bad-value", `'${String(t.value).slice(0, 40)}' does not parse as a ${key} value`); return; }
      value = raw.trim();
    }
    c.seen.add(name);
    const usage = usageOf(c, t, path);
    tokens.push({ name, value, ...(usage ? { usage } : {}) });
  });
  return { tokens };
}

/** Check a tokens.json document. `ok: false` only when it is not this format at all (not an object, or a
 *  DTCG/W3C map that needs converting first); every smaller problem is an issue on an otherwise kept file. */
export function validateTokens(input: unknown): TokensResult {
  if (!isObj(input)) return { ok: false, error: "tokens.json is an object with color, type, spacing and radius" };
  if (looksLikeDtcg(input)) return { ok: false, error: "this looks like a DTCG/W3C token map ($value/$type); convert it with fromDtcg (import does that for you)" };
  if (input.color !== undefined && !(isObj(input.color) && (input.color.tokens === undefined || Array.isArray(input.color.tokens)))) return { ok: false, error: "color is {themes: [{id, name}], tokens: [{name, value, usage}]}" };
  const c: Ctx = { issues: [], seen: new Set() };
  const color = validateColors(c, input.color);
  const type = validateType(c, input.type);
  const themeIds = new Set(color.themes.map((t) => t.id));
  const tokens: Tokens = {
    name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 80) : "Untitled",
    version: typeof input.version === "number" || (typeof input.version === "string" && input.version.length <= 20) ? input.version : 1,
    color, type,
    spacing: validateFamily(c, "spacing", input.spacing, (v) => cssLength(v), null),
    radius: validateFamily(c, "radius", input.radius, (v) => cssLength(v), null),
  };
  if (input.shadow !== undefined) tokens.shadow = validateFamily(c, "shadow", input.shadow, cssShadow, themeIds);
  const others = Object.keys(input).filter((k) => !CORE_KEYS.has(k));
  others.forEach((k, i) => {
    if (!TOKEN_NAME.test(k) || !isObj(input[k]) || !Array.isArray((input[k] as Record<string, unknown>).tokens)) { issue(c, k.slice(0, 40), "unknown-key", "a further family is {tokens: [{name, value, usage}]}"); return; }
    if (i >= LIMITS.otherFamilies) { issue(c, k, "too-many", `at most ${LIMITS.otherFamilies} further families`); return; }
    tokens[k] = validateFamily(c, k, input[k], (v) => cssLength(v, OTHER_VALUE), null);
  });
  if (input.meta !== undefined) {
    if (isObj(input.meta) && JSON.stringify(input.meta).length <= LIMITS.meta) tokens.meta = JSON.parse(JSON.stringify(input.meta));
    else issue(c, "meta", "bad-meta", `meta is an object of at most ${LIMITS.meta} bytes of JSON`);
  }
  return { ok: true, tokens, issues: c.issues };
}

export function looksLikeDtcg(v: unknown): boolean {
  const walk = (x: unknown, depth: number): boolean => isObj(x) && depth < 6 && ("$value" in x || Object.entries(x).some(([k, y]) => !k.startsWith("$") && walk(y, depth + 1)));
  return isObj(v) && Object.entries(v).some(([k, x]) => k !== "meta" && walk(x, 0));
}

/** The further families (size, zIndex…), in document order. */
export const otherFamilies = (t: Tokens): Array<[string, Family]> =>
  Object.keys(t).filter((k) => !CORE_KEYS.has(k)).map((k) => [k, t[k] as Family]);
/** Every token of every family, colour and type styles included. */
export function allTokens(t: Tokens): Array<{ family: string; name: string; usage?: string }> {
  return [
    ...t.color.tokens.map((x) => ({ family: "color", name: x.name, usage: x.usage })),
    ...t.type.groups.flatMap((g) => g.styles.map((s) => ({ family: "type", name: s.name, usage: s.usage }))),
    ...(["spacing", "radius", "shadow"] as const).flatMap((f) => ((t[f] as Family | undefined)?.tokens ?? []).map((x) => ({ family: f, name: x.name, usage: x.usage }))),
    ...otherFamilies(t).flatMap(([f, fam]) => fam.tokens.map((x) => ({ family: f, name: x.name, usage: x.usage }))),
  ];
}

// --- resolution --------------------------------------------------------------------------------------------------

/** Each theme's colours with aliases followed and missing theme values inherited from the first theme. Run on a
 *  validated document only; a token that still does not resolve is left out rather than guessed. */
export function resolveColors(t: Tokens): Record<string, Record<string, Color>> {
  const first = t.color.themes[0].id;
  const byName = new Map(t.color.tokens.map((x) => [x.name, x]));
  const raw = (name: string, theme: string): string | undefined => {
    const v = byName.get(name)?.value;
    return typeof v === "string" ? v : v ? v[theme] ?? v[first] ?? Object.values(v)[0] : undefined;
  };
  const out: Record<string, Record<string, Color>> = {};
  for (const { id } of t.color.themes) {
    const set: Record<string, Color> = {};
    for (const tok of t.color.tokens) {
      let v = raw(tok.name, id);
      for (let hops = 0; v && ALIAS.test(v) && hops < 32; hops++) v = raw(ALIAS.exec(v)![1], id);
      const parsed = v ? parseColor(v) : null;
      if (parsed) set[tok.name] = parsed;
    }
    out[id] = set;
  }
  return out;
}

/** Which theme renders as Kages' light mode and which as dark: ids `light`/`dark` when present, else a theme whose
 *  id or name says dark, else the first theme for both (a single-theme brand looks the same in both modes). */
export function themeModes(t: Tokens): { light: string; dark: string } {
  const th = t.color.themes;
  const light = th.find((x) => x.id === "light")?.id ?? th[0].id;
  const dark = th.find((x) => x.id === "dark")?.id ?? th.find((x) => x.id !== light && /dark/i.test(x.id + " " + x.name))?.id ?? light;
  return { light, dark };
}

// --- CSS ---------------------------------------------------------------------------------------------------------

/** A token name as a CSS identifier: names may hold '.', which must be escaped; a leading digit is escaped for
 *  class selectors (custom properties allow it after the `--`). */
const escName = (name: string) => name.replace(/\./g, "\\.");
const classIdent = (name: string) => (/^[0-9]/.test(name) ? `\\3${name[0]} ${escName(name.slice(1))}` : escName(name));
const themedValue = (v: Themed, theme: string, first: string): string | undefined => (typeof v === "string" ? v : v[theme] ?? v[first]);

export interface CompileOptions {
  /** Selector for the first (light) theme and the shared block. Absent: `:root,[data-theme=…]` (Artifacts' tokens.css). */
  scope?: string;
  /** With `scope`: selector for the dark theme. Further themes are not rendered in a scoped stylesheet. */
  dark?: string;
  /** Prepended to every custom property and class name. Inside a Kage it is `ds-`: the systems' own stylesheet
   *  reads unprefixed `--space-3`, `--paper` and `--font-mono`, and a brand's same-named token must not restyle
   *  them by accident. Only the roles map reaches the system, through `--kg-*`. */
  prefix?: string;
}

/** tokens.json → tokens.css, in the Artifacts layout: a block per theme, a shared `:root` block for spacing,
 *  radius, further families and `--font-<key>`, then a class per type style. Every value comes from a parser. */
export function compileTokensCss(t: Tokens, opts: CompileOptions = {}): string {
  const p = opts.prefix ?? "";
  const ident = (name: string) => p + escName(name);
  const colors = resolveColors(t);
  const first = t.color.themes[0].id;
  const shadows = t.shadow?.tokens ?? [];
  const themeBlock = (id: string) =>
    Object.entries(colors[id] ?? {}).map(([n, c]) => `--${ident(n)}:${c.css};`).join("") +
    shadows.filter((s) => typeof s.value !== "string").map((s) => { const v = cssShadow(themedValue(s.value, id, first)); return v ? `--${ident(s.name)}:${v};` : ""; }).join("");
  const shared = [
    ...(["spacing", "radius"] as const).flatMap((f) => t[f].tokens.map((x) => `--${ident(x.name)}:${cssLength(x.value)};`)),
    ...shadows.filter((s) => typeof s.value === "string").map((s) => `--${ident(s.name)}:${cssShadow(s.value)};`),
    ...otherFamilies(t).flatMap(([, fam]) => fam.tokens.map((x) => { const v = cssLength(x.value, OTHER_VALUE); return v ? `--${ident(x.name)}:${v};` : ""; })),
    ...Object.entries(t.type.families).map(([k, v]) => `--${p}font-${escName(k)}:${fontStack(v)};`),
  ].join("");
  const out: string[] = [];
  if (opts.scope) {
    const modes = themeModes(t);
    out.push(`${opts.scope}{${themeBlock(modes.light)}}`);
    if (opts.dark && modes.dark !== modes.light) out.push(`${opts.dark}{${themeBlock(modes.dark)}}`);
    out.push(`${opts.scope}{${shared}}`);
  } else {
    t.color.themes.forEach((th, i) => out.push(`${i === 0 ? ":root," : ""}[data-theme="${th.id}"]{${themeBlock(th.id)}}`));
    out.push(`:root{${shared}}`);
  }
  const prefix = opts.scope ? `${opts.scope} ` : "";
  for (const g of t.type.groups) for (const s of g.styles) out.push(`${prefix}.${p ? p + escName(s.name) : classIdent(s.name)}{${typeDecls(g.family, s, p)}}`);
  return out.join("\n");
}

/** The declarations of one type style; also used to dress Kages' own headings and body text. */
export function typeDecls(family: string, s: Pick<TypeStyle, "fontSize" | "lineHeight" | "fontWeight" | "letterSpacing">, prefix = ""): string {
  const lh = typeof s.lineHeight === "number" ? String(s.lineHeight) : cssLength(s.lineHeight);
  return `font-family:var(--${prefix}font-${escName(family)});font-size:${cssLength(s.fontSize)};line-height:${lh};font-weight:${s.fontWeight}` +
    (s.letterSpacing !== undefined ? `;letter-spacing:${cssLength(s.letterSpacing)}` : "");
}
