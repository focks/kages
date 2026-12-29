// Extensions are compiled into the reference's closure before inheritance is
// resolved. Loading a second registry would let the validator accept blocks
// the oracle renderer cannot resolve. Both goldens and the served bundle must
// consume these same bytes. See oracle/free-flow.feature.
import { existsSync, readFileSync } from "node:fs";

/** Resolve a reference-oracle file. A local originals/ checkout wins (it is the
 * source of truth); otherwise fall back to the tracked reference/ snapshot so a
 * fresh clone can run build:ds. The snapshot is byte-identical to the pristine
 * oracle (recovered from the first commit), and a rebuild from it must
 * reproduce the served bundle exactly. */
export function referenceFile(rel) {
  const live = "originals/" + rel;
  return readFileSync(existsSync(live) ? live : "reference/" + rel, "utf8");
}

/** Keep the original contracts unchanged while giving the oracle and browser
 * the same additional implementations. Fail on a moved anchor rather than
 * silently shipping a bundle with missing roles. */
/** The html sources are heavily commented for reviewers; the browser needs none
 * of it, and the bundle has a gzip budget. Only whole-line comments are
 * dropped, which in these files never sit inside a string or regex. */
function withoutLineComments(path) {
  return readFileSync(path, "utf8").replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm, "").replace(/^[ \t]*\/\/.*\n/gm, "");
}

export function referenceBundle() {
  let source = referenceFile("project/components/bundle.js");
  const additions = readFileSync("src/engine/slides.js", "utf8").replace(/^export /gm, "") + "\n" + readFileSync("src/design-system/free-flow.js", "utf8") + "\n" + readFileSync("src/design-system/presentation.js", "utf8") + "\n" + readFileSync("src/design-system/expressive.js", "utf8") + "\n" + readFileSync("src/design-system/diagrams.js", "utf8") + "\n" + readFileSync("src/design-system/rich.js", "utf8") + "\n" + readFileSync("src/design-system/apps.js", "utf8") + "\n" + readFileSync("src/design-system/deck.js", "utf8") + "\n" + readFileSync("src/design-system/slides.js", "utf8") + "\n" + readFileSync("src/design-system/charts.js", "utf8") + "\n" + readFileSync("src/design-system/content.js", "utf8") + "\n" + readFileSync("src/design-system/forms.js", "utf8") + "\n" + readFileSync("src/design-system/guides.js", "utf8") + "\n" + readFileSync("src/design-system/polish.js", "utf8") + "\n" + readFileSync("src/design-system/plot.js", "utf8") + "\n" + readFileSync("src/design-system/graph.js", "utf8") + "\n" + readFileSync("src/design-system/statistical.js", "utf8") + "\n" + readFileSync("src/design-system/data-import.js", "utf8") + "\n" + readFileSync("src/design-system/sharp.js", "utf8") + "\n" + readFileSync("src/design-system/boundary.js", "utf8") + "\n" + withoutLineComments("src/design-system/html.js") + "\n" + readFileSync("src/design-system/parity.js", "utf8");
  const capabilities = (readFileSync("src/engine/advanced.js", "utf8") + "\n" + withoutLineComments("src/engine/html.js")).replace(/^export /gm, "");
  const operations = readFileSync("src/design-system/advanced-oracle.js", "utf8");
  // Bundle consumers also discover exports through the design-system header.
  // A stale manifest would hide roles that work in the runtime and catalog.
  const manifest = /^\/\* @ds-bundle: (.+) \*\//.exec(source);
  if (!manifest) throw new Error("Reference bundle manifest missing");
  const metadata = JSON.parse(manifest[1]);
  for (const match of additions.matchAll(/\b(Core[A-Z]\w*): Core[A-Z]\w*/g)) {
    metadata.components.push({ name: match[1] });
  }
  source = source.replace(manifest[0], "/* @ds-bundle: " + JSON.stringify(metadata) + " */");
  for (const [anchor, insertion] of [
    ["  var api = {", capabilities + "\n" + operations + "\n  var api = {"],
    ["  var ledger = {", additions + "\n  var ledger = {"],
    ["  W.Kages = W.Kages || {};", "  Object.keys(freeFlowExports).forEach(function (name) { api[name] = freeFlowExports[name]; });\n  W.Kages = W.Kages || {};"],
  ]) {
    if (source.split(anchor).length !== 2) throw new Error("Reference bundle anchor changed: " + anchor);
    source = source.replace(anchor, insertion);
  }
  // The renderer expands from its live state on every render; expanding only
  // once at mount would leave filters and computed repeat lists frozen.
  const patches = [
    ['function renderBlock(id, seen) {', 'function renderBlock(id, seen, preview) {'],
    ['renderBlock(cid, nseen);', 'renderBlock(cid, nseen, preview);'],
    ['Object.keys(c.events).forEach(function (ev) { props[c.events[ev].handler]', 'Object.keys(c.events).forEach(function (ev) { if (preview) return; props[c.events[ev].handler]'],
    ['      props.key = id;', '      if (c.name === "slides") { props._frames = (b.slots.children || []).map(function (sid) { var frame = doc.blocks[sid].props || {}; return {id:sid,title:frame.title,notes:frame.notes,layout:frame.layout}; }); props._presentation = p.presentation; props._fill = p.fill; props._renderSlide = function (index, readonly) { return renderBlock(b.slots.children[index], nseen, readonly); }; }\n      props.key = id;'],
    ['"data-block": id, "data-type": rr.ref', '"data-block": preview ? undefined : id, "data-preview-block": preview ? id : undefined, "data-type": rr.ref'],
    // A set/toggle path may be an expression (a repeated row writes to list.<index>.field); an invalid one writes nothing.
    ['        case "set": setPath(draft.state, a.path, evaluate(a.value, ctx)); break;\n        case "toggle": setPath(draft.state, a.path, !getPath(draft.state, a.path)); break;', '        case "set": case "toggle": { var wp = actionPath(a.path, ctx, evaluate); if (wp === null) { log.push({ level: "error", msg: a.do + ": the path is not a state path" }); break; } setPath(draft.state, wp, a.do === "set" ? evaluate(a.value, ctx) : !getPath(draft.state, wp)); break; }'],
    // `watch` handlers run after the transaction on the same draft, bounded like the pure engine.
    ["      runActions(doc, sysId, (b.on || {})[evName], draft, id, payload, log);\n      logRef.current", "      runActions(doc, sysId, (b.on || {})[evName], draft, id, payload, log);\n      (function () { var prev = clone(state); for (var round = 0; round < WATCH_ROUNDS; round++) { var fired = watchedActions(doc, prev, draft.state, getPath); if (!fired.length) return; prev = clone(draft.state); fired.forEach(function (f) { runActions(doc, sysId, f[1], draft, f[0], {}, log); }); } })();\n      logRef.current"],
    ["    var ctx = makeCtx(doc, sysId, state, locals);", "    try { doc = expandDocument(doc, makeCtx(doc, sysId, state, locals), evaluate, getPath, function (d) { return makeCtx(d, sysId, state, merge(initLocals(d, sysId), locals)); }); } catch (e) { return h(Missing, { id: 'collection', msg: e.message }); }\n    locals = merge(initLocals(doc, sysId), locals);\n    var ctx = makeCtx(doc, sysId, state, locals);"],
    ["[b.props, b.bind, b.visible, b.on]", "[b.props, b.bind, b.visible, b.on, b.watch, b.repeat && b.repeat.each]"],
    ["if (isExpr(x)) fn(Object.keys(x)[0], x[Object.keys(x)[0]]); for", "if (isExpr(x)) fn(Object.keys(x)[0], x[Object.keys(x)[0]]); if (Object.keys(x)[0] === '$literal') return; for"],
    ["busy[id] = false; cache[id] = out; return out;", "var outputType = b.type === 'composition' && doc.compositions && doc.compositions[b.props.name] && doc.compositions[b.props.name].outputType; if (outputType && !matchesInput(outputType, out.value)) throw new Error('Invalid composition output at ' + id);\n      busy[id] = false; cache[id] = out; return out;"],
  ];
  for (const [anchor, replacement] of patches) {
    if (source.split(anchor).length !== 2) throw new Error("Reference capability anchor changed: " + anchor);
    source = source.replace(anchor, replacement);
  }
  // Additive roles change catalog capabilities, so every inheriting system
  // advertises a minor release; the existing component refs stay immutable.
  source = source.replace('version: "1.4.0", className: "kg-sys-core"', 'version: "1.27.0", className: "kg-sys-core"')
    .replace('version: "2.1.0", className: "kg-sys-ledger"', 'version: "2.24.0", className: "kg-sys-ledger"')
    .replace('version: "1.0.0", className: "kg-sys-atelier"', 'version: "1.23.0", className: "kg-sys-atelier"');
  return source;
}
