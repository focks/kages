/* System boundaries need stable spatial relationships, heterogeneous content and
 * named child endpoints. A separate role preserves every existing diagram's
 * placement. Only trusted renderer code builds SVG; document strings stay text.
 * See oracle/boundary.feature. */
  function CoreBoundaryDiagram(props) {
    // __fit comes only from the 1.1.0 wrapper; validate the author's drawing without it, since the
    // drawing contract (rightly) refuses unknown keys.
    // __refined (1.2.0) implies __fit and switches to the page's own tokens, rounded cards and fine strokes.
    var refined = !!props.__refined, fit = refined || !!props.__fit;
    var p = fit ? Object.keys(props).reduce(function (o, k) { if (k !== "__fit" && k !== "__refined") o[k] = props[k]; return o; }, {}) : props;
    var errors = boundaryFindings(p);
    if (errors.length) return h("div", { className: "kg-boundary__error", role: "alert" }, "Invalid boundary diagram: " + errors.map(function (e) { return e.msg; }).join("; "));
    var boxes = Object.create(null);
    function index(r, x, y) {
      boxes[r.id] = { x: x + r.x, y: y + r.y, width: r.width, height: r.height };
      (r.children || []).forEach(function (c) { index(c, x + r.x, y + r.y); });
    }
    (p.zones || []).concat(p.cards).forEach(function (r) { index(r, 0, 0); });
    function dash(style) { return style === "dashed" ? "8 6" : style === "dotted" ? "3 5" : undefined; }
    function point(id, side, port) {
      var b = boxes[id], t = port === undefined ? .5 : port;
      return side === "left" ? [b.x, b.y + b.height * t] : side === "right" ? [b.x + b.width, b.y + b.height * t] : side === "top" ? [b.x + b.width * t, b.y] : [b.x + b.width * t, b.y + b.height];
    }
    function arrow(tip, prev, key) {
      var dx = tip[0] - prev[0], dy = tip[1] - prev[1], length = Math.sqrt(dx * dx + dy * dy);
      if (!length) return null;
      dx /= length; dy /= length;
      var L = refined ? 10 : 19, W = refined ? 5 : 9;
      return h("polygon", { key: key, points: tip.join(",") + " " + [tip[0] - dx * L - dy * W, tip[1] - dy * L + dx * W].join(",") + " " + [tip[0] - dx * L + dy * W, tip[1] - dy * L - dx * W].join(","), fill: "currentColor" });
    }
    function card(r, nested, zone) {
      return h("g", { key: r.id, transform: "translate(" + r.x + " " + r.y + ")", className: "kg-boundary__" + (zone ? "zone" : nested ? "cell" : "card") + (r.outline ? " kg-boundary__outline-" + r.outline : "") + " kg-palette-" + regionPalette(r.palette) },
        h("rect", { width: r.width, height: r.height, rx: refined ? (zone ? 10 : nested ? 6 : 8) : undefined, strokeDasharray: zone ? ((r.style === undefined || r.style === "dashed") ? "8 7" : dash(r.style)) : r.style === "dashed" ? "4 4" : dash(r.style) }),
        // A header band shades the title row of a table-like card (1.2.0 only), with rounded top corners to match.
        refined && r.header && !zone ? h("path", { className: "kg-boundary__header", d: "M0 46 V8 A8 8 0 0 1 8 0 H" + (r.width - 8) + " A8 8 0 0 1 " + r.width + " 8 V46 Z" }) : null,
        refined && r.header && !zone ? h("line", { x1: 0, x2: r.width, y1: 46, y2: 46, className: "kg-boundary__rule" }) : null,
        r.label ? h("text", { x: 16, y: 24, className: "kg-boundary__zone-label" }, r.label) : null,
        r.title ? h("text", { x: 20, y: 33, className: "kg-boundary__title" }, r.title) : null,
        r.subtitle ? h("text", { x: 20, y: 59, className: "kg-boundary__mono" }, r.subtitle) : null,
        (r.rules || []).map(function (y, i) { return h("line", { key: "r" + i, x1: 20, x2: r.width - 20, y1: y, y2: y, className: "kg-boundary__rule" }); }),
        (r.lines || []).map(function (line, i) { var end = refined && line.align === "end"; return h("text", { key: "l" + i, x: line.x === undefined ? (end ? r.width - (nested ? 14 : 20) : nested ? 14 : 20) : line.x, y: line.y, textAnchor: end ? "end" : undefined, className: (line.font === "sans" ? "kg-boundary__sans" : "kg-boundary__mono") + (line.emphasis === "accent" ? " kg-boundary__line--accent" : "") }, line.text); }),
        (r.children || []).map(function (child) { return card(child, true, false); }));
    }
    var routes = (p.edges || []).map(function (e, i) {
      var pts = [point(e.from, e.fromSide, e.fromPort)].concat(e.via || [], [point(e.to, e.toSide, e.toPort)]), arrows = e.arrows || "end";
      return h("g", { key: i, className: "kg-boundary__edge kg-palette-" + regionPalette(e.palette) },
        h("polyline", { points: pts.map(function (pt) { return pt.join(","); }).join(" "), fill: "none", stroke: "currentColor", strokeWidth: refined ? 1.5 : 2.5, strokeDasharray: dash(e.style) }),
        arrows !== "none" ? arrow(pts[pts.length - 1], pts[pts.length - 2], "end") : null,
        arrows === "both" ? arrow(pts[0], pts[1], "start") : null);
    });
    return h("figure", { className: "kg-boundary" + (fit ? " kg-boundary--fit" : "") + (refined ? " kg-boundary--refined" : ""), "aria-label": p.label },
      h("div", { className: "kg-boundary__viewport", tabIndex: 0, role: "region", "aria-label": p.label + "; scroll to inspect the full drawing" },
        // 1.1 (__fit) hands sizing to CSS through --kg-bw: centred, scaled down to fit its column, never below 72%.
        h("svg", { viewBox: "0 0 " + p.width + " " + p.height, style: fit ? { "--kg-bw": p.width + "px" } : { width: p.width, minWidth: p.width }, "aria-label": p.label, role: "group" },
          h("title", null, p.label), h("rect", { width: p.width, height: p.height, className: "kg-boundary__ground" }),
          (p.zones || []).map(function (z) { return card(z, false, true); }), p.cards.map(function (r) { return card(r, false, false); }), routes,
          (p.edges || []).map(function (e, i) { return e.label ? h("text", { key: i, x: e.labelX, y: e.labelY, className: "kg-boundary__edge-label kg-palette-" + regionPalette(e.palette) }, e.label) : null; }))),
      p.caption ? h("figcaption", null, p.caption) : null);
  }
  // A bounded recursive schema exposes the same four child levels that the
  // validator supports, without an unbounded JSON-schema reference or markup.
  var BOUNDARY_LINE = S("object", { requiredKeys: ["text", "y"], properties: { text: S("string"), y: S("number", { description: "Baseline in parent-relative canvas units" }), x: S("number"), font: S("string", { enum: ["mono", "sans"] }), emphasis: S("string", { enum: ["normal", "accent"], description: "Explicit semantic accent; normal text is never inferred from position" }), align: S("string", { enum: ["start", "end"], description: "1.2.0: end right-aligns the line to the card's inner edge (x is then the end point)" }) } });
  function boundaryRectangleSpec(depth) {
    var properties = { id: S("string"), x: S("number"), y: S("number"), width: S("number"), height: S("number"), label: S("string"), title: S("string"), subtitle: S("string"), lines: S("array", { items: BOUNDARY_LINE }), rules: S("array", { items: S("number") }), style: S("string", { enum: ["solid", "dashed", "dotted"] }), outline: S("string", { enum: ["muted", "strong"] }), palette: S("string", { enum: REGION_PALETTES }), header: S("boolean", { description: "1.2.0: shade the title row (to y 46), for table-like cards" }) };
    if (depth) properties.children = S("array", { items: boundaryRectangleSpec(depth - 1), description: "Child rectangles use coordinates relative to this rectangle" });
    return S("object", { requiredKeys: ["id", "x", "y", "width", "height"], properties: properties });
  }
  var BOUNDARY_EDGE = S("object", { requiredKeys: ["from", "to", "fromSide", "toSide"], properties: { from: S("string"), to: S("string"), fromSide: S("string", { enum: ["left", "right", "top", "bottom"] }), toSide: S("string", { enum: ["left", "right", "top", "bottom"] }), fromPort: S("number"), toPort: S("number"), via: S("array", { items: S("array", { items: S("number") }), description: "Canvas-coordinate [x,y] waypoints; consecutive route points must differ" }), style: S("string", { enum: ["solid", "dashed", "dotted"] }), palette: S("string", { enum: REGION_PALETTES }), arrows: S("string", { enum: ["none", "end", "both"] }), label: S("string"), labelX: S("number"), labelY: S("number") } });
  interfaces["kages/boundary-diagram@1"] = {
    role: "boundary-diagram", summary: "Authored system boundaries with nested cards, selectable text and routed child endpoints.",
    props: { label: S("string", { required: true }), width: S("number", { required: true }), height: S("number", { required: true }), zones: S("array", { items: boundaryRectangleSpec(4) }), cards: S("array", { required: true, items: boundaryRectangleSpec(4) }), edges: S("array", { items: BOUNDARY_EDGE }), caption: S("string") }, slots: {}, events: {}, outputs: []
  };
  core["boundary-diagram"] = contract("core", "boundary-diagram", "1.0.0", "kages/boundary-diagram@1", CoreBoundaryDiagram, {
    tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "line-control", "accent", "wire", "accent-soft", "focus"],
    agent: { use: "Use when spatial boundaries, heterogeneous cards and nested endpoints carry meaning; use diagram for auto layout. Static only. width/height are canvas units (100..20000). zones/cards: {id,x,y,width,height,label?,title?,subtitle?,lines?:[{text,y,x?,font?:mono|sans,emphasis?:normal|accent}],rules?:[y],children?:[same rectangle],style?:solid|dashed|dotted,outline?:muted|strong,palette?:inherit|ocean|mint|violet|amber|rose}. Children use parent-relative coordinates; globally unique IDs, at most four child levels and 2000 rectangles total. At least one zone or card is required. Sibling and non-nested cards/cells must not overlap; zones are exempt. Keep text clear of later child rectangles. Card title baseline 33, subtitle 59, inset 20; cell inset 14. zones default to dashed outlines and uppercase mono labels; style overrides the outline. Unknown nested keys and zero-length route segments are errors. Use per-line emphasis:accent only where meaningful. edges: {from,to,fromSide,toSide,fromPort?,toPort?,via?:[[x,y]],style?,palette?,arrows?:none|end|both,label?,labelX?,labelY?}. Sides left/right/top/bottom, ports 0..1 along the side (default .5); via and label positions are canvas coordinates. Route orthogonally through gutters. Every endpoint must exist, including children. Text is literal, never HTML/SVG markup. Match line baselines and card dimensions to the content; no truncation. Phone uses contained keyboard-accessible horizontal scroll at original text size. Example: reference/examples/system-boundary-example.kage.json in the full example library. The technical palette applies only without a workspace design; pinned workspace colours take precedence." }
  });
  // 1.1.0: a fixed-size canvas sat pinned to the left of its column and was cut off on narrower pages. The
  // drawing now centres and scales down to fit (no smaller than 72%, which keeps 14px labels near 10px); below
  // that it scrolls, and phones keep the original-size scroll. Documents pinned to 1.0.0 render as before.
  function CoreBoundaryDiagramV2(p) { return h(CoreBoundaryDiagram, Object.assign({}, p, { __fit: true })); }
  var boundaryBase = contracts[core["boundary-diagram"]];
  core["boundary-diagram"] = contract("core", "boundary-diagram", "1.1.0", boundaryBase.implements[0], CoreBoundaryDiagramV2, { props: boundaryBase.props, tokens: boundaryBase.tokens, agent: { use: boundaryBase.agent.use + " On wider screens the drawing centres in its column and scales down to fit, to no less than 72%; size the canvas to the page (about 1100-1300 units on a wide page, 700 on a reading page) so it reads at full size. labelX/labelY place the start and baseline of an edge label, not its centre; keep labels out of gaps narrower than their text. caption states the figure's claim." } });
  Object.assign(freeFlowExports, { CoreBoundaryDiagramV2: CoreBoundaryDiagramV2 });
  Object.assign(freeFlowExports, { CoreBoundaryDiagram: CoreBoundaryDiagram });
  // 1.2.0: drawings looked like a separate technical canvas (own blue-grey palette, square boxes, 2.5px strokes,
  // large arrowheads, 21px bold titles) beside pages drawn in the system's tokens. They now use the page's own
  // tokens, rounded cards, 1px outlines, 1.5px edges, small arrowheads and calmer type, plus a header band and
  // right-aligned lines for table-like cards. Documents pinned to 1.0.0 or 1.1.0 render as before.
  function CoreBoundaryDiagramV3(p) { return h(CoreBoundaryDiagram, Object.assign({}, p, { __refined: true })); }
  var boundaryFit = contracts[core["boundary-diagram"]];
  core["boundary-diagram"] = contract("core", "boundary-diagram", "1.2.0", boundaryFit.implements[0], CoreBoundaryDiagramV3, { props: boundaryFit.props, tokens: boundaryFit.tokens, agent: { use: boundaryFit.agent.use + " 1.2.0 draws in the page's own colours with rounded cards and fine strokes; titles are about 10 canvas units per character and mono lines about 8.5. header:true shades a card's title row (put the first line at y 74 or below); a line with align:end sits against the card's right inner edge, for a type or value column." } });
  Object.assign(freeFlowExports, { CoreBoundaryDiagramV3: CoreBoundaryDiagramV3 });
