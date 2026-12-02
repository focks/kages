// Shared, framework-free extensions for the oracle and the pure engine. Keeping
// one implementation prevents an agent's generated formula or collection from
// validating on the server but behaving differently in the browser.
// See oracle/expressive-artifacts.feature.
export const COMPUTE_OPERATORS = ["$literal", "$index", "$scope", "$input", "$add", "$sub", "$mul", "$div", "$mod", "$pow", "$min", "$max", "$round", "$lt", "$lte", "$gt", "$gte", "$concat", "$sort", "$format", "$floor", "$ceil", "$abs", "$join", "$truncate"];
const unary = ["$floor", "$ceil", "$abs"];
const binary = ["$sub", "$div", "$mod", "$pow", "$lt", "$lte", "$gt", "$gte"];
const variadic = ["$add", "$mul", "$min", "$max", "$concat"];
const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const object = (o) => o != null && typeof o === "object" && !Array.isArray(o);
const finite = (n) => typeof n === "number" && Number.isFinite(n);
const safeKey = (s) => typeof s === "string" && s.split(".").every(k => k && !["__proto__", "constructor", "prototype"].includes(k));

/** Malformed operator shapes are rejected before evaluation; numeric domain
 * errors yield null so NaN/Infinity never escape into document state. */
export function computationArgError(op, a) {
  if (binary.includes(op)) return Array.isArray(a) && a.length === 2 ? null : op + " takes [a, b]";
  if (variadic.includes(op)) return Array.isArray(a) && a.length > 0 ? null : op + " takes a nonempty array";
  if (unary.includes(op)) return Array.isArray(a) && a.length === 1 ? null : op + " takes [value]";
  if (op === "$join") return object(a) && own(a, "list") && (a.separator === undefined || typeof a.separator === "string" && a.separator.length <= 20) ? null : "$join takes {list, separator?}";
  if (op === "$truncate") return object(a) && own(a, "value") && (a.length === undefined || Number.isInteger(a.length) && a.length >= 0 && a.length <= 100000) && (a.suffix === undefined || typeof a.suffix === "string" && a.suffix.length <= 20) ? null : "$truncate takes {value, length?, suffix?}";
  if (op === "$round") return Array.isArray(a) && (a.length === 1 || a.length === 2) ? null : "$round takes [value, digits?]";
  if (["$scope", "$input"].includes(op)) return typeof a === "string" ? null : op + " takes a path string";
  if (op === "$index") return a === "" ? null : "$index takes an empty path string";
  if (op === "$sort") return object(a) && own(a, "list") && (a.field === undefined || typeof a.field === "string") && (a.direction === undefined || ["asc", "desc"].includes(a.direction)) ? null : "$sort takes {list, field?, direction?: asc|desc}";
  if (op === "$format") return object(a) && own(a, "value") && ["number", "currency", "percent", "date", "relative"].includes(a.style) && (a.notation === undefined || a.notation === "compact") && (a.relativeTo === undefined || typeof a.relativeTo === "string") && (a.digits === undefined || Number.isInteger(a.digits) && a.digits >= 0 && a.digits <= 10) && (a.currency === undefined || /^[A-Z]{3}$/.test(a.currency)) ? null : "$format takes {value, style: number|currency|percent|date, digits?: 0..10, currency?: ISO code}";
  return null;
}

/** The state path an action writes. A static string, or an expression (a repeated row writes to `list.<index>.field`).
 * Returns null for anything that does not produce a plain dot path, so a bad expression writes nothing. */
export function actionPath(path, ctx, evaluate) {
  if (typeof path === "string") return path;
  const v = object(path) ? evaluate(path, ctx) : null;
  return typeof v === "string" && /^[^.]+(\.[^.]+)*$/.test(v) ? v : null;
}

/** Which `watch` handlers fire after a transaction: a block lists state paths and the actions to run when that path's
 * value changed. Compared as JSON so an equal rewrite does not fire. The caller runs them on the same draft and repeats
 * a bounded number of times (a handler that keeps changing what it watches is a loop, not a feature). */
export function watchedActions(doc, before, after, getPath) {
  const out = [];
  for (const [id, b] of Object.entries(doc.blocks || {})) {
    if (!object(b.watch)) continue;
    for (const [path, actions] of Object.entries(b.watch)) {
      if (!safeKey(path) || !Array.isArray(actions)) continue;
      if (JSON.stringify(getPath(before, path) ?? null) !== JSON.stringify(getPath(after, path) ?? null)) out.push([id, actions]);
    }
  }
  return out;
}
export const WATCH_ROUNDS = 4;

/** Evaluate only closed operators; no coercive arithmetic, code, locale clock,
 * or mutable sorting. Formatting is pinned to en-US and UTC for reproducibility. */
export function computeExpression(op, a, ctx, evaluate, getPath) {
  if (computationArgError(op, a)) return null;
  if (op === "$literal") return a;
  if (op === "$index") return ctx.index ?? null;
  if (op === "$scope") return getPath(ctx.scope, a);
  if (op === "$input") return getPath(ctx.input, a);
  if (op === "$concat") return a.map(v => evaluate(v, ctx)).map(v => v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)).join("");
  if (op === "$join") {
    const list = evaluate(a.list, ctx);
    return Array.isArray(list) ? list.map(v => v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)).join(a.separator ?? ", ") : "";
  }
  if (op === "$truncate") {
    const value = evaluate(a.value, ctx), text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value), max = a.length ?? 100;
    return text.length <= max ? text : text.slice(0, max) + (a.suffix ?? "...");
  }
  if (op === "$sort") {
    const list = evaluate(a.list, ctx);
    if (!Array.isArray(list)) return [];
    return list.map((value, i) => ({ value, i, key: a.field ? getPath(value, a.field) : value })).sort((x, y) => {
      const p = x.key, q = y.key;
      if (p == null) return q == null ? x.i - y.i : 1;
      if (q == null) return -1;
      const cmp = typeof p === "number" && typeof q === "number" ? p - q : String(p) < String(q) ? -1 : String(p) > String(q) ? 1 : 0;
      return (a.direction === "desc" ? -cmp : cmp) || x.i - y.i;
    }).map(x => x.value);
  }
  if (op === "$format") {
    const value = evaluate(a.value, ctx);
    try {
      if (a.style === "relative") {
        // Relative to an explicit instant, never the clock: the same document must read the same on every render.
        const iso = /^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/, to = new Date(a.relativeTo ?? "");
        if (typeof value !== "string" || !iso.test(value) || typeof a.relativeTo !== "string" || !iso.test(a.relativeTo)) return null;
        const at = new Date(value), diff = to.getTime() - at.getTime();
        if (!Number.isFinite(diff)) return null;
        if (diff === 0) return "just now";
        const abs = Math.abs(diff), secs = Math.floor(abs / 1000), mins = Math.floor(secs / 60), hours = Math.floor(mins / 60), days = Math.floor(hours / 24), tail = diff > 0 ? "ago" : "from now";
        return days > 0 ? days + "d " + tail : hours > 0 ? hours + "h " + tail : mins > 0 ? mins + "m " + tail : secs + "s " + tail;
      }
      if (a.style === "date") {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return null;
        const date = new Date(value);
        return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(date) : null;
      }
      if (!finite(value)) return null;
      const opts = { style: a.style === "number" ? "decimal" : a.style, ...(a.notation === "compact" ? { notation: "compact" } : {}), ...(a.style === "currency" ? { currency: a.currency || "USD" } : {}), ...(a.digits !== undefined ? { minimumFractionDigits: a.digits, maximumFractionDigits: a.digits } : {}) };
      return new Intl.NumberFormat("en-US", opts).format(value);
    } catch { return null; }
  }
  const v = a.map(x => evaluate(x, ctx));
  if (!v.every(finite)) return null;
  let result;
  switch (op) {
    case "$add": result = v.reduce((s, n) => s + n, 0); break;
    case "$sub": result = v[0] - v[1]; break;
    case "$mul": result = v.reduce((s, n) => s * n, 1); break;
    case "$div": result = v[1] === 0 ? null : v[0] / v[1]; break;
    case "$mod": result = v[1] === 0 ? null : v[0] % v[1]; break;
    case "$pow": result = Math.pow(v[0], v[1]); break;
    case "$min": result = Math.min(...v); break;
    case "$max": result = Math.max(...v); break;
    case "$floor": result = Math.floor(v[0]); break;
    case "$ceil": result = Math.ceil(v[0]); break;
    case "$abs": result = Math.abs(v[0]); break;
    case "$round": {
      const digits = v[1] ?? 0;
      if (!Number.isInteger(digits) || digits < -10 || digits > 10) return null;
      const scale = Math.pow(10, digits); result = Math.round(v[0] * scale) / scale; break;
    }
    case "$lt": return v[0] < v[1];
    case "$lte": return v[0] <= v[1];
    case "$gt": return v[0] > v[1];
    case "$gte": return v[0] >= v[1];
  }
  return finite(result) ? result : null;
}

// Scope substitution uses $literal because item data may itself contain keys
// such as "$state". Recursively evaluating that data would turn an innocent
// dataset into a program. References are rebound to the same concrete instance.
const SCOPED_OPS = new Set(["$item", "$index", "$scope", "$input", "$block", "$tpl", "$map"]);
const SCOPE_TEMPLATE = /\{\{\s*([a-zA-Z]+)\.([^}\s]+)\s*\}\}/g;
const scopeFreeMemo = new WeakMap();
const templateMemo = new Map();
/** A template string split once into [text before, hole] pairs; a repeated row reuses it instead of re-matching the pattern. */
function templateSegments(template) {
  let segments = templateMemo.get(template);
  if (segments) return segments;
  segments = []; let offset = 0;
  for (const m of template.matchAll(SCOPE_TEMPLATE)) { segments.push({ text: template.slice(offset, m.index), op: "$" + m[1], path: m[2] }); offset = m.index + m[0].length; }
  segments.push({ text: template.slice(offset), op: null, path: null });
  if (templateMemo.size > 1000) templateMemo.clear();
  templateMemo.set(template, segments);
  return segments;
}
/** True when nothing under x refers to the repeat scope, so instances can share it instead of copying it per row. Each
 * source block is analysed once; a list of 2,000 rows would otherwise clone the same static props 2,000 times. */
function scopeFree(x) {
  if (x === null || typeof x !== "object") return true;
  const known = scopeFreeMemo.get(x);
  if (known !== undefined) return known;
  let free = true;
  if (Array.isArray(x)) { for (let i = 0; i < x.length && free; i++) free = scopeFree(x[i]); }
  else {
    for (const k in x) { if (!Object.prototype.hasOwnProperty.call(x, k)) continue; if (SCOPED_OPS.has(k) || k === "do" && (x.do === "call" || x.do === "setLocal") || !scopeFree(x[k])) { free = false; break; } }
  }
  scopeFreeMemo.set(x, free);
  return free;
}

function scopeValue(x, scope, ids, getPath, scopedItem = true) {
  if (Array.isArray(x)) return scopeFree(x) ? x : x.map(v => scopeValue(v, scope, ids, getPath, scopedItem));
  if (!object(x)) return x;
  let op; for (const k in x) { op = k; break; }
  const a = x[op];
  if (op === "$literal") return x;
  if (!scopedItem && (op === "$item" || op === "$index")) return x;
  if (op === "$map" && object(a)) return { $map: { ...scopeValue(a, scope, ids, getPath, scopedItem), to: scopeValue(a.to, scope, ids, getPath, false) } };
  if (op === "$item" || op === "$index" || op === "$scope" || op === "$input") {
    const value = op === "$index" ? scope.index : getPath(scope[op.slice(1)], a);
    return { $literal: value ?? null };
  }
  if (op === "$block" && typeof a === "string") {
    const dot = a.indexOf("."), id = dot < 0 ? a : a.slice(0, dot);
    return { $block: (ids[id] || id) + (dot < 0 ? "" : a.slice(dot)) };
  }
  if (op === "$tpl" && typeof a === "string") {
    const parts = [];
    for (const seg of templateSegments(a)) parts.push(seg.text, ...(seg.op ? [scopeValue({ [seg.op]: seg.path }, scope, ids, getPath, scopedItem)] : []));
    return { $concat: parts };
  }
  if (scopeFree(x)) return x;
  const result = {};
  for (const k in x) if (Object.prototype.hasOwnProperty.call(x, k)) result[k] = scopeValue(x[k], scope, ids, getPath, scopedItem);
  if ((x.do === "call" || x.do === "setLocal") && typeof x.target === "string" && x.target !== "$self") result.target = ids[x.target] || x.target;
  return result;
}

/** Expand declarative templates into an ephemeral instance tree. Stored ids and
 * signatures stay untouched; stable typed keys preserve each control's locals.
 * Fail closed on ambiguous keys or cycles, with a bounded expansion budget. */
export function expandDocument(doc, ctx, evaluate, getPath, createCtx) {
  if (!doc.compositions && !Object.values(doc.blocks || {}).some(b => b.repeat)) return doc;
  const blocks = Object.create(null), pins = Object.create(null);
  const reachable = new Set();
  function mark(id) { if (reachable.has(id)) return; reachable.add(id); for (const children of Object.values(doc.blocks[id]?.slots || {})) children.forEach(mark); }
  mark(doc.root);
  for (const [id, block] of Object.entries(doc.blocks)) if (!reachable.has(id) && !block.repeat) blocks[id] = block;
  let count = 0;
  function contextFor(source, scope, expression) {
    function scopedReference(x) {
      if (Array.isArray(x)) return x.some(scopedReference);
      if (!object(x) || Object.keys(x)[0] === "$literal") return false;
      if (Object.keys(x)[0] === "$block" && typeof x.$block === "string" && own(scope.ids, x.$block.split(".")[0])) return true;
      return Object.values(x).some(scopedReference);
    }
    // Most inputs read item/state data. Building a whole context for every card
    // would make a large collection quadratic; only scoped output reads need it.
    if (!createCtx || !scopedReference(expression)) return ctx;
    const scoped = Object.fromEntries(Object.entries(scope.ids || {}).filter(([id]) => own(source, id)).map(([id, uid]) => [uid, scopeValue(source[id], scope, scope.ids, getPath)]));
    return createCtx({ ...doc, blocks: { ...doc.blocks, ...scoped, ...blocks } });
  }
  function visit(id, source, prefix, scope, ancestry, definitions) {
    if (ancestry.includes(id) || ancestry.length > 64 || definitions.length > 64) throw new Error("Composition/slot cycle at " + id);
    const b = source[id]; if (!b) throw new Error("Missing template " + id);
    // A repeat instance includes the template id as well as its typed key.
    // Independent repeat blocks with the same row keys must not share locals.
    if (b.repeat) {
      const each = evaluate(scopeValue(b.repeat.each, scope, scope.ids || {}, getPath), contextFor(source, scope, b.repeat.each));
      if (!Array.isArray(each)) throw new Error("repeat.each must evaluate to an array at " + id);
      const keys = new Set();
      return each.flatMap((item, index) => {
        const key = b.repeat.key ? getPath(item, b.repeat.key) : index;
        if (!(typeof key === "string" || finite(key))) throw new Error("repeat.key must be a string or finite number at " + id);
        const token = JSON.stringify(key);
        if (keys.has(token)) throw new Error("Duplicate repeat key " + token + " at " + id); keys.add(token);
        const instancePrefix = prefix + "/" + encodeURIComponent(id + ":" + token).replace(/\./g, "%2E");
        const descendants = new Set();
        function collect(k) { if (descendants.has(k)) return; descendants.add(k); for (const children of Object.values(source[k]?.slots || {})) children.forEach(collect); }
        collect(id);
        const ids = { ...scope.ids, ...Object.fromEntries([...descendants].map(k => [k, k + "~" + instancePrefix])) };
        const next = { ...scope, ids, item, index, scope: { ...scope.scope, ...(b.repeat.as ? { [b.repeat.as]: item } : {}) } };
        return visitOne(id, b, source, instancePrefix, next, ancestry, definitions);
      });
    }
    return visitOne(id, b, source, prefix, scope, ancestry, definitions);
  }
  function visitOne(id, b, source, prefix, scope, ancestry, definitions) {
    if (++count > 10000) throw new Error("Artifact exceeds 10000 rendered blocks");
    const uid = prefix ? id + "~" + prefix : id;
    const ids = scope.ids || {};
    const copy = { ...scopeValue(b, scope, ids, getPath) }; delete copy.repeat; // shallow: a scope-free block is shared, never edited in place
    blocks[uid] = copy;
    if (doc.resolved?.blocks?.[(scope.pinPrefix || "") + id]) pins[uid] = doc.resolved.blocks[(scope.pinPrefix || "") + id];
    copy.slots = Object.fromEntries(Object.entries(b.slots || {}).map(([slot, children]) => [slot, children.flatMap(child => visit(child, source, prefix, scope, [...ancestry, id], definitions))]));
    if (b.type === "composition") {
      const name = b.props?.name, definition = own(doc.compositions, name) ? doc.compositions[name] : undefined;
      if (!definition) throw new Error("Unknown composition " + name);
      if (definitions.includes(name)) throw new Error("Recursive composition " + name);
      const input = evaluate(scopeValue(b.bind?.inputs || b.props?.inputs || {}, scope, ids, getPath), contextFor(source, scope, b.bind?.inputs || b.props?.inputs));
      if (!object(input)) throw new Error("Composition inputs must evaluate to an object at " + id);
      for (const key of Object.keys(input)) if (!own(definition.inputs || {}, key)) throw new Error("Unknown composition input " + key + " at " + id);
      const values = { ...Object.fromEntries(Object.entries(definition.inputs || {}).filter(([, s]) => s.default !== undefined).map(([k, s]) => [k, s.default])), ...input };
      for (const [key, spec] of Object.entries(definition.inputs || {})) {
        if ((spec.required && values[key] === undefined) || (values[key] !== undefined && !matchesInput(spec, values[key]))) throw new Error("Invalid composition input " + key + " at " + id);
      }
      const nextScope = { ...scope, pinPrefix: "compositions/" + name + "/", input: values, ids: { ...scope.ids, ...Object.fromEntries(Object.keys(definition.blocks).map(k => [k, k + "~" + prefix + "/" + encodeURIComponent(id + ":" + name)])) } };
      copy.slots.children = visit(definition.root, definition.blocks, prefix + "/" + encodeURIComponent(id + ":" + name), nextScope, [], [...definitions, name]);
      if (definition.output !== undefined) {
        const localIds = Object.fromEntries(Object.keys(definition.blocks).map(k => [k, k + "~" + prefix + "/" + encodeURIComponent(id + ":" + name)]));
        copy.bind = { ...copy.bind, value: scopeValue(definition.output, nextScope, localIds, getPath) };
      }
    }
    return [uid];
  }
  const roots = visit(doc.root, doc.blocks, "", { scope: {} }, [], []);
  let root = roots[0];
  if (roots.length !== 1) { root = "collection~root"; blocks[root] = { type: "stack", slots: { children: roots } }; }
  return { ...doc, root, blocks, resolved: doc.resolved ? { ...doc.resolved, blocks: pins } : undefined };
}

/** Check authoring errors on templates, including dormant definitions and
 * empty collections. Runtime expansion alone would hide those mistakes. */
export function advancedFindings(doc, baseValidate, isExpr, walkExpr, contractFor) {
  const errors = [];
  const fail = (at, code, msg) => errors.push({ at, code, msg });
  const definitions = doc.compositions || {};
  function checkBlocks(blocks, base) {
    const parent = new Map();
    for (const [id, b] of Object.entries(blocks || {})) for (const children of Object.values(b.slots || {})) for (const child of children) parent.set(child, id);
    function repeats(id) { const ids = new Set(), seen = new Set(); while (id && !seen.has(id)) { seen.add(id); if (blocks[id]?.repeat) ids.add(id); id = parent.get(id); } return ids; }
    for (const [id, b] of Object.entries(blocks || {})) {
      const at = base + "/" + id;
      const scope = repeats(id);
      function checkReference(arg) {
        const target = arg.split(".")[0];
        if ([...repeats(target)].some(r => !scope.has(r))) fail(at, "ambiguous-instance", "Reference to repeated block " + target + " must be inside the same repeat scope");
      }
      walkExpr([b.props, b.bind, b.on, b.watch, b.visible], (op, arg) => {
        if (op === "$block" && typeof arg === "string") checkReference(arg);
        if (op === "$tpl" && typeof arg === "string") for (const m of arg.matchAll(/\{\{\s*block\.([^}\s]+)\s*\}\}/g)) checkReference(m[1]);
      });
      for (const actions of Object.values(b.on || {})) for (const action of Array.isArray(actions) ? actions : []) { if (action.do === "call" && action.target !== "$self" && [...repeats(action.target)].some(r => !scope.has(r))) fail(at, "ambiguous-instance", "Call to a repeated block must be inside the same repeat scope"); }
      const c = contractFor ? contractFor(b.type) : null;
      if (c?.implements?.includes("kages/boundary-diagram@1")) {
        for (const finding of boundaryFindings(b.props || {})) fail(at + "/props", finding.code, finding.msg);
      }
      for (const [slot, children] of Object.entries(b.slots || {})) if (c?.slots?.[slot]?.max && children.some(child => blocks[child]?.repeat)) fail(at + "/slots/" + slot, "repeat-slot-limit", "Place repeated blocks inside an unbounded container to respect slot cardinality");
      if (b.repeat !== undefined) {
        const r = b.repeat;
        if (!object(r) || !own(r, "each") || (r.as !== undefined && (typeof r.as !== "string" || !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(r.as) || !safeKey(r.as))) || (r.key !== undefined && !safeKey(r.key)) || Object.keys(r).some(k => !["each", "as", "key"].includes(k))) fail(at + "/repeat", "bad-repeat", "repeat takes {each, as?: alias, key?: item path}");
        else if (!isExpr(r.each) && !Array.isArray(r.each)) fail(at + "/repeat/each", "bad-repeat", "repeat.each must be an array or expression");
      }
      walkExpr([b.props, b.bind, b.on, b.watch, b.visible, b.repeat?.each], (op, arg) => {
        const error = computationArgError(op, arg); if (error) fail(at, "bad-expr", error);
      });
      if (b.type === "composition") {
        const def = own(definitions, b.props?.name) ? definitions[b.props.name] : undefined;
        if (!def) { fail(at, "missing-composition", "Unknown composition " + b.props?.name); continue; }
        const values = b.props?.inputs || {};
        for (const [key, spec] of Object.entries(def.inputs || {})) {
          const value = values[key];
          if (spec.required && value === undefined && !own(b.bind || {}, "inputs") && spec.default === undefined) fail(at + "/props/inputs/" + key, "missing-input", "Composition requires " + key);
          if (value !== undefined && !isExpr(value) && !matchesInput(spec, value)) fail(at + "/props/inputs/" + key, "input-type", "Input " + key + " should be " + spec.type);
        }
        for (const key of Object.keys(values)) if (!own(def.inputs || {}, key)) fail(at + "/props/inputs/" + key, "unknown-input", "Unknown composition input " + key);
      }
    }
  }
  if (doc.compositions !== undefined && !object(doc.compositions)) fail("/compositions", "bad-composition", "compositions must be an object");
  checkBlocks(doc.blocks, "/blocks");
  for (const [name, def] of Object.entries(definitions)) {
    const at = "/compositions/" + name;
    if (typeof name !== "string" || !/^[a-z][a-zA-Z0-9_-]{0,47}$/.test(name) || !safeKey(name) || !object(def) || !object(def.blocks) || !object(def.inputs) || typeof def.root !== "string") { fail(at, "bad-composition", "Composition needs typed inputs, root and blocks"); continue; }
    for (const [key, spec] of Object.entries(def.inputs)) if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/.test(key) || !safeKey(key) || !object(spec) || !["string", "number", "boolean", "array", "object"].includes(spec.type) || (spec.default !== undefined && !matchesInput(spec, spec.default))) fail(at + "/inputs/" + key, "bad-input", "Inputs need a safe name, JSON type and compatible default");
    if (def.outputType && (!object(def.outputType) || typeof def.outputType.type !== "string" || !def.outputType.type.split("|").every(t => ["string", "number", "boolean", "array", "object", "null"].includes(t)))) fail(at + "/outputType", "bad-output", "Output needs a JSON type");
    let outputId = "compositionOutput"; while (own(def.blocks, outputId)) outputId += "X";
    const check = def.output === undefined ? { ...doc, root: def.root, blocks: def.blocks } : { ...doc, root: outputId, blocks: { ...def.blocks, [outputId]: { type: "composition", props: { name }, bind: { value: def.output }, slots: { children: [def.root] } } } };
    const result = baseValidate({ ...check, compositions: undefined });
    for (const e of result.errors) fail(e.at === "/blocks/" + outputId ? at + "/output" : at + e.at, e.code, e.msg);
    checkBlocks(def.blocks, at + "/blocks");
    walkExpr([def.blocks, def.output], (op, arg) => { if (op === "$input" && typeof arg === "string" && !own(def.inputs, arg.split(".")[0])) fail(at, "unknown-input", "Undeclared $input " + arg); });
    walkExpr(def.output, (op, arg) => { const error = computationArgError(op, arg); if (error) fail(at + "/output", "bad-expr", error); });
  }
  const colors = new Map();
  function visitDefinition(name, chain) {
    if (colors.get(name) === 1) { fail("/compositions/" + name, "composition-cycle", "Recursive composition: " + [...chain, name].join(" → ")); return; }
    if (colors.get(name) === 2 || !own(definitions, name)) return;
    colors.set(name, 1);
    for (const block of Object.values(definitions[name]?.blocks || {})) if (block.type === "composition") visitDefinition(block.props?.name, [...chain, name]);
    colors.set(name, 2);
  }
  for (const name of Object.keys(definitions)) visitDefinition(name, []);
  return errors;
}

/** Input contracts accept JSON values only; expressions are checked after they
 * resolve as well, so a state update cannot bypass a reusable component's type. */
export function matchesInput(spec, value) {
  return typeof spec.type === "string" && spec.type.split("|").some(type => type === "null" ? value === null : value != null && (type === "array" ? Array.isArray(value) : type === "object" ? object(value) : type === "number" ? finite(value) : typeof value === type)) && (!spec.enum || spec.enum.includes(value));
}

/** Fail closed on structured drawings: dropping an unknown endpoint would turn
 * an invalid architecture into a plausible but false picture. Geometry is
 * bounded before either the oracle or renderer consumes it. */
export function boundaryFindings(p) {
  const out = [], ids = new Map(), rectangles = [];
  let rectangleCount = 0, overBudget = false;
  const fail = (code, msg) => out.push({ code, msg });
  const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 20000;
  // All drawing records are the content contract too. A misspelled field
  // otherwise validates as an empty box or drops an edge label without notice.
  const keys = (value, allowed, at) => { for (const key of Object.keys(value)) if (!allowed.includes(key)) fail('boundary-content', at + ': unknown key ' + key); };

  const list = (v, name, max) => {
    if (!Array.isArray(v) || v.length > max) { fail('boundary-geometry', name + ' must be an array of at most ' + max); return []; }
    return v;
  };
  if (!object(p) || !num(p.width) || !num(p.height) || p.width < 100 || p.height < 100) return [{ code: 'boundary-geometry', msg: 'Canvas width and height must be finite, from 100 to 20000' }];
  keys(p, ['label','width','height','zones','cards','edges','caption'], 'drawing');
  function rect(r, parent, at, depth, ancestors = [], zone = false) {
    // Pairwise overlap work must be bounded even for deeply nested, tiny boxes.
    // Excess input is an error, never a silently truncated successful drawing.
    if (++rectangleCount > 2000) { if (!overBudget) fail('boundary-geometry', 'At most 2000 rectangles per drawing'); overBudget = true; return; }
    if (!object(r)) { fail('boundary-geometry', at + ' must be an object'); return; }
    keys(r, ['id','x','y','width','height','label','title','subtitle','lines','rules','children','style','outline','palette','header'], at);
    if (r.header !== undefined && typeof r.header !== 'boolean') fail('boundary-content', at + ': header must be true or false');
    if (typeof r.id !== 'string' || !/^[a-zA-Z][\w-]{0,79}$/.test(r.id) || ids.has(r.id)) fail('boundary-id', at + ' requires a unique safe id');
    else ids.set(r.id, { x: parent.x + r.x, y: parent.y + r.y, width: r.width, height: r.height });
    if (!['x', 'y', 'width', 'height'].every(k => num(r[k])) || r.x < 0 || r.y < 0 || r.width <= 0 || r.height <= 0 || r.x + r.width > parent.width || r.y + r.height > parent.height) fail('boundary-geometry', at + ' must fit inside its parent with finite positive dimensions');
    if (!zone && typeof r.id === 'string' && ['x','y','width','height'].every(k=>num(r[k]))) rectangles.push({id:r.id,x:parent.x+r.x,y:parent.y+r.y,width:r.width,height:r.height,ancestors});
    for (const k of ['title', 'subtitle', 'label']) if (r[k] !== undefined && typeof r[k] !== 'string') fail('boundary-content', at + '.' + k + ' must be text');
    if (r.outline !== undefined && !['muted', 'strong'].includes(r.outline)) fail('boundary-content', at + ' has unknown outline token');
    if (r.style !== undefined && !['solid', 'dashed', 'dotted'].includes(r.style)) fail('boundary-content', at + ' has unknown outline style');
    if (r.palette !== undefined && !['inherit', 'ocean', 'mint', 'violet', 'amber', 'rose'].includes(r.palette)) fail('boundary-content', at + ' has unknown palette');
    for (const line of list(r.lines === undefined ? [] : r.lines, at + '.lines', 200)) {
      if (object(line)) { keys(line, ['text','y','x','font','emphasis','align'], at + '.lines'); if (line.align !== undefined && !['start','end'].includes(line.align)) fail('boundary-content', at + ': unknown line align'); if (line.emphasis !== undefined && !['normal','accent'].includes(line.emphasis)) fail('boundary-content', at + ': unknown line emphasis'); }
      if (!object(line) || typeof line.text !== 'string' || !line.text.trim() || !num(line.y) || line.y < 0 || line.y > r.height || (line.x !== undefined && (!num(line.x) || line.x < 0 || line.x >= r.width)) || (line.font !== undefined && !['sans', 'mono'].includes(line.font))) fail('boundary-content', at + ' lines need text, a baseline inside the card, and sans/mono font');
    }
    for (const y of list(r.rules === undefined ? [] : r.rules, at + '.rules', 100)) if (!num(y) || y < 0 || y > r.height) fail('boundary-geometry', at + ' rule must fit inside card');
    const children = list(r.children === undefined ? [] : r.children, at + '.children', 200);
    if (depth >= 4 && children.length) fail('boundary-geometry', 'Child nesting is limited to four levels');
    else for (const child of children) rect(child, { x: parent.x + r.x, y: parent.y + r.y, width: r.width, height: r.height }, at + '.children', depth + 1, [...ancestors, r.id]);
  }
  const zones = list(p.zones === undefined ? [] : p.zones, 'zones', 100), cards = list(p.cards, 'cards', 200);
  if (!zones.length && !cards.length) fail('boundary-geometry', 'A drawing needs at least one zone or card');
  for (const zone of zones) rect(zone, { x: 0, y: 0, width: p.width, height: p.height }, 'zone', 0, [], true);
  for (const card of cards) rect(card, { x: 0, y: 0, width: p.width, height: p.height }, 'card', 0);
  // Containment is intentional; unrelated opaque cards are not. Zones are
  // absent from this set because their boundaries deliberately enclose cards.
  if (!overBudget) overlap: for (let i=0;i<rectangles.length;i++) for (let j=i+1;j<rectangles.length;j++) {
    const a=rectangles[i], b=rectangles[j];
    if (a.ancestors.includes(b.id) || b.ancestors.includes(a.id)) continue;
    if (a.x < b.x+b.width && a.x+a.width > b.x && a.y < b.y+b.height && a.y+a.height > b.y) { fail('boundary-overlap', 'Non-nested rectangles overlap: '+a.id+' and '+b.id); break overlap; }
  }
  for (const e of list(p.edges === undefined ? [] : p.edges, 'edges', 400)) {
    if (!object(e)) { fail('boundary-endpoint', 'Edge must be an object'); continue; }
    keys(e, ['from','to','fromSide','toSide','fromPort','toPort','via','style','palette','arrows','label','labelX','labelY'], 'edge');
    if (e.label === undefined && (e.labelX !== undefined || e.labelY !== undefined)) fail('boundary-content', 'Edge label positions require label text');
    if (!ids.has(e.from) || !ids.has(e.to)) fail('boundary-endpoint', 'Unknown card or child endpoint');
    for (const key of ['fromSide', 'toSide']) if (!['left', 'right', 'top', 'bottom'].includes(e[key])) fail('boundary-endpoint', key + ' must name a side');
    for (const key of ['fromPort', 'toPort']) if (e[key] !== undefined && (!num(e[key]) || e[key] < 0 || e[key] > 1)) fail('boundary-geometry', key + ' must be between 0 and 1');
    for (const pt of list(e.via === undefined ? [] : e.via, 'via', 100)) if (!Array.isArray(pt) || pt.length !== 2 || !pt.every(num) || pt[0] < 0 || pt[1] < 0 || pt[0] > p.width || pt[1] > p.height) fail('boundary-geometry', 'Waypoints must be finite [x,y] within the canvas');
    if (e.label !== undefined && (typeof e.label !== 'string' || !e.label.trim() || !num(e.labelX) || !num(e.labelY) || e.labelX < 0 || e.labelY < 0 || e.labelX > p.width || e.labelY > p.height)) fail('boundary-geometry', 'Edge labels need text and finite labelX/labelY within the canvas');
    if (e.style !== undefined && !['solid', 'dashed', 'dotted'].includes(e.style)) fail('boundary-content', 'Unknown edge style');
    if (e.arrows !== undefined && !['none', 'end', 'both'].includes(e.arrows)) fail('boundary-content', 'Unknown arrow mode');
    if (e.palette !== undefined && !['inherit', 'ocean', 'mint', 'violet', 'amber', 'rose'].includes(e.palette)) fail('boundary-content', 'Unknown edge palette');
    // Arrowheads need a direction. Reject repeated adjacent points instead of
    // letting a zero-length first/last segment silently remove one arrowhead.
    if (ids.has(e.from) && ids.has(e.to) && Array.isArray(e.via === undefined ? [] : e.via)) {
      const point = (id, side, port) => { const b=ids.get(id),t=port === undefined ? .5 : port;return side==='left'?[b.x,b.y+b.height*t]:side==='right'?[b.x+b.width,b.y+b.height*t]:side==='top'?[b.x+b.width*t,b.y]:[b.x+b.width*t,b.y+b.height]; };
      const points=[point(e.from,e.fromSide,e.fromPort),...(e.via || []),point(e.to,e.toSide,e.toPort)];
      if (points.every(p=>Array.isArray(p)&&p.length===2&&p.every(num))) for (let i=1;i<points.length;i++) if (points[i][0]===points[i-1][0]&&points[i][1]===points[i-1][1]) { fail('boundary-geometry','Route segments must have nonzero length'); break; }
    }

  }
  return out;
}
