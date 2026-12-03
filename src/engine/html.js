/* The html block: author markup that can carry no script or other active
 * content. One source runs in Node (the validators) and, spliced into the
 * design-system bundle by scripts/ds-source.mjs, in the browser renderer, so
 * what validation accepts is exactly what a reader is shown.
 *
 * Nothing here hands markup to a browser HTML parser. The tokenizer is a subset
 * of the WHATWG states, the tree builder applies an allowlist, and the renderer
 * turns the JSON tree into React elements whose text is text nodes. A browser
 * never reparses our output, which removes mutation XSS and parser-differential
 * attacks by construction: where this tokenizer disagrees with a browser on odd
 * input, the cost is an odd-looking block, never execution.
 *
 * Plain ES2017, no imports: the bundle inlines this file with `export` removed,
 * in the same closure as advanced.js and the reference, so every top-level name
 * carries an html prefix to avoid colliding with the bundle's identifiers.
 * See oracle/html.feature. */

export const HTML_LIMITS = { markup: 100000, depth: 32, elements: 4000, attributes: 16, attributeValue: 2048, declarations: 24, value: 160, tokens: 12 };

const htmlOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const htmlObject = (o) => o != null && typeof o === "object" && !Array.isArray(o);
function htmlSet(words) { const o = Object.create(null); words.split(" ").forEach((w) => { o[w] = true; }); return o; }

// ---------------------------------------------------------------------------
// Which blocks are html blocks. Every security gate asks this one question, so
// a qualified or pinned spelling (core/html@1, ledger/html) cannot slip past a
// check that compared type === "html". Recognition is wider than resolve(): any
// spelling whose role part is "html" counts, even one resolve() rejects, so a
// gate never says "not html" about something that could mount as html.
// ---------------------------------------------------------------------------

/** True when a block `type` names the html role, in any system or pin. */
export function isHtmlType(type) {
  if (typeof type !== "string") return false;
  return type.split("@")[0].split("/").pop().trim().toLowerCase() === "html";
}

/** True for a resolved pin such as "core/html@1.0.0" (doc.resolved.blocks). */
export function isHtmlRef(ref) {
  return typeof ref === "string" && /^[^/@]*\/html@/i.test(ref.trim());
}

/** Every html block, top level and in composition definitions, as
 * [path, block, id]. A block also counts when its resolved pin names the html
 * contract: expansion lets a pin (keyed "<id>" at top level and
 * "compositions/<name>/<id>" inside a definition) override the written type.
 * Own keys only. */
export function htmlBlocks(doc) {
  const out = [];
  if (!htmlObject(doc)) return out;
  const pins = htmlObject(doc.resolved) && htmlObject(doc.resolved.blocks) ? doc.resolved.blocks : null;
  const scan = (blocks, base, pinPrefix) => {
    if (!htmlObject(blocks)) return;
    for (const id of Object.keys(blocks)) {
      const b = blocks[id];
      if (!htmlObject(b)) continue;
      if (isHtmlType(b.type) || (pins && htmlOwn(pins, pinPrefix + id) && isHtmlRef(pins[pinPrefix + id]))) out.push([base + "/" + id, b, id]);
    }
  };
  scan(doc.blocks, "/blocks", "");
  if (htmlObject(doc.compositions)) for (const name of Object.keys(doc.compositions)) if (htmlObject(doc.compositions[name])) scan(doc.compositions[name].blocks, "/compositions/" + name + "/blocks", "compositions/" + name + "/");
  return out;
}

// ---------------------------------------------------------------------------
// The literal gate. Props are evaluated before a renderer sees them, and
// props.x.<system> merges over props, so markup computed from an expression
// could carry reader state into an https image URL. Markup must be a JSON
// string wherever it is written. This runs on the raw document, before
// expansion or evaluation, at every validator and render entry; a hit refuses
// the whole document, because after expansion a block's identity is no longer
// the author's id.
// ---------------------------------------------------------------------------

export const HTML_NOT_LITERAL = "html-markup-not-literal";
export const HTML_REFUSAL = "This Kage has an html block whose markup is not plain text, so it is not shown.";

/** describe()'s whole answer for a refused document, identical in Node and the
 * bundle. Reads only the title, never evaluates. */
export function htmlRefusalLine(doc) {
  const name = htmlObject(doc) && typeof doc.title === "string" ? doc.title : htmlObject(doc) && typeof doc.id === "string" ? doc.id : "";
  return "Kage \"" + name + "\" · " + HTML_REFUSAL;
}

/** Findings for any html block whose markup could be computed. Evaluates nothing. */
export function htmlLiteralFindings(doc) {
  const errors = [];
  const fail = (at) => errors.push({ at, code: HTML_NOT_LITERAL, msg: "html markup must be a literal string: no expressions, bind or composition inputs" });
  for (const [at, b] of htmlBlocks(doc)) {
    const props = b.props;
    if (props !== undefined && !htmlObject(props)) { fail(at + "/props"); continue; }
    if (props && htmlOwn(props, "markup") && typeof props.markup !== "string") fail(at + "/props/markup");
    const x = props ? props.x : undefined;
    if (htmlObject(x)) {
      for (const sys of Object.keys(x)) {
        if (x[sys] === undefined) continue;
        if (!htmlObject(x[sys])) fail(at + "/props/x/" + sys);
        else if (htmlOwn(x[sys], "markup") && typeof x[sys].markup !== "string") fail(at + "/props/x/" + sys + "/markup");
      }
    } else if (x !== undefined) fail(at + "/props/x");
    if (b.bind !== undefined && (!htmlObject(b.bind) || htmlOwn(b.bind, "markup"))) fail(at + "/bind" + (htmlObject(b.bind) ? "/markup" : ""));
  }
  return errors;
}

// ---------------------------------------------------------------------------
// URLs. mediaUrl is the image block's rule, moved here so image, deck and html
// share one predicate. Checks run on the decoded attribute value and refuse any
// whitespace or control character outright: stricter than browsers, which
// strip tabs and newlines, so entity and whitespace obfuscation of a scheme
// fails closed instead of being normalised into a match.
// ---------------------------------------------------------------------------

/** https://host/…, a root-local /path, or base64 raster data; else undefined. */
export function mediaUrl(value) {
  if (typeof value !== "string" || /[\s\\<>]/.test(value)) return undefined;
  if (/^https:\/\/[^/]+\//i.test(value) || /^\/(?!\/)/.test(value) || /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  return undefined;
}

/** A link target: what mediaUrl allows minus data:, plus mailto: and #fragment. */
export function linkUrl(value) {
  if (typeof value !== "string" || /[\u0000- \u007f\\<>]/.test(value) || /^data:/i.test(value)) return undefined;
  if (/^#/.test(value) || /^mailto:[^/]/i.test(value)) return value;
  // userinfo in a link only serves to disguise the real host
  if (/^https:\/\/[^/]*@/i.test(value)) return undefined;
  return mediaUrl(value);
}

// ---------------------------------------------------------------------------
// Character references: numeric, plus a small named table. An unknown name
// stays literal, which is safe (output is a text node, never reparsed) and
// fails closed for URLs (&colon; never completes a scheme).
// ---------------------------------------------------------------------------

const HTML_NAMED = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", times: "×", divide: "÷", deg: "°", middot: "·", bull: "•" };

function htmlCodePoint(n) {
  if (!(n > 0) || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return "�";
  return String.fromCodePoint(n);
}

function htmlDecode(s) {
  if (s.indexOf("&") < 0) return s;
  return s.replace(/&(?:#[xX]([0-9a-fA-F]{1,8});?|#([0-9]{1,10});?|([a-zA-Z][a-zA-Z0-9]{1,31});)/g, (m, hex, dec, name) => {
    if (hex !== undefined) return htmlCodePoint(parseInt(hex, 16));
    if (dec !== undefined) return htmlCodePoint(parseInt(dec, 10));
    return htmlOwn(HTML_NAMED, name) ? HTML_NAMED[name] : m;
  });
}

// ---------------------------------------------------------------------------
// Tokenizer: a linear, index-based subset of the WHATWG states. Every state
// advances with indexOf or a forward scan, so no input backtracks.
// ---------------------------------------------------------------------------

const HTML_RAW = htmlSet("script style xmp iframe noembed noframes noscript textarea title");
const HTML_WS = htmlSet("\t \n \f \r");
HTML_WS[" "] = true;
const htmlAlpha = (c) => c !== undefined && ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z"));

function htmlTokens(s) {
  const out = [];
  const n = s.length;
  let i = 0, text = "", lower = null;
  const flush = () => { if (text) { out.push({ t: "text", v: htmlDecode(text) }); text = ""; } };
  // Attributes, up to '>'. Returns {end:-1} for a tag cut off by the end of
  // input, which WHATWG drops. The first of duplicate names wins.
  function attributes(j, attrs) {
    const names = Object.create(null);
    for (;;) {
      while (j < n && (HTML_WS[s[j]] || s[j] === "/")) { if (s[j] === "/" && s[j + 1] === ">") return { end: j + 2, self: true }; j++; }
      if (j >= n) return { end: -1 };
      if (s[j] === ">") return { end: j + 1, self: false };
      let k = j + 1;
      while (k < n && !HTML_WS[s[k]] && s[k] !== "/" && s[k] !== ">" && s[k] !== "=") k++;
      const name = s.slice(j, k).toLowerCase();
      j = k;
      while (j < n && HTML_WS[s[j]]) j++;
      let value = "";
      if (s[j] === "=") {
        j++;
        while (j < n && HTML_WS[s[j]]) j++;
        const q = s[j];
        if (q === "\"" || q === "'") {
          const close = s.indexOf(q, j + 1);
          if (close < 0) return { end: -1 };
          value = s.slice(j + 1, close); j = close + 1;
        } else {
          k = j;
          while (k < n && !HTML_WS[s[k]] && s[k] !== ">") k++;
          value = s.slice(j, k); j = k;
        }
      }
      if (attrs && !names[name]) { names[name] = true; attrs.push([name, htmlDecode(value)]); }
    }
  }
  function bogus(from) { const close = s.indexOf(">", from); i = close < 0 ? n : close + 1; out.push({ t: "comment" }); }
  while (i < n) {
    const lt = s.indexOf("<", i);
    if (lt < 0) { text += s.slice(i); break; }
    text += s.slice(i, lt);
    i = lt;
    const c = s[i + 1];
    if (c === "!") {
      flush();
      if (s.startsWith("<!--", i)) {
        if (s.startsWith("<!-->", i)) { i += 5; out.push({ t: "comment" }); continue; }
        if (s.startsWith("<!--->", i)) { i += 6; out.push({ t: "comment" }); continue; }
        let close = s.indexOf("--", i + 4);
        for (;;) {
          if (close < 0) { i = n; break; }
          if (s[close + 2] === ">") { i = close + 3; break; }
          if (s[close + 2] === "!" && s[close + 3] === ">") { i = close + 4; break; }
          close = s.indexOf("--", close + 1);
        }
        out.push({ t: "comment" });
      } else bogus(i + 2);
      continue;
    }
    if (c === "?") { flush(); bogus(i + 2); continue; }
    if (c === "/") {
      const d = s[i + 2];
      if (d === ">") { flush(); i += 3; continue; }
      if (d === undefined) { text += "</"; i = n; break; }
      if (!htmlAlpha(d)) { flush(); bogus(i + 2); continue; }
      let k = i + 3;
      while (k < n && !HTML_WS[s[k]] && s[k] !== "/" && s[k] !== ">") k++;
      const name = s.slice(i + 2, k).toLowerCase();
      const r = attributes(k, null);
      flush();
      if (r.end < 0) { out.push({ t: "cut" }); i = n; break; }
      out.push({ t: "end", name });
      i = r.end;
      continue;
    }
    if (htmlAlpha(c)) {
      let k = i + 2;
      while (k < n && !HTML_WS[s[k]] && s[k] !== "/" && s[k] !== ">") k++;
      const name = s.slice(i + 1, k).toLowerCase();
      const attrs = [];
      const r = attributes(k, attrs);
      flush();
      if (r.end < 0) { out.push({ t: "cut" }); i = n; break; }
      out.push({ t: "start", name, attrs, self: r.self });
      i = r.end;
      if (name === "plaintext") { i = n; break; }
      if (HTML_RAW[name]) {
        // Raw text runs to the matching end tag. The element is dropped with
        // its content, so the body is never tokenized as markup, exactly as a
        // browser would treat it as inert.
        if (lower === null) lower = s.toLowerCase();
        let at = i;
        for (;;) {
          const e = lower.indexOf("</" + name, at);
          if (e < 0) { i = n; break; }
          const after = s[e + 2 + name.length];
          if (after === undefined || HTML_WS[after] || after === "/" || after === ">") {
            const r2 = attributes(e + 2 + name.length, null);
            i = r2.end < 0 ? n : r2.end;
            out.push({ t: "end", name });
            break;
          }
          at = e + 2;
        }
      }
      continue;
    }
    text += "<";
    i++;
  }
  flush();
  return out;
}

// ---------------------------------------------------------------------------
// Allowlist.
// ---------------------------------------------------------------------------

const HTML_KEEP = htmlSet("p br hr h2 h3 h4 h5 h6 blockquote pre a strong b em i u s del ins mark small sub sup code kbd samp var abbr cite q dfn time span wbr div section article aside header footer figure figcaption ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr th td img details summary");
const HTML_DROP = htmlSet("script style template noscript title textarea xmp iframe frame frameset object embed applet svg math form input button select option optgroup datalist output canvas video audio source track picture portal dialog slot base meta link head noembed noframes plaintext param keygen");
const HTML_VOID = htmlSet("br hr img wbr col input embed source track base meta link param keygen area frame");
const HTML_P_CLOSERS = htmlSet("address article aside blockquote details div dl figcaption figure footer h2 h3 h4 h5 h6 header hr ol p pre section summary table ul li dt dd");
const HTML_TABLE_TEXTLESS = htmlSet("table thead tbody tfoot tr colgroup");
const HTML_HEADINGS = htmlSet("h2 h3 h4 h5 h6");
const HTML_STOP_P = htmlSet("table td th caption");
const HTML_STOP_LI = htmlSet("ul ol table td th");
const HTML_STOP_DL = htmlSet("dl table td th");
const HTML_STOP_ROW = htmlSet("table");
const HTML_STOP_CELL = htmlSet("tr table");
export const HTML_UTILITIES = ["cols-2", "cols-3", "row", "stack", "center", "muted", "lead", "small", "note"];

const HTML_GLOBAL_ATTRS = htmlSet("class id title lang dir style aria-label aria-hidden");
const HTML_ELEMENT_ATTRS = { a: htmlSet("href"), img: htmlSet("src alt width height"), td: htmlSet("colspan rowspan"), th: htmlSet("colspan rowspan scope"), ol: htmlSet("start reversed type"), li: htmlSet("value"), time: htmlSet("datetime"), col: htmlSet("span"), colgroup: htmlSet("span"), details: htmlSet("open") };
// Dropping one of these is an error: each could run script, load a resource,
// submit, navigate or take focus. Other unknown attributes (data-*, role,
// tabindex) are benign clean-ups and only warn.
const HTML_HOSTILE_ATTRS = htmlSet("href src srcset style action formaction background poster ping data codebase dynsrc lowsrc target autofocus contenteditable form download rel srcdoc is nonce http-equiv content manifest");
const HTML_NO_ATTRS = Object.create(null); // never {}: "constructor" would read as allowed
const HTML_INT = { width: [1, 4000], height: [1, 4000], colspan: [1, 100], rowspan: [1, 100], span: [1, 100], start: [-1000000, 1000000], value: [-1000000, 1000000] };

// ---------------------------------------------------------------------------
// Inline style: a declaration splitter, a value tokenizer and one grammar per
// property, each with finite bounds so layout work stays small whatever the
// input. Quotes are banned outright, so no quoted ";" needs respecting.
// ---------------------------------------------------------------------------

const HTML_COLOURS = htmlSet("transparent currentcolor aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen");
const HTML_BANNED_VALUE = /url\(|image-set|expression|@|\\|\/\*|<|!important|["']/i;

// Value tokens: {t:"num", n, unit} | {t:"ident", v} | {t:"hash", v} |
// {t:"fn", name, args: token[][]} | {t:","}. Returns null on anything else,
// including a negative number, an exponent's stray unit or nesting past 2.
function htmlValueTokens(v, depth) {
  const out = [];
  let i = 0;
  while (i < v.length) {
    const c = v[i];
    if (c === " ") { i++; continue; }
    if (c === ",") { out.push({ t: "," }); i++; continue; }
    let m = /^(\d+(?:\.\d+)?|\.\d+)([a-z%]*)/i.exec(v.slice(i, i + 40));
    if (m) {
      if (m[1].length > 8) return null;
      out.push({ t: "num", n: parseFloat(m[1]), unit: m[2].toLowerCase() });
      i += m[0].length; continue;
    }
    m = /^#[0-9a-f]+/i.exec(v.slice(i, i + 12));
    if (m) { out.push({ t: "hash", v: m[0] }); i += m[0].length; continue; }
    m = /^-{0,2}[a-z_][a-z0-9_-]*/i.exec(v.slice(i, i + 64));
    if (!m) return null;
    const word = m[0].toLowerCase();
    i += m[0].length;
    if (v[i] !== "(") { out.push({ t: "ident", v: word }); continue; }
    if (depth >= 2) return null; // a third level: only repeat(n, minmax(...)) needs two
    let level = 1, j = i + 1;
    while (j < v.length && level) { if (v[j] === "(") level++; else if (v[j] === ")") level--; j++; }
    if (level) return null;
    const inner = htmlValueTokens(v.slice(i + 1, j - 1), depth + 1);
    if (!inner) return null;
    const args = [[]];
    inner.forEach((tok) => { if (tok.t === ",") args.push([]); else args[args.length - 1].push(tok); });
    out.push({ t: "fn", name: word, args });
    i = j;
  }
  return out;
}

const HTML_LENGTH_MAX = { px: 2000, em: 40, rem: 40, "%": 100, ch: 200 };
function htmlLength(tok, max) {
  if (!tok || tok.t !== "num") return false;
  if (tok.unit === "") return tok.n === 0;
  const limits = max || HTML_LENGTH_MAX;
  return htmlOwn(limits, tok.unit) && tok.n <= limits[tok.unit];
}
function htmlKeyword(tok, words) { return !!tok && tok.t === "ident" && words.split(" ").indexOf(tok.v) >= 0; }

function htmlColour(tok) {
  if (!tok) return false;
  if (tok.t === "hash") return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(tok.v);
  if (tok.t === "ident") return !!HTML_COLOURS[tok.v];
  if (tok.t !== "fn") return false;
  // var() takes exactly one --kg-* token and no fallback, so nothing nests through it.
  if (tok.name === "var") return tok.args.length === 1 && tok.args[0].length === 1 && tok.args[0][0].t === "ident" && /^--kg-[a-z0-9-]{1,40}$/.test(tok.args[0][0].v);
  const parts = tok.args.map((a) => (a.length === 1 && a[0].t === "num" ? a[0] : null));
  if (parts.some((p) => !p) || (parts.length !== 3 && parts.length !== 4)) return false;
  const alpha = parts[3];
  if (alpha && !((alpha.unit === "" && alpha.n <= 1) || (alpha.unit === "%" && alpha.n <= 100))) return false;
  if (tok.name === "rgb" || tok.name === "rgba") return parts.slice(0, 3).every((p) => (p.unit === "" && p.n <= 255) || (p.unit === "%" && p.n <= 100));
  if (tok.name === "hsl" || tok.name === "hsla") return (parts[0].unit === "" || parts[0].unit === "deg") && parts[0].n <= 360 && parts.slice(1, 3).every((p) => p.unit === "%" && p.n <= 100);
  return false;
}

const HTML_SPACING = { px: 64, em: 4, rem: 4, "%": 25 };
function htmlBox(tokens, count, allowAuto) {
  return tokens.length >= 1 && tokens.length <= count && tokens.every((t) => htmlLength(t, HTML_SPACING) || (allowAuto && htmlKeyword(t, "auto")));
}
function htmlBorder(tokens) {
  if (tokens.length === 1 && htmlKeyword(tokens[0], "none")) return true;
  let width = 0, style = 0, colour = 0;
  for (const t of tokens) {
    if (htmlLength(t, { px: 8 })) width++;
    else if (htmlKeyword(t, "solid dashed dotted")) style++;
    else if (htmlColour(t)) colour++;
    else return false;
  }
  return width <= 1 && style === 1 && colour <= 1;
}
const htmlFr = (t) => t.t === "num" && t.unit === "fr" && t.n <= 12;
function htmlTrack(t) {
  if (htmlFr(t) || htmlKeyword(t, "auto") || htmlLength(t)) return true;
  if (t.t !== "fn" || t.name !== "minmax" || t.args.length !== 2 || t.args.some((a) => a.length !== 1)) return false;
  const lo = t.args[0][0], hi = t.args[1][0];
  return (htmlLength(lo) || htmlKeyword(lo, "auto")) && (htmlLength(hi) || htmlKeyword(hi, "auto") || htmlFr(hi));
}
// repeat(n, minmax(...)) is the only two-deep nesting, and the tokenizer stops
// a third level; the expanded track count, not the source length, is bounded.
function htmlGrid(tokens) {
  let count = 0;
  for (const t of tokens) {
    if (t.t === "fn" && t.name === "repeat") {
      if (t.args.length !== 2 || t.args[0].length !== 1 || !t.args[1].length) return false;
      const n = t.args[0][0];
      if (n.t !== "num" || n.unit !== "" || n.n !== Math.floor(n.n) || n.n < 1 || n.n > 12) return false;
      if (!t.args[1].every((x) => (x.t !== "fn" || x.name === "minmax") && htmlTrack(x))) return false;
      count += n.n * t.args[1].length;
    } else if (htmlTrack(t)) count++;
    else return false;
    if (count > 12) return false;
  }
  return count >= 1;
}
function htmlFlex(t) {
  const grow = (x) => x.t === "num" && x.unit === "" && x.n <= 12;
  const basis = (x) => htmlLength(x) || htmlKeyword(x, "auto");
  if (t.length < 1 || t.length > 3 || !grow(t[0])) return false;
  if (t.length === 2) return grow(t[1]) || basis(t[1]);
  return t.length === 1 || (grow(t[1]) && basis(t[2]));
}
const htmlOne = (words) => (t) => t.length === 1 && htmlKeyword(t[0], words);
const htmlSome = (max, words) => (t) => t.length >= 1 && t.length <= max && t.every((x) => htmlKeyword(x, words));

const HTML_STYLE_RULES = {
  color: (t) => t.length === 1 && htmlColour(t[0]),
  "background-color": (t) => t.length === 1 && htmlColour(t[0]),
  "font-weight": (t) => t.length === 1 && (htmlKeyword(t[0], "normal bold") || (t[0].t === "num" && t[0].unit === "" && t[0].n >= 100 && t[0].n <= 900 && t[0].n % 100 === 0)),
  "font-style": htmlOne("normal italic"),
  "font-size": (t) => t.length === 1 && t[0].t === "num" && (((t[0].unit === "em" || t[0].unit === "rem") && t[0].n >= 0.5 && t[0].n <= 4) || (t[0].unit === "%" && t[0].n >= 50 && t[0].n <= 400)),
  "font-variant-numeric": htmlSome(3, "normal tabular-nums lining-nums oldstyle-nums proportional-nums slashed-zero diagonal-fractions"),
  "text-align": htmlOne("left right center justify start end"),
  "text-decoration-line": htmlSome(2, "none underline overline line-through"),
  "text-transform": htmlOne("none uppercase lowercase capitalize"),
  "letter-spacing": (t) => t.length === 1 && (htmlKeyword(t[0], "normal") || htmlLength(t[0], { em: 0.5, rem: 0.5, px: 8 })),
  "line-height": (t) => t.length === 1 && (htmlKeyword(t[0], "normal") || (t[0].t === "num" && (t[0].unit === "" ? t[0].n >= 0.8 && t[0].n <= 3 : htmlLength(t[0], { em: 4, rem: 4, px: 64, "%": 300 })))),
  "white-space": htmlOne("normal nowrap pre pre-wrap pre-line"),
  "vertical-align": htmlOne("baseline top middle bottom sub super text-top text-bottom"),
  "list-style-type": htmlOne("none disc circle square decimal lower-alpha upper-alpha lower-roman upper-roman"),
  margin: (t) => htmlBox(t, 4, true),
  "margin-top": (t) => htmlBox(t, 1, false),
  "margin-bottom": (t) => htmlBox(t, 1, false),
  "margin-left": (t) => htmlBox(t, 1, true),
  "margin-right": (t) => htmlBox(t, 1, true),
  padding: (t) => htmlBox(t, 4, false),
  "padding-top": (t) => htmlBox(t, 1, false),
  "padding-right": (t) => htmlBox(t, 1, false),
  "padding-bottom": (t) => htmlBox(t, 1, false),
  "padding-left": (t) => htmlBox(t, 1, false),
  gap: (t) => htmlBox(t, 2, false),
  border: htmlBorder,
  "border-top": htmlBorder,
  "border-right": htmlBorder,
  "border-bottom": htmlBorder,
  "border-left": htmlBorder,
  "border-width": (t) => t.length >= 1 && t.length <= 4 && t.every((x) => htmlLength(x, { px: 8 })),
  "border-style": htmlSome(4, "none solid dashed dotted"),
  "border-color": (t) => t.length >= 1 && t.length <= 4 && t.every(htmlColour),
  "border-radius": (t) => t.length >= 1 && t.length <= 4 && t.every((x) => htmlLength(x, { px: 48, "%": 50, em: 3, rem: 3 })),
  "border-collapse": htmlOne("collapse separate"),
  width: (t) => t.length === 1 && (htmlKeyword(t[0], "auto") || htmlLength(t[0])),
  "min-width": (t) => t.length === 1 && (htmlKeyword(t[0], "auto") || htmlLength(t[0])),
  "max-width": (t) => t.length === 1 && (htmlKeyword(t[0], "none") || htmlLength(t[0])),
  display: htmlOne("block inline inline-block flex grid none"),
  "flex-direction": htmlOne("row column row-reverse column-reverse"),
  "flex-wrap": htmlOne("nowrap wrap"),
  flex: htmlFlex,
  "justify-content": htmlOne("start end center space-between space-around space-evenly flex-start flex-end stretch"),
  "align-items": htmlOne("start end center baseline stretch flex-start flex-end"),
  "grid-template-columns": htmlGrid,
  "table-layout": htmlOne("auto fixed")
};

function htmlTokenCount(tokens) { return tokens.reduce((n, t) => n + 1 + (t.t === "fn" ? t.args.reduce((m, a) => m + htmlTokenCount(a), 0) : 0), 0); }

/** Parse an inline style into an ordered {property: value} object of accepted
 * declarations; each rejected declaration is reported through `drop`. */
function htmlStyle(source, drop) {
  const out = {};
  let kept = 0, count = 0, level = 0, from = 0;
  const decls = [];
  for (let i = 0; i <= source.length; i++) {
    const c = source[i];
    if (c === "(") level++;
    else if (c === ")") level = Math.max(0, level - 1);
    else if (i === source.length || (c === ";" && level === 0)) { decls.push(source.slice(from, i)); from = i + 1; }
  }
  for (const raw of decls) {
    if (!raw.trim()) continue;
    if (++count > HTML_LIMITS.declarations) { drop("limit", "style", "more than " + HTML_LIMITS.declarations + " declarations"); break; }
    const colon = raw.indexOf(":");
    const property = (colon < 0 ? raw : raw.slice(0, colon)).trim().toLowerCase();
    const value = colon < 0 ? "" : raw.slice(colon + 1).replace(/[\t\n\f\r ]+/g, " ").trim();
    if (!htmlOwn(HTML_STYLE_RULES, property)) { drop("style", property.slice(0, 64) || "(empty)", "property not allowed"); continue; }
    if (!value || value.length > HTML_LIMITS.value || HTML_BANNED_VALUE.test(value)) { drop("style", property, value.length > HTML_LIMITS.value ? "value longer than " + HTML_LIMITS.value + " characters" : "value not allowed"); continue; }
    const tokens = htmlValueTokens(value, 0);
    if (!tokens || tokens.some((t) => t.t === ",") || htmlTokenCount(tokens) > HTML_LIMITS.tokens || !HTML_STYLE_RULES[property](tokens)) { drop("style", property, "value not allowed"); continue; }
    if (!htmlOwn(out, property)) kept++;
    out[property] = value;
  }
  return kept ? out : null;
}

// ---------------------------------------------------------------------------
// Tree builder.
// ---------------------------------------------------------------------------

/** Sanitize markup into a JSON tree. Returns {nodes, removed}: a node is a
 * string (text) or ["tag", {attrs}, ...children]; removed lists each clean-up
 * once as {severity, kind, name, reason, path}. Total: any input yields a
 * tree, never a throw, in time linear in the input. Ids stay as written; the
 * renderer prefixes them per occurrence. */
export function sanitizeHtml(markup) {
  const removed = [];
  const seen = Object.create(null);
  const report = (severity, kind, name, reason, where) => {
    const key = severity + "|" + kind + "|" + name + "|" + reason;
    if (seen[key]) return;
    seen[key] = true;
    removed.push({ severity, kind, name, reason, path: where || "" });
  };
  if (typeof markup !== "string") { report("error", "markup", "markup", "markup must be a string"); return { nodes: [], removed }; }
  if (markup.length > HTML_LIMITS.markup) { report("error", "limit", "markup", "longer than " + HTML_LIMITS.markup + " characters"); return { nodes: [], removed }; }
  const nodes = [];
  // Open kept elements only; each frame's `list` receives its children. The
  // depth limit bounds this stack, so the scans below stay constant-time.
  const stack = [{ name: "#root", list: nodes, base: 0 }];
  const ids = Object.create(null);
  let elements = 0, dropName = null, dropCount = 0;
  const top = () => stack[stack.length - 1];
  const where = () => stack.slice(1).map((f) => f.name).join(">");
  function openIndex(name, stops) {
    for (let k = stack.length - 1; k > 0; k--) { if (stack[k].name === name) return k; if (stops && stops[stack[k].name]) return -1; }
    return -1;
  }
  function closeOpen(name, stops) { const k = openIndex(name, stops); if (k > 0) stack.length = k; }
  function text(v) {
    if (dropName || !v) return;
    const f = top();
    if (HTML_TABLE_TEXTLESS[f.name] && !/[^\t\n\f\r ]/.test(v)) return;
    const last = f.list.length - 1;
    if (last >= f.base && typeof f.list[last] === "string") f.list[last] += v;
    else f.list.push(v);
  }

  function attributes(name, raw) {
    const attrs = {};
    const allowed = HTML_ELEMENT_ATTRS[name] || HTML_NO_ATTRS;
    const at = where() + (stack.length > 1 ? ">" : "") + name;
    const fail = (kind, an, reason) => report("error", kind, an, reason, at);
    const warn = (kind, an, reason) => report("warning", kind, an, reason, at);
    let count = 0;
    for (const [an, av] of raw) {
      if (!HTML_GLOBAL_ATTRS[an] && !allowed[an]) {
        if (/^on/.test(an) || /^(xlink|xmlns)/.test(an) || HTML_HOSTILE_ATTRS[an]) fail("attribute", an, "attribute not allowed on " + name);
        else warn("attribute", an.slice(0, 64), "attribute not allowed on " + name);
        continue;
      }
      if (count >= HTML_LIMITS.attributes) { warn("limit", an, "more than " + HTML_LIMITS.attributes + " attributes"); continue; }
      if (av.length > HTML_LIMITS.attributeValue) { (an === "href" || an === "src" || an === "style" ? fail : warn)("limit", an, "value longer than " + HTML_LIMITS.attributeValue + " characters"); continue; }
      let value = av;
      if (an === "href") { value = linkUrl(av); if (value === undefined) { fail("url", "href", "link must be https, a local path, mailto: or #fragment"); continue; } }
      else if (an === "src") { value = mediaUrl(av); if (value === undefined) { fail("url", "src", "image source must be https, a local path or raster image data"); continue; } }
      else if (an === "style") { value = htmlStyle(av, (kind, prop, reason) => fail(kind, prop, reason)); if (!value) continue; }
      else if (an === "class") {
        const kept = [];
        for (const word of av.split(/[\t\n\f\r ]+/)) {
          if (!word) continue;
          if (HTML_UTILITIES.indexOf(word) < 0) warn("class", word.slice(0, 64), "class not allowed; use cols-2, cols-3, row, stack, center, muted, lead, small or note");
          else if (kept.indexOf(word) < 0) kept.push(word);
        }
        if (!kept.length) continue;
        value = kept.join(" ");
      }
      else if (an === "id") {
        if (!/^[A-Za-z][\w-]{0,63}$/.test(av)) { warn("id", av.slice(0, 64), "id must start with a letter and use letters, digits, - or _"); continue; }
        if (ids[av]) { warn("id", av, "duplicate id"); continue; }
        ids[av] = true;
      }
      else if (an === "dir" || an === "aria-hidden" || an === "scope") {
        value = av.toLowerCase();
        const ok = { dir: "ltr rtl auto", "aria-hidden": "true false", scope: "row col rowgroup colgroup" }[an].split(" ");
        if (ok.indexOf(value) < 0) { warn("attribute", an, an + " must be one of " + ok.join(", ")); continue; }
      }
      else if (an === "lang") { if (!/^[A-Za-z]{1,8}(-[A-Za-z0-9]{1,8})*$/.test(av)) { warn("attribute", an, "not a language tag"); continue; } }
      else if (an === "reversed" || an === "open") value = true;
      else if (htmlOwn(HTML_INT, an)) {
        const lo = HTML_INT[an][0], hi = HTML_INT[an][1], v = av.trim();
        if (!/^-?\d{1,8}$/.test(v) || +v < lo || +v > hi) { fail("limit", an, an + " must be a whole number from " + lo + " to " + hi); continue; }
        value = String(+v);
      }
      else if (an === "type") { if (["1", "a", "A", "i", "I"].indexOf(av) < 0) { warn("attribute", an, "list type must be 1, a, A, i or I"); continue; } }
      else if (an === "datetime") { if (!/^[0-9A-Za-z:+.\- ]{1,64}$/.test(av)) { warn("attribute", an, "not a date or time"); continue; } }
      attrs[an] = value;
      count++;
    }
    return attrs;
  }

  function start(tok) {
    let name = tok.name;
    if (dropName) { if (name === dropName && !HTML_VOID[name] && !tok.self) dropCount++; return; }
    if (HTML_DROP[name]) {
      report("error", "element", name, "element not allowed; removed with its content", where());
      // Raw-text bodies were already skipped by the tokenizer.
      if (!HTML_RAW[name] && !HTML_VOID[name] && !(tok.self && (name === "svg" || name === "math"))) { dropName = name; dropCount = 1; }
      return;
    }
    if (name === "h1") { report("warning", "element", "h1", "h1 rewritten to h2: the page's section owns the h1", where()); name = "h2"; }
    if (!HTML_KEEP[name]) {
      report("warning", "element", name.slice(0, 64), "element not allowed; its text is kept", where());
      // Unwrapping discards the attributes too, but an onload handler on a body tag
      // is still a hostile removal the author must hear about.
      for (const [an] of tok.attrs) if (/^on/.test(an) || /^(xlink|xmlns)/.test(an) || HTML_HOSTILE_ATTRS[an]) report("error", "attribute", an, "attribute not allowed on " + name.slice(0, 64), where());
      return;
    }
    // Implied end tags that matter for plain content.
    if (HTML_P_CLOSERS[name]) closeOpen("p", HTML_STOP_P);
    if (name === "li") closeOpen("li", HTML_STOP_LI);
    if (name === "dt" || name === "dd") { closeOpen("dt", HTML_STOP_DL); closeOpen("dd", HTML_STOP_DL); }
    if (name === "tr") closeOpen("tr", HTML_STOP_ROW);
    if (name === "td" || name === "th") { closeOpen("td", HTML_STOP_CELL); closeOpen("th", HTML_STOP_CELL); }
    if (name === "thead" || name === "tbody" || name === "tfoot") { closeOpen("thead", HTML_STOP_ROW); closeOpen("tbody", HTML_STOP_ROW); closeOpen("tfoot", HTML_STOP_ROW); }
    if (HTML_HEADINGS[name] && HTML_HEADINGS[top().name]) stack.pop();
    if (name === "a") closeOpen("a");
    if (elements >= HTML_LIMITS.elements) { report("error", "limit", "elements", "more than " + HTML_LIMITS.elements + " elements; the rest is text", where()); return; }
    if (!HTML_VOID[name] && stack.length > HTML_LIMITS.depth) { report("error", "limit", "depth", "nested deeper than " + HTML_LIMITS.depth + "; inner elements unwrapped", where()); return; }
    const attrs = attributes(name, tok.attrs);
    if (name === "img" && !attrs.src) return;
    elements++;
    const node = [name, attrs];
    top().list.push(node);
    if (!HTML_VOID[name]) stack.push({ name, list: node, base: 2 });
  }

  function end(tok) {
    const name = tok.name === "h1" ? "h2" : tok.name;
    if (dropName) {
      if (name === dropName) { if (--dropCount === 0) dropName = null; return; }
      // An end tag for an open kept ancestor also ends the dropped region.
      const k = openIndex(name);
      if (k > 0) { dropName = null; stack.length = k; }
      return;
    }
    const k = openIndex(name);
    if (k > 0) stack.length = k;
  }

  for (const tok of htmlTokens(markup)) {
    if (tok.t === "text") text(tok.v);
    else if (tok.t === "start") start(tok);
    else if (tok.t === "end") end(tok);
    else if (tok.t === "cut") report("warning", "markup", "tag", "a tag cut off by the end of the markup is dropped", where());
    else if (!dropName) report("warning", "comment", "comment", "comments, doctypes and CDATA are dropped", where());
  }
  return { nodes, removed };
}

/** The text a reader would see, for describe() and previews. */
export function htmlText(nodes) {
  const parts = [];
  const walk = (list, from) => {
    for (let k = from; k < list.length; k++) {
      const node = list[k];
      if (typeof node === "string") parts.push(node);
      else { if (!HTML_INLINE_TEXT[node[0]]) parts.push(" "); walk(node, 2); if (!HTML_INLINE_TEXT[node[0]]) parts.push(" "); }
    }
  };
  walk(nodes, 0);
  return parts.join("").replace(/\s+/g, " ").trim();
}
/** describe()'s facts for an html block: its sanitized text (first 200
 * characters) and how many hostile items were removed. Shared so the engine
 * and the bundle's describe() print exactly the same line. */
export function htmlDescribeFacts(markup) {
  if (typeof markup !== "string") return [];
  const clean = sanitizeHtml(markup);
  const facts = ["text=" + JSON.stringify(htmlText(clean.nodes).slice(0, 200))];
  const removed = clean.removed.filter((r) => r.severity === "error").length;
  if (removed) facts.push("removed=" + removed);
  return facts;
}
const HTML_INLINE_TEXT = htmlSet("a strong b em i u s del ins mark small sub sup code kbd samp var abbr cite q dfn time span wbr");

// ---------------------------------------------------------------------------
// Validation findings.
// ---------------------------------------------------------------------------

/** Findings for every html block, top level and in composition definitions:
 * errors for hostile removals (the write is refused) and warnings for benign
 * clean-ups. The literal gate (htmlLiteralFindings) is separate and runs first;
 * this only reads string markup. */
export function htmlFindings(doc) {
  const errors = [], warnings = [];
  for (const [at, b] of htmlBlocks(doc)) {
    const props = htmlObject(b.props) ? b.props : {};
    for (const key of Object.keys(props)) if (/^__/.test(key)) errors.push({ at: at + "/props/" + key, code: "html-reserved-prop", msg: "Props starting with __ are reserved for the renderer" });
    const variants = [["/props/markup", props.markup]];
    if (htmlObject(props.x)) for (const sys of Object.keys(props.x)) if (htmlObject(props.x[sys])) variants.push(["/props/x/" + sys + "/markup", props.x[sys].markup]);
    for (const [path, markup] of variants) {
      if (typeof markup !== "string") continue;
      for (const r of sanitizeHtml(markup).removed) {
        const finding = { at: at + path, code: r.severity === "error" ? "html-removed" : "html-cleaned", msg: r.kind + " " + r.name + ": " + r.reason + (r.path ? " (in " + r.path + ")" : "") };
        (r.severity === "error" ? errors : warnings).push(finding);
      }
    }
  }
  return { errors, warnings };
}
