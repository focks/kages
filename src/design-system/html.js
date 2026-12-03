/* The html block's renderer. sanitizeHtml (src/engine/html.js, spliced into
 * this bundle) turns the author's markup into an allowlisted JSON tree; this
 * builds React elements from it. No markup ever reaches innerHTML, so the
 * browser never parses author HTML: text stays text nodes and React sets each
 * attribute on its own. Re-sanitizing on every render means a stored version
 * that predates today's rules, or a hand-edited store, still shows nothing
 * hostile. See oracle/html.feature. */

  var HTML_REACT_NAMES = { colspan: "colSpan", rowspan: "rowSpan", datetime: "dateTime" };
  function htmlCamel(property) { return property.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }

  function CoreHtml(p) {
    // useId is per mounted occurrence, never from props, so a block referenced
    // twice, repeated or inside a composition used twice still gets unique DOM
    // ids, and authors cannot choose (or spoof) the namespace.
    var occurrence = String(R().useId()).toLowerCase().replace(/[^a-z0-9]/g, "");
    var wrapper = { className: "kg-html", role: p.label ? "region" : undefined, "aria-label": p.label || undefined };
    if (typeof p.markup !== "string") return h("div", wrapper, h("p", { className: "kg-missing", role: "alert" }, HTML_REFUSAL));
    var result = sanitizeHtml(p.markup);
    var prefix = "kg-html-" + occurrence + "-", ids = Object.create(null);
    (function collect(list, from) { for (var k = from; k < list.length; k++) if (typeof list[k] !== "string") { if (list[k][1].id) ids[list[k][1].id] = true; collect(list[k], 2); } })(result.nodes, 0);
    function build(node, key) {
      if (typeof node === "string") return node;
      var tag = node[0], attrs = node[1], props = { key: key };
      Object.keys(attrs).forEach(function (name) {
        var value = attrs[name];
        if (name === "class") props.className = value.split(" ").map(function (w) { return "kg-html__" + w; }).join(" ");
        else if (name === "id") props.id = prefix + value;
        else if (name === "style") { var style = {}; Object.keys(value).forEach(function (k) { style[htmlCamel(k)] = value[k]; }); props.style = style; }
        else if (name === "href") props.href = value.charAt(0) === "#" && ids[value.slice(1)] ? "#" + prefix + value.slice(1) : value;
        else props[HTML_REACT_NAMES[name] || name] = value;
      });
      // rel, target and referrer are the renderer's, never the author's.
      if (tag === "a") {
        props.rel = "noopener noreferrer nofollow ugc";
        props.referrerPolicy = "no-referrer";
        if (/^[a-z][a-z0-9+.-]*:/i.test(props.href || "")) props.target = "_blank";
      }
      // An anonymous CORS fetch sends no cookies or HTTP auth to any other
      // origin, including across redirects; no-referrer hides the page URL.
      if (tag === "img") { props.crossOrigin = "anonymous"; props.referrerPolicy = "no-referrer"; props.loading = "lazy"; props.decoding = "async"; }
      var children = [];
      for (var i = 2; i < node.length; i++) children.push(build(node[i], i));
      return children.length ? h.apply(null, [tag, props].concat(children)) : h(tag, props);
    }
    var hostile = result.removed.some(function (r) { return r.severity === "error"; });
    return h("div", wrapper,
      hostile ? h("p", { className: "kg-missing kg-html__notice" }, "Parts of this block were removed because they are not allowed.") : null,
      result.nodes.map(build));
  }

  interfaces["kages/html@1"] = {
    role: "html", summary: "Author markup for pasted rich text, with no script, style sheet, form, SVG or embed: an allowlisted subset of HTML rendered as plain elements.",
    props: { markup: S("string", { required: true }), label: S("string") },
    slots: {}, local: {}, events: {}, outputs: []
  };
  core.html = contract("core", "html", "1.0.0", "kages/html@1", CoreHtml, {
    tokens: ["ink", "ink-muted", "line", "accent", "sunken", "focus"],
    agent: {
      use: "Escape hatch for pasted rich text or vendor-formatted snippets when no block fits; prefer text, markdown, table, list and image. markup is a literal string (no expressions, bind or composition inputs) up to 100,000 characters. No scripts, style sheets, forms, SVG, iframes or embeds; links are https, mailto:, #fragment or /local. class takes only cols-2, cols-3, row, stack, center, muted, lead, small, note; inline style takes listed properties with bounded values; use var(--kg-*) colours so dark mode works. https images are fetched by the reader's browser: the image host learns the reader viewed the page, when, and their IP, so never use tracking URLs; html images need a CORS-enabled host, otherwise use the image block. Hostile content fails validation; h1 becomes h2 and unknown tags are unwrapped with a warning.",
      avoid: "Layouts, charts, controls or anything a block already does; markup computed from state."
    }
  });
  // sanitizeHtml is public so tests and hosts can compare trees with the Node build.
  Object.assign(freeFlowExports, { CoreHtml: CoreHtml, sanitizeHtml: sanitizeHtml });
