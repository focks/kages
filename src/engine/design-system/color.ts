// Colour values a design system may hold, in the grammar Claude Artifacts' tokens.json accepts: hex, rgb(),
// hsl() or oklch() with plain numeric arguments. Nothing else: var(), color-mix(), calc() and named colours
// would either reach the stylesheet as author text or need a resolver we do not have. Every accepted value is
// RE-SERIALISED from its parsed numbers, so the CSS a design compiles to never contains a character the author
// typed; that is what lets a design reach the sandboxed frame without a CSP change.

export type RGB = [number, number, number];
/** A parsed colour: the canonical CSS text, its sRGB value (0-255, gamut-clipped) for contrast, and its alpha. */
export interface Color { css: string; rgb: RGB; alpha: number }

const NUM = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?`;
const ARG = new RegExp(String.raw`^(${NUM})(%|deg|turn|rad|grad)?$`, "i");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Four decimals at most: enough for any colour, and the serialised form is stable across re-parses.
const fmt = (n: number) => String(Math.round(n * 1e4) / 1e4);
const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
export const rgbHex = (rgb: RGB) => "#" + rgb.map(hex2).join("");

type Arg = { n: number; unit: string };
/** "1 2 3 / 0.5" or "1, 2, 3, 0.5" → numbers with units; null on anything that is not a plain number. */
function args(body: string): Arg[] | null {
  const slash = body.split("/");
  if (slash.length > 2) return null;
  const main = slash[0].includes(",") ? slash[0].split(",") : slash[0].trim().split(/\s+/);
  const parts = [...main.map((s) => s.trim()), ...(slash[1] !== undefined ? [slash[1].trim()] : [])];
  const out: Arg[] = [];
  for (const p of parts) {
    const m = ARG.exec(p);
    // A huge exponent (1e999) parses as Infinity and would serialise as NaN: not a colour.
    if (!m || !Number.isFinite(Number(m[1]))) return null;
    out.push({ n: Number(m[1]), unit: (m[2] ?? "").toLowerCase() });
  }
  return out;
}
const alphaOf = (a: Arg | undefined) => (a === undefined ? 1 : clamp(a.unit === "%" ? a.n / 100 : a.n, 0, 1));
const hueOf = (a: Arg) => {
  const deg = a.unit === "turn" ? a.n * 360 : a.unit === "rad" ? (a.n * 180) / Math.PI : a.unit === "grad" ? a.n * 0.9 : a.n;
  return ((deg % 360) + 360) % 360;
};

function hslToRgb(h: number, s: number, l: number): RGB {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** OKLCH → sRGB (Björn Ottosson's matrices). Out-of-gamut channels are clipped; contrast is computed on that. */
function oklchToRgb(L: number, C: number, h: number): RGB {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);
  return lin.map((x) => clamp(gamma(clamp(x, 0, 1)), 0, 1) * 255) as RGB;
}

/** A colour in the accepted grammar, or null. The `css` of the result is the only form that reaches CSS. */
export function parseColor(input: unknown): Color | null {
  if (typeof input !== "string" || input.length > 120) return null;
  const v = input.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const rgb: RGB = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
    const alpha = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
    return { css: "#" + h, rgb, alpha };
  }
  const fn = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/.exec(v);
  if (!fn) return null;
  const a = args(fn[2]);
  if (!a || a.length < 3 || a.length > 4) return null;
  const alpha = alphaOf(a[3]);
  const aCss = alpha < 1 ? ` / ${fmt(alpha)}` : "";
  if (fn[1].startsWith("rgb")) {
    if (a.slice(0, 3).some((x) => x.unit && x.unit !== "%")) return null;
    const rgb = a.slice(0, 3).map((x) => clamp(x.unit === "%" ? x.n * 2.55 : x.n, 0, 255)) as RGB;
    return { css: `rgb(${rgb.map(fmt).join(" ")}${aCss})`, rgb, alpha };
  }
  if (fn[1].startsWith("hsl")) {
    if (a[0].unit === "%" || a.slice(1, 3).some((x) => x.unit !== "%" && x.unit !== "")) return null;
    const h = hueOf(a[0]), s = clamp(a[1].n, 0, 100), l = clamp(a[2].n, 0, 100);
    return { css: `hsl(${fmt(h)} ${fmt(s)}% ${fmt(l)}%${aCss})`, rgb: hslToRgb(h, s / 100, l / 100), alpha };
  }
  // oklch(L C h): L as 0-1 or a percentage, C as a number or a percentage of 0.4, h as an angle.
  if ((a[0].unit && a[0].unit !== "%") || (a[1].unit && a[1].unit !== "%") || a[2].unit === "%") return null;
  const L = clamp(a[0].unit === "%" ? a[0].n / 100 : a[0].n, 0, 1);
  const C = Math.max(0, a[1].unit === "%" ? (a[1].n / 100) * 0.4 : a[1].n);
  const h = hueOf(a[2]);
  return { css: `oklch(${fmt(L)} ${fmt(C)} ${fmt(h)}${aCss})`, rgb: oklchToRgb(L, C, h), alpha };
}

/** A colour composited over an opaque ground: what a reader actually sees, so a translucent token's contrast
 *  is measured honestly instead of as if it were opaque. */
export function over(fg: Color, ground: RGB): RGB {
  return fg.rgb.map((c, i) => c * fg.alpha + ground[i] * (1 - fg.alpha)) as RGB;
}

function luminance([r, g, b]: RGB): number {
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** WCAG 2.x contrast ratio, rounded to two places like the system cards. */
export function ratio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}
