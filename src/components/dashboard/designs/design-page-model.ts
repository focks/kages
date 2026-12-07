// The pure half of the browsable design-system page (/designs/[id]): the Kages it renders with the design (the
// brand book and a fixed set of component specimens) and the rows behind its tabs. Everything that reaches a
// style attribute comes out of an engine parser (parseColor, cssLength, fontStack), never straight from a token
// file, so a hostile token cannot style the app chrome.
import type { CSSProperties } from "react";
import type { KageDoc } from "../../../engine/types.ts";
import type { DesignBase, DesignDef, DesignSnapshot } from "../../../engine/design.ts";
import { asSystem } from "../../../engine/design-system/interop.ts";
import { cssLength, fontStack, resolveColors, themeModes } from "../../../engine/design-system/tokens.ts";
import { ratio, over, rgbHex, type RGB } from "../../../engine/design-system/color.ts";
import type { DesignSection } from "../../../engine/design-system/system.ts";

/** The brand book as a Kage: the README then each section, in markdown blocks (sanitized by the renderer). */
export function brandBookDoc(base: DesignBase, readme: string, sections: DesignSection[] = []): KageDoc {
  const parts = [{ id: "readme", text: readme }, ...sections.map((s, i) => ({ id: `section${i}`, text: s.markdown }))];
  return {
    kages: "1", id: "design-brand-book", title: "Brand book", system: `${base}@1`, root: "page",
    blocks: {
      page: { type: "page", props: { width: "full", gap: 6 }, slots: { children: parts.map((p) => p.id) } },
      ...Object.fromEntries(parts.map((p) => [p.id, { type: "markdown", props: { text: p.text } }])),
    },
  } as KageDoc;
}

/** One of each block the brief names (heading and prose, stat, table, alert, actions, chart, card/region), so a
 *  design is judged on real components in light and dark rather than on swatches. */
export function componentsDoc(base: DesignBase): KageDoc {
  return {
    kages: "1", id: "design-components", title: "Components", system: `${base}@1`, root: "page",
    state: { note: "" },
    blocks: {
      page: { type: "page", props: { width: "full", gap: 4 }, slots: { children: ["intro", "stats", "split", "alert", "actions"] } },
      intro: { type: "section", props: { title: "Quarterly review", eyebrow: "Heading and prose", description: "A section heading with its description, then body text." }, slots: { children: ["prose"] } },
      prose: { type: "text", props: { text: "Body copy sits on the page ground in the ink role. Muted text, links and code use their own roles, so every colour here comes from the design." } },
      stats: { type: "grid", props: { columns: 3, minSize: "small", gap: 3 }, slots: { children: ["s1", "s2", "s3"] } },
      s1: { type: "stat", props: { label: "Revenue", value: 48200, format: "currency", delta: 0.12, caption: "vs last quarter" } },
      s2: { type: "stat", props: { label: "Active users", value: 1840, format: "number", delta: -0.04, caption: "30 days" } },
      s3: { type: "stat", props: { label: "Plan", value: "Pro", format: "text", caption: "renews monthly" } },
      split: { type: "grid", props: { columns: 2, minSize: "medium", gap: 3 }, slots: { children: ["card", "chart"] } },
      card: { type: "card", props: { title: "Teams", subtitle: "A card region holding a table" }, slots: { children: ["table"] } },
      table: { type: "table", props: { columns: [{ key: "team", label: "Team" }, { key: "owner", label: "Owner" }, { key: "score", label: "Score", align: "right" }], rows: [{ team: "Platform", owner: "Ada", score: 92 }, { team: "Growth", owner: "Lin", score: 78 }, { team: "Support", owner: "Sam", score: 64 }] } },
      chart: { type: "bar-chart", props: { label: "Score by team", items: [{ label: "Platform", value: 92 }, { label: "Growth", value: 78 }, { label: "Support", value: 64 }] } },
      alert: { type: "alert", props: { tone: "danger", title: "Heads up", text: "Status colours carry alerts; the words say what happened." } },
      actions: { type: "stack", props: { direction: "row", gap: 3, wrap: true, align: "center" }, slots: { children: ["primary", "secondary", "tag"] } },
      primary: { type: "button", props: { label: "Save changes", variant: "primary" }, on: { click: [{ do: "set", path: "note", value: "saved" }] } },
      secondary: { type: "button", props: { label: "Cancel", variant: "secondary" }, on: { click: [{ do: "set", path: "note", value: "" }] } },
      tag: { type: "badge", props: { label: "Beta", tone: "accent" } },
    },
  } as KageDoc;
}

export interface Cover { name: string; blocks: Array<{ label: string; color: string }> }
const COVER_ROLES = ["paper", "surface", "ink", "accent", "accent-soft", "wire", "success", "danger"] as const;
/** Flat colour blocks and the name: the role colours as they render in light, then the brand's own `brand-*`
 *  tokens (its logo colours, by the Artifacts convention). Tokens only: no gradient, no invented colour. */
export function coverOf(def: DesignDef, snap: DesignSnapshot): Cover {
  const { tokens } = asSystem(def);
  const light = resolveColors(tokens)[themeModes(tokens).light] ?? {};
  const brand = tokens.color.tokens.filter((t) => /^brand[-_.]/i.test(t.name) && light[t.name]).slice(0, 4)
    .map((t) => ({ label: t.name, color: rgbHex(over(light[t.name], [255, 255, 255])) }));
  const roles = COVER_ROLES.map((r) => ({ label: def.roles?.[r] ?? r, color: snap.light[r] }));
  const seen = new Set<string>();
  return { name: def.name, blocks: [...brand, ...roles].filter((b) => (seen.has(b.color) ? false : (seen.add(b.color), true))).slice(0, 12) };
}

export interface ColourTheme { theme: string; name: string; paper: string; tokens: Array<{ name: string; css: string; hex: string; usage?: string; onPaper: number }> }
/** Each theme's colours with their usage notes and contrast against the page ground of that theme. */
export function colourRows(def: DesignDef): ColourTheme[] {
  const { tokens, roles } = asSystem(def);
  const colors = resolveColors(tokens), modes = themeModes(tokens);
  return tokens.color.themes.map((th) => {
    const set = colors[th.id] ?? {};
    const ground: RGB = th.id === modes.dark && modes.dark !== modes.light ? [0, 0, 0] : [255, 255, 255];
    const paperC = roles.paper ? set[roles.paper] : undefined;
    const paper: RGB = paperC ? over(paperC, ground) : ground;
    return {
      theme: th.id, name: th.name, paper: rgbHex(paper),
      tokens: tokens.color.tokens.filter((t) => set[t.name]).map((t) => {
        const seen = over(set[t.name], paper);
        return { name: t.name, css: set[t.name].css, hex: rgbHex(seen), ...(t.usage ? { usage: t.usage } : {}), onPaper: ratio(seen, paper) };
      }),
    };
  });
}

export interface TypeRow { name: string; group: string; family: string; sample: string; usage?: string; metrics: string; style: CSSProperties }
export function typeRows(def: DesignDef): TypeRow[] {
  const { tokens } = asSystem(def);
  return tokens.type.groups.flatMap((g) => g.styles.map((s) => {
    const lh = typeof s.lineHeight === "number" ? String(s.lineHeight) : cssLength(s.lineHeight) ?? undefined;
    return {
      name: s.name, group: g.name, family: g.family, sample: s.sample ?? "The quick brown fox jumps over the lazy dog", ...(s.usage ? { usage: s.usage } : {}),
      metrics: `${s.fontSize} / ${s.lineHeight} · ${s.fontWeight}${s.letterSpacing ? ` · ${s.letterSpacing}` : ""}`,
      style: { fontFamily: fontStack(tokens.type.families[g.family]) ?? undefined, fontSize: cssLength(s.fontSize) ?? undefined, lineHeight: lh, fontWeight: s.fontWeight, ...(s.letterSpacing ? { letterSpacing: cssLength(s.letterSpacing) ?? undefined } : {}) },
    };
  }));
}

/** A length as pixels (rem/em at 16px), for drawing a scale; null when it is not a plain length. */
export function pxOf(v: string): number | null {
  const len = cssLength(v);
  const m = len && /^(-?[\d.]+)(px|rem|em)?$/.exec(len);
  return m ? Number(m[1]) * (m[2] === "rem" || m[2] === "em" ? 16 : 1) : null;
}
export function scaleRows(def: DesignDef) {
  const { tokens } = asSystem(def);
  const rows = (list: Array<{ name: string; value: unknown; usage?: string }>) => list.filter((t) => typeof t.value === "string").map((t) => ({ name: t.name, value: t.value as string, px: pxOf(t.value as string), ...(t.usage ? { usage: t.usage } : {}) }));
  return { spacing: rows(tokens.spacing.tokens), radius: rows(tokens.radius.tokens), shadow: (tokens.shadow?.tokens ?? []).map((t) => ({ name: t.name, usage: t.usage })) };
}
