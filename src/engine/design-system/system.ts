// What turns a design into a design system: a brand book (README + sections), the brand's own tokens, and a
// ROLES map from Kages' slots (the 16 colour roles, three radii, the spacing steps, five type roles) to the
// brand's token names. The map is what lets a brand keep its own names: `ink` is not renamed, it is pointed
// at `color-fg-primary`. Everything here is pure; design.ts folds it into validation, snapshots and CSS.
import { COLOR_ROLES } from "../design-roles.ts";
import { compileTokensCss, resolveColors, themeModes, typeDecls, stackNames, type Tokens, type TokenIssue, type TypeStyle } from "./tokens.ts";
import { over, rgbHex, type Color, type RGB } from "./color.ts";

export const SPACE_SLOTS = ["space-1", "space-2", "space-3", "space-4", "space-6", "space-8"] as const;
export const RADIUS_SLOTS = ["radius-sm", "radius-md", "radius-lg"] as const;
export const TYPE_SLOTS = ["type-title", "type-heading", "type-body", "type-small", "type-code"] as const;
export const ROLE_SLOTS: readonly string[] = [...COLOR_ROLES, ...RADIUS_SLOTS, ...SPACE_SLOTS, ...TYPE_SLOTS];
export type Roles = Record<string, string>;

export interface DesignSection { name: string; markdown: string }
/** The part of a design only readers need (agents, the browsable page, export). Never loaded to render. */
export interface DesignBook { readme?: string; sections?: DesignSection[]; tokens?: Tokens }
/** What a Kage version pins about the system: token values without usage notes, and the roles. */
export interface SnapshotSystem { tokens: Tokens; roles: Roles }

export const MAX_README = 64 * 1024;
export const MAX_SECTIONS = 8;
const SECTION_NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;
const bytes = (s: string) => new TextEncoder().encode(s).length;

/** README and sections: oversize text is an error, never silently cut, so a brand book is whole or refused. */
export function checkBook(readme: unknown, sections: unknown, errors: string[]): Pick<DesignBook, "readme" | "sections"> {
  const out: Pick<DesignBook, "readme" | "sections"> = {};
  if (readme !== undefined) {
    if (typeof readme !== "string" || bytes(readme) > MAX_README) errors.push(`readme is markdown of at most ${MAX_README / 1024} KB`);
    else if (readme.trim()) out.readme = readme;
  }
  if (sections !== undefined) {
    if (!Array.isArray(sections) || sections.length > MAX_SECTIONS) { errors.push(`sections is a list of at most ${MAX_SECTIONS} {name, markdown}`); return out; }
    const seen = new Set<string>();
    const list: DesignSection[] = [];
    sections.forEach((s, i) => {
      const o = s as Record<string, unknown>;
      if (!o || typeof o.name !== "string" || !SECTION_NAME.test(o.name) || seen.has(o.name)) { errors.push(`sections[${i}].name is a unique lowercase slug (letters, digits, hyphens)`); return; }
      if (typeof o.markdown !== "string" || bytes(o.markdown) > MAX_README) { errors.push(`sections[${i}].markdown is text of at most ${MAX_README / 1024} KB`); return; }
      seen.add(o.name);
      list.push({ name: o.name, markdown: o.markdown });
    });
    if (list.length) out.sections = list;
  }
  return out;
}

// --- roles ---------------------------------------------------------------------------------------------------

const familyOf = (slot: string) => (COLOR_ROLES as readonly string[]).includes(slot) ? "color" : slot.startsWith("radius-") ? "radius" : slot.startsWith("space-") ? "spacing" : "type";
const namesIn = (t: Tokens, family: string): string[] =>
  family === "color" ? t.color.tokens.map((x) => x.name) : family === "type" ? t.type.groups.flatMap((g) => g.styles.map((s) => s.name)) : (t[family] as { tokens: { name: string }[] }).tokens.map((x) => x.name);

/** Keep the roles that name a token of the right family; report the rest. A role is a pointer, so a wrong one is
 *  dropped (the slot keeps the base system's value) rather than guessed. */
export function checkRoles(input: unknown, t: Tokens): { roles: Roles; issues: TokenIssue[] } {
  const roles: Roles = {}, issues: TokenIssue[] = [];
  if (input === undefined) return { roles, issues };
  if (!input || typeof input !== "object" || Array.isArray(input)) return { roles, issues: [{ path: "roles", reason: "bad-roles", detail: "roles is an object of slot: token name", dropped: true }] };
  const all = new Map<string, string>();
  for (const f of ["color", "type", "spacing", "radius"]) for (const n of namesIn(t, f)) all.set(n, f);
  for (const [slot, name] of Object.entries(input)) {
    const path = `roles.${slot}`;
    if (!ROLE_SLOTS.includes(slot)) { issues.push({ path, reason: "unknown-role", detail: `'${slot.slice(0, 40)}' is not a Kages slot (${ROLE_SLOTS.join(", ")})`, dropped: true }); continue; }
    const fam = typeof name === "string" ? all.get(name) : undefined;
    if (!fam) { issues.push({ path, reason: "unknown-token", detail: `'${String(name).slice(0, 64)}' is not a token in this system`, dropped: true }); continue; }
    if (fam !== familyOf(slot)) { issues.push({ path, reason: "wrong-family", detail: `${slot} takes a ${familyOf(slot)} token; '${name}' is ${fam}`, dropped: true }); continue; }
    roles[slot] = name as string;
  }
  return { roles, issues };
}

// Candidate names per slot, most specific first, matched exactly after dropping a `color-`/`colour-` prefix.
// Each list encodes a common naming convention (shadcn, Tailwind themes, Radix, DTCG exports, Artifacts systems).
const COLOR_CANDIDATES: Record<string, string[]> = {
  paper: ["paper", "canvas", "bg-canvas", "background", "bg", "bg-default", "bg-primary", "bg-secondary", "bg-base"],
  surface: ["surface", "surface-primary", "surface-default", "card", "bg-surface", "bg-card", "bg-elevated", "surface-1"],
  sunken: ["sunken", "surface-sunken", "bg-sunken", "bg-tertiary", "bg-muted", "muted", "surface-secondary", "bg-subtle", "surface-2"],
  line: ["line", "border", "border-primary", "border-default", "border-subtle", "divider", "separator"],
  "line-control": ["line-control", "border-control", "border-input", "input", "border-secondary", "border-strong"],
  ink: ["ink", "fg", "fg-primary", "fg-default", "text", "text-primary", "text-default", "foreground"],
  "ink-muted": ["ink-muted", "fg-secondary", "fg-muted", "text-secondary", "text-muted", "muted-foreground", "foreground-muted"],
  accent: ["accent", "primary", "interactive-primary", "action-primary", "brand", "brand-primary", "accent-primary"],
  "accent-ink": ["accent-ink", "on-accent", "fg-on-accent", "fg-on-primary", "on-primary", "primary-foreground", "text-on-primary"],
  "accent-soft": ["accent-soft", "accent-subtle", "accent-bg", "interactive-primary-subtle", "primary-subtle", "primary-soft", "primary-bg"],
  wire: ["wire", "fg-accent", "link", "text-link", "info", "feedback-info", "accent-secondary"],
  "wire-soft": ["wire-soft", "info-bg", "feedback-info-bg", "info-soft", "info-subtle", "accent-secondary-soft"],
  success: ["success", "feedback-success", "fg-success", "text-success", "positive"],
  danger: ["danger", "error", "feedback-error", "fg-error", "text-error", "destructive", "negative"],
  "danger-soft": ["danger-soft", "danger-bg", "error-bg", "feedback-error-bg", "error-soft", "error-subtle", "destructive-soft"],
  focus: ["focus", "border-focus", "focus-ring", "ring", "outline-focus"],
};
const TYPE_CANDIDATES: Record<string, string[]> = {
  "type-title": ["title-page", "page-title", "title", "h1", "heading-1", "headline", "title-lg"],
  "type-heading": ["title-section", "section-title", "heading", "h2", "heading-2", "title-md", "subtitle"],
  "type-body": ["body", "body-md", "body-base", "text", "paragraph", "body-default"],
  "type-small": ["caption", "small", "body-sm", "meta", "footnote", "text-sm"],
  "type-code": ["code", "mono", "code-md", "code-sm"],
};
const strip = (n: string) => n.toLowerCase().replace(/^colou?r-/, "");

/** Best-effort roles for an imported system, by name only: every guess names a real token of the right family,
 *  nothing is invented, and an unmatched slot stays with the base system. The importer reports the result so a
 *  person can correct it. */
export function guessRoles(t: Tokens): Roles {
  const roles: Roles = {};
  const pick = (names: string[], candidates: string[], accept: (n: string) => boolean = () => true) => {
    const by = new Map(names.map((n) => [strip(n), n]));
    for (const c of candidates) { const n = by.get(c); if (n && accept(n)) return n; }
    return undefined;
  };
  const colors = t.color.tokens.map((x) => x.name);
  const light = resolveColors(t)[themeModes(t).light] ?? {};
  for (const role of COLOR_ROLES) {
    if (role === "paper") continue;
    const n = pick(colors, COLOR_CANDIDATES[role]);
    if (n) roles[role] = n;
  }
  // The page ground must differ from the card surface, or cards vanish into it: skip a candidate equal to it.
  const surfaceCss = roles.surface ? light[roles.surface]?.css : undefined;
  const paper = pick(colors, COLOR_CANDIDATES.paper, (n) => light[n]?.css !== surfaceCss) ?? pick(colors, COLOR_CANDIDATES.paper);
  if (paper) roles.paper = paper;
  for (const slot of RADIUS_SLOTS) {
    const size = slot.slice(7);
    const n = pick(t.radius.tokens.map((x) => x.name), [slot, size, `rounded-${size}`, `r-${size}`, `radius-${{ sm: "small", md: "medium", lg: "large" }[size]}`]);
    if (n) roles[slot] = n;
  }
  for (const slot of SPACE_SLOTS) {
    const step = slot.slice(6);
    const n = pick(t.spacing.tokens.map((x) => x.name), [slot, `spacing-${step}`, `s-${step}`, step]);
    if (n) roles[slot] = n;
  }
  const styles = t.type.groups.flatMap((g) => g.styles.map((s) => s.name));
  for (const slot of TYPE_SLOTS) { const n = pick(styles, TYPE_CANDIDATES[slot]); if (n) roles[slot] = n; }
  return Object.fromEntries(ROLE_SLOTS.filter((s) => roles[s]).map((s) => [s, roles[s]]));
}

/** The colour roles' values per Kages mode, as hex for the palette (contrast is computed on exactly what renders).
 *  A translucent token is composited over the page ground it would sit on. */
export function roleColors(sys: SnapshotSystem): { light: Record<string, string>; dark: Record<string, string> } {
  const colors = resolveColors(sys.tokens), modes = themeModes(sys.tokens);
  const build = (theme: string, ground: RGB) => {
    const set = colors[theme] ?? {}, out: Record<string, string> = {};
    const paper = sys.roles.paper ? set[sys.roles.paper] : undefined;
    const page: RGB = paper ? over(paper, ground) : ground;
    for (const role of COLOR_ROLES) {
      const c: Color | undefined = sys.roles[role] ? set[sys.roles[role]] : undefined;
      if (c) out[role] = rgbHex(over(c, role === "paper" ? ground : page));
    }
    return out;
  };
  return { light: build(modes.light, [255, 255, 255]), dark: build(modes.dark, [0, 0, 0]) };
}

// --- splitting a definition for storage -------------------------------------------------------------------------

/** Tokens as a snapshot needs them: values, families and type metrics, without usage notes or samples. `meta`
 *  (provenance, at most 8 KB) stays so a design list can say where a system came from without its book. */
export function liteTokens(t: Tokens): Tokens {
  const strip = <T extends { usage?: string; sample?: string }>(x: T) => { const { usage: _u, sample: _s, ...rest } = x; return rest as T; };
  const out: Tokens = { ...t, color: { themes: t.color.themes, tokens: t.color.tokens.map(strip) }, type: { ...t.type, groups: t.type.groups.map((g) => ({ ...g, styles: g.styles.map(strip) as TypeStyle[] })) } };
  for (const k of Object.keys(out)) {
    const fam = out[k] as { tokens?: unknown[] };
    if (k !== "color" && fam && typeof fam === "object" && Array.isArray(fam.tokens)) out[k] = { tokens: (fam.tokens as { usage?: string }[]).map(strip) };
  }
  return out;
}

type WithBook = DesignBook & { tokens?: Tokens };
/** The record a workspace keeps per design: everything a Kage version needs to pin it, nothing only readers use. */
export function liteDef<T extends WithBook>(def: T): T {
  const { readme: _r, sections: _s, ...rest } = def;
  return (def.tokens ? { ...rest, tokens: liteTokens(def.tokens) } : rest) as T;
}
/** The brand book half of a definition: what liteDef leaves out, plus the full tokens. */
export function bookOf(def: WithBook): DesignBook {
  return { ...(def.readme ? { readme: def.readme } : {}), ...(def.sections ? { sections: def.sections } : {}), ...(def.tokens ? { tokens: def.tokens } : {}) };
}

// --- CSS -------------------------------------------------------------------------------------------------------

const SCOPE = ".kg-kage.kg-design", DARK = ".dark .kg-kage.kg-design";
const GENERIC = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "ui-rounded", "-apple-system", "blinkmacsystemfont", "emoji", "math", "fangsong"]);
/** The first name in a stack that is a real family, not a generic or system keyword. */
export const leadFamily = (stack: string) => stackNames(stack).find((n) => !GENERIC.has(n.toLowerCase()));

/** Where a type role's style lives, and its family key. */
function styleFor(t: Tokens, name: string | undefined): { family: string; style: TypeStyle } | undefined {
  if (!name) return undefined;
  for (const g of t.type.groups) for (const s of g.styles) if (s.name === name) return { family: g.family, style: s };
  return undefined;
}

/** The brand tokens compiled under the Kage's scope (prefixed `--ds-`), then the roles feeding Kages' own slots.
 *  `explicit` says which slots the old fields already set, so a hand-picked font or radius is not overridden. */
export function systemCss(sys: SnapshotSystem, explicit: { body?: boolean; display?: boolean; mono?: boolean; radius?: boolean }): string {
  const t = sys.tokens, r = sys.roles;
  const v = (name: string) => `var(--ds-${name.replace(/\./g, "\\.")})`;
  const slots: string[] = [];
  for (const s of SPACE_SLOTS) if (r[s]) slots.push(`--kg-${s}:${v(r[s])};`);
  if (!explicit.radius) for (const s of RADIUS_SLOTS) if (r[s]) slots.push(`--kg-r-${s.slice(7)}:${v(r[s])};`);
  const font = (slot: string, kg: string, alias: string, skip?: boolean) => {
    const st = styleFor(t, r[slot]);
    if (st && !skip) slots.push(`--kg-font-${kg}:var(--ds-font-${st.family});--font-${alias}:var(--ds-font-${st.family});`);
  };
  font("type-body", "body", "sans", explicit.body);
  font("type-title", "display", "display", explicit.display);
  font("type-code", "mono", "mono", explicit.mono);
  const out = [compileTokensCss(t, { scope: SCOPE, dark: DARK, prefix: "ds-" })];
  if (slots.length) out.push(`${SCOPE}{${slots.join("")}}`);
  const body = styleFor(t, r["type-body"]);
  if (body) out.push(`${SCOPE},${SCOPE} .kg-canvas{--kg-body-size:${body.style.fontSize};${typeDecls(body.family, body.style, "ds-").replace(/^font-family:[^;]*;/, "")}}`);
  const rule = (slot: string, selectors: string[]) => {
    const st = styleFor(t, r[slot]);
    if (st) out.push(`${selectors.map((s) => `${SCOPE} ${s}`).join(",")}{${typeDecls(st.family, st.style, "ds-")}}`);
  };
  rule("type-title", [".kg-canvas__header h1", "h1"]);
  rule("type-heading", ["h2", "h3"]);
  rule("type-small", ["small", "figcaption"]);
  rule("type-code", ["code", "pre"]);
  return out.join("\n");
}
