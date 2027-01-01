/* @ds-bundle: {"format":4,"namespace":"Kages","components":[{"name":"CoreShell"},{"name":"CoreSidebar"},{"name":"CoreDropdown"},{"name":"CoreTabs"},{"name":"CoreButton"},{"name":"CoreTextInput"},{"name":"CoreCard"},{"name":"CoreStack"},{"name":"CoreText"},{"name":"CoreBadge"},{"name":"CoreStat"},{"name":"CoreTable"},{"name":"LedgerSidebar"},{"name":"LedgerDropdown"},{"name":"LedgerTabs"},{"name":"LedgerButton"},{"name":"LedgerCard"},{"name":"LedgerStat"},{"name":"AtelierSidebar"},{"name":"AtelierDropdown"},{"name":"AtelierTabs"},{"name":"AtelierButton"},{"name":"AtelierCard"},{"name":"AtelierStat"},{"name":"KageRenderer"},{"name":"CorePage"},{"name":"CoreSection"},{"name":"CoreGrid"},{"name":"CoreSplit"},{"name":"CoreImage"},{"name":"CoreCode"},{"name":"CoreList"},{"name":"CoreDivider"},{"name":"CoreTextarea"},{"name":"CoreSlider"},{"name":"CoreCheckbox"},{"name":"CoreBarChart"},{"name":"CoreSectionV2"},{"name":"CoreComposition"},{"name":"CoreLink"},{"name":"CoreRichText"},{"name":"CoreTextField"},{"name":"CoreNumberInput"},{"name":"CoreDateInput"},{"name":"CoreChoice"},{"name":"CoreMultiselect"},{"name":"CoreForm"},{"name":"CoreScene"},{"name":"CoreDiagram"},{"name":"CoreLineChart"},{"name":"CoreScatterChart"},{"name":"CoreDiagramV2"},{"name":"CoreAreaChart"},{"name":"CoreDonutChart"},{"name":"CoreGauge"},{"name":"CoreSparkline"},{"name":"CoreHeatmap"},{"name":"CoreAlert"},{"name":"CoreAccordion"},{"name":"CoreStepper"},{"name":"CoreTimeline"},{"name":"CoreModal"},{"name":"CoreSwitch"},{"name":"CoreCombobox"},{"name":"CoreTree"},{"name":"CoreDataGrid"},{"name":"CoreKanban"},{"name":"CoreCalendar"},{"name":"CoreCarousel"},{"name":"CoreMarkdown"},{"name":"CoreMath"},{"name":"CoreDeck"},{"name":"CoreSlides"},{"name":"CoreSlide"},{"name":"CoreComboChart"},{"name":"CoreStackedBarChart"},{"name":"CoreFunnelChart"},{"name":"CoreTreemap"},{"name":"CoreSankey"},{"name":"CoreMap"},{"name":"CoreTabPanel"},{"name":"CoreCodeTabs"},{"name":"CoreAnchor"},{"name":"CoreToc"},{"name":"CoreVideo"},{"name":"CoreYoutube"},{"name":"CoreAudio"},{"name":"CoreGallery"},{"name":"CoreGlossary"},{"name":"CoreReferences"},{"name":"CoreDateRange"},{"name":"CoreFileUpload"},{"name":"CoreGuide"},{"name":"CoreDisclosure"},{"name":"CoreCanvas"},{"name":"CoreTableV2"},{"name":"CoreCartesianPlot"},{"name":"CoreGraphExplorer"},{"name":"CoreGraphExplorerV2"},{"name":"CoreHistogram"},{"name":"CoreBoxPlot"},{"name":"CoreWaterfall"},{"name":"CoreSmallMultiples"},{"name":"CoreCsvImport"},{"name":"CoreSourceStatus"},{"name":"CoreCanvasV2"},{"name":"CoreGuideV2"},{"name":"CorePreciseDiagram"},{"name":"CoreGraphExplorerV3"},{"name":"CoreGraphExplorerV4"},{"name":"CoreBoundaryDiagramV2"},{"name":"CoreBoundaryDiagram"},{"name":"CoreBoundaryDiagramV3"},{"name":"CoreHtml"},{"name":"CoreDiff"},{"name":"CoreCopy"},{"name":"CoreMotionPreview"}]} */
/*
 * Kages reference bundle.
 *   - 3 design systems (core, ledger, atelier) = token scope + component map
 *   - 24 component implementations, each with a machine-readable contract
 *   - 12 shared interfaces (kages/<role>@1) that make blocks portable across systems
 *   - KageRenderer: renders a Kage document (blocks + refs + state + actions)
 *   - validate(): static checks an agent runs before publishing a Kage
 * Plain classic script; reads window.React at call time; assigns window.Kages.
 */
(function () {
  "use strict";
  var W = window;
  function R() { return W.React; }
  function h() { var r = R(); return r.createElement.apply(r, arguments); }
  function cx() { var o = []; for (var i = 0; i < arguments.length; i++) if (arguments[i]) o.push(arguments[i]); return o.join(" "); }
  function fire(fn, payload) { if (typeof fn === "function") fn(payload || {}); }
  function initials(s) { s = String(s || "?"); var p = s.split(/\s+/); return (p.length > 1 ? p[0][0] + p[1][0] : s.slice(0, 2)).toUpperCase(); }
  function fmt(v, f) {
    if (v == null || v === "") return "";
    if (f === "number" && typeof v === "number") return v.toLocaleString("en-US");
    if (f === "currency" && typeof v === "number") return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    if (f === "percent" && typeof v === "number") return (v * 100).toFixed(1) + "%";
    return String(v);
  }
  function Chevron(p) {
    return h("svg", { width: 12, height: 12, viewBox: "0 0 12 12", "aria-hidden": "true", className: p.className, style: p.style },
      h("path", { d: p.dir === "left" ? "M7.5 2.5 4 6l3.5 3.5" : p.dir === "right" ? "M4.5 2.5 8 6 4.5 9.5" : "M2.5 4.5 6 8l3.5-3.5", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" }));
  }
  function useOutside(ref, open, close) {
    R().useEffect(function () {
      if (!open) return;
      function on(e) { if (ref.current && !ref.current.contains(e.target)) close(); }
      document.addEventListener("mousedown", on);
      return function () { document.removeEventListener("mousedown", on); };
    }, [open]);
  }
  var GAP = { "0": "0", "1": "var(--space-1)", "2": "var(--space-2)", "3": "var(--space-3)", "4": "var(--space-4)", "6": "var(--space-6)", "8": "var(--space-8)" };

  /* ============================== CORE ============================== */

  function CoreShell(p) {
    return h("div", { className: cx("kg-shell", p.className) },
      p.sidebar && p.sidebar.length ? h("div", { className: "kg-shell__side" }, p.sidebar) : null,
      h("div", { className: "kg-shell__body" },
        p.header && p.header.length ? h("header", { className: "kg-shell__header" }, p.header) : null,
        h("main", { className: "kg-shell__main" }, p.main || p.children)));
  }

  function CoreSidebar(p) {
    var items = p.items || [], collapsed = !!p.collapsed;
    return h("nav", { className: cx("kg-side", collapsed && "is-collapsed"), "aria-label": p.title || "Navigation" },
      h("div", { className: "kg-side__head" },
        collapsed ? null : h("span", { className: "kg-side__title" }, p.title),
        h("button", { type: "button", className: "kg-iconbtn", "aria-label": collapsed ? "Expand sidebar" : "Collapse sidebar", "aria-expanded": !collapsed, onClick: function () { fire(p.onToggle); } },
          h(Chevron, { dir: collapsed ? "right" : "left" }))),
      h("ul", { className: "kg-side__list", role: "list" }, items.map(function (it) {
        var on = it.id === p.value;
        return h("li", { key: it.id },
          h("button", { type: "button", className: cx("kg-side__item", on && "is-active"), "aria-current": on ? "page" : undefined, title: collapsed ? it.label : undefined, onClick: function () { fire(p.onSelect, { id: it.id }); } },
            h("span", { className: "kg-side__mono", "aria-hidden": "true" }, initials(it.label)),
            collapsed ? null : h("span", { className: "kg-side__label" }, it.label),
            !collapsed && it.badge != null ? h("span", { className: "kg-side__badge" }, it.badge) : null));
      })));
  }

  function CoreDropdown(p) {
    var r = R(), st = r.useState(false), open = st[0], setOpen = st[1];
    var hl = r.useState(0), hi = hl[0], setHi = hl[1];
    var ref = r.useRef(null), idRef = r.useRef("kg-dd-" + Math.random().toString(36).slice(2, 8));
    var opts = p.options || [];
    var sel = null; for (var i = 0; i < opts.length; i++) if (opts[i].value === p.value) sel = opts[i];
    useOutside(ref, open, function () { setOpen(false); });
    function pick(o) { setOpen(false); fire(p.onChange, { value: o.value, label: o.label }); }
    function key(e) {
      if (p.disabled) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!open) { setOpen(true); return; } setHi((hi + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (open && opts[hi]) pick(opts[hi]); else setOpen(true); }
      else if (e.key === "Escape") setOpen(false);
    }
    return h("div", { className: "kg-field kg-dd", ref: ref },
      p.label ? h("label", { className: "kg-field__label", id: idRef.current + "-l" }, p.label) : null,
      h("button", { type: "button", className: cx("kg-dd__trigger", open && "is-open"), disabled: p.disabled, "aria-haspopup": "listbox", "aria-expanded": open, "aria-labelledby": p.label ? idRef.current + "-l" : undefined, onClick: function () { setOpen(!open); }, onKeyDown: key },
        h("span", { className: cx("kg-dd__value", !sel && "is-placeholder") }, sel ? sel.label : (p.placeholder || "Select…")),
        h(Chevron, { className: "kg-dd__chev" })),
      open ? h("ul", { className: "kg-dd__menu", role: "listbox" }, opts.map(function (o, i) {
        return h("li", { key: o.value, role: "option", "aria-selected": o.value === p.value, className: cx("kg-dd__opt", i === hi && "is-hi", o.value === p.value && "is-sel"), onMouseEnter: function () { setHi(i); }, onMouseDown: function (e) { e.preventDefault(); pick(o); } },
          h("span", null, o.label), o.hint ? h("span", { className: "kg-dd__hint" }, o.hint) : null);
      })) : null);
  }

  function CoreTabs(p) {
    var tabs = p.tabs || [];
    return h("div", { className: "kg-tabs", role: "tablist" }, tabs.map(function (t) {
      var on = t.id === p.value;
      return h("button", { key: t.id, type: "button", role: "tab", "aria-selected": on, className: cx("kg-tab", on && "is-active"), onClick: function () { fire(p.onChange, { id: t.id }); } },
        t.label, t.count != null ? h("span", { className: "kg-tab__count" }, t.count) : null);
    }));
  }

  function CoreButton(p) {
    return h("button", { type: "button", className: cx("kg-btn", "kg-btn--" + (p.variant || "secondary"), p.size === "sm" && "kg-btn--sm"), disabled: p.disabled, onClick: function () { fire(p.onClick); } }, p.label != null ? p.label : p.children);
  }

  function CoreTextInput(p) {
    return h("label", { className: "kg-field" },
      p.label ? h("span", { className: "kg-field__label" }, p.label) : null,
      h("input", { className: "kg-input", type: p.inputType || "text", value: p.value == null ? "" : p.value, placeholder: p.placeholder, disabled: p.disabled, onChange: function (e) { fire(p.onChange, { value: e.target.value }); } }),
      p.help ? h("span", { className: "kg-field__help" }, p.help) : null);
  }

  function CoreCard(p) {
    return h("section", { className: cx("kg-card", p.tone && "kg-card--" + p.tone) },
      p.title || (p.actions && p.actions.length) ? h("div", { className: "kg-card__head" },
        h("div", null, p.title ? h("h3", { className: "kg-card__title" }, p.title) : null, p.subtitle ? h("p", { className: "kg-card__sub" }, p.subtitle) : null),
        p.actions && p.actions.length ? h("div", { className: "kg-card__actions" }, p.actions) : null) : null,
      h("div", { className: "kg-card__body" }, p.children));
  }

  function CoreStack(p) {
    var st = { display: "flex", flexDirection: p.direction === "row" ? "row" : "column", gap: GAP[String(p.gap == null ? 4 : p.gap)] || GAP["4"], alignItems: p.align || (p.direction === "row" ? "center" : "stretch"), justifyContent: p.justify || "flex-start", flexWrap: p.wrap ? "wrap" : "nowrap" };
    if (p.columns) { st = { display: "grid", gridTemplateColumns: "repeat(" + p.columns + ", minmax(0, 1fr))", gap: st.gap }; }
    return h("div", { className: "kg-stack", style: st }, p.children);
  }

  function CoreText(p) {
    var v = p.variant || "body", tag = { display: "h1", title: "h2", heading: "h3" }[v] || (v === "code" ? "code" : "p");
    return h(tag, { className: "kg-text kg-text--" + v }, p.text != null ? p.text : p.children);
  }

  function CoreBadge(p) { return h("span", { className: "kg-badge kg-badge--" + (p.tone || "neutral") }, p.label != null ? p.label : p.children); }

  function CoreStat(p) {
    var d = p.delta, up = typeof d === "number" ? d >= 0 : null;
    return h("div", { className: "kg-stat" },
      h("span", { className: "kg-stat__label" }, p.label),
      h("span", { className: "kg-stat__value" }, fmt(p.value, p.format)),
      d != null ? h("span", { className: cx("kg-stat__delta", up === true && "is-up", up === false && "is-down") }, typeof d === "number" ? (d >= 0 ? "+" : "") + (d * 100).toFixed(1) + "%" : d) : null,
      p.caption ? h("span", { className: "kg-stat__cap" }, p.caption) : null);
  }

  function CoreTable(p) {
    var cols = p.columns || [], rows = p.rows || [];
    return h("div", { className: "kg-tablewrap" },
      h("table", { className: cx("kg-table", p.dense && "is-dense") },
        h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { key: c.key, style: { textAlign: c.align || "left" } }, c.label); }))),
        h("tbody", null, rows.length ? rows.map(function (row, i) {
          return h("tr", { key: row.id != null ? row.id : i, onClick: p.onRowSelect ? function () { fire(p.onRowSelect, { row: row, index: i }); } : undefined, className: p.onRowSelect ? "is-clickable" : undefined },
            cols.map(function (c) { return h("td", { key: c.key, style: { textAlign: c.align || "left" } }, fmt(row[c.key], c.format)); }));
        }) : h("tr", null, h("td", { colSpan: cols.length || 1, className: "kg-table__empty" }, p.empty || "Nothing to show")))));
  }

  /* ============================== LEDGER ============================== */

  function LedgerSidebar(p) {
    var items = p.items || [], collapsed = !!p.collapsed, groups = [], seen = {};
    items.forEach(function (it) { var g = it.group || ""; if (!seen[g]) { seen[g] = []; groups.push(g); } seen[g].push(it); });
    return h("nav", { className: cx("lg-side", collapsed && "is-collapsed"), "aria-label": p.title || "Navigation" },
      h("div", { className: "lg-side__head" },
        collapsed ? null : h("span", { className: "lg-side__title" }, p.title),
        h("button", { type: "button", className: "lg-side__toggle", "aria-label": collapsed ? "Expand sidebar" : "Collapse sidebar", "aria-expanded": !collapsed, onClick: function () { fire(p.onToggle); } }, collapsed ? "»" : "«")),
      groups.map(function (g) {
        return h("div", { key: g || "_", className: "lg-side__group" },
          g && !collapsed ? h("div", { className: "lg-side__glabel" }, g) : null,
          seen[g].map(function (it) {
            var on = it.id === p.value;
            return h("button", { key: it.id, type: "button", className: cx("lg-side__row", on && "is-active"), "aria-current": on ? "page" : undefined, title: collapsed ? it.label : undefined, onClick: function () { fire(p.onSelect, { id: it.id }); } },
              h("span", { className: "lg-side__code" }, it.code || initials(it.label)),
              collapsed ? null : h("span", { className: "lg-side__label" }, it.label),
              !collapsed && it.badge != null ? h("span", { className: "lg-side__count" }, it.badge) : null);
          }));
      }));
  }

  function LedgerDropdown(p) {
    var opts = p.options || [];
    return h("div", { className: "lg-seg-field" },
      p.label ? h("span", { className: "lg-seg__label" }, p.label) : null,
      h("div", { className: "lg-seg", role: "radiogroup", "aria-label": p.label }, opts.map(function (o) {
        var on = o.value === p.value;
        return h("button", { key: o.value, type: "button", role: "radio", "aria-checked": on, disabled: p.disabled, className: cx("lg-seg__opt", on && "is-on"), onClick: function () { fire(p.onChange, { value: o.value, label: o.label }); } }, o.label);
      })));
  }

  function LedgerTabs(p) {
    return h("div", { className: "lg-tabs", role: "tablist" }, (p.tabs || []).map(function (t) {
      var on = t.id === p.value;
      return h("button", { key: t.id, type: "button", role: "tab", "aria-selected": on, className: cx("lg-tab", on && "is-active"), onClick: function () { fire(p.onChange, { id: t.id }); } },
        t.label, t.count != null ? h("span", { className: "lg-tab__count" }, "[" + t.count + "]") : null);
    }));
  }

  function LedgerButton(p) {
    return h("button", { type: "button", className: cx("lg-btn", "lg-btn--" + (p.variant || "secondary"), p.size === "sm" && "lg-btn--sm"), disabled: p.disabled, onClick: function () { fire(p.onClick); } },
      h("span", null, p.label != null ? p.label : p.children), p.kbd ? h("kbd", { className: "lg-btn__kbd" }, p.kbd) : null);
  }

  function LedgerCard(p) {
    return h("section", { className: "lg-card" },
      h("div", { className: "lg-card__bar" },
        p.code ? h("span", { className: "lg-card__code" }, p.code) : null,
        h("span", { className: "lg-card__title" }, p.title),
        p.subtitle ? h("span", { className: "lg-card__sub" }, p.subtitle) : null,
        p.actions && p.actions.length ? h("span", { className: "lg-card__actions" }, p.actions) : null),
      h("div", { className: "lg-card__body" }, p.children));
  }

  function Spark(p) {
    var t = p.trend || []; if (t.length < 2) return null;
    var mn = Math.min.apply(null, t), mx = Math.max.apply(null, t), w = 96, hgt = 28, rg = mx - mn || 1;
    var pts = t.map(function (v, i) { return (i / (t.length - 1) * w).toFixed(1) + "," + (hgt - 2 - (v - mn) / rg * (hgt - 4)).toFixed(1); }).join(" ");
    return h("svg", { className: "lg-stat__spark", width: w, height: hgt, viewBox: "0 0 " + w + " " + hgt, "aria-hidden": "true" }, h("polyline", { points: pts, fill: "none", stroke: "currentColor", strokeWidth: 1.5 }));
  }

  function LedgerStat(p) {
    var d = p.delta, up = typeof d === "number" ? d >= 0 : null;
    return h("div", { className: "lg-stat" },
      h("div", { className: "lg-stat__top" }, h("span", { className: "lg-stat__label" }, p.label), d != null ? h("span", { className: cx("lg-stat__delta", up === true && "is-up", up === false && "is-down") }, typeof d === "number" ? (d >= 0 ? "▲ " : "▼ ") + Math.abs(d * 100).toFixed(1) + "%" : d) : null),
      h("div", { className: "lg-stat__row" }, h("span", { className: "lg-stat__value" }, fmt(p.value, p.format)), h(Spark, { trend: p.trend })),
      p.caption ? h("span", { className: "lg-stat__cap" }, p.caption) : null);
  }

  /* ============================== ATELIER ============================== */

  function AtelierSidebar(p) {
    var items = p.items || [], collapsed = !!p.collapsed;
    return h("nav", { className: cx("at-side", collapsed && "is-collapsed"), "aria-label": p.title || "Navigation" },
      h("div", { className: "at-side__head" },
        collapsed ? null : h("span", { className: "at-side__title" }, p.title),
        h("button", { type: "button", className: "at-side__toggle", "aria-label": collapsed ? "Expand sidebar" : "Collapse sidebar", "aria-expanded": !collapsed, onClick: function () { fire(p.onToggle); } }, h(Chevron, { dir: collapsed ? "right" : "left" }))),
      h("ul", { className: "at-side__list", role: "list" }, items.map(function (it) {
        var on = it.id === p.value;
        return h("li", { key: it.id },
          h("button", { type: "button", className: cx("at-side__item", on && "is-active"), "aria-current": on ? "page" : undefined, title: collapsed ? it.label : undefined, onClick: function () { fire(p.onSelect, { id: it.id }); } },
            h("span", { className: "at-side__dot", "aria-hidden": "true" }, initials(it.label).slice(0, 1)),
            collapsed ? null : h("span", { className: "at-side__text" }, h("span", { className: "at-side__label" }, it.label), it.description ? h("span", { className: "at-side__desc" }, it.description) : null)));
      })));
  }

  function AtelierDropdown(p) {
    var opts = p.options || [];
    return h("div", { className: "at-chips-field" },
      p.label ? h("span", { className: "at-chips__label" }, p.label) : null,
      h("div", { className: "at-chips", role: "radiogroup", "aria-label": p.label }, opts.map(function (o) {
        var on = o.value === p.value;
        return h("button", { key: o.value, type: "button", role: "radio", "aria-checked": on, disabled: p.disabled, className: cx("at-chip", on && "is-on"), onClick: function () { fire(p.onChange, { value: o.value, label: o.label }); } },
          on ? h("svg", { width: 12, height: 12, viewBox: "0 0 12 12", "aria-hidden": "true" }, h("path", { d: "M2.5 6.2 5 8.5l4.5-5", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" })) : null,
          o.label);
      })));
  }

  function AtelierTabs(p) {
    return h("div", { className: "at-tabs", role: "tablist" }, (p.tabs || []).map(function (t) {
      var on = t.id === p.value;
      return h("button", { key: t.id, type: "button", role: "tab", "aria-selected": on, className: cx("at-tab", on && "is-active"), onClick: function () { fire(p.onChange, { id: t.id }); } }, t.label, t.count != null ? h("span", { className: "at-tab__count" }, t.count) : null);
    }));
  }

  function AtelierButton(p) {
    return h("button", { type: "button", className: cx("at-btn", "at-btn--" + (p.variant || "secondary"), p.size === "sm" && "at-btn--sm"), disabled: p.disabled, onClick: function () { fire(p.onClick); } }, p.label != null ? p.label : p.children);
  }

  function AtelierCard(p) {
    return h("section", { className: cx("at-card", p.tone && "at-card--" + p.tone) },
      p.eyebrow ? h("span", { className: "at-card__eyebrow" }, p.eyebrow) : null,
      p.title ? h("h3", { className: "at-card__title" }, p.title) : null,
      p.subtitle ? h("p", { className: "at-card__sub" }, p.subtitle) : null,
      h("div", { className: "at-card__body" }, p.children),
      p.actions && p.actions.length ? h("div", { className: "at-card__actions" }, p.actions) : null);
  }

  function AtelierStat(p) {
    var d = p.delta, up = typeof d === "number" ? d >= 0 : null;
    return h("div", { className: "at-stat" },
      h("span", { className: "at-stat__value" }, fmt(p.value, p.format)),
      h("span", { className: "at-stat__label" }, p.label),
      d != null ? h("span", { className: cx("at-stat__delta", up === false && "is-down") }, typeof d === "number" ? (d >= 0 ? "Up " : "Down ") + Math.abs(d * 100).toFixed(1) + "%" : d) : null,
      p.caption ? h("p", { className: "at-stat__cap" }, p.caption) : null);
  }

  /* ============================== INTERFACES ============================== */
  /* An interface is the portable part of a contract. A block that only uses interface
     props/events/outputs renders in every system that maps that role. */
  var S = function (type, extra) { var o = { type: type }; for (var k in extra) o[k] = extra[k]; return o; };
  var OPTION = S("object", { properties: { value: S("string"), label: S("string"), hint: S("string") }, requiredKeys: ["value", "label"] });
  var NAVITEM = S("object", { properties: { id: S("string"), label: S("string"), badge: S("string|number"), group: S("string"), code: S("string"), description: S("string") }, requiredKeys: ["id", "label"] });
  var TAB = S("object", { properties: { id: S("string"), label: S("string"), count: S("number") }, requiredKeys: ["id", "label"] });
  var COLUMN = S("object", { properties: { key: S("string"), label: S("string"), align: S("string", { enum: ["left", "right", "center"] }), format: S("string", { enum: ["text", "number", "currency", "percent"] }) }, requiredKeys: ["key", "label"] });

  var interfaces = {
    "kages/shell@1": { role: "shell", summary: "App frame with sidebar, header and main regions.", props: {}, slots: { sidebar: { max: 1 }, header: {}, main: { required: true } }, events: {}, outputs: [] },
    "kages/nav@1": { role: "nav", summary: "Collapsible navigation list; one active item.", props: { title: S("string"), items: S("array", { items: NAVITEM, required: true }), value: S("string") }, local: { collapsed: { type: "boolean", default: false }, value: { type: "string", default: null } }, events: { select: { payload: { id: "string" } }, toggle: { payload: {} } }, commands: ["toggle", "collapse", "expand"], outputs: ["value", "collapsed"] },
    "kages/select@1": { role: "select", summary: "Pick exactly one value from a short list.", props: { label: S("string"), options: S("array", { items: OPTION, required: true }), value: S("string"), placeholder: S("string"), disabled: S("boolean") }, local: { value: { type: "string", default: null } }, events: { change: { payload: { value: "string", label: "string" } } }, commands: ["clear"], outputs: ["value"] },
    "kages/tabs@1": { role: "tabs", summary: "Switch between sibling views.", props: { tabs: S("array", { items: TAB, required: true }), value: S("string") }, local: { value: { type: "string", default: null } }, events: { change: { payload: { id: "string" } } }, commands: [], outputs: ["value"] },
    "kages/button@1": { role: "button", summary: "Trigger one action.", props: { label: S("string", { required: true }), variant: S("string", { enum: ["primary", "secondary", "quiet", "danger"], default: "secondary" }), size: S("string", { enum: ["md", "sm"], default: "md" }), disabled: S("boolean") }, events: { click: { payload: {} } }, commands: [], outputs: [] },
    "kages/text-input@1": { role: "text-input", summary: "Single-line free text.", props: { label: S("string"), value: S("string"), placeholder: S("string"), help: S("string"), inputType: S("string", { enum: ["text", "email", "number", "search"] }), disabled: S("boolean") }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, commands: ["clear"], outputs: ["value"] },
    "kages/card@1": { role: "card", summary: "Titled container for related content.", props: { title: S("string"), subtitle: S("string") }, slots: { children: {}, actions: {} }, events: {}, outputs: [] },
    "kages/stack@1": { role: "stack", summary: "Lay children out in a row, column or grid.", props: { direction: S("string", { enum: ["row", "column"], default: "column" }), gap: S("string|number", { enum: [0, 1, 2, 3, 4, 6, 8], default: 4 }), columns: S("number"), align: S("string"), justify: S("string"), wrap: S("boolean") }, slots: { children: {} }, events: {}, outputs: [] },
    "kages/text@1": { role: "text", summary: "A run of text in one type style.", props: { text: S("string", { required: true }), variant: S("string", { enum: ["display", "title", "heading", "body", "muted", "caption", "code"], default: "body" }) }, events: {}, outputs: [] },
    "kages/badge@1": { role: "badge", summary: "Short status label.", props: { label: S("string", { required: true }), tone: S("string", { enum: ["neutral", "accent", "success", "danger", "wire"], default: "neutral" }) }, events: {}, outputs: [] },
    "kages/stat@1": { role: "stat", summary: "One headline number with context.", props: { label: S("string", { required: true }), value: S("number|string", { required: true }), format: S("string", { enum: ["text", "number", "currency", "percent"] }), delta: S("number|string"), caption: S("string") }, events: {}, outputs: [] },
    "kages/table@1": { role: "table", summary: "Rows of records under typed columns.", props: { columns: S("array", { items: COLUMN, required: true }), rows: S("array", { required: true }), empty: S("string"), dense: S("boolean") }, events: { rowSelect: { payload: { row: "object", index: "number" } } }, commands: [], outputs: ["rows"] }
  };

  /* ============================== CONTRACTS ============================== */
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  var HANDLER = { select: "onSelect", toggle: "onToggle", change: "onChange", click: "onClick", rowSelect: "onRowSelect" };
  var CMD = {
    nav: { toggle: [{ do: "setLocal", key: "collapsed", value: { $not: { $self: "collapsed" } } }], collapse: [{ do: "setLocal", key: "collapsed", value: true }], expand: [{ do: "setLocal", key: "collapsed", value: false }] },
    select: { clear: [{ do: "setLocal", key: "value", value: null }] },
    "text-input": { clear: [{ do: "setLocal", key: "value", value: "" }] }
  };
  var DEFAULTS = {
    nav: { select: [{ do: "setLocal", key: "value", value: { $event: "id" } }], toggle: [{ do: "call", target: "$self", command: "toggle" }] },
    select: { change: [{ do: "setLocal", key: "value", value: { $event: "value" } }] },
    tabs: { change: [{ do: "setLocal", key: "value", value: { $event: "id" } }] },
    "text-input": { change: [{ do: "setLocal", key: "value", value: { $event: "value" } }] }
  };

  function contract(sys, name, version, iface, impl, extra) {
    var I = interfaces[iface];
    var ev = {}; for (var e in I.events) ev[e] = { handler: HANDLER[e], payload: I.events[e].payload };
    var c = {
      $contract: "kages.contract/1", id: sys + "/" + name, version: version, ref: sys + "/" + name + "@" + version,
      system: sys, name: name, implements: [iface], role: I.role, summary: I.summary,
      props: merge(I.props, (extra && extra.props) || {}), slots: I.slots || {}, local: I.local || {},
      events: ev, commands: CMD[I.role] || {}, defaults: DEFAULTS[I.role] || {}, outputs: I.outputs || [],
      tokens: (extra && extra.tokens) || [], agent: (extra && extra.agent) || {}, limits: (extra && extra.limits) || {}
    };
    contracts[c.ref] = c; impls[c.ref] = impl; return c.ref;
  }
  var contracts = {}, impls = {};

  var core = {
    shell: contract("core", "shell", "1.0.0", "kages/shell@1", CoreShell, { tokens: ["paper", "sunken", "line"], agent: { use: "Root block of any multi-region artifact. Put exactly one nav in `sidebar`.", avoid: "Nesting shells." } }),
    sidebar: contract("core", "sidebar", "1.2.0", "kages/nav@1", CoreSidebar, { tokens: ["sunken", "line", "ink", "ink-muted", "accent", "accent-soft"], agent: { use: "Primary navigation between 3–9 sections. Bind `value` to a state key and read it from content blocks with `visible`.", avoid: "More than 9 items; put nested content in tabs instead." } }),
    dropdown: contract("core", "dropdown", "1.3.0", "kages/select@1", CoreDropdown, { tokens: ["surface", "line-control", "ink", "accent-soft", "shadow-pop"], agent: { use: "Any single choice; scales to long option lists.", avoid: "Two options — use a button pair." } }),
    tabs: contract("core", "tabs", "1.0.0", "kages/tabs@1", CoreTabs, { tokens: ["line", "ink", "ink-muted", "accent"], agent: { use: "2–6 sibling views inside one section.", avoid: "Top-level navigation (that is the sidebar's job)." } }),
    button: contract("core", "button", "1.1.0", "kages/button@1", CoreButton, { tokens: ["accent", "accent-ink", "surface", "line-control", "danger"], agent: { use: "One primary per region; labels are verbs.", avoid: "Using a button to show state." } }),
    "text-input": contract("core", "text-input", "1.0.0", "kages/text-input@1", CoreTextInput, { tokens: ["surface", "line-control", "focus"], agent: { use: "Search boxes, names, short answers.", avoid: "Choices from a known list — use dropdown." } }),
    card: contract("core", "card", "1.0.0", "kages/card@1", CoreCard, { props: { tone: S("string", { enum: ["default", "sunken"] }) }, tokens: ["surface", "line", "radius-lg"], agent: { use: "Group one topic's content; header actions go in the `actions` slot.", avoid: "Cards inside cards." } }),
    stack: contract("core", "stack", "1.0.0", "kages/stack@1", CoreStack, { tokens: ["space-1", "space-2", "space-3", "space-4", "space-6", "space-8"], agent: { use: "All layout. `columns` switches to an even grid.", avoid: "Pixel values; gap is a spacing step." } }),
    text: contract("core", "text", "1.0.0", "kages/text@1", CoreText, { tokens: ["ink", "ink-muted"], agent: { use: "Headings and prose. Use `$tpl` for text that reads state.", avoid: "Long documents; that is a Docs artifact." } }),
    badge: contract("core", "badge", "1.0.0", "kages/badge@1", CoreBadge, { tokens: ["accent-soft", "wire-soft", "danger-soft", "sunken"], agent: { use: "Status next to a title or row.", avoid: "Interactive filters." } }),
    stat: contract("core", "stat", "1.0.0", "kages/stat@1", CoreStat, { tokens: ["ink", "ink-muted", "success", "danger"], agent: { use: "3–4 KPIs in a stack with `columns`. Feed `value` with `$count`/`$sum` over data.", avoid: "More than 6 in a row." } }),
    table: contract("core", "table", "1.0.0", "kages/table@1", CoreTable, { tokens: ["surface", "line", "sunken"], agent: { use: "Records; bind `rows` to `$filter` over a data source for interactive filtering.", avoid: "Over ~200 rows without paging." } })
  };
// The slide tree remains the ordinary flat block graph. Shared by the pure engine
// and additive oracle so a renderer never accepts a structure agents cannot validate.
// See oracle/slides.feature.
const SLIDE_LAYOUTS = ['title', 'section', 'content', 'two-column', 'media', 'quote', 'big-number'];

/** Findings are advisory only for visual fit; malformed presentation structure is
 * rejected. contractOf resolves roles rather than guessing at qualified refs. */
function slideFindings(doc, contractOf) {
  const errors = [], warnings = [];
  const add = (at, code, msg, warning = false) => (warning ? warnings : errors).push({ at, code, msg });
  const blocks = doc.blocks || {}, role = id => contractOf(blocks[id]?.type)?.role || contractOf(blocks[id]?.type)?.name;
  if (doc.kind !== undefined && doc.kind !== 'page' && doc.kind !== 'slides') add('/kind', 'bad-kind', 'Document kind must be page or slides');
  for (const [name, def] of Object.entries(doc.compositions || {})) for (const [id, b] of Object.entries(def?.blocks || {})) {
    const c = contractOf(b?.type); if (c && ['slide', 'slides'].includes(c.role || c.name)) add('/compositions/' + name + '/blocks/' + id, 'slide-placement', 'Structural slide frames cannot be composition definitions');
  }
  const frames = Object.keys(blocks).filter(id => role(id) === 'slide');
  const roots = Object.keys(blocks).filter(id => role(id) === 'slides');
  if (doc.kind !== 'slides') {
    if (frames.length || roots.length) add('/kind', 'slides-kind', 'Slide frames require kind:slides and a slides root');
    return { errors, warnings };
  }
  if (role(doc.root) !== 'slides' || roots.length !== 1) add('/root', 'slides-root', 'A slides Kage needs exactly one slides root');
  if (doc.root === 'root') add('/root', 'slide-root-claim', 'Use slides as the root block id to keep its claim separate from the structural root claim', true);
  const ids = blocks[doc.root]?.slots?.children || [];
  if (ids.length < 1 || ids.length > 60) add('/blocks/' + doc.root, 'slide-count', 'A presentation has 1 to 60 slides');
  for (const id of [...new Set([...ids, ...frames])]) {
    const b = blocks[id], at = '/blocks/' + id;
    if (role(id) !== 'slide') { add(at, 'slide-frame', 'Every presentation child must be a slide frame'); continue; }
    if (!ids.includes(id)) add(at, 'slide-placement', 'Slide frames belong directly in the presentation children slot');
    const p = b.props || {}, layout = p.layout || 'content';
    if (typeof p.title !== 'string' || !p.title.trim() || p.title.length > 160) add(at + '/props/title', 'slide-title', 'Slide titles have 1 to 160 characters');
    if (p.notes !== undefined && (typeof p.notes !== 'string' || p.notes.length > 8000)) add(at + '/props/notes', 'slide-notes', 'Speaker notes are plain text up to 8000 characters');
    if (!SLIDE_LAYOUTS.includes(layout)) add(at + '/props/layout', 'slide-layout', 'Choose an installed slide layout');
    const primary = b.slots?.children || [], secondary = b.slots?.secondary || [];
    if (layout !== 'title' && layout !== 'section' && !primary.length) add(at, 'slide-empty', 'This layout needs primary content');
    if (layout === 'two-column' ? !secondary.length : secondary.length > 0) add(at, 'slide-slot', layout === 'two-column' ? 'Two-column needs both content slots' : 'Only two-column accepts secondary content');
    const seen = new Set();
    function walk(child, depth = 0) {
      if (seen.has(child) || depth > 64 || !blocks[child]) return;
      seen.add(child);
      for (const children of Object.values(blocks[child].slots || {})) for (const c of children) walk(c, depth + 1);
    }
    [...primary, ...secondary].forEach(child => walk(child));
    if (seen.size > 40) add(at, 'slide-block-limit', 'Split this slide: at most 40 rendered content blocks');
    const content = [...seen].map(child => blocks[child]);
    const chars = content.reduce((n, child) => n + JSON.stringify(Object.fromEntries(Object.entries(child.props || {}).filter(([key]) => key !== 'src' && key !== 'href'))).length, 0);
    if (p.title?.length > 90 || chars > 2400 || content.some(child => (child.props?.rows?.length || 0) > 10)) add(at, 'slide-overflow', 'Content may not fit the fixed stage; shorten it or split the slide, then render to check', true);
    if (layout === 'quote' && !content.some(c => Array.isArray(c.props?.nodes) && c.props.nodes.some(n => n && typeof n.attribution === 'string' && n.attribution.trim()) || typeof c.props?.text === 'string' && /(?:^|\n)\s*(?:>\s*)?[—–-]\s+\S/.test(c.props.text))) add(at, 'slide-attribution', 'Add visible attribution to this quotation', true);
    const roles = [...seen].map(role);
    if (layout === 'media' && !roles.includes('image') || layout === 'big-number' && !roles.includes('stat') || layout === 'quote' && !content.some(c => c.type?.includes('rich-text') && JSON.stringify(c.props).includes('quote') || c.type?.includes('markdown') && typeof c.props?.text === 'string' && /^\s*>/m.test(c.props.text))) add(at, 'slide-layout-content', 'Use content matching this slide layout, or choose content layout', true);
  }
  for (const id of [doc.root, ...frames]) {
    const b = blocks[id]; if (!b) continue;
    if (b.bind || b.repeat || b.visible !== undefined || b.watch) add('/blocks/' + id, 'slide-static', 'Presentation frames have literal metadata and static placement; bind normal content blocks instead');
  }
  return { errors, warnings };
}

/* Additional portable contracts run inside the reference bundle's closure.
 * Composition stays data: bounded design choices become classes, while text,
 * code and labels remain React text nodes. See oracle/free-flow.feature. */

  function choice(value, values, fallback) { return values.indexOf(value) >= 0 ? value : fallback; }
  function space(value, fallback) { return choice(value, [0, 1, 2, 3, 4, 6, 8], fallback); }
  function spacingProps(p) { return { "--kg-layout-gap": "var(--kg-space-" + space(p.gap, 4) + ")", "--kg-layout-inset": "var(--kg-space-" + space(p.inset, 6) + ")" }; }

  function CorePage(p) {
    return h("div", { className: "kg-page kg-page--" + choice(p.width, ["reading", "wide", "full"], "wide"), style: spacingProps(p) },
      p.header && p.header.length ? h("header", { className: "kg-page__header" }, p.header) : null,
      h("main", { className: "kg-page__content" }, p.children),
      p.footer && p.footer.length ? h("footer", { className: "kg-page__footer" }, p.footer) : null);
  }

  function CoreSection(p) {
    var level = choice(p.level, [2, 3, 4], 2);
    return h("section", { className: "kg-section kg-section--" + choice(p.tone, ["plain", "surface", "sunken", "accent"], "plain"), style: spacingProps(p), "aria-label": p.title || undefined },
      p.eyebrow ? h("p", { className: "kg-section__eyebrow" }, p.eyebrow) : null,
      p.title ? h("h" + level, { className: "kg-section__title" }, p.title) : null,
      p.description ? h("p", { className: "kg-section__description" }, p.description) : null,
      h("div", { className: "kg-section__content" }, p.children),
      p.actions && p.actions.length ? h("div", { className: "kg-section__actions" }, p.actions) : null);
  }

  function CoreGrid(p) {
    var styles = spacingProps(p);
    // The readable minimum card size already bounds rendered track count;
    // agents can request five or eight columns without needing another preset.
    styles["--kg-columns"] = typeof p.columns === "number" && isFinite(p.columns) && p.columns >= 1 ? Math.floor(p.columns) : 3;
    return h("div", { className: "kg-grid", style: styles },
      h("div", { className: "kg-grid__items kg-grid__items--" + choice(p.minSize, ["small", "medium", "large"], "medium") }, p.children));
  }

  function CoreSplit(p) {
    return h("div", { className: "kg-split", style: spacingProps(p) },
      h("div", { className: "kg-split__items kg-split__items--" + choice(p.ratio, ["equal", "wide-start", "wide-end"], "equal") },
        h("div", { className: "kg-split__pane" }, p.start), h("div", { className: "kg-split__pane" }, p.end)));
  }

  // An agent can supply a picture, never an executable document or arbitrary
  // URL scheme. In particular SVG data URLs and javascript: are not images we
  // accept; relative paths cannot turn into protocol-relative external URLs.
  // One predicate (mediaUrl, src/engine/html.js) serves image, deck and html.
  function imageSource(value) { return mediaUrl(value); }

  function CoreImage(p) {
    var src = imageSource(p.src);
    return h("figure", { className: "kg-image kg-image--" + choice(p.ratio, ["auto", "square", "landscape", "portrait"], "auto") + " kg-image--" + choice(p.fit, ["cover", "contain"], "cover") },
      src ? h("img", { src: src, alt: p.alt || "", loading: "lazy", decoding: "async" }) : h("div", { className: "kg-missing", role: "alert" }, "Image source must be HTTPS, a local path or raster image data."),
      p.caption ? h("figcaption", null, p.caption) : null);
  }

  // Colour code by lexical class without an HTML string: every token is a React
  // text child, so hostile source stays literal. One global scan, each pattern
  // tolerates being unterminated (running to the line or input end) so no input
  // forces backtracking, and the input is capped.
  var CODE_WORDS = {
    clike: "as async await break case catch class const continue default delete do else enum export extends false final finally fn for from func function go if implements import in instanceof interface let loop match mod mut new nil null of override package private protected pub public return self static struct super switch this throw true try type typeof undefined use var void while with yield",
    hash: "and as async await break case class continue def defer do done elif else elsif end esac except export false fi finally for from function if import in is lambda let local nil none not null or pass raise readonly return then true try unless until while with yield",
    sql: "add all alter and as asc between by case create delete desc distinct drop else end exists from group having in index insert into is join left like limit not null on or order outer primary right select set table then union update values when where"
  };
  var CODE_LANGS = { js: "clike", jsx: "clike", ts: "clike", tsx: "clike", javascript: "clike", typescript: "clike", java: "clike", go: "clike", rust: "clike", rs: "clike", c: "clike", cpp: "clike", cs: "clike", csharp: "clike", kotlin: "clike", swift: "clike", php: "clike", json: "json",
    sh: "hash", bash: "hash", shell: "hash", zsh: "hash", py: "hash", python: "hash", rb: "hash", ruby: "hash", yaml: "hash", yml: "hash", toml: "hash", sql: "sql" };
  var CODE_RE = {
    clike: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\[\s\S])*`?)|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b|\b0x[0-9a-f]+\b)|([A-Za-z_$][\w$]*)/gi,
    hash: /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_][\w-]*)/g,
    sql: /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^'\n]|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*)/gi,
    json: /()("(?:[^"\\\n]|\\.)*"?)|(-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|(true|false|null)\b/g
  };
  var CODE_SETS = {};
  function codeSet(kind) { return CODE_SETS[kind] || (CODE_SETS[kind] = (function () { var o = Object.create(null); (CODE_WORDS[kind] || "true false null").split(" ").forEach(function (w) { o[w] = 1; }); return o; })()); }
  function highlightCode(code, language) {
    var kind = CODE_LANGS[String(language == null ? "" : language).toLowerCase()];
    if (!kind || code.length > 20000) return code;
    var re = new RegExp(CODE_RE[kind].source, CODE_RE[kind].flags), words = codeSet(kind === "json" ? "json" : kind), out = [], at = 0, m, n = 0;
    function tok(cls, text) { out.push(h("span", { key: n++, className: "kg-tok kg-tok--" + cls }, text)); }
    while ((m = re.exec(code)) !== null) {
      if (m[0] === "") { re.lastIndex++; continue; }
      if (m.index > at) out.push(code.slice(at, m.index));
      if (m[1]) tok("c", m[0]);
      else if (m[2]) tok("s", m[0]);
      else if (m[3]) tok("n", m[0]);
      else if (kind === "json") tok("k", m[0]);
      else if (words[kind === "sql" ? m[0].toLowerCase() : m[0]]) tok("k", m[0]);
      else out.push(m[0]);
      at = m.index + m[0].length;
    }
    if (at < code.length) out.push(code.slice(at));
    return out;
  }
  function CoreCode(p) {
    var code = String(p.code == null ? "" : p.code);
    return h("figure", { className: "kg-code" },
      p.language || p.caption ? h("figcaption", null, p.caption || p.language) : null,
      h("pre", { className: p.wrap ? "kg-code__wrap" : undefined }, h("code", null, p.highlight === false ? code : highlightCode(code, p.language))));
  }

  function CoreList(p) {
    var items = Array.isArray(p.items) ? p.items : [];
    return h(p.ordered ? "ol" : "ul", { className: "kg-list" }, items.map(function (item, i) { return h("li", { key: i }, String(item == null ? "" : item)); }));
  }
  function CoreDivider(p) { return h("hr", { className: "kg-divider" }); }

  function CoreTextarea(p) {
    return h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, p.label),
      h("textarea", { className: "kg-input kg-textarea", rows: choice(p.rows, [3, 5, 8, 12], 5), value: p.value == null ? "" : p.value, placeholder: p.placeholder, disabled: p.disabled,
        onChange: function (e) { fire(p.onChange, { value: e.target.value }); } }),
      p.help ? h("span", { className: "kg-field__help" }, p.help) : null);
  }

  // Browser range controls need finite, ordered bounds. Expressions can change
  // them after validation, so clamp here as well as exposing numeric contracts.
  function rangeBounds(p) {
    var min = typeof p.min === "number" && isFinite(p.min) ? p.min : 0;
    var max = typeof p.max === "number" && isFinite(p.max) && p.max > min ? p.max : min + 100;
    var step = typeof p.step === "number" && isFinite(p.step) && p.step > 0 ? p.step : 1;
    var value = typeof p.value === "number" && isFinite(p.value) ? Math.max(min, Math.min(max, p.value)) : min;
    return { min: min, max: max, step: step, value: value };
  }
  function CoreSlider(p) {
    var bounds = rangeBounds(p);
    return h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-slider__label" }, h("span", { className: "kg-field__label" }, p.label), h("output", null, bounds.value)),
      h("input", { className: "kg-slider", type: "range", "aria-label": p.label, min: bounds.min, max: bounds.max, step: bounds.step, value: bounds.value, disabled: p.disabled,
        onChange: function (e) { fire(p.onChange, { value: Number(e.target.value) }); } }));
  }
  function CoreCheckbox(p) {
    return h("label", { className: "kg-checkbox" }, h("input", { type: "checkbox", checked: !!p.checked, disabled: p.disabled,
      onChange: function (e) { fire(p.onChange, { checked: e.target.checked }); } }), h("span", null, p.label));
  }

  function CoreBarChart(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.value === "number" && isFinite(it.value); });
    var max = items.reduce(function (m, it) { return Math.max(m, Math.abs(it.value)); }, 0) || 1;
    return h("figure", { className: "kg-bar-chart" }, h("figcaption", null, p.label),
      items.length ? h("ul", null, items.map(function (it, i) {
        return h("li", { key: i }, h("span", { className: "kg-bar-chart__label" }, it.label),
          h("span", { className: "kg-bar-chart__track", "aria-hidden": "true" }, h("span", { className: "kg-bar-chart__bar", style: { width: (Math.abs(it.value) / max * 100) + "%" } })),
          h("span", { className: "kg-bar-chart__value" }, fmt(it.value, p.format)));
      })) : h("p", null, p.empty || "No data to show"));
  }

  var SPACING = S("number", { enum: [0, 1, 2, 3, 4, 6, 8], default: 4 });
  var INSET = S("number", { enum: [0, 1, 2, 3, 4, 6, 8], default: 6 });
  var FLOW_INTERFACES = {
    page: { summary: "Sidebar-free page with optional header and footer and a reading, wide or full canvas.", props: { width: S("string", { enum: ["reading", "wide", "full"], default: "wide" }), inset: INSET, gap: SPACING }, slots: { header: {}, children: {}, footer: {} } },
    section: { summary: "Editorial or hero region with optional title, prose, content and actions.", props: { title: S("string"), eyebrow: S("string"), description: S("string"), level: S("number", { enum: [2, 3, 4], default: 2 }), tone: S("string", { enum: ["plain", "surface", "sunken", "accent"], default: "plain" }), inset: INSET, gap: SPACING }, slots: { children: {}, actions: {} } },
    grid: { summary: "Responsive equal-column grid that fits its container and stacks on narrow canvases.", props: { columns: S("number", { default: 3, description: "Maximum column count, a positive integer. Fewer columns render when needed to fit the canvas." }), minSize: S("string", { enum: ["small", "medium", "large"], default: "medium" }), gap: SPACING }, slots: { children: {} } },
    split: { summary: "Two flowing panes with a chosen ratio, stacked in source order on narrow canvases.", props: { ratio: S("string", { enum: ["equal", "wide-start", "wide-end"], default: "equal" }), gap: SPACING }, slots: { start: {}, end: {} } },
    image: { summary: "Accessible image with a semantic aspect ratio, fit and optional caption.", props: { src: S("string", { required: true }), alt: S("string", { required: true }), caption: S("string"), ratio: S("string", { enum: ["auto", "square", "landscape", "portrait"], default: "auto" }), fit: S("string", { enum: ["cover", "contain"], default: "cover" }) } },
    code: { summary: "Literal source code or structured text; displayed, never executed.", props: { code: S("string", { required: true }), language: S("string"), caption: S("string"), wrap: S("boolean", { default: false }), highlight: S("boolean", { default: true }) } },
    list: { summary: "Ordered or unordered prose list.", props: { items: S("array", { items: S("string"), required: true }), ordered: S("boolean", { default: false }) } },
    divider: { summary: "Semantic separator between flowing content regions.", props: {} },
    textarea: { summary: "Labelled multiline input with public value and change events.", props: { label: S("string", { required: true }), value: S("string"), placeholder: S("string"), help: S("string"), rows: S("number", { enum: [3, 5, 8, 12], default: 5 }), disabled: S("boolean") }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    slider: { summary: "Labelled numeric range input with a live value.", props: { label: S("string", { required: true }), value: S("number"), min: S("number", { default: 0 }), max: S("number", { default: 100 }), step: S("number", { default: 1 }), disabled: S("boolean") }, local: { value: { type: "number", default: 50 } }, events: { change: { payload: { value: "number" } } }, outputs: ["value"] },
    checkbox: { summary: "Labelled boolean choice with public checked state.", props: { label: S("string", { required: true }), checked: S("boolean") , disabled: S("boolean") }, local: { checked: { type: "boolean", default: false } }, events: { change: { payload: { checked: "boolean" } } }, outputs: ["checked"] },
    "bar-chart": { summary: "Responsive horizontal bars with accessible labels and numeric values.", props: { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { label: S("string"), value: S("number") }, requiredKeys: ["label", "value"] }) }), format: S("string", { enum: ["text", "number", "currency", "percent"], default: "number" }), empty: S("string") } }
  };
  var FLOW_NOTES = {
    page: "Choose freely: reading for reports, wide for landing pages, full for tools. Any block may be the root. Navigation is optional.",
    section: "Compose heroes, report chapters and feature sections; actions are ordinary blocks. Avoid adding a card around every section.",
    grid: "Use for galleries, feature cards and dashboards; columns is the maximum, minSize controls when columns fit. Children remain in source order.",
    split: "Use for side-by-side explanation and interaction, image and prose, or input and output. Does not create a sidebar.",
    image: "Use HTTPS URLs, local / paths or raster data URLs. Provide descriptive alt text; use empty alt only for decoration.",
    code: "Display examples, JSON, logs or source. Content remains literal text even when it contains markup. Set language (js, ts, json, sh, py, yaml, sql, go, rust, java, c…) to colour keywords, strings, numbers and comments; unknown languages stay plain, and highlight:false turns it off.",
    list: "Use for instructions, summaries and checklists; items are text, ordered enables numbered steps.",
    divider: "Separate adjacent topics without wrapping them in cards.",
    textarea: "Use for notes, drafts and longer answers. Read value or bind it to declared state; change emits {value}.",
    slider: "Use for numeric exploration and simulations; change emits {value}. Native arrow keys adjust by step.",
    checkbox: "Use for independent options; change emits {checked}. Space toggles the native checkbox.",
    "bar-chart": "Use for comparisons; bind items to data or $map. Values stay visible to assistive technology, including negative values."
  };
  var freeFlowExports = { CorePage: CorePage, CoreSection: CoreSection, CoreGrid: CoreGrid, CoreSplit: CoreSplit, CoreImage: CoreImage, CoreCode: CoreCode, CoreList: CoreList, CoreDivider: CoreDivider, CoreTextarea: CoreTextarea, CoreSlider: CoreSlider, CoreCheckbox: CoreCheckbox, CoreBarChart: CoreBarChart };
  Object.keys(FLOW_INTERFACES).forEach(function (name) {
    var I = FLOW_INTERFACES[name];
    I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (name === "textarea" || name === "slider") DEFAULTS[name] = { change: [{ do: "setLocal", key: "value", value: { $event: "value" } }] };
    if (name === "checkbox") DEFAULTS[name] = { change: [{ do: "setLocal", key: "checked", value: { $event: "checked" } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    core[name] = contract("core", name, name === "code" ? "1.1.0" : "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "line-control", "accent"].concat(name === "code" ? ["success"] : []).concat(["focus"]), agent: { use: FLOW_NOTES[name] } });
    contracts[core[name]].a11y = { keyboard: name === "slider" ? "Native range: arrows and Home/End." : name === "checkbox" ? "Native checkbox: Tab and Space." : name === "textarea" ? "Native multiline text input: Tab to focus, typing to edit." : "Semantic content; interactive children own their keyboard behavior." };
  });

  // Catalog guidance can evolve without rewriting published contract refs.
  // Historical console-oriented notes otherwise keep steering new agents back
  // to sidebars even after the responsive roles have been installed.
  var authoring = {
    composition: "Any catalog block can be the root. Choose the shape from the content: page for reading/wide/full canvases, section for heroes or chapters, grid for collections, split for two panes, stack for local flow. Navigation is optional; tabs may be primary navigation and sidebars suit persistent workspace navigation.",
    guidance: {
      shell: { use: "Optional workspace frame with sidebar, header and main regions. Omit sidebar when it is not useful; page is another root choice.", avoid: "Nested workspace shells." },
      tabs: { use: "Switch between sibling views, including primary navigation when it fits the artifact." },
      stack: { use: "Local rows and columns. Use grid for responsive collections, split for unequal panes and page for a canvas.", avoid: "Undeclared styling; gap is a token spacing step." },
      text: { use: "Headings, short copy and long-form prose. Compose report chapters with sections; use $tpl for state-driven text." },
      // "{contract}" keeps the contract's own mechanics; "drop" removes a superseded sentence from them.
      "boundary-diagram": { use: "The default figure for architecture, flows, guard flows, lifecycles, sequences, navigation maps and ERDs: zones for real boundaries, titled cards with mono lines, orthogonal labelled edges, a takeaway caption. For a selectable detail, bind a choice beside it. {contract}", drop: "Use when spatial boundaries, heterogeneous cards and nested endpoints carry meaning; use diagram for auto layout. " },
      diagram: { use: "Explore-only: nine or more nodes the reader searches, zooms and selects (explore:true, selection driving another block). Draw every other figure as a boundary-diagram. {contract}", avoid: "The default figure; small or static flows, architectures, sequences or ERDs." }
    }
  };
  var originalCatalog = catalog;
  catalog = function (systemId) {
    var text = originalCatalog(systemId);
    Object.keys(authoring.guidance).forEach(function (role) {
      var ref = systems[systemId].components[role];
      var c = contracts[ref];
      if (c.system !== "core") return; // structural system overrides keep their own guidance
      var old = "  use: " + c.agent.use + (c.agent.avoid ? " · avoid: " + c.agent.avoid : "");
      var notes = authoring.guidance[role];
      var use = notes.use.replace("{contract}", c.agent.use.replace(notes.drop || "", ""));
      text = text.replace(old, "  use: " + use + (notes.avoid ? " · avoid: " + notes.avoid : ""));
    });
    return (text.split("\n").slice(0, 2).join("\n") + "\n" + authoring.composition + "\n" + text.split("\n").slice(2).join("\n")).split("\n").map(function (line) { return line.trimEnd(); }).join("\n");
  };
  freeFlowExports.authoring = authoring;

/* Presentation choices are closed enums, so an agent can art-direct a region
 * without supplying CSS. New contracts retain the old refs and implementations
 * for pinned documents. Palette CSS is generated from the checked token recipes. */
  var REGION_PALETTES = ["inherit", "ocean", "mint", "violet", "amber", "rose"];
  function regionPalette(value) { return choice(value, REGION_PALETTES, "inherit"); }
  function CoreSectionV2(p) {
    var scale = choice(p.scale, ["standard", "hero"], "standard");
    var level = choice(p.level, [1, 2, 3, 4], scale === "hero" ? 1 : 2);
    return h("section", { className: "kg-section kg-section--" + choice(p.tone, ["plain", "surface", "sunken", "accent"], "plain") + " kg-section--" + scale + " kg-palette-" + regionPalette(p.palette) + " kg-section--" + choice(p.backdrop, ["flat", "wash"], "flat"), style: spacingProps(p), "aria-label": p.title || undefined },
      p.eyebrow ? h("p", { className: "kg-section__eyebrow" }, p.eyebrow) : null,
      p.title ? h("h" + level, { className: "kg-section__title" }, p.title) : null,
      p.description ? h("p", { className: "kg-section__description" }, p.description) : null,
      h("div", { className: "kg-section__content" }, p.children),
      p.actions && p.actions.length ? h("div", { className: "kg-section__actions" }, p.actions) : null);
  }
  core.section = contract("core", "section", "1.1.0", "kages/section@1", CoreSectionV2, {
    props: { level: S("number", { enum: [1, 2, 3, 4], default: 2 }), palette: S("string", { enum: REGION_PALETTES, default: "inherit" }), scale: S("string", { enum: ["standard", "hero"], default: "standard" }), backdrop: S("string", { enum: ["flat", "wash"], default: "flat" }) },
    tokens: contracts["core/section@1.0.0"].tokens,
    agent: { use: "Compose heroes and chapters. Use scale:hero with level:1 for the opening, palette:ocean|mint|violet|amber|rose for a meaningful colour family, tone:accent for a tinted region, and backdrop:wash for a soft gradient. Palette affects the region and its controls in both themes; inherit preserves the workspace design. Reuse colours by meaning. Bind title, description or palette to state for a live result. Avoid a box around every section." }
  });
  Object.assign(interfaces["kages/section@1"].props, contracts[core.section].props);
  Object.assign(freeFlowExports, { CoreSectionV2: CoreSectionV2 });

  // Role resolution follows the current system; signed lockfiles instead need
  // the exact registered implementation, including superseded contract versions.
  freeFlowExports.implementation = function (ref) {
    return Object.prototype.hasOwnProperty.call(impls, ref) ? impls[ref] : undefined;
  };

/* Portable expressive blocks accept data, never markup or arbitrary SVG props.
 * Native controls own validation and keyboard behavior; shapes expose only a
 * fixed geometry vocabulary. See oracle/expressive-artifacts.feature. */
  function passiveLink(value) {
    if (typeof value !== "string" || /[\s\\<>]/.test(value)) return undefined;
    return /^(https?:\/\/[^/]+(?:\/|$)|\/(?!\/)|#|mailto:[^:]+@)/i.test(value) ? value : undefined;
  }
  function CoreLink(p) { var href = passiveLink(p.href), away = p.newTab || /^https?:/i.test(href || ""); return href ? h("a", { className: "kg-link", href: href, target: away ? "_blank" : undefined, rel: away ? "noopener noreferrer" : undefined }, p.label) : h("span", null, p.label); }
  function richRuns(runs) {
    return (Array.isArray(runs) ? runs : []).map(function (run, i) {
      if (!run || typeof run.text !== "string") return null;
      var child = run.text;
      if (run.code) child = h("code", null, child);
      if (run.bold) child = h("strong", null, child);
      if (run.italic) child = h("em", null, child);
      // A citation is a superscript link to the matching item of a `references`
      // block on the same page. The target id is the namespaced slug, so author
      // text can never become an arbitrary DOM id.
      var cite = typeof run.cite === "string" && anchorId(run.cite) ? anchorId("ref-" + run.cite) : undefined;
      if (cite) return h("sup", { key: i, className: "kg-cite" }, h("a", { href: "#" + cite, "aria-label": "Source " + run.text }, child));
      var href = passiveLink(run.href);
      // An external page must not replace the frame: it would appear under the host's own header.
      return h(href ? "a" : "span", { key: i, href: href, target: /^https?:/i.test(href || "") ? "_blank" : undefined, rel: /^https?:/i.test(href || "") ? "noopener noreferrer" : undefined }, child);
    });
  }
  function CoreRichText(p) {
    return h("div", { className: "kg-rich-text" }, (Array.isArray(p.nodes) ? p.nodes : []).map(function (node, i) {
      if (!node) return null;
      // A list item carries the same prose as a paragraph: a string, or an
      // array of runs. String() on a runs array would render "[object Object]"
      // and silently flatten links the contract promises will work.
      if (node.kind === "list") return h(node.ordered ? "ol" : "ul", { key: i }, (Array.isArray(node.items) ? node.items : []).map(function (item, j) { return h("li", { key: j }, Array.isArray(item) ? richRuns(item) : String(item)); }));
      if (node.kind === "code") return h("pre", { key: i }, h("code", null, String(node.text || "")));
      var tag = node.kind === "heading" ? "h" + choice(node.level, [2, 3, 4], 2) : node.kind === "quote" ? "blockquote" : "p";
      var body = node.runs ? richRuns(node.runs) : String(node.text || "");
      // Attribution sits outside the blockquote, in a figcaption (HTML's own
      // pattern for a cited quotation); a link on it is passive like any other.
      if (node.kind === "quote" && typeof node.attribution === "string" && node.attribution) {
        var from = passiveLink(node.href);
        return h("figure", { key: i, className: "kg-quote" }, h("blockquote", null, body), h("figcaption", null, from ? h("a", { href: from, rel: "noopener noreferrer" }, node.attribution) : node.attribution));
      }
      return h(tag, { key: i }, body);
    }));
  }
  /** Field-level validation message: announced when it appears, tied to its input
   *  through aria-describedby/aria-invalid by each field. Text only. */
  function fieldError(p, id) { return p.error ? h("span", { id: id, className: "kg-field__error", role: "alert" }, String(p.error)) : null; }
  function describedBy(uid, p) { var ids = [p.help ? uid + "-help" : null, p.error ? uid + "-err" : null].filter(Boolean).join(" "); return ids || undefined; }
  function CoreComposition(p) { return h("div", { className: "kg-composition" }, p.children); }
  function CoreTextField(p) {
    var uid = R().useId();
    return h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, p.label),
      h("input", { className: "kg-input", type: choice(p.kind, ["text", "email", "url"], "text"), "aria-label": p.label, "aria-describedby": describedBy(uid, p), "aria-invalid": p.error ? true : undefined, name: p.name, value: p.value == null ? "" : p.value, required: p.required, minLength: p.minLength, maxLength: p.maxLength, placeholder: p.placeholder, disabled: p.disabled,
        onChange: function (e) { fire(p.onChange, { value: e.target.value }); } }), p.help ? h("span", { id: uid + "-help", className: "kg-field__help" }, p.help) : null, fieldError(p, uid + "-err"));
  }
  function CoreNumberInput(p) {
    var uid = R().useId();
    return h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, p.label),
      h("input", { className: "kg-input", type: "number", "aria-describedby": describedBy(uid, p), "aria-invalid": p.error ? true : undefined, name: p.name, value: typeof p.value === "number" && isFinite(p.value) ? p.value : "", min: p.min, max: p.max, step: typeof p.step === "number" && p.step > 0 ? p.step : "any", required: p.required, disabled: p.disabled,
        onChange: function (e) { fire(p.onChange, { value: isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : null }); } }), fieldError(p, uid + "-err"));
  }
  function CoreDateInput(p) {
    var uid = R().useId();
    return h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, p.label),
      h("input", { className: "kg-input", type: "date", "aria-describedby": describedBy(uid, p), "aria-invalid": p.error ? true : undefined, name: p.name, value: p.value || "", min: p.min, max: p.max, required: p.required, disabled: p.disabled,
        onChange: function (e) { fire(p.onChange, { value: e.target.value }); } }), fieldError(p, uid + "-err"));
  }
  function CoreChoice(p) {
    var uid = R().useId();
    return h("fieldset", { className: "kg-choice", disabled: p.disabled, "aria-describedby": p.error ? uid + "-err" : undefined, "aria-invalid": p.error ? true : undefined }, h("legend", { className: "kg-field__label" }, p.label),
      (Array.isArray(p.options) ? p.options : []).map(function (o, i) { return h("label", { key: i }, h("input", { type: "radio", name: p.name || uid, value: o.value, checked: p.value === o.value, required: p.required, onChange: function () { fire(p.onChange, { value: o.value }); } }), h("span", null, o.label)); }), fieldError(p, uid + "-err"));
  }
  function CoreMultiselect(p) {
    var selected = Array.isArray(p.value) ? p.value : [], uid = R().useId();
    return h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, p.label),
      h("select", { className: "kg-input kg-multiselect", name: p.name, "aria-label": p.label, "aria-describedby": uid + "-help" + (p.error ? " " + uid + "-err" : ""), "aria-invalid": p.error ? true : undefined, multiple: true, value: selected, required: p.required, disabled: p.disabled,
        onChange: function (e) { fire(p.onChange, { value: Array.from(e.target.selectedOptions).map(function (o) { return o.value; }) }); } }, (Array.isArray(p.options) ? p.options : []).map(function (o, i) { return h("option", { key: i, value: o.value }, o.label); })),
      h("span", { id: uid + "-help", className: "kg-field__help" }, "Choose multiple with Ctrl or Command; use arrow keys and Shift on the keyboard."), fieldError(p, uid + "-err"));
  }
  function CoreForm(p) {
    return h("form", { className: "kg-form", "aria-label": p.label, onSubmit: function (e) {
      e.preventDefault();
      var values = Object.create(null);
      new FormData(e.currentTarget).forEach(function (value, key) {
        if (["__proto__", "constructor", "prototype"].indexOf(key) >= 0) return;
        if (Object.prototype.hasOwnProperty.call(values, key)) values[key] = [].concat(values[key], String(value)); else values[key] = String(value);
      });
      fire(p.onSubmit, { values: values });
    } }, p.children, h("button", { className: "kg-btn kg-btn--primary", type: "submit", disabled: p.disabled }, p.submitLabel || "Submit"));
  }

  function finiteNumber(n, fallback) { return typeof n === "number" && isFinite(n) ? Math.max(-1000000, Math.min(1000000, n)) : fallback; }
  function paint(value, fallback) { return "var(--kg-" + choice(value, ["accent", "ink", "ink-muted", "line", "surface", "sunken", "paper", "success", "danger"], fallback) + ")"; }
  // A wide figure is drawn in a fixed coordinate space and scaled to fit; on a
  // phone that shrinks its labels to unreadable. Give it a minimum width of 80%
  // of its drawing width inside a scrolling figure instead.
  function wideStyle(w) { return w >= 480 ? { minWidth: Math.round(w * .8) } : undefined; }
  function CoreScene(p) {
    var width = Math.max(1, finiteNumber(p.width, 640)), height = Math.max(1, finiteNumber(p.height, 360));
    return h("figure", { className: "kg-scene" + (width >= 480 ? " kg-scene--wide" : "") }, h("figcaption", null, p.caption || p.label),
      h("svg", { style: wideStyle(width), viewBox: "0 0 " + width + " " + height, role: p.interactive ? "group" : "img", "aria-label": p.label }, h("title", null, p.label),
        (Array.isArray(p.shapes) ? p.shapes : []).slice(0, 2000).map(function (s, i) {
          if (!s || ["rect", "circle", "line", "path", "text"].indexOf(s.kind) < 0) return null;
          var attrs = { key: i, fill: s.kind === "line" || s.kind === "path" ? "none" : paint(s.fill, "surface"), stroke: paint(s.stroke, "ink"), strokeWidth: Math.max(0, finiteNumber(s.strokeWidth, 1)), "aria-label": s.label || undefined };
          if (p.interactive && typeof s.id === "string") {
            attrs.role = "button"; attrs.tabIndex = 0;
            attrs.onClick = function () { fire(p.onSelect, { id: s.id }); };
            attrs.onKeyDown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fire(p.onSelect, { id: s.id }); } };
          }
          if (s.kind === "rect") Object.assign(attrs, { x: finiteNumber(s.x, 0), y: finiteNumber(s.y, 0), width: Math.max(0, finiteNumber(s.width, 100)), height: Math.max(0, finiteNumber(s.height, 60)), rx: Math.max(0, finiteNumber(s.radius, 8)) });
          if (s.kind === "circle") Object.assign(attrs, { cx: finiteNumber(s.x, 0), cy: finiteNumber(s.y, 0), r: Math.max(0, finiteNumber(s.radius, 20)) });
          if (s.kind === "line") Object.assign(attrs, { x1: finiteNumber(s.x, 0), y1: finiteNumber(s.y, 0), x2: finiteNumber(s.x2, 100), y2: finiteNumber(s.y2, 100) });
          if (s.kind === "path") { if (typeof s.d !== "string" || s.d.length > 20000 || !/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(s.d)) return null; attrs.d = s.d; }
          if (s.kind === "text") Object.assign(attrs, { x: finiteNumber(s.x, 0), y: finiteNumber(s.y, 0), fill: paint(s.fill, "ink"), stroke: "none", fontSize: Math.max(8, Math.min(64, finiteNumber(s.size, 16))) });
          return h(s.kind, attrs, s.kind === "text" ? String(s.text == null ? "" : s.text) : h("title", null, s.label || s.id || s.kind));
        })));
  }
  function CoreDiagram(p) {
    var nodes = (Array.isArray(p.nodes) ? p.nodes : []).filter(function (n) { return n && typeof n.id === "string"; }).slice(0, 200);
    var rows = Math.ceil(nodes.length / 3), width = 660, height = Math.max(140, rows * 140), positions = Object.create(null), shapes = [];
    // Labelled edges need a gap wider than their chip, or the label hides under the
    // nodes it connects; widen the automatic columns only when labels exist.
    var labelled = (Array.isArray(p.edges) ? p.edges : []).some(function (e) { return e && typeof e.label === "string" && e.label; }), colStep = labelled ? 300 : 220, labelShapes = [];
    nodes.forEach(function (n, i) { positions[n.id] = { x: finiteNumber(n.x, 20 + (i % 3) * colStep), y: finiteNumber(n.y, 30 + Math.floor(i / 3) * 140) }; });
    // Edges run between node boundaries (not centres, which hid every arrowhead
    // under the boxes), end in a two-stroke arrowhead, and carry their label on
    // a paper-coloured chip so text stays legible where it crosses the line.
    (Array.isArray(p.edges) ? p.edges : []).slice(0, 400).forEach(function (edge) {
      var from = positions[edge.from], to = positions[edge.to]; if (!from || !to || edge.from === edge.to) return;
      var ax = from.x + 90, ay = from.y + 35, bx = to.x + 90, by = to.y + 35, dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy);
      if (!isFinite(len) || len < 1) return;
      var ux = dx / len, uy = dy / len;
      // Distance from a rectangle's centre to its edge along the edge direction.
      var clip = Math.min(ux ? 90 / Math.abs(ux) : Infinity, uy ? 35 / Math.abs(uy) : Infinity) + 4;
      if (clip * 2 >= len) return; // boxes overlap or touch: no room for a line
      var sx = ax + ux * clip, sy = ay + uy * clip, ex = bx - ux * clip, ey = by - uy * clip;
      function r1(n) { return Math.round(n * 10) / 10; }
      shapes.push({ kind: "line", x: r1(sx), y: r1(sy), x2: r1(ex), y2: r1(ey), stroke: "ink-muted", strokeWidth: 2, label: edge.label || edge.from + " to " + edge.to });
      [.45, -.45].forEach(function (a) {
        var c = Math.cos(a), sn = Math.sin(a);
        shapes.push({ kind: "line", x: r1(ex), y: r1(ey), x2: r1(ex - (ux * c - uy * sn) * 12), y2: r1(ey - (ux * sn + uy * c) * 12), stroke: "ink-muted", strokeWidth: 2 });
      });
      if (typeof edge.label === "string" && edge.label) {
        var text = edge.label.slice(0, 24), w = Math.max(24, text.length * 7 + 12), mx = (sx + ex) / 2, my = (sy + ey) / 2;
        labelShapes.push({ kind: "rect", x: r1(mx - w / 2), y: r1(my - 11), width: w, height: 22, radius: 6, fill: "paper", stroke: "line", strokeWidth: 1 });
        labelShapes.push({ kind: "text", x: r1(mx - w / 2 + 6), y: r1(my + 5), text: text, size: 13, fill: "ink" });
      }
    });
    nodes.forEach(function (n) {
      var pos = positions[n.id]; width = Math.max(width, pos.x + 200); height = Math.max(height, pos.y + 100);
      shapes.push({ kind: "rect", id: n.id, x: pos.x, y: pos.y, width: 180, height: 70, fill: n.tone || "surface", label: n.label });
      shapes.push({ kind: "text", x: pos.x + 12, y: pos.y + 42, text: String(n.label || n.id).slice(0, 20), label: n.label });
    });
    // Labels go on the top layer so a chip that is wider than the gap stays readable.
    labelShapes.forEach(function (sh) { shapes.push(sh); });
    return CoreScene({ label: p.label, caption: p.caption, width: width, height: height, shapes: shapes, interactive: p.interactive, onSelect: p.onSelect });
  }
  function plot(p, scatter) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.x === "number" && isFinite(it.x) && typeof it.y === "number" && isFinite(it.y); }).slice(0, 2000);
    if (!items.length) return h("figure", { className: "kg-scene" }, h("figcaption", null, p.label), h("p", null, p.empty || "No data to show"));
    var xs = items.map(function (i) { return i.x; }), ys = items.map(function (i) { return i.y; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    // Normalize before subtraction so opposite near-MAX_VALUE coordinates do
    // not overflow into NaN geometry even though each input is finite.
    var scaleX = Math.max(Math.abs(minX), Math.abs(maxX), 1), scaleY = Math.max(Math.abs(minY), Math.abs(maxY), 1);
    var dx = maxX / scaleX - minX / scaleX, dy = maxY / scaleY - minY / scaleY;
    var points = items.map(function (it) { return { x: 50 + (dx ? (it.x / scaleX - minX / scaleX) / dx : .5) * 530, y: 250 - (dy ? (it.y / scaleY - minY / scaleY) / dy : .5) * 210 }; });
    var shapes = [{ kind: "line", x: 50, y: 250, x2: 580, y2: 250, stroke: "ink-muted" }, { kind: "line", x: 50, y: 40, x2: 50, y2: 250, stroke: "ink-muted" }];
    if (!scatter) shapes.push({ kind: "path", d: points.map(function (pt, i) { return (i ? "L" : "M") + pt.x + " " + pt.y; }).join(" "), stroke: "accent", strokeWidth: 3 });
    points.forEach(function (pt, i) { shapes.push({ kind: "circle", x: pt.x, y: pt.y, radius: 4, fill: "accent", label: (items[i].label || "Point " + (i + 1)) + ": " + items[i].x + ", " + items[i].y }); });
    shapes.push({ kind: "text", x: 50, y: 285, text: minX }, { kind: "text", x: 540, y: 285, text: maxX }, { kind: "text", x: 4, y: 36, text: maxY });
    return h("div", { className: "kg-plot" }, CoreScene({ label: p.label, width: 640, height: 310, shapes: shapes }),
      h("details", { className: "kg-chart-data" }, h("summary", null, "View chart data"), h("table", null, h("caption", null, p.label), h("thead", null, h("tr", null, h("th", null, "Label"), h("th", null, p.xLabel || "X"), h("th", null, p.yLabel || "Y"))), h("tbody", null, items.map(function (it, i) { return h("tr", { key: i }, h("td", null, it.label || i + 1), h("td", null, it.x), h("td", null, it.y)); })))));
  }
  function CoreLineChart(p) { return plot(p, false); }
  function CoreScatterChart(p) { return plot(p, true); }

  var CONTROL_PROPS = { label: S("string", { required: true }), name: S("string"), required: S("boolean"), disabled: S("boolean"), error: S("string") };
  var OPTIONS_PROP = S("array", { required: true, items: S("object", { properties: { value: S("string"), label: S("string") }, requiredKeys: ["value", "label"] }) });
  var PLOT_PROPS = { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { x: S("number"), y: S("number"), label: S("string") }, requiredKeys: ["x", "y"] }) }), xLabel: S("string"), yLabel: S("string"), empty: S("string") };
  var EXPRESSIVE = {
    composition: { summary: "Reusable document-local composition with typed inputs and a public value output.", props: { name: S("string", { required: true }), inputs: S("object"), value: S("string|number|boolean|object|array|null") }, slots: { children: {} }, outputs: ["value"] },
    link: { summary: "Accessible passive link; executable URL schemes are refused.", props: { label: S("string", { required: true }), href: S("string", { required: true }), newTab: S("boolean") } },
    "rich-text": { summary: "Structured headings, paragraphs, quotes, lists and inline emphasis without raw HTML.", props: { nodes: S("array", { required: true, items: S("object", { requiredKeys: ["kind"] }) }) } },
    "text-field": { summary: "Named text, email or URL field with native form validation.", props: merge(CONTROL_PROPS, { value: S("string"), kind: S("string", { enum: ["text", "email", "url"], default: "text" }), help: S("string"), placeholder: S("string"), minLength: S("number"), maxLength: S("number") }), local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    "number-input": { summary: "Named numeric field with min/max/step validation; empty value is null.", props: merge(CONTROL_PROPS, { value: S("number|null"), min: S("number"), max: S("number"), step: S("number") }), local: { value: { type: "number|null", default: null } }, events: { change: { payload: { value: "number|null" } } }, outputs: ["value"] },
    "date-input": { summary: "Named date field with native picker and ISO date output.", props: merge(CONTROL_PROPS, { value: S("string"), min: S("string"), max: S("string") }), local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    choice: { summary: "Named radio group with native keyboard navigation and a public selection.", props: merge(CONTROL_PROPS, { value: S("string"), options: OPTIONS_PROP }), local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    multiselect: { summary: "Named multiple selection with native keyboard support and array output.", props: merge(CONTROL_PROPS, { value: S("array", { items: S("string") }), options: OPTIONS_PROP }), local: { value: { type: "array", default: [] } }, events: { change: { payload: { value: "array" } } }, outputs: ["value"] },
    form: { summary: "Native validated form; submit emits named field values as strings or arrays of strings.", props: { label: S("string", { required: true }), submitLabel: S("string", { default: "Submit" }), disabled: S("boolean") }, slots: { children: {} }, events: { submit: { payload: { values: "object" } } } },
    scene: { summary: "Responsive vector scene assembled from rect/circle/line/path/text geometry and token colors.", props: { label: S("string", { required: true }), width: S("number", { default: 640 }), height: S("number", { default: 360 }), shapes: S("array", { required: true, items: S("object", { requiredKeys: ["kind"] }) }), interactive: S("boolean"), caption: S("string") }, events: { select: { payload: { id: "string" } } } },
    diagram: { summary: "Node and edge diagram with automatic placement or explicit coordinates.", props: { label: S("string", { required: true }), nodes: S("array", { required: true, items: S("object", { requiredKeys: ["id", "label"] }) }), edges: S("array", { items: S("object", { requiredKeys: ["from", "to"] }) }), interactive: S("boolean"), caption: S("string") }, events: { select: { payload: { id: "string" } } } },
    "line-chart": { summary: "Responsive numeric X/Y line chart with an accessible data table.", props: PLOT_PROPS },
    "scatter-chart": { summary: "Responsive numeric X/Y scatter plot with an accessible data table.", props: PLOT_PROPS }
  };
  var EXPRESSIVE_NOTES = {
    composition: "Define doc.compositions[name] with typed inputs, root, blocks, optional output expression and outputType:{type,enum?}. Use $input inside the definition; read instance.value outside. Definitions expand to ordinary installed blocks; never contain HTML or executable code.",
    link: "Use HTTPS/HTTP, local / paths, #anchors or mailto links. Provide meaningful label text.",
    "rich-text": "nodes kinds: paragraph, heading (level 2/3/4), quote (optional attribution and href), list (items, ordered), code. Prose accepts text or runs [{text,bold?,italic?,code?,href?,cite?}]. A run with cite:\"id\" and text:\"1\" is a superscript link to the references item with that id; the number is the item's position. Strings remain literal.",
    "text-field": "Use inside form with name and required/minLength/maxLength; email and url use browser validity. change emits {value}. Set error to show a field-level message (bind it to a $if over state for custom rules).",
    "number-input": "Use for calculations; an empty field emits null. Set name inside form; change emits {value}.",
    "date-input": "Date values and bounds are YYYY-MM-DD; change emits {value}.",
    choice: "Use for one option from a short list; options are [{value,label}]. change emits {value}.",
    multiselect: "Use for several choices; options are [{value,label}], value is a string array. change emits {value}.",
    form: "Place named native fields in children. Invalid fields prevent submit. submit emits {values}: string values, duplicate names become arrays. Wire submit to declared state or a host action.",
    scene: "shapes: {kind:rect|circle|line|path|text,id?,label?,x?,y?,width?,height?,radius?,x2?,y2?,d?,text?,size?,fill?,stroke?,strokeWidth?}. Colors: accent, ink, ink-muted, line, surface, sunken, paper, success, danger; no arbitrary SVG attributes. interactive shapes with id emit select {id} and support Enter/Space. label is the accessible name; caption is the visible sentence under the figure saying what to take from it (it replaces the label as the visible caption).",
    diagram: "nodes: [{id,label,x?,y?,tone?}], edges: [{from,to,label?}]. Coordinates are optional. interactive nodes emit select {id}. caption is the visible takeaway under the figure.",
    "line-chart": "items: [{x,y,label?}]. Supply sorted x values for ordered paths. Data is available in a keyboard-accessible table.",
    "scatter-chart": "items: [{x,y,label?}]. Both axes are numeric; use for correlation and simulations."
  };
  Object.assign(freeFlowExports, { CoreComposition: CoreComposition, CoreLink: CoreLink, CoreRichText: CoreRichText, CoreTextField: CoreTextField, CoreNumberInput: CoreNumberInput, CoreDateInput: CoreDateInput, CoreChoice: CoreChoice, CoreMultiselect: CoreMultiselect, CoreForm: CoreForm, CoreScene: CoreScene, CoreDiagram: CoreDiagram, CoreLineChart: CoreLineChart, CoreScatterChart: CoreScatterChart });
  // The reference has a closed event-to-prop table. Without registering submit
  // before contracts are built, the renderer wires an undefined prop and a
  // perfectly valid form silently drops every successful submission.
  HANDLER.submit = "onSubmit";
  Object.keys(EXPRESSIVE).forEach(function (name) {
    var I = EXPRESSIVE[name]; I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (I.local) DEFAULTS[name] = { change: [{ do: "setLocal", key: "value", value: { $event: "value" } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    // Fields gained the optional `error` prop: a minor contract release.
    core[name] = contract("core", name, /^(text-field|number-input|date-input|choice|multiselect|rich-text|scene|diagram)$/.test(name) ? "1.1.0" : "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "accent", "focus"], agent: { use: EXPRESSIVE_NOTES[name] } });
  });

/* Directed diagrams use graph structure for placement and retain a vertical
 * rendering for narrow containers. Labels and whole-node keyboard targets stay
 * readable instead of shrinking a desktop drawing to a phone. Old diagram refs
 * keep their renderer; explicit coordinates still use that established path. */
  function diagramLines(value, limit, count) {
    var words = String(value == null ? "" : value).slice(0, 2000).split(/\s+/), lines = [""];
    words.forEach(function (word) {
      while (word.length > limit) { if (lines[lines.length - 1]) lines.push(""); lines[lines.length - 1] = word.slice(0, limit); word = word.slice(limit); lines.push(""); }
      var last = lines.length - 1;
      if ((lines[last] + " " + word).trim().length > limit) lines.push(word); else lines[last] = (lines[last] + " " + word).trim();
    });
    var result = lines.slice(0, count);
    if (lines.length > count) result[count - 1] = result[count - 1].slice(0, limit - 1) + "…";
    return result;
  }

  // Kahn's algorithm gives DAGs stable, longest-path layers. A cycle falls back
  // to a bounded grid without dropping nodes or hiding a relationship.
  function diagramLayers(nodes, edges) {
    var degree = Object.create(null), rank = Object.create(null), outgoing = Object.create(null);
    nodes.forEach(function (n) { degree[n.id] = 0; rank[n.id] = 0; outgoing[n.id] = []; });
    edges.forEach(function (e) { degree[e.to]++; outgoing[e.from].push(e.to); });
    var queue = nodes.filter(function (n) { return !degree[n.id]; }).map(function (n) { return n.id; }), visited = 0;
    while (visited < queue.length) {
      var id = queue[visited++];
      outgoing[id].forEach(function (to) { rank[to] = Math.max(rank[to], rank[id] + 1); if (--degree[to] === 0) queue.push(to); });
    }
    return visited === nodes.length ? rank : null;
  }

  // The layout uses a regular lattice. Route long/backward connections through
  // its gutters, never through intervening boxes. Offsets stay within each gap;
  // increasing edge count must not make the canvas grow without bound.
  function diagramRoute(a, b, vertical, index) {
    var forward = vertical ? b.y > a.y : b.x > a.x, same = vertical ? b.y === a.y : b.x === a.x;
    var lane = index % 3, points, sx, sy, ex, ey, rail;
    if (vertical) {
      sx = a.x + 104; ex = b.x + 104;
      sy = a.y + (forward || same ? 98 : -2); ey = b.y + (forward && !same ? -8 : 104);
      if (!same && a.x === b.x && Math.abs(b.y - a.y) === 184) points = [[sx, sy], [ex, ey]];
      else if (same) points = [[sx, sy], [sx, a.y + 128 + lane * 12], [ex, a.y + 128 + lane * 12], [ex, ey]];
      else {
        var startY = a.y + (forward ? 128 + lane * 12 : -28 - lane * 8), endY = b.y + (forward ? -28 - lane * 8 : 128 + lane * 12);
        rail = Math.max(a.x, b.x) + 224 + lane * 4;
        points = [[sx, sy], [sx, startY], [rail, startY], [rail, endY], [ex, endY], [ex, ey]];
      }
    } else {
      sy = a.y + 48; ey = b.y + 48;
      sx = a.x + (forward || same ? 210 : -2); ex = b.x + (forward && !same ? -8 : 216);
      if (!same && a.y === b.y && Math.abs(b.x - a.x) === 328) points = [[sx, sy], [ex, ey]];
      else if (same) points = [[sx, sy], [a.x + 248 + lane * 8, sy], [a.x + 248 + lane * 8, ey], [ex, ey]];
      else {
        var startX = a.x + (forward ? 248 + lane * 8 : -40 - lane * 8), endX = b.x + (forward ? -40 - lane * 8 : 248 + lane * 8);
        rail = Math.max(a.y, b.y) + 128 + lane * 12;
        points = [[sx, sy], [startX, sy], [startX, rail], [endX, rail], [endX, ey], [ex, ey]];
      }
    }
    var middle = Math.floor((points.length - 1) / 2), before = points[points.length - 2];
    var dx = Math.sign(ex - before[0]), dy = Math.sign(ey - before[1]);
    return { points: points, path: points.map(function (pt, i) { return (i ? "L" : "M") + pt[0] + " " + pt[1]; }).join(" "),
      mx: (points[middle][0] + points[middle + 1][0]) / 2, my: (points[middle][1] + points[middle + 1][1]) / 2,
      arrow: (ex + dx * 6) + "," + (ey + dy * 6) + " " + (ex - dx * 3 - dy * 5) + "," + (ey - dy * 3 + dx * 5) + " " + (ex - dx * 3 + dy * 5) + "," + (ey - dy * 3 - dx * 5) };
  }

  function CoreDiagramV2(p) {
    var seen = Object.create(null);
    var nodes = (Array.isArray(p.nodes) ? p.nodes : []).filter(function (n) {
      if (!n || typeof n.id !== "string" || seen[n.id]) return false;
      seen[n.id] = true; return true;
    }).slice(0, 200);
    var ids = Object.create(null); nodes.forEach(function (n) { ids[n.id] = true; });
    var edges = (Array.isArray(p.edges) ? p.edges : []).filter(function (e) { return e && ids[e.from] && ids[e.to] && e.from !== e.to; }).slice(0, 400);
    // An explicit-coordinate document has already chosen its geometry; keep it.
    if (nodes.some(function (n) { return typeof n.x === "number" || typeof n.y === "number"; })) return CoreDiagram(p);
    if (!nodes.length) return h("figure", { className: "kg-diagram" }, h("p", null, p.empty || "No connections to show"));
    var layout = choice(p.layout, ["auto", "horizontal", "vertical", "grid"], "auto"), ranks = layout === "grid" ? null : diagramLayers(nodes, edges);
    function drawing(vertical) {
      var pos = Object.create(null), lanes = Object.create(null), width = 248, height = 136;
      nodes.forEach(function (n, i) {
        var col, row;
        if (ranks) {
          var rank = ranks[n.id], lane = lanes[rank] || 0; lanes[rank] = lane + 1;
          col = vertical ? lane : rank; row = vertical ? rank : lane;
        } else { col = vertical ? 0 : i % 3; row = vertical ? i : Math.floor(i / 3); }
        if (p.__layout === "sequence") { col = i; row = 0; }
        if (p.__layout === "swimlane") {
          var groups = []; nodes.forEach(function (node) { var group = node.group || "Other"; if (groups.indexOf(group) < 0) groups.push(group); });
          row = groups.indexOf(n.group || "Other");
          col = nodes.slice(0, i).filter(function (node) { return (node.group || "Other") === (n.group || "Other"); }).length;
        }
        pos[n.id] = { x: 20 + col * (vertical ? 248 : 328), y: 20 + row * 184 };
        width = Math.max(width, pos[n.id].x + 228); height = Math.max(height, pos[n.id].y + 116);
      });
      var labels = [], occupiedLabels = [];
      var connections = edges.map(function (edge, i) {
        var a = pos[edge.from], b = pos[edge.to], forward = vertical ? b.y >= a.y : b.x >= a.x;
        var sx = vertical ? a.x + 104 : a.x + (forward ? 210 : -2), sy = vertical ? a.y + (forward ? 98 : -2) : a.y + 48;
        var ex = vertical ? b.x + 104 : b.x + (forward ? -8 : 216), ey = vertical ? b.y + (forward ? -8 : 104) : b.y + 48;
        var mx = (sx + ex) / 2, my = (sy + ey) / 2;
        var path = vertical ? "M" + sx + " " + sy + " C" + sx + " " + my + " " + ex + " " + my + " " + ex + " " + ey
          : "M" + sx + " " + sy + " C" + mx + " " + sy + " " + mx + " " + ey + " " + ex + " " + ey;
        var arrow = vertical ? ex + "," + (ey + (forward ? 6 : -6)) + " " + (ex - 5) + "," + (ey + (forward ? -3 : 3)) + " " + (ex + 5) + "," + (ey + (forward ? -3 : 3))
          : (ex + (forward ? 6 : -6)) + "," + ey + " " + (ex + (forward ? -3 : 3)) + "," + (ey - 5) + " " + (ex + (forward ? -3 : 3)) + "," + (ey + 5);
        if (p.__route) {
          var routed = diagramRoute(a, b, vertical, i);
          path = routed.path; arrow = routed.arrow; mx = routed.mx; my = routed.my;
          routed.points.forEach(function (pt) { width = Math.max(width, pt[0] + 20); height = Math.max(height, pt[1] + 20); });
        }
        if (edge.label) {
          var text = diagramLines(edge.label, p.__route ? 14 : 16, 1)[0], lw = Math.max(30, text.length * 7 + 12), place = true;
          if (p.__route) {
            var options = [[0, 0], [0, 26], [0, -26], [lw + 8, 0], [-lw - 8, 0], [0, 52], [0, -52]];
            var found = options.find(function (offset) {
              var box = { x: mx + offset[0] - lw / 2, y: my + offset[1] - 10, w: lw, h: 20 };
              if (box.x < 2 || box.y < 2) return false;
              function touches(other) { return box.x < other.x + other.w + 4 && box.x + box.w + 4 > other.x && box.y < other.y + other.h + 4 && box.y + box.h + 4 > other.y; }
              if (nodes.some(function (node) { return touches({ x: pos[node.id].x, y: pos[node.id].y, w: 208, h: 96 }); }) || occupiedLabels.some(touches)) return false;
              occupiedLabels.push(box); return true;
            });
            place = !!found;
            if (found) { mx += found[0]; my += found[1]; width = Math.max(width, mx + lw / 2 + 12); height = Math.max(height, my + 22); }
          }
          // Every relationship remains in the connection table when no safe
          // visual label position exists; hiding a collision must not lose data.
          if (place) labels.push(h("g", { key: i }, h("title", null, String(edge.label)), h("rect", { className: "kg-diagram__edge-chip", x: mx - lw / 2, y: my - 10, width: lw, height: 20, rx: 5 }), h("text", { className: "kg-diagram__edge-label", x: mx, y: my + 4, textAnchor: "middle" }, text)));
        }
        return h("g", { key: i, opacity: Array.isArray(p.__connected) && (p.__connected.indexOf(edge.from) < 0 || p.__connected.indexOf(edge.to) < 0) ? .2 : undefined, className: "kg-palette-" + regionPalette(edge.palette) }, h("title", null, edge.from + " → " + edge.to + (edge.label ? ": " + String(edge.label) : "")), h("path", { className: "kg-diagram__edge", d: path }), h("polygon", { className: "kg-diagram__arrow", points: arrow }));
      });
      return h("svg", { viewBox: "0 0 " + width + " " + height, style: { minWidth: Math.round(width * .85) }, role: p.interactive ? "group" : "img", "aria-label": p.label }, h("title", null, p.label), connections,
        nodes.map(function (n) {
          var at = pos[n.id], selected = p.selected === n.id;
          var attrs = { key: n.id, transform: "translate(" + at.x + " " + at.y + ")", className: "kg-diagram__node kg-palette-" + regionPalette(n.palette), "aria-label": String(n.label || n.id) + (n.group ? ": " + String(n.group) : "") };
          if (Array.isArray(p.__connected) && p.__connected.indexOf(n.id) < 0) attrs.opacity = .25;
          if (p.interactive) {
            attrs.role = "button"; attrs.tabIndex = 0; attrs["aria-pressed"] = selected;
            attrs.onClick = function () { fire(p.onSelect, { id: n.id }); };
            attrs.onKeyDown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fire(p.onSelect, { id: n.id }); } };
          }
          var lines = diagramLines(n.label || n.id, 23, n.group ? 2 : 3), start = n.group ? 49 : 48 - (lines.length - 1) * 10;
          return h("g", attrs, h("title", null, String(n.label || n.id)),
            h("rect", { className: "kg-diagram__box", x: 0, y: 0, width: 208, height: 96, rx: 12 }),
            h("rect", { className: "kg-diagram__stripe", x: 0, y: 16, width: 4, height: 64, rx: 2 }),
            n.group ? h("text", { className: "kg-diagram__group", x: 16, y: 25 }, diagramLines(n.group, 26, 1)[0]) : null,
            h("text", { className: "kg-diagram__label", x: 16, y: start }, lines.map(function (line, i) { return h("tspan", { key: i, x: 16, dy: i ? 20 : 0 }, line); })));
        }), labels);
    }
    return h("figure", { className: "kg-diagram", "aria-label": p.label },
      layout === "auto" ? [h("div", { key: "desktop", className: "kg-diagram__viewport kg-diagram__desktop" }, drawing(false)), h("div", { key: "mobile", className: "kg-diagram__viewport kg-diagram__mobile" }, drawing(true))]
        : h("div", { className: "kg-diagram__viewport" }, drawing(layout === "vertical")),
      h("figcaption", { className: "kg-diagram__caption" }, p.caption || p.label));
  }
  core.diagram = contract("core", "diagram", "1.2.0", "kages/diagram@1", CoreDiagramV2, {
    props: { layout: S("string", { enum: ["auto", "horizontal", "vertical", "grid"], default: "auto" }), selected: S("string"), empty: S("string") },
    tokens: contracts["core/diagram@1.1.0"].tokens,
    agent: { use: "nodes [{id,label,group?,palette?}], edges [{from,to,label?,palette?}]. Palettes: inherit,ocean,mint,violet,amber,rose; assign by role and reuse across the page. Directed graphs are layered by edges; cycles use a grid. layout:auto becomes vertical in narrow containers; horizontal,vertical,grid are explicit. Full nodes support click/Enter/Space when interactive:true; select emits {id} and selected is public. Bind selected and a detail panel to the same state. group is a short category label. Explicit x/y uses the legacy geometry path (no palettes or selected highlight); use scene for arbitrary geometry. Caption states the takeaway, not just the title." }
  });
  contracts[core.diagram].local = { selected: { type: "string", default: "" } };
  contracts[core.diagram].outputs = ["selected"];
  contracts[core.diagram].defaults = { select: [{ do: "setLocal", key: "selected", value: { $event: "id" } }] };
  Object.assign(interfaces["kages/diagram@1"].props, contracts[core.diagram].props);
  interfaces["kages/diagram@1"].outputs = ["selected"];
  contracts[core.diagram].a11y = { keyboard: "Tab to a node; Enter or Space selects. Selection is exposed with aria-pressed. Narrow diagrams reflow vertically; large branched graphs scroll without shrinking labels." };
  Object.assign(freeFlowExports, { CoreDiagramV2: CoreDiagramV2 });
  freeFlowExports.diagramRoute = diagramRoute;

/* Batch 1 of the rich-artifact roles: data visualisation and disclosure.
 * Runs inside the reference closure after the expressive roles. Charts compute
 * numeric geometry from sanitised data and never forward data into SVG
 * attributes; colours are token paints picked from a fixed list. Every chart
 * also renders its values as a keyboard-reachable table so no information is
 * visual-only. See oracle/rich-artifacts.feature. */
  function richNum(n, fallback) { return typeof n === "number" && isFinite(n) ? Math.max(-1e9, Math.min(1e9, n)) : fallback; }
  // Rounding keeps path strings short and, more importantly, finite: a NaN
  // coordinate would silently blank an entire path instead of one point.
  function r2(n) { return Math.round(n * 100) / 100; }
  var SERIES = ["accent", "wire", "success", "danger", "ink-muted"];
  function seriesPaint(i) { return "var(--kg-" + SERIES[i % SERIES.length] + ")"; }
  // Only the newer contract wrapper supplies this trusted function. Legacy
  // contracts keep positional paint; document JSON can never supply a function.
  function dataPaint(p, index, key) {
    return p && typeof p.__dataPaint === "function" ? p.__dataPaint(key) : seriesPaint(index);
  }
  function dataTable(label, head, rows, options) {
    return h("details", { className: "kg-chart-data", open: options && options.open }, h("summary", null, options && options.summary || "View chart data"),
      h("table", null, h("caption", null, label), h("thead", null, h("tr", null, head.map(function (t, i) { return h("th", { key: i }, t); }))),
        h("tbody", null, rows.map(function (row, i) { return h("tr", { key: i }, row.map(function (cell, j) { return h("td", { key: j }, cell); })); }))));
  }
  function emptyChart(p) { return h("figure", { className: "kg-scene" }, h("figcaption", null, p.label), h("p", null, p.empty || "No data to show")); }

  function CoreAreaChart(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && isFinite(it.x) && typeof it.x === "number" && typeof it.y === "number" && isFinite(it.y); }).slice(0, 2000);
    if (!items.length) return emptyChart(p);
    var xs = items.map(function (i) { return i.x; }), ys = items.map(function (i) { return i.y; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min(0, Math.min.apply(null, ys)), maxY = Math.max(0, Math.max.apply(null, ys));
    var sx = Math.max(Math.abs(minX), Math.abs(maxX), 1), sy = Math.max(Math.abs(minY), Math.abs(maxY), 1);
    var dx = maxX / sx - minX / sx, dy = maxY / sy - minY / sy;
    var pts = items.map(function (it) { return { x: r2(50 + (dx ? (it.x / sx - minX / sx) / dx : .5) * 530), y: r2(250 - (dy ? (it.y / sy - minY / sy) / dy : .5) * 210) }; });
    var base = r2(250 - (dy ? (0 - minY / sy) / dy : 0) * 210);
    var line = pts.map(function (pt, i) { return (i ? "L" : "M") + pt.x + " " + pt.y; }).join(" ");
    var area = line + " L" + pts[pts.length - 1].x + " " + base + " L" + pts[0].x + " " + base + " Z";
    return h("figure", { className: "kg-scene kg-scene--wide kg-area" }, h("figcaption", null, p.label),
      h("svg", { style: wideStyle(640), viewBox: "0 0 640 310", role: "img", "aria-label": p.label }, h("title", null, p.label),
        h("line", { x1: 50, y1: 250, x2: 580, y2: 250, stroke: "var(--kg-ink-muted)" }), h("line", { x1: 50, y1: 40, x2: 50, y2: 250, stroke: "var(--kg-ink-muted)" }),
        h("path", { d: area, fill: "var(--kg-accent)", fillOpacity: .22, stroke: "none" }), h("path", { d: line, fill: "none", stroke: "var(--kg-accent)", strokeWidth: 3 }),
        h("text", { x: 50, y: 285, fill: "var(--kg-ink)", fontSize: 12 }, String(minX)), h("text", { x: 540, y: 285, fill: "var(--kg-ink)", fontSize: 12 }, String(maxX)), h("text", { x: 4, y: 36, fill: "var(--kg-ink)", fontSize: 12 }, String(maxY))),
      dataTable(p.label, ["Label", p.xLabel || "X", p.yLabel || "Y"], items.map(function (it, i) { return [it.label || i + 1, it.x, it.y]; })));
  }

  // A full circle cannot be drawn as one SVG arc (start equals end), so a lone
  // 100% slice is capped just short of 360 degrees instead of vanishing.
  function ringSlice(cx, cy, ro, ri, a0, a1) {
    var sweep = Math.min(a1 - a0, Math.PI * 2 - .0001), e = a0 + sweep, big = sweep > Math.PI ? 1 : 0;
    function pt(r, a) { return r2(cx + r * Math.cos(a)) + " " + r2(cy + r * Math.sin(a)); }
    return "M" + pt(ro, a0) + " A" + ro + " " + ro + " 0 " + big + " 1 " + pt(ro, e) + " L" + pt(ri, e) + " A" + ri + " " + ri + " 0 " + big + " 0 " + pt(ri, a0) + " Z";
  }
  function CoreDonutChart(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.value === "number" && isFinite(it.value) && it.value > 0; }).slice(0, 12);
    var total = items.reduce(function (s, it) { return s + it.value; }, 0);
    if (!items.length || !isFinite(total) || total <= 0) return emptyChart(p);
    var angle = -Math.PI / 2, hole = p.hole === false ? 0 : 62, slices = items.map(function (it, i) {
      var a1 = angle + it.value / total * Math.PI * 2, d = ringSlice(110, 110, 100, hole, angle, a1); angle = a1;
      var chosen = p.selected === it.label, attrs = { key: i, d: d, fill: dataPaint(p, i, it.label), stroke: chosen ? "var(--kg-ink)" : "var(--kg-paper)", strokeWidth: chosen ? 4 : 2, opacity: p.selected && !chosen ? .45 : 1 };
      // Selection is data-out only: the slice reports its label, value and
      // position and the document decides what that filters.
      if (p.interactive) {
        var pick = function () { fire(p.onSelect, { label: String(it.label), value: it.value, index: i }); };
        attrs.role = "button"; attrs.tabIndex = 0; attrs["aria-pressed"] = chosen; attrs["aria-label"] = it.label + ": " + it.value; attrs.onClick = pick;
        attrs.onKeyDown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } };
      }
      return h("path", attrs, h("title", null, it.label + ": " + it.value));
    });
    return h("figure", { className: "kg-scene kg-donut" }, h("figcaption", null, p.label),
      h("div", { className: "kg-donut__body" }, h("svg", { viewBox: "0 0 220 220", role: "img", "aria-label": p.label }, h("title", null, p.label), slices,
        hole ? h("text", { x: 110, y: 118, textAnchor: "middle", fill: "var(--kg-ink)", fontSize: 28 }, String(r2(total))) : null),
        h("ul", { className: "kg-legend" }, items.map(function (it, i) { return h("li", { key: i }, h("span", { className: "kg-legend__swatch", style: { background: dataPaint(p, i, it.label) } }), it.label, h("span", { className: "kg-legend__value" }, Math.round(it.value / total * 100) + "%")); }))),
      dataTable(p.label, ["Label", "Value"], items.map(function (it) { return [it.label, it.value]; })));
  }

  function CoreGauge(p) {
    var min = richNum(p.min, 0), max = richNum(p.max, 100); if (max <= min) max = min + 1;
    var value = Math.max(min, Math.min(max, richNum(p.value, min))), t = (value - min) / (max - min);
    var tone = choice(p.tone, ["accent", "success", "danger", "wire"], "accent");
    // A half-ring runs left to right over the top: angle pi to 2pi.
    var track = ringSlice(110, 110, 100, 76, Math.PI, Math.PI * 2 - .0001), fill = t > 0 ? ringSlice(110, 110, 100, 76, Math.PI, Math.PI + Math.max(.0002, t * Math.PI)) : "";
    return h("figure", { className: "kg-scene kg-gauge" }, h("figcaption", null, p.label),
      h("svg", { viewBox: "0 0 220 130", role: "meter", "aria-label": p.label, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": value }, h("title", null, p.label),
        h("path", { d: track, fill: "var(--kg-sunken)", stroke: "var(--kg-line)" }), fill ? h("path", { d: fill, fill: "var(--kg-" + tone + ")" }) : null,
        h("text", { x: 110, y: 108, textAnchor: "middle", fill: "var(--kg-ink)", fontSize: 30 }, String(r2(value)) + (p.unit ? " " + p.unit : ""))),
      h("p", { className: "kg-gauge__range" }, min + " – " + max));
  }

  function CoreSparkline(p) {
    var values = (Array.isArray(p.values) ? p.values : []).filter(function (n) { return typeof n === "number" && isFinite(n); }).slice(0, 500);
    if (values.length < 2) return h("span", { className: "kg-sparkline", role: "img", "aria-label": p.label }, "–");
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values), s = Math.max(Math.abs(min), Math.abs(max), 1), dy = max / s - min / s;
    var d = values.map(function (v, i) { return (i ? "L" : "M") + r2(i / (values.length - 1) * 118 + 1) + " " + r2(dy ? 29 - (v / s - min / s) / dy * 26 : 16); }).join(" ");
    return h("span", { className: "kg-sparkline" }, h("svg", { viewBox: "0 0 120 32", role: "img", "aria-label": p.label + ": " + values.join(", ") }, h("title", null, p.label), h("path", { d: d, fill: "none", stroke: "var(--kg-" + choice(p.tone, ["accent", "success", "danger", "wire"], "accent") + ")", strokeWidth: 2 })));
  }

  function CoreHeatmap(p) {
    var rows = (Array.isArray(p.rows) ? p.rows : []).slice(0, 60).map(String), cols = (Array.isArray(p.columns) ? p.columns : []).slice(0, 60).map(String);
    var grid = (Array.isArray(p.values) ? p.values : []).slice(0, rows.length);
    if (!rows.length || !cols.length) return emptyChart(p);
    var all = []; grid.forEach(function (r) { (Array.isArray(r) ? r : []).slice(0, cols.length).forEach(function (v) { if (typeof v === "number" && isFinite(v)) all.push(v); }); });
    var lo = all.length ? Math.min.apply(null, all) : 0, hi = all.length ? Math.max.apply(null, all) : 1, sc = Math.max(Math.abs(lo), Math.abs(hi), 1), span = hi / sc - lo / sc;
    return h("figure", { className: "kg-scene kg-heatmap" }, h("figcaption", null, p.label),
      h("div", { className: "kg-heatmap__scroll" }, h("table", { className: "kg-heatmap__table" }, h("thead", null, h("tr", null, h("th", null), cols.map(function (c, i) { return h("th", { key: i, scope: "col" }, c); }))),
        h("tbody", null, rows.map(function (r, i) {
          return h("tr", { key: i }, h("th", { scope: "row" }, r), cols.map(function (c, j) {
            var v = Array.isArray(grid[i]) ? grid[i][j] : undefined, ok = typeof v === "number" && isFinite(v);
            // Opacity (not a colour channel) carries the magnitude, so the cell
            // stays on the token palette and keeps text contrast via a floor.
            var cell = ok ? { background: "color-mix(in srgb, var(--kg-accent) " + Math.round(12 + (span ? (v / sc - lo / sc) / span : .5) * 78) + "%, var(--kg-paper))" } : undefined;
            var chosen = !!p.selected && p.selected.row === r && p.selected.column === c;
            if (p.interactive && ok) return h("td", { key: j, style: cell && cell.background ? cell : undefined, className: chosen ? "kg-heatmap__cell--on" : undefined }, h("button", { type: "button", className: "kg-heatmap__btn", "aria-pressed": chosen, title: r + " / " + c + ": " + v, onClick: function () { fire(p.onSelect, { row: r, column: c, value: v }); } }, v));
            return h("td", { key: j, style: cell, title: r + " / " + c + ": " + (ok ? v : "no data") }, ok ? v : "–");
          }));
        })))));
  }

  function CoreAlert(p) {
    var tone = choice(p.tone, ["info", "success", "warning", "danger"], "info");
    return h("div", { className: "kg-alert kg-alert--" + tone, role: tone === "danger" || tone === "warning" ? "alert" : "status" },
      p.title ? h("strong", { className: "kg-alert__title" }, p.title) : null, p.text ? h("p", { className: "kg-alert__text" }, p.text) : null, p.children && p.children.length ? h("div", { className: "kg-alert__content" }, p.children) : null);
  }

  function CoreAccordion(p) {
    var uid = R().useId(), items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.id === "string"; }).slice(0, 50);
    return h("div", { className: "kg-accordion" }, items.map(function (it, i) {
      var open = p.value === it.id, pid = uid + "-p" + i, bid = uid + "-b" + i;
      return h("div", { key: it.id, className: "kg-accordion__item" },
        h("h3", { className: "kg-accordion__heading" }, h("button", { id: bid, type: "button", className: "kg-accordion__trigger", "aria-expanded": open, "aria-controls": pid, onClick: function () { fire(p.onChange, { value: open ? "" : it.id }); } }, it.title, h("span", { "aria-hidden": "true", className: "kg-accordion__chev" }, open ? "–" : "+"))),
        h("div", { id: pid, role: "region", "aria-labelledby": bid, hidden: !open, className: "kg-accordion__panel" }, String(it.body == null ? "" : it.body)));
    }));
  }

  function CoreStepper(p) {
    var steps = (Array.isArray(p.steps) ? p.steps : []).filter(function (s) { return s && typeof s.id === "string"; }).slice(0, 20);
    var at = steps.findIndex(function (s) { return s.id === p.value; });
    return h("ol", { className: "kg-stepper", "aria-label": p.label }, steps.map(function (s, i) {
      var state = i < at ? "done" : i === at ? "current" : "todo", inner = [h("span", { key: "n", className: "kg-stepper__num", "aria-hidden": "true" }, state === "done" ? "✓" : i + 1), h("span", { key: "l", className: "kg-stepper__text" }, h("span", { className: "kg-stepper__label" }, s.label), s.description ? h("span", { className: "kg-stepper__desc" }, s.description) : null)];
      return h("li", { key: s.id, className: "kg-stepper__step kg-stepper__step--" + state, "aria-current": state === "current" ? "step" : undefined },
        p.interactive ? h("button", { type: "button", className: "kg-stepper__btn", onClick: function () { fire(p.onChange, { value: s.id }); } }, inner) : h("div", { className: "kg-stepper__btn" }, inner));
    }));
  }

  function CoreTimeline(p) {
    return h("ol", { className: "kg-timeline", "aria-label": p.label }, (Array.isArray(p.items) ? p.items : []).filter(Boolean).slice(0, 200).map(function (it, i) {
      return h("li", { key: i, className: "kg-timeline__item kg-timeline__item--" + choice(it.tone, ["neutral", "accent", "success", "danger"], "neutral") },
        it.time ? h("time", { className: "kg-timeline__time" }, String(it.time)) : null, h("strong", { className: "kg-timeline__title" }, String(it.title == null ? "" : it.title)), it.description ? h("p", { className: "kg-timeline__desc" }, String(it.description)) : null);
    }));
  }

  function CoreModal(p) {
    var ref = R().useRef(null), open = !!p.open;
    // Move focus into the dialog on open, otherwise keyboard users stay on a
    // page they can no longer see; restore it on close for the same reason.
    R().useEffect(function () {
      if (!open || !ref.current) return;
      var prev = document.activeElement; ref.current.focus();
      return function () { if (prev && prev.focus) prev.focus(); };
    }, [open]);
    if (!open) return null;
    function close() { fire(p.onChange, { open: false }); }
    return h("div", { className: "kg-modal", onClick: function (e) { if (e.target === e.currentTarget) close(); } },
      h("div", { ref: ref, className: "kg-modal__dialog", role: "dialog", "aria-modal": "true", "aria-label": p.label, tabIndex: -1, onKeyDown: function (e) { if (e.key === "Escape") { e.stopPropagation(); close(); } } },
        h("div", { className: "kg-modal__head" }, h("h2", { className: "kg-modal__title" }, p.label), h("button", { type: "button", className: "kg-modal__close", "aria-label": p.closeLabel || "Close", onClick: close }, "×")),
        h("div", { className: "kg-modal__body" }, p.children)));
  }

  var TONE4 = S("string", { enum: ["accent", "success", "danger", "wire"], default: "accent" });
  var XY_PROPS = { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { x: S("number"), y: S("number"), label: S("string") }, requiredKeys: ["x", "y"] }) }), xLabel: S("string"), yLabel: S("string"), empty: S("string") };
  var RICH = {
    "area-chart": { summary: "Responsive filled area chart of numeric X/Y data with an accessible data table.", props: XY_PROPS },
    "donut-chart": { summary: "Part-to-whole ring chart with a legend, percentages and an accessible data table.", props: { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { label: S("string"), value: S("number") }, requiredKeys: ["label", "value"] }) }), hole: S("boolean", { default: true }), empty: S("string"), interactive: S("boolean"), selected: S("string") }, local: { selected: { type: "string", default: "" } }, events: { select: { payload: { label: "string", value: "number", index: "number" } } }, outputs: ["selected"] },
    gauge: { summary: "Single value on a half-ring scale between a minimum and maximum.", props: { label: S("string", { required: true }), value: S("number", { required: true }), min: S("number", { default: 0 }), max: S("number", { default: 100 }), unit: S("string"), tone: TONE4 } },
    sparkline: { summary: "Tiny inline trend line for a series of numbers; sits next to a stat or in a table cell.", props: { label: S("string", { required: true }), values: S("array", { required: true, items: S("number") }), tone: TONE4 } },
    heatmap: { summary: "Row by column matrix whose cell shading shows magnitude, with every value readable as text.", props: { label: S("string", { required: true }), rows: S("array", { required: true, items: S("string") }), columns: S("array", { required: true, items: S("string") }), values: S("array", { required: true, items: S("array", { items: S("number") }) }), empty: S("string"), interactive: S("boolean"), selected: S("object") }, local: { selected: { type: "object|null", default: null } }, events: { select: { payload: { row: "string", column: "string", value: "number" } } }, outputs: ["selected"] },
    alert: { summary: "Inline callout for information, success, warning or danger with an optional title and content.", props: { tone: S("string", { enum: ["info", "success", "warning", "danger"], default: "info" }), title: S("string"), text: S("string") }, slots: { children: {} } },
    accordion: { summary: "Stack of headings that each reveal a panel; one open at a time with a public value.", props: { items: S("array", { required: true, items: S("object", { properties: { id: S("string"), title: S("string"), body: S("string") }, requiredKeys: ["id", "title"] }) }), value: S("string") }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    stepper: { summary: "Ordered progress through named steps; optionally clickable, with the current step public.", props: { label: S("string", { required: true }), steps: S("array", { required: true, items: S("object", { properties: { id: S("string"), label: S("string"), description: S("string") }, requiredKeys: ["id", "label"] }) }), value: S("string"), interactive: S("boolean") }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    timeline: { summary: "Chronological list of events with optional times, descriptions and tone.", props: { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { title: S("string"), time: S("string"), description: S("string"), tone: S("string", { enum: ["neutral", "accent", "success", "danger"] }) }, requiredKeys: ["title"] }) }) } },
    modal: { summary: "Dialog layered over the artifact; opened and closed by commands, Escape or the close button.", props: { label: S("string", { required: true }), open: S("boolean"), closeLabel: S("string") }, slots: { children: {} }, local: { open: { type: "boolean", default: false } }, events: { change: { payload: { open: "boolean" } } }, outputs: ["open"] }
  };
  var RICH_NOTES = {
    "area-chart": "items: [{x,y,label?}] with sorted x. Use for volume over time; prefer line-chart when several readings overlap.",
    "donut-chart": "items: [{label,value}] with positive values, at most 12 slices. Use for part-to-whole with few categories; use bar-chart to compare many. Set interactive to make slices selectable: select emits {label,value,index} and the public output `selected` is the label (empty = none); filter other blocks with $filter on it.",
    gauge: "value within min..max (clamped). tone is a token colour. Use for one KPI against a known scale, not for trends.",
    sparkline: "values: number[]; no axes. Put beside a stat for trend. Provide a label that states what the series is.",
    heatmap: "rows and columns are labels; values[row][column] numbers. Use for intensity across two categories. Missing cells show a dash. interactive makes cells buttons: select emits {row,column,value}; output `selected` is {row,column} or null.",
    alert: "tone info|success|warning|danger; title and text, or children. danger and warning announce immediately.",
    accordion: "items: [{id,title,body}]; value is the open id (empty closes all). change emits {value}. Use for FAQs and optional detail.",
    stepper: "steps: [{id,label,description?}]; value is the current id. interactive makes steps buttons; change emits {value}. Wire value to state to drive step content with visible.",
    timeline: "items: [{title,time?,description?,tone?}] in order. Use for history, roadmaps and activity logs.",
    modal: "Place content in children. Open with a button command {do:'call',target:modal,command:'open'}; Escape, the backdrop and the close button emit change {open:false}. Use sparingly for confirmations and detail."
  };
  Object.assign(freeFlowExports, { CoreAreaChart: CoreAreaChart, CoreDonutChart: CoreDonutChart, CoreGauge: CoreGauge, CoreSparkline: CoreSparkline, CoreHeatmap: CoreHeatmap, CoreAlert: CoreAlert, CoreAccordion: CoreAccordion, CoreStepper: CoreStepper, CoreTimeline: CoreTimeline, CoreModal: CoreModal });
  CMD.modal = { open: [{ do: "setLocal", key: "open", value: true }], close: [{ do: "setLocal", key: "open", value: false }], toggle: [{ do: "setLocal", key: "open", value: { $not: { $self: "open" } } }] };
  Object.keys(RICH).forEach(function (name) {
    var I = RICH[name]; I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (name === "accordion" || name === "stepper") DEFAULTS[name] = { change: [{ do: "setLocal", key: "value", value: { $event: "value" } }] };
    if (name === "donut-chart") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $if: [{ $eq: [{ $self: "selected" }, { $event: "label" }] }, "", { $event: "label" }] } }] };
    if (name === "heatmap") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { row: { $event: "row" }, column: { $event: "column" } } }] };
    if (name === "modal") DEFAULTS[name] = { change: [{ do: "setLocal", key: "open", value: { $event: "open" } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    // Adding the optional select event/output to these two is a minor contract change.
    core[name] = contract("core", name, name === "donut-chart" || name === "heatmap" ? "1.1.0" : "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "accent", "wire", "success", "danger", "focus"], agent: { use: RICH_NOTES[name] } });
  });

/* Batch 2 of the rich-artifact roles: work-app, input and media blocks.
 * Runs after rich.js in the reference closure and reuses its helpers (r2,
 * richNum, dataTable). Everything is built from React nodes and native
 * controls: markdown and TeX are parsed into elements, never into HTML, so a
 * hostile string can only ever become text. See oracle/rich-artifacts.feature. */
  function dayKey(y, m, d) { return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"); }
  function optList(options) { return (Array.isArray(options) ? options : []).filter(function (o) { return o && typeof o.value === "string"; }).slice(0, 500).map(function (o) { return { value: o.value, label: String(o.label == null ? o.value : o.label) }; }); }

  function CoreSwitch(p) {
    var on = !!p.checked;
    return h("div", { className: "kg-switch" }, h("button", { type: "button", role: "switch", "aria-checked": on, "aria-label": p.label, disabled: p.disabled, className: "kg-switch__track" + (on ? " kg-switch__track--on" : ""), onClick: function () { fire(p.onChange, { checked: !on }); } }, h("span", { className: "kg-switch__thumb" })), h("span", { className: "kg-switch__label", "aria-hidden": "true" }, p.label));
  }

  function CoreCombobox(p) {
    var R_ = R(), uid = R_.useId(), options = optList(p.options), st = R_.useState(null), query = st[0], setQuery = st[1], ac = R_.useState(0), active = ac[0], setActive = ac[1];
    var selected = options.filter(function (o) { return o.value === p.value; })[0], open = query !== null;
    var shown = open ? options.filter(function (o) { return o.label.toLowerCase().indexOf(String(query).toLowerCase()) >= 0; }) : [];
    var at = Math.min(active, Math.max(0, shown.length - 1));
    function choose(o) { fire(p.onChange, { value: o.value }); setQuery(null); setActive(0); }
    return h("div", { className: "kg-field kg-free-field kg-combobox" }, h("label", { className: "kg-field__label", htmlFor: uid + "-in" }, p.label),
      h("input", { id: uid + "-in", className: "kg-input", role: "combobox", "aria-expanded": open, "aria-controls": uid + "-list", "aria-autocomplete": "list", "aria-activedescendant": open && shown.length ? uid + "-o" + at : undefined, autoComplete: "off", name: p.name, placeholder: p.placeholder, disabled: p.disabled, required: p.required,
        value: open ? query : selected ? selected.label : "",
        onFocus: function () { setQuery(""); },
        onBlur: function () { setQuery(null); },
        onChange: function (e) { setQuery(e.target.value); setActive(0); },
        onKeyDown: function (e) {
          if (e.key === "ArrowDown") { e.preventDefault(); if (!open) setQuery(""); else setActive(Math.min(shown.length - 1, at + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(0, at - 1)); }
          else if (e.key === "Enter" && open && shown[at]) { e.preventDefault(); choose(shown[at]); }
          else if (e.key === "Escape" && open) { e.preventDefault(); setQuery(null); }
        } }),
      open ? h("ul", { id: uid + "-list", role: "listbox", "aria-label": p.label, className: "kg-combobox__list" }, shown.length ? shown.map(function (o, i) {
        // onMouseDown (not click) so the input's blur does not close the list first.
        return h("li", { key: o.value, id: uid + "-o" + i, role: "option", "aria-selected": o.value === p.value, className: "kg-combobox__opt" + (i === at ? " kg-combobox__opt--active" : ""), onMouseDown: function (e) { e.preventDefault(); choose(o); } }, o.label);
      }) : h("li", { className: "kg-combobox__none", role: "presentation" }, p.empty || "No matches")) : null);
  }

  function CoreTree(p) {
    var R_ = R(), ex = R_.useState(null), expandedState = ex[0], setExpanded = ex[1], count = 0;
    function clean(list, depth) {
      if (!Array.isArray(list) || depth > 8) return [];
      return list.filter(function (n) { return n && typeof n.id === "string" && count++ < 500; }).map(function (n) { return { id: n.id, label: String(n.label == null ? n.id : n.label), children: clean(n.children, depth + 1) }; });
    }
    var nodes = clean(p.nodes, 0);
    var expanded = expandedState || (function () { var s = Object.create(null); (function walk(l) { l.forEach(function (n) { if (p.expandAll) s[n.id] = true; walk(n.children); }); })(nodes); return s; })();
    function toggle(id, value) { var s = Object.create(null); Object.keys(expanded).forEach(function (k) { s[k] = expanded[k]; }); s[id] = value; setExpanded(s); }
    function move(e, delta) {
      var items = Array.from(e.currentTarget.closest("[role=tree]").querySelectorAll("[role=treeitem] > .kg-tree__row")), i = items.indexOf(e.currentTarget) + delta;
      if (items[i]) { e.preventDefault(); items[i].focus(); }
    }
    function render(list, level) {
      return h("ul", { role: level ? "group" : "tree", "aria-label": level ? undefined : p.label, className: "kg-tree" + (level ? " kg-tree--nested" : "") }, list.map(function (n) {
        var branch = n.children.length > 0, open = !!expanded[n.id];
        return h("li", { key: n.id, role: "treeitem", "aria-expanded": branch ? open : undefined, "aria-selected": p.value === n.id, "aria-level": level + 1 },
          h("button", { type: "button", className: "kg-tree__row" + (p.value === n.id ? " kg-tree__row--on" : ""), onClick: function () { if (branch) toggle(n.id, !open); fire(p.onSelect, { id: n.id }); },
            onKeyDown: function (e) {
              if (e.key === "ArrowDown") move(e, 1); else if (e.key === "ArrowUp") move(e, -1);
              else if (e.key === "ArrowRight" && branch && !open) { e.preventDefault(); toggle(n.id, true); }
              else if (e.key === "ArrowLeft" && branch && open) { e.preventDefault(); toggle(n.id, false); }
            } }, h("span", { className: "kg-tree__twist", "aria-hidden": "true" }, branch ? (open ? "▾" : "▸") : ""), n.label),
          branch && open ? render(n.children, level + 1) : null);
      }));
    }
    return nodes.length ? render(nodes, 0) : h("p", null, p.empty || "Nothing to show");
  }

  function CoreDataGrid(p) {
    var R_ = R(), columns = (Array.isArray(p.columns) ? p.columns : []).filter(function (c) { return c && typeof c.key === "string"; }).slice(0, 30);
    var rows = (Array.isArray(p.rows) ? p.rows : []).filter(function (r) { return r && typeof r === "object"; }).slice(0, 5000);
    var s1 = R_.useState({ key: null, dir: 1 }), sort = s1[0], setSort = s1[1], s2 = R_.useState(""), q = s2[0], setQ = s2[1], s3 = R_.useState(0), page = s3[0], setPage = s3[1];
    var size = Math.max(1, Math.min(100, Math.floor(richNum(p.pageSize, 10)))), uid = R_.useId();
    var indexed = rows.map(function (r, i) { return { row: r, index: i }; });
    var term = q.toLowerCase();
    if (term) indexed = indexed.filter(function (e) { return columns.some(function (c) { return String(e.row[c.key] == null ? "" : e.row[c.key]).toLowerCase().indexOf(term) >= 0; }); });
    if (sort.key) indexed = indexed.slice().sort(function (a, b) {
      var x = a.row[sort.key], y = b.row[sort.key], nx = typeof x === "number", ny = typeof y === "number", c = nx && ny ? x - y : String(x == null ? "" : x).localeCompare(String(y == null ? "" : y), "en");
      // Original position breaks ties so repeated clicks never shuffle equals.
      return (c || a.index - b.index) * (c ? sort.dir : 1);
    });
    var pages = Math.max(1, Math.ceil(indexed.length / size)), cur = Math.min(page, pages - 1), view = indexed.slice(cur * size, cur * size + size);
    return h("div", { className: "kg-grid-data" },
      p.filterable ? h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, "Filter " + p.label), h("input", { className: "kg-input", type: "search", value: q, "aria-label": "Filter " + p.label, onChange: function (e) { setQ(e.target.value); setPage(0); } })) : null,
      h("div", { className: "kg-grid-data__scroll" }, h("table", { className: "kg-grid-data__table", "aria-label": p.label },
        h("thead", null, h("tr", null, columns.map(function (c) {
          var on = sort.key === c.key;
          return h("th", { key: c.key, scope: "col", "aria-sort": on ? (sort.dir > 0 ? "ascending" : "descending") : "none" }, p.sortable === false ? c.label : h("button", { type: "button", className: "kg-grid-data__sort", onClick: function () { setSort({ key: c.key, dir: on ? -sort.dir : 1 }); setPage(0); } }, c.label, h("span", { "aria-hidden": "true" }, on ? (sort.dir > 0 ? " ▲" : " ▼") : "")));
        }))),
        h("tbody", null, view.length ? view.map(function (e) {
          var picked = !!p.selected && JSON.stringify(p.selected) === JSON.stringify(e.row);
          return h("tr", { key: e.index, tabIndex: 0, "aria-selected": !!picked, className: "kg-grid-data__row" + (picked ? " kg-grid-data__row--on" : ""),
            onClick: function () { fire(p.onSelect, { row: e.row, index: e.index }); },
            onKeyDown: function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); fire(p.onSelect, { row: e.row, index: e.index }); } } },
            columns.map(function (c) { var v = e.row[c.key]; return h("td", { key: c.key, className: typeof v === "number" ? "kg-grid-data__num" : undefined }, v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)); }));
        }) : h("tr", null, h("td", { colSpan: Math.max(1, columns.length) }, p.empty || "No rows"))))),
      pages > 1 ? h("div", { className: "kg-grid-data__pager" }, h("button", { type: "button", className: "kg-btn", disabled: cur === 0, onClick: function () { setPage(cur - 1); } }, "Previous"), h("span", { id: uid + "-pg", "aria-live": "polite" }, "Page " + (cur + 1) + " of " + pages), h("button", { type: "button", className: "kg-btn", disabled: cur >= pages - 1, onClick: function () { setPage(cur + 1); } }, "Next")) : null);
  }

  function CoreKanban(p) {
    var cols = (Array.isArray(p.columns) ? p.columns : []).filter(function (c) { return c && typeof c.id === "string"; }).slice(0, 12);
    var cards = (Array.isArray(p.board) ? p.board : Array.isArray(p.cards) ? p.cards : []).filter(function (c) { return c && typeof c.id === "string"; }).slice(0, 1000);
    function moveTo(card, to) { fire(p.onMove, { id: card.id, from: card.column, to: to, cards: cards.map(function (c) { return c.id === card.id ? Object.assign({}, c, { column: to }) : c; }) }); }
    return h("div", { className: "kg-kanban", role: "group", "aria-label": p.label }, cols.map(function (col, ci) {
      var mine = cards.filter(function (c) { return c.column === col.id; });
      return h("section", { key: col.id, className: "kg-kanban__col", "aria-label": col.title + ", " + mine.length + " cards" }, h("h3", { className: "kg-kanban__title" }, col.title, h("span", { className: "kg-kanban__count" }, mine.length)),
        h("ul", { className: "kg-kanban__cards" }, mine.map(function (card) {
          return h("li", { key: card.id, className: "kg-kanban__card" }, h("strong", null, String(card.title == null ? card.id : card.title)), card.description ? h("p", null, String(card.description)) : null,
            h("div", { className: "kg-kanban__moves" },
              ci > 0 ? h("button", { type: "button", className: "kg-btn", "aria-label": "Move " + card.title + " to " + cols[ci - 1].title, onClick: function () { moveTo(card, cols[ci - 1].id); } }, "←") : null,
              ci < cols.length - 1 ? h("button", { type: "button", className: "kg-btn", "aria-label": "Move " + card.title + " to " + cols[ci + 1].title, onClick: function () { moveTo(card, cols[ci + 1].id); } }, "→") : null));
        })));
    }));
  }

  function CoreCalendar(p) {
    var R_ = R(), m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(p.month || "")), off = R_.useState(0), offset = off[0], setOffset = off[1];
    if (!m) return h("p", { className: "kg-missing", role: "alert" }, "Calendar month must look like 2026-03.");
    var total = Number(m[1]) * 12 + Number(m[2]) - 1 + offset, year = Math.floor(total / 12), month = ((total % 12) + 12) % 12;
    var first = new Date(Date.UTC(year, month, 1)), days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate(), start = p.weekStart === 0 ? 0 : 1, lead = (first.getUTCDay() - start + 7) % 7;
    var byDate = Object.create(null); (Array.isArray(p.events) ? p.events : []).slice(0, 2000).forEach(function (e) { if (e && typeof e.date === "string") (byDate[e.date] = byDate[e.date] || []).push(e); });
    var names = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"], head = names.slice(start).concat(names.slice(0, start)), cells = [];
    for (var i = 0; i < lead; i++) cells.push(h("td", { key: "l" + i, className: "kg-calendar__pad" }));
    for (var d = 1; d <= days; d++) (function (day) {
      var key = dayKey(year, month, day), ev = byDate[key] || [], on = p.value === key;
      cells.push(h("td", { key: key }, h("button", { type: "button", className: "kg-calendar__day" + (on ? " kg-calendar__day--on" : ""), "aria-pressed": on, "aria-label": key + (ev.length ? ", " + ev.length + " events: " + ev.map(function (e) { return e.title; }).join(", ") : ""), onClick: function () { fire(p.onChange, { value: key }); } }, h("span", null, day), ev.length ? h("span", { className: "kg-calendar__dot", "aria-hidden": "true" }) : null)));
    })(d);
    var weeks = []; for (var w = 0; w < cells.length; w += 7) weeks.push(h("tr", { key: w }, cells.slice(w, w + 7)));
    var picked = byDate[p.value] || [];
    return h("div", { className: "kg-calendar" }, h("div", { className: "kg-calendar__bar" }, h("button", { type: "button", className: "kg-btn", "aria-label": "Previous month", onClick: function () { setOffset(offset - 1); } }, "‹"),
      h("strong", { "aria-live": "polite" }, ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][month] + " " + year),
      h("button", { type: "button", className: "kg-btn", "aria-label": "Next month", onClick: function () { setOffset(offset + 1); } }, "›")),
      h("table", { className: "kg-calendar__grid", "aria-label": p.label }, h("thead", null, h("tr", null, head.map(function (n) { return h("th", { key: n, scope: "col" }, n); }))), h("tbody", null, weeks)),
      picked.length ? h("ul", { className: "kg-calendar__events" }, picked.map(function (e, i) { return h("li", { key: i }, String(e.title)); })) : null);
  }

  function CoreCarousel(p) {
    var slides = (Array.isArray(p.slides) ? p.slides : []).filter(Boolean).slice(0, 50), uid = R().useId();
    if (!slides.length) return h("p", null, p.empty || "No slides");
    var at = Math.max(0, Math.min(slides.length - 1, Math.floor(richNum(p.index, 0)))), s = slides[at], src = s.src ? imageSource(s.src) : undefined;
    function go(i) { fire(p.onChange, { index: (i + slides.length) % slides.length }); }
    return h("section", { className: "kg-carousel", "aria-roledescription": "carousel", "aria-label": p.label, onKeyDown: function (e) { if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); } } },
      h("div", { id: uid + "-s", className: "kg-carousel__slide", role: "group", "aria-roledescription": "slide", "aria-label": (at + 1) + " of " + slides.length, "aria-live": "polite" },
        src ? h("img", { src: src, alt: s.alt || "", loading: "lazy", decoding: "async" }) : null, s.title ? h("h3", null, String(s.title)) : null, s.text ? h("p", null, String(s.text)) : null),
      h("div", { className: "kg-carousel__bar" }, h("button", { type: "button", className: "kg-btn", "aria-controls": uid + "-s", onClick: function () { go(at - 1); } }, "Previous"),
        h("span", { className: "kg-carousel__dots" }, slides.map(function (_, i) { return h("button", { key: i, type: "button", className: "kg-carousel__dot" + (i === at ? " kg-carousel__dot--on" : ""), "aria-label": "Slide " + (i + 1), "aria-current": i === at ? "true" : undefined, onClick: function () { go(i); } }); })),
        h("button", { type: "button", className: "kg-btn", "aria-controls": uid + "-s", onClick: function () { go(at + 1); } }, "Next")));
  }

  /* ---- TeX math -> React elements -------------------------------------------
   * A real (subset) TeX math engine: parse to an AST, render to elements. There
   * is no HTML path, so hostile input can only become text; every loop is
   * budgeted (input length, node budget, nesting depth, matrix size) so a crafted
   * string cannot hang the renderer; unknown commands render as their name. */
  var TEX_GREEK = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ", rho: "ρ", varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω" };
  var TEX_SYMBOLS = { Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    cdot: "⋅", times: "×", div: "÷", pm: "±", mp: "∓", ast: "∗", star: "⋆", circ: "∘", bullet: "∙", oplus: "⊕", otimes: "⊗", ominus: "⊖", odot: "⊙",
    leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡", sim: "∼", simeq: "≃", cong: "≅", propto: "∝", ll: "≪", gg: "≫", prec: "≺", succ: "≻",
    in: "∈", notin: "∉", ni: "∋", subset: "⊂", supset: "⊃", subseteq: "⊆", supseteq: "⊇", cup: "∪", cap: "∩", setminus: "∖", emptyset: "∅", varnothing: "∅",
    land: "∧", wedge: "∧", lor: "∨", vee: "∨", neg: "¬", lnot: "¬", forall: "∀", exists: "∃", nexists: "∄", therefore: "∴", because: "∵",
    infty: "∞", partial: "∂", nabla: "∇", ell: "ℓ", hbar: "ℏ", Re: "ℜ", Im: "ℑ", aleph: "ℵ", prime: "′", angle: "∠", perp: "⊥", parallel: "∥", degree: "°", dagger: "†",
    to: "→", rightarrow: "→", leftarrow: "←", leftrightarrow: "↔", Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", implies: "⇒", iff: "⇔", mapsto: "↦", uparrow: "↑", downarrow: "↓", longrightarrow: "⟶", longleftarrow: "⟵",
    ldots: "…", dots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱", lbrace: "{", rbrace: "}", langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", vert: "|", Vert: "‖", lvert: "|", rvert: "|", lVert: "‖", rVert: "‖", backslash: "\\", ",": "", "{": "{", "}": "}", "|": "‖", "%": "%", "$": "$", "&": "&", "#": "#", "_": "_" };
  var TEX_BIGOPS = { sum: "∑", prod: "∏", coprod: "∐", int: "∫", iint: "∬", iiint: "∭", oint: "∮", bigcup: "⋃", bigcap: "⋂", bigoplus: "⨁", bigotimes: "⨂", bigvee: "⋁", bigwedge: "⋀" };
  var TEX_NAMED_OPS = { sin: 0, cos: 0, tan: 0, cot: 0, sec: 0, csc: 0, arcsin: 0, arccos: 0, arctan: 0, sinh: 0, cosh: 0, tanh: 0, coth: 0, log: 0, ln: 0, lg: 0, exp: 0, deg: 0, dim: 0, ker: 0, hom: 0, arg: 0, lim: 1, limsup: 1, liminf: 1, max: 1, min: 1, sup: 1, inf: 1, det: 1, gcd: 1, Pr: 1 };
  var TEX_ACCENT = { hat: "^", widehat: "^", bar: "‾", overline: "‾", vec: "→", overrightarrow: "→", tilde: "~", widetilde: "~", dot: "˙", ddot: "¨", underline: "_" };
  var TEX_ENVS = { matrix: ["", ""], pmatrix: ["(", ")"], bmatrix: ["[", "]"], Bmatrix: ["{", "}"], vmatrix: ["|", "|"], Vmatrix: ["‖", "‖"], cases: ["{", ""], aligned: ["", ""], align: ["", ""], gather: ["", ""], split: ["", ""], array: ["", ""] };
  var TEX_SPACE = { ",": .17, ":": .22, ";": .28, "!": -.17, " ": .28, quad: 1, qquad: 2 };
  var TEX_DELIM = { "(": "(", ")": ")", "[": "[", "]": "]", "|": "|", ".": "", "/": "/", "<": "⟨", ">": "⟩", "{": "{", "}": "}", lbrace: "{", rbrace: "}", langle: "⟨", rangle: "⟩", lvert: "|", rvert: "|", vert: "|", lVert: "‖", rVert: "‖", "|\\": "‖", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉" };
  // Stretchy delimiters are drawn as non-uniformly scaled SVG paths so a fence
  // grows with its content instead of staying one glyph tall.
  var TEX_DELIM_PATH = { "(": "M8 0Q1 50 8 100", ")": "M2 0Q9 50 2 100", "[": "M8 1H2V99H8", "]": "M2 1H8V99H2", "|": "M5 0V100", "‖": "M3 0V100M7 0V100", "{": "M8 1Q4 1 4 20V40Q4 50 1 50Q4 50 4 60V80Q4 99 8 99", "}": "M2 1Q6 1 6 20V40Q6 50 9 50Q6 50 6 60V80Q6 99 2 99", "⟨": "M8 0L2 50L8 100", "⟩": "M2 0L8 50L2 100", "⌊": "M3 0V99H8", "⌋": "M7 0V99H2", "⌈": "M3 100V1H8", "⌉": "M7 100V1H2" };
  var BB_EXC = { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" }, CAL_EXC = { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ" }, FRAK_EXC = { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" };
  function texAlpha(c, style) {
    var up = c >= "A" && c <= "Z", lo = c >= "a" && c <= "z"; if (!up && !lo) return c;
    var k = c.charCodeAt(0) - (up ? 65 : 97);
    if (style === "bb") return up ? (BB_EXC[c] || String.fromCodePoint(0x1D538 + k)) : String.fromCodePoint(0x1D552 + k);
    if (style === "cal") return up ? (CAL_EXC[c] || String.fromCodePoint(0x1D49C + k)) : c;
    if (style === "frak") return up ? (FRAK_EXC[c] || String.fromCodePoint(0x1D504 + k)) : String.fromCodePoint(0x1D51E + k);
    return c;
  }
  function texParse(src) {
    var i = 0, budget = 4000;
    function ws() { while (i < src.length && /\s/.test(src[i])) i++; }
    function name() { var m = /^[A-Za-z]+/.exec(src.slice(i, i + 24)); if (m) { i += m[0].length; return m[0]; } return i < src.length ? src[i++] : ""; }
    // Raw (unparsed) braced text for \text{...}; depth-balanced and length-bounded.
    function raw() { ws(); if (src[i] !== "{") return i < src.length ? src[i++] : ""; i++; var d = 1, out = ""; while (i < src.length && budget-- > 0) { var c = src[i++]; if (c === "{") d++; else if (c === "}") { if (--d === 0) break; } out += c; } return out.slice(0, 200); }
    function group(depth) { return { t: "group", items: seq(depth + 1).items }; }
    function arg(depth) {
      ws(); if (i >= src.length) return { t: "group", items: [] };
      if (src[i] === "{") { i++; return depth < 8 ? group(depth) : { t: "group", items: [] }; }
      if (src[i] === "\\") { i++; return command(name(), depth) || { t: "group", items: [] }; }
      return atom(src[i++]);
    }
    function atom(c) {
      if (/[A-Za-z]/.test(c)) return { t: "var", v: c };
      if (c === "+" || c === "-") return { t: "bin", v: c === "-" ? "−" : c };
      if (c === "=" || c === "<" || c === ">") return { t: "rel", v: c };
      if (c === "*") return { t: "bin", v: "∗" };
      if (c === "," || c === ";") return { t: "punct", v: c };
      return { t: "sym", v: c };
    }
    function attach(items, kind, node) {
      var last = items[items.length - 1];
      if (last && last.t === "scripts" && !last[kind]) { last[kind] = node; return; }
      items.push({ t: "scripts", base: items.pop() || { t: "group", items: [] }, sup: kind === "sup" ? node : null, sub: kind === "sub" ? node : null });
    }
    function delim() { ws(); if (i >= src.length) return ""; var c = src[i++]; if (c === "\\") { var n = name(); return TEX_DELIM[n] !== undefined ? TEX_DELIM[n] : ""; } return TEX_DELIM[c] !== undefined ? TEX_DELIM[c] : ""; }
    function environment(env, depth) {
      var spec = TEX_ENVS[env.replace("*", "")]; if (!spec) return { t: "text", v: env };
      if (env === "array") raw();
      var rows = [], cur = [];
      while (budget-- > 0 && rows.length < 50) {
        var r = seq(depth + 1); cur.push({ t: "group", items: r.items });
        if (r.end === "&") { if (cur.length >= 20) { rows.push(cur); i = src.length; break; } continue; }
        if (r.end === "\\\\") { rows.push(cur); cur = []; continue; }
        if (cur.length > 1 || cur[0].items.length) rows.push(cur);
        break;
      }
      return { t: "matrix", rows: rows, open: spec[0], close: spec[1], align: /^(aligned|align|split)/.test(env) ? "al" : env === "cases" ? "cases" : env === "gather" ? "gather" : "c" };
    }
    function command(n, depth) {
      if (TEX_GREEK[n]) return { t: "var", v: TEX_GREEK[n] };
      if (TEX_SPACE[n] !== undefined) return { t: "space", w: TEX_SPACE[n] };
      if (TEX_BIGOPS[n]) return { t: "bigop", v: TEX_BIGOPS[n], limits: n !== "int" && n !== "iint" && n !== "iiint" && n !== "oint" };
      if (TEX_NAMED_OPS[n] !== undefined) return { t: "op", v: n, limits: !!TEX_NAMED_OPS[n] };
      if (TEX_ACCENT[n]) return { t: "accent", kind: n, body: arg(depth) };
      if (TEX_SYMBOLS[n] !== undefined) { var v = TEX_SYMBOLS[n]; return /^(leq|le|geq|ge|neq|ne|approx|equiv|sim|simeq|cong|propto|ll|gg|prec|succ|in|notin|ni|subset|supset|subseteq|supseteq|to|rightarrow|leftarrow|leftrightarrow|Rightarrow|Leftarrow|Leftrightarrow|implies|iff|mapsto|longrightarrow|longleftarrow)$/.test(n) ? { t: "rel", v: v } : /^(pm|mp|times|div|cdot|ast|star|circ|bullet|oplus|otimes|ominus|odot|cup|cap|setminus|land|lor|wedge|vee)$/.test(n) ? { t: "bin", v: v } : { t: "sym", v: v }; }
      switch (n) {
        case "frac": case "dfrac": case "tfrac": case "cfrac": { var a = arg(depth), b = arg(depth); return { t: "frac", num: a, den: b }; }
        case "binom": case "dbinom": { var a2 = arg(depth), b2 = arg(depth); return { t: "fenced", open: "(", close: ")", body: [{ t: "frac", num: a2, den: b2, bar: false }] }; }
        case "sqrt": { ws(); var idx = null; if (src[i] === "[") { var e = src.indexOf("]", i); if (e > i && e - i < 12) { idx = src.slice(i + 1, e); i = e + 1; } } return { t: "sqrt", idx: idx, body: arg(depth) }; }
        case "text": case "textrm": case "mbox": case "textit": case "textbf": case "operatorname": return { t: "text", v: raw(), style: n === "textit" ? "it" : n === "textbf" ? "bf" : n === "operatorname" ? "op" : "rm" };
        case "mathrm": return { t: "styled", style: "rm", body: arg(depth) };
        case "mathbf": case "boldsymbol": case "bm": return { t: "styled", style: "bf", body: arg(depth) };
        case "mathit": return { t: "styled", style: "it", body: arg(depth) };
        case "mathsf": return { t: "styled", style: "sf", body: arg(depth) };
        case "mathtt": return { t: "styled", style: "tt", body: arg(depth) };
        case "mathbb": return { t: "styled", style: "bb", body: arg(depth) };
        case "mathcal": case "mathscr": return { t: "styled", style: "cal", body: arg(depth) };
        case "mathfrak": return { t: "styled", style: "frak", body: arg(depth) };
        case "left": { var open = delim(), r = seq(depth + 1); return { t: "fenced", open: open, close: r.end === "right" ? r.extra : "", body: r.items }; }
        case "big": case "Big": case "bigg": case "Bigg": case "bigl": case "bigr": case "Bigl": case "Bigr": { var d = delim(); return { t: "sym", v: d }; }
        case "begin": return environment(raw(), depth);
        case "limits": case "nolimits": case "displaystyle": case "textstyle": case "scriptstyle": case "nonumber": case "notag": case "hline": return null;
        case "\\": return { t: "break" };
        default: return { t: "text", v: n, style: "rm" };
      }
    }
    function seq(depth) {
      var items = [], end = "eof", extra = "";
      while (i < src.length) {
        if (budget-- <= 0) { i = src.length; break; }
        var c = src[i];
        if (/\s/.test(c)) { i++; continue; }
        // A stray closer at the top level must not silently drop the rest of the formula.
        if (c === "}") { i++; if (depth === 0) continue; end = "}"; break; }
        if (c === "&") { i++; end = "&"; break; }
        if (c === "{") { i++; if (depth < 8) items.push(group(depth)); continue; }
        if (c === "^" || c === "_") { i++; attach(items, c === "^" ? "sup" : "sub", arg(depth)); continue; }
        if (c === "'") { i++; attach(items, "sup", { t: "sym", v: "′" }); continue; }
        if (c === "\\") {
          i++; var n = name();
          if (n === "\\") { end = "\\\\"; break; }
          if (n === "end") { raw(); end = "end"; break; }
          if (n === "right") { extra = delim(); end = "right"; break; }
          var node = command(n, depth); if (node) items.push(node); continue;
        }
        items.push(atom(c)); i++;
      }
      return { items: items, end: end, extra: extra };
    }
    return seq(0).items;
  }
  function texFence(ch, key) {
    var d = TEX_DELIM_PATH[ch]; if (!d) return ch ? h("span", { key: key, className: "kg-math__delim" }, ch) : null;
    return h("svg", { key: key, className: "kg-math__fence", viewBox: "0 0 10 100", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, h("path", { d: d, fill: "none", stroke: "currentColor", strokeWidth: 1.4, vectorEffect: "non-scaling-stroke" }));
  }
  function texRender(items, display, style) {
    function many(list, st) { return list.map(function (n, k) { return h(R().Fragment, { key: k }, one(n, st)); }); }
    function one(n, st) {
      if (!n) return null;
      switch (n.t) {
        case "group": return many(n.items, st);
        case "var": return h("span", { className: "kg-math__var" + (st === "rm" || st === "bf" || st === "sf" || st === "tt" ? " kg-math__rm" : "") + (st === "bf" ? " kg-math__bf" : "") + (st === "sf" ? " kg-math__sf" : "") + (st === "tt" ? " kg-math__tt" : "") }, texAlpha(n.v, st));
        case "sym": return h("span", { className: "kg-math__sym" + (st === "bf" ? " kg-math__bf" : "") }, st === "bb" || st === "cal" || st === "frak" ? texAlpha(n.v, st) : n.v);
        case "bin": return h("span", { className: "kg-math__bin" }, n.v);
        case "rel": return h("span", { className: "kg-math__rel" }, n.v);
        case "punct": return h("span", { className: "kg-math__punct" }, n.v);
        case "space": return h("span", { className: "kg-math__space", style: { width: Math.max(-.3, Math.min(3, n.w)) + "em" } });
        case "break": return h("br");
        case "text": return h("span", { className: "kg-math__text" + (n.style === "it" ? " kg-math__it" : n.style === "bf" ? " kg-math__bf" : "") }, n.v);
        case "styled": return many(n.body.t === "group" ? n.body.items : [n.body], n.style);
        case "op": return h("span", { className: "kg-math__op" }, n.v);
        case "bigop": return h("span", { className: "kg-math__bigop" }, n.v);
        case "frac": return h("span", { className: "kg-math__frac" + (n.bar === false ? " kg-math__frac--nobar" : "") }, h("span", { className: "kg-math__num" }, one(n.num, st)), h("span", { className: "kg-math__den" }, one(n.den, st)));
        case "sqrt": return h("span", { className: "kg-math__sqrt" }, n.idx ? h("sup", { className: "kg-math__rootidx" }, n.idx) : null, "√", h("span", { className: "kg-math__radicand" }, one(n.body, st)));
        case "accent": return h("span", { className: "kg-math__accent kg-math__accent--" + n.kind }, h("span", { className: "kg-math__mark", "aria-hidden": "true" }, TEX_ACCENT[n.kind]), h("span", null, one(n.body, st)));
        case "scripts": {
          var stacked = display && n.base && (n.base.t === "bigop" || n.base.t === "op") && n.base.limits;
          if (stacked) return h("span", { className: "kg-math__limits" }, n.sup ? h("span", { className: "kg-math__over" }, one(n.sup, st)) : null, h("span", null, one(n.base, st)), n.sub ? h("span", { className: "kg-math__under" }, one(n.sub, st)) : null);
          return h(R().Fragment, null, one(n.base, st), n.sup && n.sub ? h("span", { className: "kg-math__ss" }, h("sup", null, one(n.sup, st)), h("sub", null, one(n.sub, st))) : n.sup ? h("sup", null, one(n.sup, st)) : h("sub", null, one(n.sub, st)));
        }
        case "fenced": return h("span", { className: "kg-math__fenced" }, texFence(n.open, "o"), h("span", { className: "kg-math__inner" }, many(n.body, st)), texFence(n.close, "c"));
        case "matrix": {
          var cols = n.rows.reduce(function (m, r) { return Math.max(m, r.length); }, 1);
          var grid = h("span", { className: "kg-math__matrix kg-math__matrix--" + n.align, style: { gridTemplateColumns: "repeat(" + cols + ", auto)" } }, n.rows.map(function (r, ri) { return r.map(function (cell, ci) { return h("span", { key: ri + "-" + ci, className: "kg-math__cell" + (n.align === "al" ? (ci % 2 ? " kg-math__cell--l" : " kg-math__cell--r") : "") }, one(cell, st)); }); }));
          return n.open || n.close ? h("span", { className: "kg-math__fenced" }, texFence(n.open, "o"), grid, texFence(n.close, "c")) : grid;
        }
        default: return null;
      }
    }
    return many(items, style);
  }
  function CoreMath(p) {
    var tex = String(p.tex == null ? "" : p.tex).slice(0, 2000);
    return h(p.display ? "div" : "span", { className: "kg-math" + (p.display ? " kg-math--display" : ""), role: "math", "aria-label": p.label || tex }, texRender(texParse(tex), !!p.display));
  }

  function inlineMd(text, base) {
    var out = [], re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\)|\$[^$\n]+\$)/g, last = 0, m, k = 0;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) out.push(text.slice(last, m.index));
      var t = m[0];
      if (t[0] === "`") out.push(h("code", { key: base + k++ }, t.slice(1, -1)));
      else if (t.slice(0, 2) === "**") out.push(h("strong", { key: base + k++ }, t.slice(2, -2)));
      else if (t[0] === "*") out.push(h("em", { key: base + k++ }, t.slice(1, -1)));
      else if (t[0] === "$") out.push(h("span", { key: base + k++ }, CoreMath({ tex: t.slice(1, -1) })));
      else { var lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t), href = passiveLink(lm[2]); out.push(href ? h("a", { key: base + k++, href: href, rel: "noopener noreferrer" }, lm[1]) : lm[1]); }
      last = m.index + t.length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }
  function CoreMarkdown(p) {
    var lines = String(p.text == null ? "" : p.text).slice(0, 50000).split(/\r?\n/), out = [], i = 0, key = 0;
    while (i < lines.length) {
      var line = lines[i], m;
      if (!line.trim()) { i++; continue; }
      if (/^```/.test(line)) { var code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push(h("pre", { key: key++ }, h("code", null, code.join("\n")))); continue; }
      if (/^\$\$/.test(line.trim())) { var tex = []; var first = line.trim().slice(2); if (/\$\$/.test(first)) { tex.push(first.slice(0, -2)); i++; } else { if (first) tex.push(first); i++; while (i < lines.length && !/\$\$/.test(lines[i])) tex.push(lines[i++]); if (i < lines.length) tex.push(lines[i].split("$")[0]); i++; } out.push(h(CoreMath, { key: key++, tex: tex.join(" "), display: true })); continue; }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) { out.push(h("h" + (m[1].length + 1), { key: key++ }, inlineMd(m[2], "h"))); i++; continue; }
      if (/^---+\s*$/.test(line)) { out.push(h("hr", { key: key++ })); i++; continue; }
      if (/^>\s?/.test(line)) { var q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, "")); out.push(h("blockquote", { key: key++ }, inlineMd(q.join(" "), "q"))); continue; }
      if (/^\s*([-*]|\d+\.)\s+/.test(line)) { var ordered = /^\s*\d+\./.test(line), items = []; while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, "")); out.push(h(ordered ? "ol" : "ul", { key: key++ }, items.map(function (t, j) { return h("li", { key: j }, inlineMd(t, "li")); }))); continue; }
      var para = []; while (i < lines.length && lines[i].trim() && !/^(```|#{1,3}\s|>|---|\s*([-*]|\d+\.)\s|\$\$)/.test(lines[i])) para.push(lines[i++]);
      out.push(h("p", { key: key++ }, inlineMd(para.join(" "), "p")));
    }
    return h("div", { className: "kg-rich-text kg-markdown" }, out);
  }

  var OPTS = S("array", { required: true, items: S("object", { properties: { value: S("string"), label: S("string") }, requiredKeys: ["value", "label"] }) });
  var TREE_NODE = S("object", { requiredKeys: ["id"] });
  var APPS = {
    "switch": { summary: "Labelled on/off toggle with a public checked state.", props: { label: S("string", { required: true }), checked: S("boolean"), disabled: S("boolean") }, local: { checked: { type: "boolean", default: false } }, events: { change: { payload: { checked: "boolean" } } }, outputs: ["checked"] },
    combobox: { summary: "Type-to-filter single choice with a keyboard listbox; the value is always one of the options.", props: { label: S("string", { required: true }), options: OPTS, value: S("string"), name: S("string"), placeholder: S("string"), empty: S("string"), required: S("boolean"), disabled: S("boolean") }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    tree: { summary: "Expandable hierarchy with keyboard navigation and a selected node id.", props: { label: S("string", { required: true }), nodes: S("array", { required: true, items: TREE_NODE }), value: S("string"), expandAll: S("boolean"), empty: S("string") }, local: { value: { type: "string", default: "" } }, events: { select: { payload: { id: "string" } } }, outputs: ["value"] },
    "data-grid": { summary: "Sortable, filterable, paged table whose rows can be selected.", props: { label: S("string", { required: true }), columns: S("array", { required: true, items: S("object", { properties: { key: S("string"), label: S("string") }, requiredKeys: ["key", "label"] }) }), rows: S("array", { required: true }), pageSize: S("number", { default: 10 }), filterable: S("boolean"), sortable: S("boolean", { default: true }), empty: S("string") }, local: { selected: { type: "object|null", default: null } }, events: { select: { payload: { row: "object", index: "number" } } }, outputs: ["selected"] },
    kanban: { summary: "Columns of cards that move between columns with buttons; the moved board is public.", props: { label: S("string", { required: true }), columns: S("array", { required: true, items: S("object", { properties: { id: S("string"), title: S("string") }, requiredKeys: ["id", "title"] }) }), cards: S("array", { required: true, items: S("object", { requiredKeys: ["id", "column"] }) }) }, local: { board: { type: "array|null", default: null } }, events: { move: { payload: { id: "string", from: "string", to: "string", cards: "array" } } }, outputs: ["board"] },
    calendar: { summary: "Month grid with event dots, month navigation and a selected ISO date.", props: { label: S("string", { required: true }), month: S("string", { required: true }), events: S("array", { items: S("object", { properties: { date: S("string"), title: S("string") }, requiredKeys: ["date", "title"] }) }), value: S("string"), weekStart: S("number", { enum: [0, 1], default: 1 }) }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { value: "string" } } }, outputs: ["value"] },
    carousel: { summary: "One slide at a time with previous/next, dots and arrow keys; the slide index is public.", props: { label: S("string", { required: true }), slides: S("array", { required: true, items: S("object") }), index: S("number"), empty: S("string") }, local: { index: { type: "number", default: 0 } }, events: { change: { payload: { index: "number" } } }, outputs: ["index"] },
    markdown: { summary: "Markdown subset (headings, lists, quotes, code, emphasis, links, $math$) rendered as elements, never HTML.", props: { text: S("string", { required: true }) } },
    math: { summary: "TeX math (fractions, roots, scripts and limits, matrices, cases, accents, stretchy delimiters, Greek and symbols) rendered as accessible elements.", props: { tex: S("string", { required: true }), display: S("boolean"), label: S("string") } }
  };
  var APPS_NOTES = {
    "switch": "Use for an immediate on/off setting; change emits {checked}. Use checkbox for form-style choices.",
    combobox: "Use when the option list is long enough to search. options [{value,label}]; change emits {value}. Free text is not accepted.",
    tree: "nodes: [{id,label,children?}] up to depth 8 and 500 nodes. select emits {id}; arrows move, Right/Left expand and collapse.",
    "data-grid": "columns [{key,label}], rows objects. Sorts, filters (filterable) and pages in place; select emits {row,index} and the selected row is the public output.",
    kanban: "columns [{id,title}], cards [{id,title,column,description?}]. Buttons move a card; move emits {id,from,to,cards} and the new board is output `board` (null until moved).",
    calendar: "month is YYYY-MM (required, so the render is deterministic). events [{date:YYYY-MM-DD,title}]. change emits {value}; weekStart 0 or 1.",
    carousel: "slides [{title?,text?,src?,alt?}]; image src follows the image block's passive rules. change emits {index}.",
    markdown: "Subset only: #-### headings, lists, > quotes, ``` code, **bold**, *italic*, `code`, [links](https://…) and $tex$ / $block$ math. No raw HTML.",
    math: "TeX math, not LaTeX documents: \\frac \\binom \\sqrt[n]{} ^ _ \\sum_{i}^{n} \\int \\lim, \\left( \\right), \\begin{pmatrix|bmatrix|vmatrix|cases|aligned}…\\end, \\hat \\vec \\overline, \\text{} \\mathbb \\mathcal \\mathbf, Greek and common symbols. display:true stacks limits above and below. Unknown commands render as their name; no macros, no packages."
  };
  Object.assign(freeFlowExports, { CoreSwitch: CoreSwitch, CoreCombobox: CoreCombobox, CoreTree: CoreTree, CoreDataGrid: CoreDataGrid, CoreKanban: CoreKanban, CoreCalendar: CoreCalendar, CoreCarousel: CoreCarousel, CoreMarkdown: CoreMarkdown, CoreMath: CoreMath });
  HANDLER.move = "onMove";
  Object.keys(APPS).forEach(function (name) {
    var I = APPS[name]; I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (name === "switch") DEFAULTS[name] = { change: [{ do: "setLocal", key: "checked", value: { $event: "checked" } }] };
    if (name === "combobox" || name === "calendar") DEFAULTS[name] = { change: [{ do: "setLocal", key: "value", value: { $event: "value" } }] };
    if (name === "tree") DEFAULTS[name] = { select: [{ do: "setLocal", key: "value", value: { $event: "id" } }] };
    if (name === "data-grid") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $event: "row" } }] };
    if (name === "kanban") DEFAULTS[name] = { move: [{ do: "setLocal", key: "board", value: { $event: "cards" } }] };
    if (name === "carousel") DEFAULTS[name] = { change: [{ do: "setLocal", key: "index", value: { $event: "index" } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "line-control", "accent", "accent-ink", "danger", "focus"], agent: { use: APPS_NOTES[name] } });
  });

/* A slide deck is one stage showing one slide at a time, so a talk, a pitch or a
 * walkthrough can be authored as data and presented from the page. Slides are
 * data, never markup: every string becomes a React text child, images pass the
 * image block's passive-source rules, and the deck reads no clock. Navigation
 * clamps at both ends (a deck is ordered, unlike the carousel which wraps) and
 * the shown index is a public output. See oracle/deck.feature. */
  var DECK_LAYOUTS = ["title", "section", "content", "split", "quote", "stat"];
  var DECK_MAX_SLIDES = 60, DECK_MAX_ITEMS = 8, DECK_MAX_TEXT = 600;
  function deckText(v) { return typeof v === "string" ? v.slice(0, DECK_MAX_TEXT) : typeof v === "number" && isFinite(v) ? String(v) : ""; }
  function deckSlides(raw) {
    return (Array.isArray(raw) ? raw : []).filter(function (s) { return s && typeof s === "object"; }).slice(0, DECK_MAX_SLIDES).map(function (s) {
      return {
        layout: choice(s.layout, DECK_LAYOUTS, "content"), eyebrow: deckText(s.eyebrow), title: deckText(s.title), text: deckText(s.text),
        items: (Array.isArray(s.items) ? s.items : []).slice(0, DECK_MAX_ITEMS).map(deckText).filter(Boolean),
        quote: deckText(s.quote), cite: deckText(s.cite), value: deckText(s.value), caption: deckText(s.caption),
        src: s.src ? imageSource(s.src) : undefined, badSrc: !!s.src && !imageSource(s.src), alt: deckText(s.alt), notes: deckText(s.notes)
      };
    });
  }
  function deckBody(s) {
    var media = s.src ? h("img", { key: "m", className: "kg-deck__media", src: s.src, alt: s.alt, loading: "lazy", decoding: "async" }) : s.badSrc ? h("div", { key: "m", className: "kg-missing", role: "alert" }, "Image source must be HTTPS, a local path or raster image data.") : null;
    var list = s.items.length ? h("ul", { key: "l", className: "kg-deck__list" }, s.items.map(function (t, i) { return h("li", { key: i }, t); })) : null;
    var text = s.text ? h("p", { key: "t", className: "kg-deck__text" }, s.text) : null;
    if (s.layout === "quote") return [h("blockquote", { key: "q", className: "kg-deck__quote" }, h("p", null, s.quote || s.text)), s.cite ? h("p", { key: "c", className: "kg-deck__cite" }, s.cite) : null];
    if (s.layout === "stat") return [h("p", { key: "v", className: "kg-deck__stat" }, s.value), s.caption || s.text ? h("p", { key: "c", className: "kg-deck__text" }, s.caption || s.text) : null];
    if (s.layout === "split") return [h("div", { key: "t", className: "kg-deck__col" }, text, list), media ? h("div", { key: "m", className: "kg-deck__col" }, media) : null];
    return [text, list, media];
  }
  function CoreDeck(p) {
    var slides = deckSlides(p.slides), uid = R().useId();
    var asked = Math.floor(richNum(p.index, 0)), at = Math.max(0, Math.min(slides.length - 1, asked)), s = slides[at];
    // The public `index` output is the stored value, so a stale or out-of-range one (index:99, or a
    // shorter deck than before) must be corrected there too, not only on screen; a block bound to
    // `index` would otherwise disagree with the slide that is shown. Hooks run before the early return.
    R().useEffect(function () { if (slides.length && typeof p.index === "number" && p.index !== at) fire(p.onChange, { index: at }); }, [p.index, at, slides.length]);
    if (!slides.length) return h("p", null, p.empty || "No slides");
    function go(i) { var to = Math.max(0, Math.min(slides.length - 1, i)); if (to !== at) fire(p.onChange, { index: to }); }
    var keys = { ArrowRight: at + 1, PageDown: at + 1, " ": at + 1, ArrowLeft: at - 1, PageUp: at - 1, Home: 0, End: slides.length - 1 };
    function onKey(e) { if (e.target && e.target.tagName === "BUTTON" && e.key === " ") return; if (Object.prototype.hasOwnProperty.call(keys, e.key)) { e.preventDefault(); go(keys[e.key]); } }
    var ratio = choice(p.ratio, ["16:9", "4:3"], "16:9");
    return h("section", { className: "kg-deck kg-palette-" + regionPalette(p.palette), "aria-roledescription": "slide deck", "aria-label": p.label, onKeyDown: onKey },
      h("div", { id: uid + "-s", className: "kg-deck__stage kg-deck__stage--" + (ratio === "4:3" ? "four-three" : "wide") + " kg-deck__slide--" + s.layout, tabIndex: 0, role: "group", "aria-roledescription": "slide", "aria-label": "Slide " + (at + 1) + " of " + slides.length, "aria-live": "polite" },
        h("div", { className: "kg-deck__slide" },
          s.eyebrow ? h("p", { className: "kg-deck__eyebrow" }, s.eyebrow) : null,
          s.title ? h("h3", { className: "kg-deck__title" }, s.title) : null,
          deckBody(s))),
      h("div", { className: "kg-deck__bar" },
        // aria-disabled, not disabled: a disabled button drops keyboard focus when the last slide is
        // reached, leaving a keyboard user on nothing. go() already ignores a move past either end.
        h("button", { type: "button", className: "kg-btn", "aria-disabled": at === 0 ? "true" : undefined, "aria-controls": uid + "-s", onClick: function () { go(at - 1); } }, "Previous"),
        h("span", { className: "kg-deck__count", "aria-hidden": "true" }, (at + 1) + " / " + slides.length),
        h("button", { type: "button", className: "kg-btn", "aria-disabled": at === slides.length - 1 ? "true" : undefined, "aria-controls": uid + "-s", onClick: function () { go(at + 1); } }, "Next")),
      h("ol", { className: "kg-deck__rail", "aria-label": "Slides" }, slides.map(function (t, i) {
        return h("li", { key: i }, h("button", { type: "button", className: "kg-deck__thumb" + (i === at ? " kg-deck__thumb--on" : ""), "aria-current": i === at ? "true" : undefined, "aria-label": "Slide " + (i + 1) + (t.title ? ": " + t.title : ""), onClick: function () { go(i); } },
          h("span", { className: "kg-deck__thumb-n" }, i + 1), h("span", { className: "kg-deck__thumb-t" }, t.title || t.quote || t.value || "Untitled")));
      })),
      p.notes && s.notes ? h("aside", { className: "kg-deck__notes", "aria-label": "Speaker notes" }, h("strong", null, "Notes"), h("p", null, s.notes)) : null);
  }
  interfaces["kages/deck@1"] = {
    role: "deck", summary: "Slide deck: one slide at a time on a fixed-ratio stage with keyboard navigation, a slide rail and optional speaker notes; the slide index is public.",
    props: { label: S("string", { required: true }), slides: S("array", { required: true, items: S("object") }), index: S("number"), ratio: S("string", { enum: ["16:9", "4:3"], default: "16:9" }), palette: S("string", { enum: REGION_PALETTES, default: "inherit" }), notes: S("boolean"), empty: S("string") },
    slots: {}, local: { index: { type: "number", default: 0 } }, events: { change: { payload: { index: "number" } } }, outputs: ["index"]
  };
  DEFAULTS.deck = { change: [{ do: "setLocal", key: "index", value: { $event: "index" } }] };
  core.deck = contract("core", "deck", "1.0.0", "kages/deck@1", CoreDeck, {
    tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "line-control", "accent", "accent-ink", "accent-soft", "focus"],
    agent: { use: "A presentation: a talk, pitch or walkthrough shown one slide at a time. slides [{layout?:title|section|content|split|quote|stat, eyebrow?, title?, text?, items?:string[<=8], quote?, cite?, value?, caption?, src?, alt?, notes?}], up to 60. Open with a title slide, give every slide one idea and at most 8 short items, and use split with src+alt when a picture carries the point. ratio 16:9 (default) or 4:3; palette tints the stage; notes:true shows each slide's notes under it. change emits {index}; the shown index is the public output `index`, so a progress label or a link can bind to it. Navigation clamps at both ends. Use carousel for an unordered gallery, guide for chaptered reading." }
  });
  Object.assign(freeFlowExports, { CoreDeck: CoreDeck });

/* Presentation contracts use the normal slot graph, preserving immutable block
 * identity for patches, signatures and comments. The renderer supplies metadata
 * and a separate read-only next render pass; authored props never contain code.
 * See oracle/slides.feature. */
  function CoreSlide(p) {
    var layout = choice(p.layout, SLIDE_LAYOUTS, 'content');
    return h('article', { className: 'kg-slide kg-slide--' + layout + ' kg-palette-' + regionPalette(p.palette) },
      h('h1', { className: 'kg-slide__title' }, p.title),
      h('div', { className: 'kg-slide__body' }, h('div', { className: 'kg-slide__primary' }, p.children), layout === 'two-column' ? h('div', { className: 'kg-slide__secondary' }, p.secondary) : null));
  }
  function SlideStage(p) {
    var ref = R().useRef(null), size = R().useState(1), scale = size[0];
    R().useLayoutEffect(function () {
      var el = ref.current; if (!el) return;
      function resize() { var width = el.parentElement.clientWidth; var k = width / 1280; if (p.fill) k = Math.min(k, Math.max(160, window.innerHeight - 170) / 720); size[1](Math.max(.01, k)); }
      resize(); var ro = new ResizeObserver(resize); ro.observe(el.parentElement); window.addEventListener('resize', resize);
      return function () { ro.disconnect(); window.removeEventListener('resize', resize); };
    }, [p.fill]);
    return h('div', { ref: ref, className: 'kg-slides__stage', 'data-current-stage': p.current ? 'true' : undefined, style: { width: 1280 * scale, height: 720 * scale }, tabIndex: p.current ? 0 : undefined, role: 'group', 'aria-roledescription': 'slide', 'aria-label': p.label, onClick: function (e) { if (p.current && p.onAdvance && ['kg-slide', 'kg-slides__canvas', 'kg-slides__stage'].some(function (cls) { return e.target.classList.contains(cls); })) p.onAdvance(); } },
      h('div', { className: 'kg-slides__canvas', style: { transform: 'scale(' + scale + ')' } }, p.children));
  }
  function CoreSlides(p) {
    var frames = p._frames || [], children = R().Children.toArray(p.children), count = frames.length || children.length;
    var local = R().useState(0), at = Math.max(0, Math.min(count - 1, Math.floor(typeof p.index === 'number' ? p.index : local[0])));
    var initial = p._presentation || {}, modeState = R().useState(initial.view || 'normal'), mode = modeState[0];
    var printState = R().useState(false), printing = printState[0] || mode === 'print';
    var overflow = R().useState(false);
    var timer = R().useState(0), running = R().useState(false), root = R().useRef(null), invoker = R().useRef(null), status = R().useState('');
    function go(index) { var next = Math.max(0, Math.min(count - 1, index)); local[1](next); if (next !== at) fire(p.onChange, { index: next }); }
    function navigate(index, view) { go(index); if (view) modeState[1](view); window.dispatchEvent(new CustomEvent('kages-navigate', { detail: { chapter: String(index + 1), mode: view || mode } })); }
    R().useEffect(function () { if (typeof p.index === 'number' && p.index !== at) fire(p.onChange, { index: at }); }, [p.index, at]);
    R().useEffect(function () {
      if (typeof initial.index === 'number') go(initial.index);
      function locationChanged(e) { var n = Number(e.detail && e.detail.chapter); if (Number.isInteger(n) && n >= 1 && n <= count) go(n - 1); if (e.detail && ['normal','present','presenter'].indexOf(e.detail.mode) >= 0) modeState[1](e.detail.mode); }
      window.addEventListener('kages-location', locationChanged); return function () { window.removeEventListener('kages-location', locationChanged); };
    }, [count]);
    R().useEffect(function () { if (!running[0]) return; var start = performance.now(), before = timer[0]; var id = setInterval(function () { timer[1](before + Math.floor((performance.now() - start) / 1000)); }, 250); return function () { clearInterval(id); }; }, [running[0]]);
    R().useEffect(function () {
      function ended() { if (!document.fullscreenElement) { modeState[1]('normal'); requestAnimationFrame(function () { if (invoker.current) invoker.current.focus(); }); } }
      function before() { if (window.ReactDOM && window.ReactDOM.flushSync) window.ReactDOM.flushSync(function () { printState[1](true); }); else printState[1](true); }
      function after() { printState[1](false); }
      document.addEventListener('fullscreenchange', ended); window.addEventListener('beforeprint', before); window.addEventListener('afterprint', after);
      return function () { document.removeEventListener('fullscreenchange', ended); window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
    }, []);
    R().useEffect(function () {
      var stage = root.current && root.current.querySelector('[data-current-stage]'); if (!stage) return;
      function check() { var r = stage.getBoundingClientRect(); overflow[1](Array.from(stage.querySelectorAll('.kg-slide *')).some(function (e) { var b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && (b.right > r.right + 1 || b.bottom > r.bottom + 1) && getComputedStyle(e).position !== 'absolute'; })); }
      var ro = new ResizeObserver(check); ro.observe(stage); var mo = new MutationObserver(check); mo.observe(stage, { childList: true, subtree: true, attributes: true }); check();
      return function () { ro.disconnect(); mo.disconnect(); };
    }, [at, mode]);
    function present(e) { invoker.current = e.currentTarget; modeState[1]('present'); if (root.current.requestFullscreen) root.current.requestFullscreen().catch(function () { status[1]('Fullscreen is unavailable here. Presentation mode remains open.'); }); }
    function keys(e) {
      if (e.key === 'Escape') { modeState[1]('normal'); if (document.fullscreenElement) document.exitFullscreen(); if (invoker.current) invoker.current.focus(); return; }
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input,textarea,select,[contenteditable=true],[role=slider],[role=application],svg,a') || e.key === ' ' && e.target.closest('button')) return;
      var map = { ArrowRight: at + 1, PageDown: at + 1, ' ': at + 1, ArrowLeft: at - 1, PageUp: at - 1, Home: 0, End: count - 1 };
      if (Object.prototype.hasOwnProperty.call(map, e.key)) { e.preventDefault(); navigate(Math.max(0, Math.min(count - 1, map[e.key]))); }
    }
    function stage(index, preview) { return h(SlideStage, { key: preview ? 'preview-' + index : 'active', current: !preview, onAdvance: function () { navigate(Math.min(count - 1, at + 1)); }, fill: !printing && (mode === 'present' || !!p._fill), label: 'Slide ' + (index + 1) + ' of ' + count }, p._renderSlide ? p._renderSlide(index, preview) : children[index]); }
    if (!count) return h('p', null, 'No slides');
    var current = frames[at] || {}, next = frames[at + 1];
    return h('section', { ref: root, className: 'kg-slides', 'data-mode': printing ? 'print' : mode, 'data-slide-index': at, 'data-slide-id': current.id, 'aria-label': p.label, 'aria-roledescription': 'presentation', onKeyDown: keys },
      printing ? h('div', { className: 'kg-slides__print' }, (initial.single ? [at] : frames.map(function (_, i) { return i; })).map(function (i) { return h('div', { key: i, className: 'kg-slides__print-page' }, stage(i, false)); })) :
      h('div', { className: 'kg-slides__workspace' }, h('div', { className: 'kg-slides__current' }, stage(at, false)), mode === 'presenter' ? h('aside', { className: 'kg-slides__presenter', 'aria-label': 'Presenter view' },
        h('h2', null, 'Next: ' + (next ? next.title : 'End of presentation')),
        next ? h('div', { inert: true, 'aria-hidden': 'true', 'data-slide-preview': 'true' }, stage(at + 1, true)) : null,
        h('h2', null, 'Speaker notes'), h('p', { className: 'kg-slides__notes' }, current.notes || 'No notes for this slide.'),
        h('output', { 'aria-label': 'Elapsed time' }, Math.floor(timer[0] / 60) + ':' + String(timer[0] % 60).padStart(2, '0')),
        h('button', { className: 'kg-btn', onClick: function () { running[1](!running[0]); } }, running[0] ? 'Pause timer' : 'Start timer'),
        h('button', { className: 'kg-btn', onClick: function () { running[1](false); timer[1](0); } }, 'Reset timer')) : null),
      !printing ? h('div', { className: 'kg-slides__chrome' },
        h('div', { className: 'kg-deck__bar' }, h('button', { className: 'kg-btn', 'aria-disabled': at === 0, onClick: function () { navigate(Math.max(0, at - 1)); } }, 'Previous'),
          h('span', { role: 'status', 'aria-live': 'polite' }, (at + 1) + ' / ' + count + ' · ' + (current.title || 'Slide')),
          h('button', { className: 'kg-btn', 'aria-disabled': at === count - 1, onClick: function () { navigate(Math.min(count - 1, at + 1)); } }, 'Next')),
        h('div', { className: 'kg-slides__actions' }, h('button', { className: 'kg-btn', onClick: present }, 'Present'), h('button', { className: 'kg-btn', onClick: function () { navigate(at, mode === 'presenter' ? 'normal' : 'presenter'); } }, mode === 'presenter' ? 'Audience view' : 'Presenter view'), mode !== 'normal' ? h('button', { className: 'kg-btn', onClick: function () { modeState[1]('normal'); if (document.fullscreenElement) document.exitFullscreen(); } }, 'Exit presentation') : null),
        mode !== 'present' ? h('ol', { className: 'kg-slides__rail', 'aria-label': 'Slides' }, frames.map(function (s, i) { return h('li', { key: s.id }, h('button', { className: 'kg-deck__thumb', 'aria-current': at === i ? 'true' : undefined, onClick: function () { navigate(i); } }, (i + 1) + '. ' + s.title)); })) : null,
        overflow[0] && mode === 'normal' ? h('p', { role: 'status', className: 'kg-slides__overflow' }, 'Content exceeds this slide. Shorten it or split the slide before presenting.') : null,
        status[0] ? h('p', { role: 'status' }, status[0]) : null) : null);
  }
  interfaces['kages/slides@1'] = { role: 'slides', summary: 'Whole presentation root. Requires document kind:slides; ordered children are slide frames with normal blocks.', props: { label: S('string', { required: true }), index: S('number') }, slots: { children: { required: true, max: 60 } }, local: { index: { type: 'number', default: 0 } }, events: { change: { payload: { index: 'number' } } }, outputs: ['index'] };
  DEFAULTS.slides = { change: [{ do: 'setLocal', key: 'index', value: { $event: 'index' } }] };
  core.slides = contract('core', 'slides', '1.0.0', 'kages/slides@1', CoreSlides, { agent: { use: 'A whole presentation, with kind:slides. Use root id slides (not root), ordered children of type slide. Notes appear only in presenter view. Use deck for legacy compact text-only embedded decks.' } });
  interfaces['kages/slide@1'] = { role: 'slide', summary: 'A fixed 16:9 frame holding ordinary blocks; only directly under a slides root.', props: { title: S('string', { required: true }), layout: S('string', { enum: SLIDE_LAYOUTS, default: 'content' }), palette: S('string', { enum: REGION_PALETTES, default: 'inherit' }), notes: S('string') }, slots: { children: {}, secondary: {} } };
  core.slide = contract('core', 'slide', '1.0.0', 'kages/slide@1', CoreSlide, { agent: { use: 'One idea per slide. title/section may have no body. two-column requires both slots; all other layouts use children only. Dense content must be split, not shrunk. Notes are authored data, not private secrets.' } });
  Object.assign(freeFlowExports, { CoreSlides: CoreSlides, CoreSlide: CoreSlide });

/* Batch 4: richer data visualisation — combo, stacked bar, funnel, treemap,
 * Sankey and map. Same rules as rich.js: numbers are sanitised and bounded
 * before they become geometry, colours are token paints from a fixed list, data
 * text only ever reaches React children or <title>, and every chart renders its
 * values as a table so nothing is visual-only. See oracle/rich-artifacts.feature. */
  // Clamped, not rejected: an astronomically large value must still be a finite
  // number or the nice-axis maths overflows to Infinity and every gridline with it.
  function chartNum(n) { return typeof n === "number" && isFinite(n) ? Math.max(-1e12, Math.min(1e12, n)) : null; }
  // Series beyond the palette reuse colours at reduced opacity so six or more
  // series stay distinguishable instead of silently repeating.
  function seriesOpacity(i) { return i < SERIES.length ? 1 : i < SERIES.length * 2 ? .65 : .4; }
  /** A tidy axis maximum: 1, 2, 2.5, 5 or 10 times a power of ten. */
  function niceCeil(v) {
    if (!(v > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function shortLabel(s, n) { s = String(s == null ? "" : s); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function toggleLabel(p, label, extra) { fire(p.onSelect, Object.assign({ label: String(label) }, extra)); }
  function legend(names, p) {
    return h("ul", { className: "kg-legend kg-legend--row" }, names.map(function (n, i) { return h("li", { key: i }, h("span", { className: "kg-legend__swatch", style: { background: dataPaint(p, i, n), opacity: seriesOpacity(i) } }), String(n)); }));
  }
  /** Shared Cartesian frame: gridlines with value labels, category labels, and a
   *  mapper from data value to y. Bounds are fixed (640x320 viewBox) so the SVG
   *  scales with its container. */
  function frame(lo, hi, categories, ticks) {
    var top = 16, bottom = 270, left = 52, right = 628, span = hi - lo || 1;
    function y(v) { return r2(bottom - (v - lo) / span * (bottom - top)); }
    var parts = [];
    for (var t = 0; t <= ticks; t++) {
      var v = lo + span * t / ticks, yy = y(v);
      parts.push(h("line", { key: "g" + t, x1: left, y1: yy, x2: right, y2: yy, stroke: "var(--kg-line)", strokeWidth: 1 }));
      parts.push(h("text", { key: "t" + t, x: left - 6, y: yy + 4, textAnchor: "end", fill: "var(--kg-ink-muted)", fontSize: 11 }, String(r2(v))));
    }
    var n = categories.length, band = (right - left) / Math.max(1, n);
    categories.forEach(function (c, i) { parts.push(h("text", { key: "c" + i, x: r2(left + band * (i + .5)), y: 290, textAnchor: "middle", fill: "var(--kg-ink-muted)", fontSize: 11 }, shortLabel(c, Math.max(4, Math.floor(band / 6.5))))); });
    return { y: y, left: left, band: band, bottom: bottom, parts: parts, zero: y(Math.max(lo, Math.min(hi, 0))) };
  }
  function cleanSeries(p, kinds) {
    var categories = (Array.isArray(p.categories) ? p.categories : []).slice(0, 60).map(function (c) { return String(c == null ? "" : c); });
    var series = (Array.isArray(p.series) ? p.series : []).filter(function (s) { return s && Array.isArray(s.values); }).slice(0, 12).map(function (s) {
      return { name: String(s.name == null ? "" : s.name), kind: kinds && s.kind === "line" ? "line" : "bar", values: categories.map(function (_, i) { return chartNum(s.values[i]); }) };
    });
    return { categories: categories, series: series };
  }
  function seriesTable(p, d) {
    return dataTable(p.label, [p.xLabel || "Category"].concat(d.series.map(function (s) { return s.name; })), d.categories.map(function (c, i) { return [c].concat(d.series.map(function (s) { return s.values[i] == null ? "–" : s.values[i]; })); }));
  }

  function CoreComboChart(p) {
    var d = cleanSeries(p, true); if (!d.categories.length || !d.series.length) return emptyChart(p);
    var all = []; d.series.forEach(function (s) { s.values.forEach(function (v) { if (v != null) all.push(v); }); });
    var lo = Math.min(0, all.length ? Math.min.apply(null, all) : 0), hi = niceCeil(Math.max(0, all.length ? Math.max.apply(null, all) : 1)), f = frame(lo < 0 ? -niceCeil(-lo) : 0, hi, d.categories, 4);
    var bars = d.series.filter(function (s) { return s.kind === "bar"; }), shapes = f.parts.slice();
    d.series.forEach(function (s, si) {
      var paint = dataPaint(p, si, s.name), op = seriesOpacity(si);
      if (s.kind === "bar") {
        var bi = bars.indexOf(s), w = Math.max(2, f.band * .7 / bars.length);
        s.values.forEach(function (v, i) { if (v == null) return; var x = f.left + f.band * i + f.band * .15 + w * bi, y = f.y(v); shapes.push(h("rect", { key: "b" + si + "-" + i, x: r2(x), y: r2(Math.min(y, f.zero)), width: r2(w - 1), height: r2(Math.abs(f.zero - y)), fill: paint, opacity: op }, h("title", null, s.name + " · " + d.categories[i] + ": " + v))); });
      } else {
        var pts = [], run = [];
        s.values.forEach(function (v, i) { if (v == null) { if (run.length) pts.push(run); run = []; return; } run.push({ x: r2(f.left + f.band * (i + .5)), y: f.y(v), v: v, i: i }); });
        if (run.length) pts.push(run);
        pts.forEach(function (seg, k) {
          shapes.push(h("path", { key: "l" + si + "-" + k, d: seg.map(function (q, j) { return (j ? "L" : "M") + q.x + " " + q.y; }).join(" "), fill: "none", stroke: paint, strokeWidth: 3, opacity: op }));
          seg.forEach(function (q) { shapes.push(h("circle", { key: "p" + si + "-" + q.i, cx: q.x, cy: q.y, r: 4, fill: paint, opacity: op }, h("title", null, s.name + " · " + d.categories[q.i] + ": " + q.v))); });
        });
      }
    });
    shapes.push(h("line", { key: "zero", x1: f.left, y1: f.zero, x2: 628, y2: f.zero, stroke: "var(--kg-ink-muted)" }));
    return h("figure", { className: "kg-scene kg-scene--wide kg-combo" }, h("figcaption", null, p.label), h("svg", { style: wideStyle(640), viewBox: "0 0 640 300", role: "img", "aria-label": p.label }, h("title", null, p.label), shapes), legend(d.series.map(function (s) { return s.name; }), p), seriesTable(p, d));
  }

  function CoreStackedBarChart(p) {
    var d = cleanSeries(p, false); if (!d.categories.length || !d.series.length) return emptyChart(p);
    // Stacks hold magnitudes: a negative or missing value contributes nothing
    // rather than drawing a bar that runs backwards through the stack.
    var totals = d.categories.map(function (_, i) { return d.series.reduce(function (s, x) { return s + Math.max(0, x.values[i] || 0); }, 0); });
    var pct = !!p.percent, hi = pct ? 100 : niceCeil(Math.max.apply(null, totals.concat([0]))), f = frame(0, hi, d.categories, 4), shapes = f.parts.slice();
    d.categories.forEach(function (c, i) {
      var acc = 0, w = f.band * .7;
      d.series.forEach(function (s, si) {
        var raw = Math.max(0, s.values[i] || 0), v = pct ? (totals[i] ? raw / totals[i] * 100 : 0) : raw; if (!v) return;
        var y1 = f.y(acc), y2 = f.y(acc + v); acc += v;
        shapes.push(h("rect", { key: i + "-" + si, x: r2(f.left + f.band * i + f.band * .15), y: r2(y2), width: r2(w), height: r2(Math.max(0, y1 - y2)), fill: dataPaint(p, si, s.name), opacity: seriesOpacity(si), stroke: "var(--kg-paper)", strokeWidth: 1 }, h("title", null, s.name + " · " + c + ": " + raw)));
      });
    });
    return h("figure", { className: "kg-scene kg-scene--wide kg-stacked" }, h("figcaption", null, p.label), h("svg", { style: wideStyle(640), viewBox: "0 0 640 300", role: "img", "aria-label": p.label }, h("title", null, p.label), shapes), legend(d.series.map(function (s) { return s.name; }), p), seriesTable(p, d));
  }

  /** Selectable shape props shared by funnel, treemap and map: a button that
   *  reports its label, with a pressed state and a dimmed unselected look. */
  function pickable(p, key, label, payload, chosen) {
    var a = { key: key, "aria-pressed": chosen, opacity: p.selected && !chosen ? .45 : 1 };
    if (p.interactive) {
      var go = function () { fire(p.onSelect, payload); };
      a.role = "button"; a.tabIndex = 0; a["aria-label"] = label; a.onClick = go;
      a.onKeyDown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    } else delete a["aria-pressed"];
    return a;
  }

  function CoreFunnelChart(p) {
    var stages = (Array.isArray(p.stages) ? p.stages : []).filter(function (s) { return s && chartNum(s.value) != null && s.value >= 0; }).slice(0, 12).map(function (s) { return { label: s.label, value: chartNum(s.value) }; });
    var first = stages.length ? stages[0].value : 0; if (!stages.length || first <= 0) return emptyChart(p);
    var rowH = 52, W = 640, shapes = stages.map(function (s, i) {
      var w1 = Math.min(1, s.value / first) * 560, nxt = stages[i + 1] ? Math.min(1, stages[i + 1].value / first) * 560 : w1 * .8, y = i * rowH + 4, cx = W / 2;
      var d = "M" + r2(cx - w1 / 2) + " " + y + "L" + r2(cx + w1 / 2) + " " + y + "L" + r2(cx + nxt / 2) + " " + (y + rowH - 6) + "L" + r2(cx - nxt / 2) + " " + (y + rowH - 6) + "Z";
      var chosen = p.selected === s.label, a = pickable(p, i, s.label + ": " + s.value, { label: String(s.label), value: s.value, index: i }, chosen);
      a.d = d; a.fill = dataPaint(p, 0, ""); a.fillOpacity = Math.max(.25, 1 - i * .12) * (a.opacity); a.stroke = chosen ? "var(--kg-ink)" : "var(--kg-paper)"; a.strokeWidth = chosen ? 3 : 1; delete a.opacity;
      var share = Math.round(s.value / first * 100);
      return h("g", { key: i }, h("path", a, h("title", null, s.label + ": " + s.value + " (" + share + "%)")), h("text", { x: cx, y: y + (rowH - 6) / 2 + 5, textAnchor: "middle", fill: "var(--kg-ink)", fontSize: 14, pointerEvents: "none" }, shortLabel(s.label, 28) + " · " + s.value + " (" + share + "%)"));
    });
    return h("figure", { className: "kg-scene kg-scene--wide kg-funnel" }, h("figcaption", null, p.label), h("svg", { style: wideStyle(640), viewBox: "0 0 640 " + (stages.length * rowH + 8), role: "img", "aria-label": p.label }, h("title", null, p.label), shapes),
      dataTable(p.label, ["Stage", "Value", "Of first"], stages.map(function (s) { return [s.label, s.value, Math.round(s.value / first * 100) + "%"]; })));
  }

  /** Squarified treemap: place items largest-first along the shorter side, keeping
   *  each row's aspect ratios as close to square as possible. */
  function squarify(items, x, y, w, h_) {
    var total = items.reduce(function (s, it) { return s + it.value; }, 0), out = [], rest = items.slice(), scale = (w * h_) / total;
    function worst(row, side) { var s = row.reduce(function (a, it) { return a + it.value * scale; }, 0), mx = Math.max.apply(null, row.map(function (it) { return it.value * scale; })), mn = Math.min.apply(null, row.map(function (it) { return it.value * scale; })); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); }
    while (rest.length) {
      var side = Math.min(w, h_), row = [rest.shift()];
      while (rest.length && worst(row.concat([rest[0]]), side) <= worst(row, side)) row.push(rest.shift());
      var area = row.reduce(function (a, it) { return a + it.value * scale; }, 0), thick = area / side, off = 0;
      row.forEach(function (it) {
        var len = it.value * scale / thick;
        out.push(w >= h_ ? { it: it, x: x, y: y + off, w: thick, h: len } : { it: it, x: x + off, y: y, w: len, h: thick });
        off += len;
      });
      if (w >= h_) { x += thick; w -= thick; } else { y += thick; h_ -= thick; }
    }
    return out;
  }
  function CoreTreemap(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && chartNum(it.value) != null && it.value > 0; }).slice(0, 80).map(function (it) { return { label: it.label, value: chartNum(it.value) }; }).sort(function (a, b) { return b.value - a.value; });
    if (!items.length) return emptyChart(p);
    var total = items.reduce(function (s, it) { return s + it.value; }, 0), rects = squarify(items, 0, 0, 640, 360);
    var shapes = rects.map(function (r, i) {
      var it = r.it, chosen = p.selected === it.label, a = pickable(p, i, it.label + ": " + it.value, { label: String(it.label), value: it.value, index: i }, chosen);
      var big = r.w > 70 && r.h > 34;
      return h("g", { key: i }, h("rect", Object.assign(a, { x: r2(r.x + 1), y: r2(r.y + 1), width: r2(Math.max(0, r.w - 2)), height: r2(Math.max(0, r.h - 2)), rx: 4, fill: dataPaint(p, i, it.label), fillOpacity: .55 * (a.opacity), stroke: chosen ? "var(--kg-ink)" : "var(--kg-paper)", strokeWidth: chosen ? 3 : 1, opacity: undefined }), h("title", null, it.label + ": " + it.value + " (" + Math.round(it.value / total * 100) + "%)")),
        big ? h("text", { x: r2(r.x + 8), y: r2(r.y + 20), fill: "var(--kg-ink)", fontSize: 13, pointerEvents: "none" }, shortLabel(it.label, Math.floor(r.w / 7.5))) : null,
        big ? h("text", { x: r2(r.x + 8), y: r2(r.y + 36), fill: "var(--kg-ink-muted)", fontSize: 12, pointerEvents: "none" }, String(it.value)) : null);
    });
    return h("figure", { className: "kg-scene kg-scene--wide kg-treemap" }, h("figcaption", null, p.label), h("svg", { style: wideStyle(640), viewBox: "0 0 640 360", role: "img", "aria-label": p.label }, h("title", null, p.label), shapes),
      dataTable(p.label, ["Label", "Value", "Share"], items.map(function (it) { return [it.label, it.value, Math.round(it.value / total * 100) + "%"]; })));
  }

  function CoreSankey(p) {
    var nodes = (Array.isArray(p.nodes) ? p.nodes : []).filter(function (n) { return n && typeof n.id === "string"; }).slice(0, 60), byId = Object.create(null);
    nodes.forEach(function (n) { byId[n.id] = { id: n.id, label: String(n.label == null ? n.id : n.label), layer: 0, in: 0, out: 0 }; });
    var links = (Array.isArray(p.links) ? p.links : []).filter(function (l) { return l && byId[l.from] && byId[l.to] && l.from !== l.to && chartNum(l.value) != null && l.value > 0; }).slice(0, 300).map(function (l) { return { from: l.from, to: l.to, value: chartNum(l.value) }; });
    if (!links.length) return emptyChart(p);
    // Longest-path layering by repeated relaxation, bounded by the node count so
    // a cycle cannot loop forever; links that do not point forward are dropped.
    for (var pass = 0; pass < nodes.length; pass++) { var moved = false; links.forEach(function (l) { if (byId[l.to].layer < byId[l.from].layer + 1 && byId[l.from].layer < nodes.length) { byId[l.to].layer = byId[l.from].layer + 1; moved = true; } }); if (!moved) break; }
    links = links.filter(function (l) { return byId[l.from].layer < byId[l.to].layer; });
    if (!links.length) return emptyChart(p);
    links.forEach(function (l) { byId[l.from].out += l.value; byId[l.to].in += l.value; });
    var used = nodes.filter(function (n) { return byId[n.id].in || byId[n.id].out; }).map(function (n) { return byId[n.id]; });
    var layers = []; used.forEach(function (n) { (layers[n.layer] = layers[n.layer] || []).push(n); });
    layers = layers.filter(Boolean); layers.forEach(function (col, ci) { col.forEach(function (n) { n.layer = ci; }); });
    var cols = layers.length, H = 340, gap = 12, colW = 14, W = 640, labelPad = 120;
    // One shared scale for every column, sized so the fullest column (flows plus
    // its gaps) exactly fills the height; otherwise columns would disagree on what
    // a unit of flow looks like and link widths would mislead.
    var scale = Infinity;
    layers.forEach(function (col) { if (!col) return; var sum = col.reduce(function (t, n) { return t + Math.max(n.in, n.out); }, 0); scale = Math.min(scale, (H - 20 - gap * (col.length - 1)) / sum); });
    scale = Math.max(.0001, scale);
    layers.forEach(function (col, ci) {
      var y = 10; col.forEach(function (n) { n.h = Math.max(4, Math.max(n.in, n.out) * scale); n.y = y; n.x = r2(labelPad / 2 + (cols > 1 ? ci * (W - labelPad - colW) / (cols - 1) : 0)); n.oy = 0; n.iy = 0; y += n.h + gap; });
    });
    var sorted = links.slice().sort(function (a, b) { return byId[a.to].y - byId[b.to].y || byId[a.from].y - byId[b.from].y; });
    var paths = sorted.map(function (l, i) {
      var a = byId[l.from], b = byId[l.to], w = Math.max(1, l.value * scale), y1 = a.y + a.oy + w / 2, y2 = b.y + b.iy + w / 2; a.oy += w; b.iy += w;
      var x1 = a.x + colW, x2 = b.x, mx = (x1 + x2) / 2;
      return h("path", { key: i, d: "M" + r2(x1) + " " + r2(y1) + "C" + r2(mx) + " " + r2(y1) + " " + r2(mx) + " " + r2(y2) + " " + r2(x2) + " " + r2(y2), fill: "none", stroke: dataPaint(p, used.indexOf(a), a.id), strokeOpacity: .35, strokeWidth: r2(w) }, h("title", null, a.label + " → " + b.label + ": " + l.value));
    });
    var boxes = used.map(function (n, i) { var left = n.layer === 0; return h("g", { key: "n" + i }, h("rect", { x: n.x, y: r2(n.y), width: colW, height: r2(n.h), fill: dataPaint(p, i, n.id), rx: 2 }, h("title", null, n.label + ": " + Math.max(n.in, n.out))), h("text", { x: left ? r2(n.x + colW + 6) : r2(n.x - 6), y: r2(n.y + n.h / 2 + 4), textAnchor: left ? "start" : "end", fill: "var(--kg-ink)", fontSize: 12 }, shortLabel(n.label, 18))); });
    return h("figure", { className: "kg-scene kg-scene--wide kg-sankey" }, h("figcaption", null, p.label), h("svg", { style: wideStyle(640), viewBox: "0 0 640 360", role: "img", "aria-label": p.label }, h("title", null, p.label), paths, boxes),
      dataTable(p.label, ["From", "To", "Value"], links.map(function (l) { return [byId[l.from].label, byId[l.to].label, l.value]; })));
  }

  /** Flatten GeoJSON Polygon / MultiPolygon coordinates to rings of finite,
   *  range-clamped [lon, lat] points; everything else is ignored. */
  function geoRings(geometry, budget) {
    var rings = [];
    function ring(r) { if (!Array.isArray(r)) return; var pts = []; r.forEach(function (pt) { if (budget.n-- > 0 && Array.isArray(pt) && chartNum(pt[0]) != null && chartNum(pt[1]) != null) pts.push([Math.max(-180, Math.min(180, pt[0])), Math.max(-90, Math.min(90, pt[1]))]); }); if (pts.length > 2) rings.push(pts); }
    if (geometry && geometry.type === "Polygon" && Array.isArray(geometry.coordinates)) geometry.coordinates.forEach(ring);
    else if (geometry && geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) geometry.coordinates.forEach(function (poly) { if (Array.isArray(poly)) poly.forEach(ring); });
    return rings;
  }
  function CoreMap(p) {
    var budget = { n: 20000 };
    var features = (Array.isArray(p.features) ? p.features : []).filter(function (f) { return f && typeof f.id === "string"; }).slice(0, 300).map(function (f) { return { id: f.id, name: String(f.name == null ? f.id : f.name), value: chartNum(f.value), rings: geoRings(f.geometry, budget) }; }).filter(function (f) { return f.rings.length; });
    if (!features.length) return emptyChart(p);
    var minX = 181, maxX = -181, minY = 91, maxY = -91;
    features.forEach(function (f) { f.rings.forEach(function (r) { r.forEach(function (pt) { minX = Math.min(minX, pt[0]); maxX = Math.max(maxX, pt[0]); minY = Math.min(minY, pt[1]); maxY = Math.max(maxY, pt[1]); }); }); });
    // Equirectangular with longitude shrunk by cos(mid-latitude): a cheap local
    // correction that keeps regional maps from looking stretched.
    var kx = Math.max(.2, Math.cos((minY + maxY) / 2 * Math.PI / 180)), gw = Math.max(.0001, (maxX - minX) * kx), gh = Math.max(.0001, maxY - minY);
    var W = 640, scale = Math.min(W / gw, 360 / gh), Hh = Math.max(40, Math.round(gh * scale)), ox = (W - gw * scale) / 2;
    var vals = features.filter(function (f) { return f.value != null; }).map(function (f) { return f.value; }), lo = vals.length ? Math.min.apply(null, vals) : 0, hi = vals.length ? Math.max.apply(null, vals) : 1, sc = Math.max(Math.abs(lo), Math.abs(hi), 1), span = hi / sc - lo / sc;
    var shapes = features.map(function (f, i) {
      var d = f.rings.map(function (r) { return r.map(function (pt, j) { return (j ? "L" : "M") + r2(ox + (pt[0] - minX) * kx * scale) + " " + r2((maxY - pt[1]) * scale); }).join("") + "Z"; }).join("");
      var chosen = p.selected === f.id, a = pickable(p, i, f.name + (f.value != null ? ": " + f.value : ""), { id: f.id, name: f.name, value: f.value }, chosen);
      var shade = f.value == null ? "var(--kg-sunken)" : "color-mix(in srgb, var(--kg-accent) " + Math.round(15 + (span ? (f.value / sc - lo / sc) / span : .5) * 75) + "%, var(--kg-paper))";
      // Name a region only when its bounding box can hold the text, at the box
      // centre; tiny regions stay unlabelled (their name is in the title and table).
      var fx = Infinity, fX = -Infinity, fy = Infinity, fY = -Infinity;
      f.rings.forEach(function (r) { r.forEach(function (pt) { fx = Math.min(fx, pt[0]); fX = Math.max(fX, pt[0]); fy = Math.min(fy, pt[1]); fY = Math.max(fY, pt[1]); }); });
      var bw = (fX - fx) * kx * scale, bh = (fY - fy) * scale;
      return h("g", { key: i }, h("path", Object.assign(a, { key: undefined, d: d, fillRule: "evenodd", style: { fill: shade }, stroke: chosen ? "var(--kg-ink)" : "var(--kg-ink-muted)", strokeWidth: chosen ? 2.5 : .75, strokeLinejoin: "round" }), h("title", null, f.name + (f.value != null ? ": " + f.value : ""))),
        bw > f.name.length * 7 + 12 && bh > 22 ? h("text", { x: r2(ox + ((fx + fX) / 2 - minX) * kx * scale), y: r2((maxY - (fy + fY) / 2) * scale + 4), textAnchor: "middle", fill: "var(--kg-ink)", fontSize: 13, pointerEvents: "none" }, shortLabel(f.name, 20)) : null);
    });
    return h("figure", { className: "kg-scene kg-scene--wide kg-map" }, h("figcaption", null, p.label), h("svg", { style: wideStyle(W), viewBox: "0 0 " + W + " " + Hh, role: "img", "aria-label": p.label }, h("title", null, p.label), shapes),
      dataTable(p.label, ["Region", "Value"], features.map(function (f) { return [f.name, f.value == null ? "–" : f.value]; })));
  }

  var CAT_SERIES = { categories: S("array", { required: true, items: S("string") }), series: S("array", { required: true, items: S("object", { requiredKeys: ["name", "values"] }) }), xLabel: S("string"), empty: S("string") };
  function selectable(extra) { return Object.assign({ interactive: S("boolean"), selected: S("string") }, extra); }
  var CHARTS = {
    "combo-chart": { summary: "Grouped bars and lines on one shared axis for categories, with a legend and data table.", props: Object.assign({ label: S("string", { required: true }) }, CAT_SERIES) },
    "stacked-bar-chart": { summary: "Stacked columns of series per category, absolute or normalised to 100%.", props: Object.assign({ label: S("string", { required: true }), percent: S("boolean") }, CAT_SERIES) },
    "funnel-chart": { summary: "Ordered stages narrowing by value, with the share of the first stage; stages can be selected.", props: selectable({ label: S("string", { required: true }), stages: S("array", { required: true, items: S("object", { properties: { label: S("string"), value: S("number") }, requiredKeys: ["label", "value"] }) }), empty: S("string") }), local: { selected: { type: "string", default: "" } }, events: { select: { payload: { label: "string", value: "number", index: "number" } } }, outputs: ["selected"] },
    treemap: { summary: "Rectangles sized by value, packed to near-square, with optional selection.", props: selectable({ label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { label: S("string"), value: S("number") }, requiredKeys: ["label", "value"] }) }), empty: S("string") }), local: { selected: { type: "string", default: "" } }, events: { select: { payload: { label: "string", value: "number", index: "number" } } }, outputs: ["selected"] },
    sankey: { summary: "Flows between nodes in left-to-right layers, with widths proportional to value.", props: { label: S("string", { required: true }), nodes: S("array", { required: true, items: S("object", { properties: { id: S("string"), label: S("string") }, requiredKeys: ["id"] }) }), links: S("array", { required: true, items: S("object", { properties: { from: S("string"), to: S("string"), value: S("number") }, requiredKeys: ["from", "to", "value"] }) }), empty: S("string") } },
    map: { summary: "Choropleth of GeoJSON Polygon/MultiPolygon regions shaded by value, with optional selection.", props: selectable({ label: S("string", { required: true }), features: S("array", { required: true, items: S("object", { requiredKeys: ["id", "geometry"] }) }), empty: S("string") }), local: { selected: { type: "string", default: "" } }, events: { select: { payload: { id: "string", name: "string", value: "number|null" } } }, outputs: ["selected"] }
  };
  var CHART_NOTES = {
    "combo-chart": "categories: string[]; series: [{name,kind:'bar'|'line',values:number[]}] aligned to categories (null gaps allowed). Use to compare a volume (bars) with a rate or target (line). One axis only.",
    "stacked-bar-chart": "categories + series [{name,values}]. percent:true normalises each column to 100%. Negative values are ignored; use combo-chart for signed data.",
    "funnel-chart": "stages: [{label,value}] in order, values non-increasing for a true funnel. interactive: select emits {label,value,index}; output `selected` is the label (selecting again clears).",
    treemap: "items: [{label,value}] with positive values (up to 80). Use for part-to-whole with many parts; interactive select emits {label,value,index}; output `selected` is the label.",
    sankey: "nodes [{id,label?}], links [{from,to,value>0}]. Layers are computed left to right; links must point forward (cycles are dropped). Use for flows such as budget or conversion paths.",
    map: "features: [{id,name?,value?,geometry}] where geometry is GeoJSON Polygon or MultiPolygon in [lon,lat]. Shades by value; interactive select emits {id,name,value}; output `selected` is the id. Bring simplified boundaries: 20,000 points total."
  };
  Object.assign(freeFlowExports, { CoreComboChart: CoreComboChart, CoreStackedBarChart: CoreStackedBarChart, CoreFunnelChart: CoreFunnelChart, CoreTreemap: CoreTreemap, CoreSankey: CoreSankey, CoreMap: CoreMap });
  Object.keys(CHARTS).forEach(function (name) {
    var I = CHARTS[name]; I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (name === "funnel-chart" || name === "treemap") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $if: [{ $eq: [{ $self: "selected" }, { $event: "label" }] }, "", { $event: "label" }] } }] };
    if (name === "map") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $if: [{ $eq: [{ $self: "selected" }, { $event: "id" }] }, "", { $event: "id" }] } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "accent", "wire", "success", "danger", "focus"], agent: { use: CHART_NOTES[name] } });
  });

/* Batch 5a: structure and media — tab panel, code tabs, anchor + table of
 * contents, video, audio and gallery. Media sources follow the passive rules of
 * the image block: https or local paths only, never data:, javascript: or
 * protocol-relative URLs; nothing autoplays. Everything user-visible is text in
 * React children. See oracle/rich-artifacts.feature. */
  function mediaSource(v) { return typeof v === "string" && v.length < 2048 && /^(https:\/\/[^\s<>"'\\]+|\/(?!\/)[^\s<>"'\\]*)$/.test(v) ? v : undefined; }
  function langTag(v) { return typeof v === "string" && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(v) ? v : undefined; }
  // An anchor name becomes a DOM id, so it is restricted to a safe slug and
  // namespaced; a bare author-chosen id could clobber page elements (DOM clobbering).
  function anchorId(name) { var s = String(name == null ? "" : name).toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48); return s ? "kg-a-" + s : undefined; }

  function CoreTabPanel(p) {
    var uid = R().useId(), tabs = (Array.isArray(p.tabs) ? p.tabs : []).filter(function (t) { return t && typeof t.id === "string"; }).slice(0, 6);
    if (!tabs.length) return null;
    var at = Math.max(0, tabs.findIndex(function (t) { return t.id === p.value; }));
    function go(i) {
      var n = (i + tabs.length) % tabs.length; fire(p.onChange, { id: tabs[n].id });
      var el = typeof document !== "undefined" && document.getElementById(uid + "-t" + n); if (el && el.focus) el.focus();
    }
    return h("div", { className: "kg-tabpanel" },
      h("div", { role: "tablist", "aria-label": p.label, className: "kg-tabpanel__list", onKeyDown: function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
        else if (e.key === "Home") { e.preventDefault(); go(0); } else if (e.key === "End") { e.preventDefault(); go(tabs.length - 1); }
      } }, tabs.map(function (t, i) { return h("button", { key: t.id, id: uid + "-t" + i, type: "button", role: "tab", className: "kg-tabpanel__tab" + (i === at ? " kg-tabpanel__tab--on" : ""), "aria-selected": i === at, "aria-controls": uid + "-p" + i, tabIndex: i === at ? 0 : -1, onClick: function () { fire(p.onChange, { id: t.id }); } }, String(t.label == null ? t.id : t.label)); })),
      tabs.map(function (t, i) { return h("div", { key: t.id, id: uid + "-p" + i, role: "tabpanel", "aria-labelledby": uid + "-t" + i, hidden: i !== at, tabIndex: 0, className: "kg-tabpanel__panel" }, p["panel" + (i + 1)]); }));
  }

  function CoreCodeTabs(p) {
    var R_ = R(), uid = R_.useId(), st = R_.useState(false), copied = st[0], setCopied = st[1];
    var tabs = (Array.isArray(p.tabs) ? p.tabs : []).filter(function (t) { return t && typeof t.id === "string"; }).slice(0, 8);
    if (!tabs.length) return null;
    var at = Math.max(0, tabs.findIndex(function (t) { return t.id === p.value; })), tab = tabs[at], code = String(tab.code == null ? "" : tab.code).slice(0, 20000);
    function copy() {
      // Clipboard writes need a user gesture and may be refused; failure is silent
      // because the code stays selectable on screen either way.
      try { var w = typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText(code); if (w && w.then) w.then(function () { setCopied(true); setTimeout(function () { setCopied(false); }, 1600); }, function () {}); } catch (e) { /* ignore */ }
    }
    return h("figure", { className: "kg-codetabs" }, p.caption ? h("figcaption", null, p.caption) : null,
      h("div", { className: "kg-codetabs__bar" },
        h("div", { role: "tablist", "aria-label": p.caption || "Code languages", className: "kg-codetabs__list" }, tabs.map(function (t, i) { return h("button", { key: t.id, type: "button", role: "tab", id: uid + "-t" + i, "aria-selected": i === at, "aria-controls": uid + "-p", tabIndex: i === at ? 0 : -1, className: "kg-codetabs__tab" + (i === at ? " kg-codetabs__tab--on" : ""), onClick: function () { fire(p.onChange, { id: t.id }); } }, String(t.label == null ? t.id : t.label)); })),
        h("button", { type: "button", className: "kg-codetabs__copy", onClick: copy }, copied ? "Copied" : "Copy"), h("span", { className: "kg-sr-only", role: "status" }, copied ? "Copied to clipboard" : "")),
      h("pre", { id: uid + "-p", role: "tabpanel", "aria-labelledby": uid + "-t" + at, tabIndex: 0, className: "kg-codetabs__code" }, h("code", { lang: langTag(tab.language) }, code)));
  }

  function CoreAnchor(p) { var id = anchorId(p.name); return id ? h("span", { id: id, className: "kg-anchor", tabIndex: -1 }) : null; }

  function CoreToc(p) {
    var R_ = R(), st = R_.useState(""), seen = st[0], setSeen = st[1];
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && anchorId(it.target); }).slice(0, 40);
    // Highlight the section being read. Observers are a progressive enhancement:
    // without IntersectionObserver (or on the server) the list is still a list of links.
    R_.useEffect(function () {
      if (typeof IntersectionObserver === "undefined" || !items.length) return;
      var els = items.map(function (it) { return document.getElementById(anchorId(it.target)); }).filter(Boolean);
      var io = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) setSeen(en.target.id); }); }, { rootMargin: "0px 0px -70% 0px" });
      els.forEach(function (el) { io.observe(el); });
      return function () { io.disconnect(); };
    }, [items.map(function (it) { return it.target; }).join("|")]);
    if (!items.length) return null;
    var current = p.value ? anchorId(p.value) : seen;
    return h("nav", { className: "kg-toc" + (p.sticky ? " kg-toc--sticky" : ""), "aria-label": p.title || "On this page" }, p.title ? h("p", { className: "kg-toc__title" }, p.title) : null,
      h("ol", { className: "kg-toc__list" }, items.map(function (it, i) {
        var id = anchorId(it.target);
        return h("li", { key: i, className: "kg-toc__item kg-toc__item--l" + choice(it.level, [1, 2, 3], 1) }, h("a", { href: "#" + id, className: "kg-toc__link" + (current === id ? " kg-toc__link--on" : ""), "aria-current": current === id ? "location" : undefined,
          onClick: function (e) {
            fire(p.onSelect, { target: String(it.target) });
            var el = typeof document !== "undefined" && document.getElementById(id); if (!el) return;
            e.preventDefault();
            var calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
            el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); el.focus({ preventScroll: true });
          } }, String(it.label == null ? it.target : it.label)));
      })));
  }

  // Terms and their meanings. A native description list: the pairing is in the
  // markup, not only the layout. Bounded so a hostile document cannot grow it.
  function CoreGlossary(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.term === "string" && it.term; }).slice(0, 200);
    if (!items.length) return null;
    return h("div", { className: "kg-glossary" }, p.title ? h("p", { className: "kg-glossary__title" }, p.title) : null,
      h("dl", { className: "kg-glossary__list" }, items.map(function (it, i) {
        return h("div", { key: i, className: "kg-glossary__item" }, h("dt", null, it.term), h("dd", null, String(it.definition == null ? "" : it.definition)));
      })));
  }

  // The numbered sources a page cites. Each item is a jump target for a
  // `cite` run in rich-text (the id is the same namespaced slug), so a number
  // in the prose lands on its source; the link on the item leaves the page.
  function CoreReferences(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.id === "string" && anchorId(it.id) && it.label; }).slice(0, 200);
    if (!items.length) return null;
    return h("div", { className: "kg-references" }, p.title ? h("p", { className: "kg-references__title" }, p.title) : null,
      h("ol", { className: "kg-references__list" }, items.map(function (it, i) {
        var href = passiveLink(it.href);
        return h("li", { key: i, id: anchorId("ref-" + it.id), tabIndex: -1 }, href ? h("a", { href: href, rel: "noopener noreferrer" }, String(it.label)) : String(it.label), it.detail ? h("span", { className: "kg-references__detail" }, " · " + String(it.detail)) : null);
      })));
  }

  function mediaTracks(p) {
    return (Array.isArray(p.captions) ? p.captions : []).slice(0, 8).map(function (c, i) { var src = c && mediaSource(c.src); return src ? h("track", { key: i, kind: "captions", src: src, srcLang: langTag(c.lang), label: String(c.label || c.lang || "Captions") }) : null; });
  }
  function transcript(p) { return p.transcript ? h("details", { className: "kg-media__transcript" }, h("summary", null, "Transcript"), h("p", null, String(p.transcript).slice(0, 20000))) : null; }
  function CoreVideo(p) {
    var src = mediaSource(p.src);
    return h("figure", { className: "kg-media kg-media--video" }, src ? h("video", { controls: true, preload: "metadata", playsInline: true, src: src, poster: p.poster ? imageSource(p.poster) : undefined, "aria-label": p.label }, mediaTracks(p)) : h("div", { className: "kg-missing", role: "alert" }, "Video source must be an https URL or a local path."),
      p.caption ? h("figcaption", null, p.caption) : null, transcript(p));
  }
  function youtubeRef(v) {
    var m = typeof v === "string" && v.length < 300 && /^(?:https:\/\/(?:youtu\.be\/|(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:(shorts|embed|live)\/|watch\?(?:[^#\s]*&)?v=)))?([\w-]{11})(?:[?&#/]\S*)?$/.exec(v.trim());
    return m ? { id: m[2], short: m[1] === "shorts" } : undefined;
  }
  function CoreYoutube(p) {
    var ref = youtubeRef(p.video);
    if (!ref) return h("div", { className: "kg-missing", role: "alert" }, "Not a YouTube link or video id.");
    var start = typeof p.start === "number" && isFinite(p.start) ? Math.max(0, Math.min(86400, Math.floor(p.start))) : 0;
    var portrait = p.shape === "portrait" || (p.shape !== "landscape" && ref.short);
    var title = String(p.title || "").slice(0, 200);
    var watch = "https://www.youtube.com/watch?v=" + ref.id + (start ? "&t=" + start + "s" : "");
    function play(e) {
      if (!e.currentTarget.dispatchEvent(new CustomEvent("kages-play", { bubbles: true, cancelable: true, detail: { provider: "youtube", id: ref.id, start: start, portrait: portrait, title: title } }))) e.preventDefault();
    }
    return h("figure", { className: "kg-media kg-youtube" + (portrait ? " kg-youtube--portrait" : "") },
      h("a", { className: "kg-youtube__play", href: watch, target: "_blank", rel: "noopener noreferrer", onClick: play, "aria-label": "Play video: " + title },
        h("img", { src: "https://i.ytimg.com/vi/" + ref.id + "/hqdefault.jpg", alt: "", loading: "lazy" }),
        h("span", { className: "kg-youtube__button", "aria-hidden": "true" })),
      h("figcaption", null, h("strong", null, title), p.caption ? " " + p.caption : null));
  }
  function CoreAudio(p) {
    var src = mediaSource(p.src);
    return h("figure", { className: "kg-media kg-media--audio" }, src ? h("audio", { controls: true, preload: "metadata", src: src, "aria-label": p.label }, mediaTracks(p)) : h("div", { className: "kg-missing", role: "alert" }, "Audio source must be an https URL or a local path."),
      p.caption ? h("figcaption", null, p.caption) : null, transcript(p));
  }

  function CoreGallery(p) {
    var R_ = R(), ref = R_.useRef(null), opener = R_.useRef(null);
    var items = (Array.isArray(p.items) ? p.items : []).map(function (it) { return it && { src: imageSource(it.src), alt: String(it.alt == null ? "" : it.alt), caption: it.caption ? String(it.caption) : "" }; }).filter(function (it) { return it && it.src; }).slice(0, 60);
    var at = typeof p.index === "number" && p.index >= 0 && p.index < items.length ? Math.floor(p.index) : -1, open = at >= 0;
    // Focus the dialog on open and return it to the thumbnail that opened it,
    // otherwise keyboard users land back at the top of the page.
    R_.useEffect(function () {
      if (!open || !ref.current) return;
      ref.current.focus();
      return function () { if (opener.current && opener.current.focus) opener.current.focus(); };
    }, [open]);
    if (!items.length) return h("p", null, p.empty || "No images");
    function show(i) { fire(p.onChange, { index: (i + items.length) % items.length }); }
    var cur = open ? items[at] : null;
    return h("div", { className: "kg-gallery" }, h("ul", { className: "kg-gallery__grid", "aria-label": p.label }, items.map(function (it, i) {
      return h("li", { key: i }, h("button", { type: "button", className: "kg-gallery__thumb", "aria-label": "View image " + (i + 1) + " of " + items.length + (it.alt ? ": " + it.alt : ""), onClick: function (e) { opener.current = e.currentTarget; show(i); } }, h("img", { src: it.src, alt: it.alt, loading: "lazy", decoding: "async" })));
    })),
    open ? h("div", { className: "kg-modal kg-gallery__lightbox", onClick: function (e) { if (e.target === e.currentTarget) fire(p.onChange, { index: -1 }); } },
      h("div", { ref: ref, className: "kg-modal__dialog kg-gallery__dialog", role: "dialog", "aria-modal": "true", "aria-label": p.label, tabIndex: -1, onKeyDown: function (e) {
        if (e.key === "Escape") { e.stopPropagation(); fire(p.onChange, { index: -1 }); } else if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
      } }, h("img", { src: cur.src, alt: cur.alt }), cur.caption ? h("p", { className: "kg-gallery__caption" }, cur.caption) : null,
        h("div", { className: "kg-gallery__bar" }, h("button", { type: "button", className: "kg-btn", onClick: function () { show(at - 1); } }, "Previous"), h("span", { "aria-live": "polite" }, (at + 1) + " / " + items.length), h("button", { type: "button", className: "kg-btn", onClick: function () { show(at + 1); } }, "Next"), h("button", { type: "button", className: "kg-btn", onClick: function () { fire(p.onChange, { index: -1 }); } }, "Close")))) : null);
  }

  var PANEL_SLOTS = {}; [1, 2, 3, 4, 5, 6].forEach(function (n) { PANEL_SLOTS["panel" + n] = {}; });
  var SRC = S("string", { required: true }), MEDIA_EXTRA = { caption: S("string"), transcript: S("string"), captions: S("array", { items: S("object", { properties: { src: S("string"), lang: S("string"), label: S("string") }, requiredKeys: ["src"] }) }) };
  var CONTENT = {
    "tab-panel": { summary: "Tabs whose panels hold blocks: panel1..panel6 map to the tabs in order, and only the selected panel shows.", props: { label: S("string", { required: true }), tabs: S("array", { required: true, items: S("object", { properties: { id: S("string"), label: S("string") }, requiredKeys: ["id", "label"] }) }), value: S("string") }, slots: PANEL_SLOTS, local: { value: { type: "string", default: "" } }, events: { change: { payload: { id: "string" } } }, outputs: ["value"] },
    "code-tabs": { summary: "One code listing in several languages behind tabs, with a copy button; code is displayed, never run.", props: { caption: S("string"), tabs: S("array", { required: true, items: S("object", { properties: { id: S("string"), label: S("string"), language: S("string"), code: S("string") }, requiredKeys: ["id", "label", "code"] }) }), value: S("string") }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { id: "string" } } }, outputs: ["value"] },
    anchor: { summary: "Invisible jump target; place it just before a heading so a table of contents can link to it.", props: { name: S("string", { required: true }) } },
    toc: { summary: "On-this-page outline of links that scroll to anchors, highlighting the section in view.", props: { title: S("string"), items: S("array", { required: true, items: S("object", { properties: { label: S("string"), target: S("string"), level: S("number", { enum: [1, 2, 3] }) }, requiredKeys: ["label", "target"] }) }), sticky: S("boolean"), value: S("string") }, local: { value: { type: "string", default: "" } }, events: { select: { payload: { target: "string" } } }, outputs: ["value"] },
    video: { summary: "Video with native controls, optional poster, captions and transcript; never autoplays.", props: Object.assign({ label: S("string", { required: true }), src: SRC, poster: S("string") }, MEDIA_EXTRA) },
    youtube: { summary: "YouTube video as a thumbnail; plays over the page, or on YouTube.", props: { video: S("string", { required: true }), title: S("string", { required: true }), caption: S("string"), start: S("number"), shape: S("string", { enum: ["auto", "landscape", "portrait"] }) } },
    audio: { summary: "Audio with native controls, optional captions and transcript; never autoplays.", props: Object.assign({ label: S("string", { required: true }), src: SRC }, MEDIA_EXTRA) },
    glossary: { summary: "Terms and their meanings as a description list.", props: { title: S("string"), items: S("array", { required: true, items: S("object", { properties: { term: S("string"), definition: S("string") }, requiredKeys: ["term", "definition"] }) }) } },
    references: { summary: "Numbered sources a page cites; rich-text cite runs link to them by id.", props: { title: S("string"), items: S("array", { required: true, items: S("object", { properties: { id: S("string"), label: S("string"), href: S("string"), detail: S("string") }, requiredKeys: ["id", "label"] }) }) } },
    gallery: { summary: "Grid of thumbnails opening a keyboard-operable lightbox; the open image index is public (-1 = closed).", props: { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { src: S("string"), alt: S("string"), caption: S("string") }, requiredKeys: ["src", "alt"] }) }), index: S("number"), empty: S("string") }, local: { index: { type: "number", default: -1 } }, events: { change: { payload: { index: "number" } } }, outputs: ["index"] }
  };
  var CONTENT_NOTES = {
    "tab-panel": "tabs: [{id,label}] (max 6); put each tab's blocks in slot panel1, panel2… in the same order. Empty value means the first tab. change emits {id}. Use for alternatives, not for sequence (use stepper).",
    "code-tabs": "tabs: [{id,label,language?,code}]. Use for the same snippet in several languages or shells. Code is literal text; the copy button copies the visible tab.",
    anchor: "name becomes a jump target (letters, digits, - and _). Put one before each heading you want to link to.",
    toc: "items: [{label,target,level?}] where target is an anchor name defined by an `anchor` block on the same page. sticky keeps it in view while scrolling. Every target needs a matching anchor.",
    video: "src is an https URL or local path. Add captions [{src,lang,label}] and a transcript for accessibility. No autoplay. For a YouTube video use the youtube block.",
    youtube: "video: a YouTube or Shorts link, or an 11-char id. title labels the play button. start: seconds. Shorts are portrait. Use for anything on YouTube.",
    audio: "src is an https URL or local path. Add a transcript for accessibility. No autoplay.",
    glossary: "items: [{term,definition}] in the order to read them; one sentence per definition. Put it near the end of a long page. Define a term where it is first used too.",
    references: "items: [{id,label,href?,detail?}] in citation order; the list is numbered 1, 2, 3… in that order. In prose, cite with a rich-text run {text:\"1\",cite:\"<id>\"} whose text is the item's position. href is https; detail is the publisher or author. Every cited id must exist here, and every claim from a source should cite it.",
    gallery: "items: [{src,alt,caption?}] with the image block's source rules. Thumbnails open a lightbox; arrows navigate, Escape closes. index -1 means closed."
  };
  Object.assign(freeFlowExports, { CoreTabPanel: CoreTabPanel, CoreCodeTabs: CoreCodeTabs, CoreAnchor: CoreAnchor, CoreToc: CoreToc, CoreVideo: CoreVideo, CoreYoutube: CoreYoutube, CoreAudio: CoreAudio, CoreGallery: CoreGallery, CoreGlossary: CoreGlossary, CoreReferences: CoreReferences });
  Object.keys(CONTENT).forEach(function (name) {
    var I = CONTENT[name]; I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (name === "tab-panel" || name === "code-tabs") DEFAULTS[name] = { change: [{ do: "setLocal", key: "value", value: { $event: "id" } }] };
    if (name === "toc") DEFAULTS[name] = { select: [{ do: "setLocal", key: "value", value: { $event: "target" } }] };
    if (name === "gallery") DEFAULTS[name] = { change: [{ do: "setLocal", key: "index", value: { $event: "index" } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "accent", "accent-ink", "focus"], agent: { use: CONTENT_NOTES[name] } });
  });

/* Batch 5b: form extras — date range and a local file picker. Neither touches
 * the network: the file picker reads chosen files in the browser and hands the
 * document their name, size, type and (for small text files) text, as plain data.
 * See oracle/rich-artifacts.feature. */
  function isoDate(v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + "T00:00:00Z")) ? v : ""; }

  function CoreDateRange(p) {
    var uid = R().useId(), v = p.value && typeof p.value === "object" ? p.value : {}, start = isoDate(v.start), end = isoDate(v.end);
    // ISO dates order lexically, so the comparison needs no Date objects (and no timezone).
    var bad = start && end && end < start ? "End date must be on or after the start date." : "", msg = p.error || bad;
    function set(patch) { fire(p.onChange, { start: patch.start !== undefined ? patch.start : start, end: patch.end !== undefined ? patch.end : end }); }
    return h("fieldset", { className: "kg-choice kg-daterange", disabled: p.disabled, "aria-invalid": msg ? true : undefined, "aria-describedby": msg ? uid + "-err" : undefined },
      h("legend", { className: "kg-field__label" }, p.label),
      h("div", { className: "kg-daterange__row" },
        h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, "From"), h("input", { className: "kg-input", type: "date", name: p.name ? p.name + "_start" : undefined, value: start, min: isoDate(p.min) || undefined, max: end || isoDate(p.max) || undefined, required: p.required, "aria-invalid": bad ? true : undefined, onChange: function (e) { set({ start: e.target.value }); } })),
        h("label", { className: "kg-field kg-free-field" }, h("span", { className: "kg-field__label" }, "To"), h("input", { className: "kg-input", type: "date", name: p.name ? p.name + "_end" : undefined, value: end, min: start || isoDate(p.min) || undefined, max: isoDate(p.max) || undefined, required: p.required, "aria-invalid": bad ? true : undefined, onChange: function (e) { set({ end: e.target.value }); } }))),
      msg ? h("span", { id: uid + "-err", className: "kg-field__error", role: "alert" }, msg) : null);
  }

  function CoreFileUpload(p) {
    var R_ = R(), uid = R_.useId(), st = R_.useState(""), note = st[0], setNote = st[1];
    var limit = Math.max(1, Math.min(1000000, Math.floor(richNum(p.maxBytes, 100000)))), many = !!p.multiple;
    var accept = typeof p.accept === "string" && /^[A-Za-z0-9.,/*+\-\s]{1,200}$/.test(p.accept) ? p.accept : undefined;
    var current = Array.isArray(p.files) ? p.files : [];
    function onPick(e) {
      var list = Array.from(e.target.files || []).slice(0, many ? 5 : 1);
      // Only small, text-like files are read: binary content in a document is
      // neither useful nor safe to inline, so those report metadata only.
      Promise.all(list.map(function (f) {
        var meta = { name: String(f.name).slice(0, 200), size: f.size, type: String(f.type || "").slice(0, 100), text: null, error: "" };
        var texty = /^text\//.test(f.type) || /json|xml|csv|javascript/.test(f.type) || /\.(txt|md|csv|json|tsv|log|yml|yaml)$/i.test(f.name);
        if (f.size > limit) { meta.error = "Larger than " + limit + " bytes; not read."; return meta; }
        if (p.readAs === "none" || !texty || typeof f.text !== "function") return meta;
        return f.text().then(function (t) { meta.text = t.slice(0, limit); return meta; }, function () { meta.error = "Could not read this file."; return meta; });
      })).then(function (files) { setNote(files.some(function (f) { return f.error; }) ? files.filter(function (f) { return f.error; }).map(function (f) { return f.name + ": " + f.error; }).join(" ") : files.length + (files.length === 1 ? " file" : " files") + " selected."); fire(p.onChange, { files: files }); });
    }
    return h("div", { className: "kg-field kg-free-field kg-fileupload" }, h("label", { className: "kg-field__label", htmlFor: uid + "-in" }, p.label),
      h("input", { id: uid + "-in", className: "kg-input", type: "file", name: p.name, accept: accept, multiple: many, disabled: p.disabled, required: p.required, "aria-describedby": uid + "-note", onChange: onPick }),
      h("span", { id: uid + "-note", className: "kg-field__help", role: "status" }, note || p.help || "Files are read in your browser and never uploaded."),
      current.length ? h("ul", { className: "kg-fileupload__list" }, current.slice(0, 5).map(function (f, i) { return h("li", { key: i }, String(f && f.name), h("span", { className: "kg-legend__value" }, f && typeof f.size === "number" ? f.size + " B" : "")); })) : null,
      p.error ? h("span", { className: "kg-field__error", role: "alert" }, String(p.error)) : null);
  }

  var FORMS = {
    "date-range": { summary: "Start and end dates with native pickers; flags an end before the start. Value is {start,end} (ISO dates).", props: { label: S("string", { required: true }), value: S("object"), name: S("string"), min: S("string"), max: S("string"), required: S("boolean"), disabled: S("boolean"), error: S("string") }, local: { value: { type: "object", default: { start: "", end: "" } } }, events: { change: { payload: { start: "string", end: "string" } } }, outputs: ["value"] },
    "file-upload": { summary: "Pick files read locally in the browser: reports name, size, type and the text of small text files; nothing is uploaded.", props: { label: S("string", { required: true }), accept: S("string"), multiple: S("boolean"), maxBytes: S("number", { default: 100000 }), readAs: S("string", { enum: ["text", "none"], default: "text" }), name: S("string"), help: S("string"), required: S("boolean"), disabled: S("boolean"), error: S("string"), files: S("array") }, local: { files: { type: "array", default: [] } }, events: { change: { payload: { files: "array" } } }, outputs: ["files"] }
  };
  var FORMS_NOTES = {
    "date-range": "Use for periods and bookings. value is {start,end}; change emits {start,end}. An end before the start shows an inline message. min/max bound both dates.",
    "file-upload": "Local read only. accept like '.csv,text/plain'; maxBytes up to 1,000,000 (default 100,000); multiple allows up to 5. change emits {files:[{name,size,type,text|null,error}]}. Bind the output into state to preview or parse it with blocks; there is no upload."
  };
  Object.assign(freeFlowExports, { CoreDateRange: CoreDateRange, CoreFileUpload: CoreFileUpload });
  Object.keys(FORMS).forEach(function (name) {
    var I = FORMS[name]; I.role = name; I.slots = {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    DEFAULTS[name] = name === "date-range" ? { change: [{ do: "setLocal", key: "value", value: { start: { $event: "start" }, end: { $event: "end" } } }] } : { change: [{ do: "setLocal", key: "files", value: { $event: "files" } }] };
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "line-control", "danger", "focus"], agent: { use: FORMS_NOTES[name] } });
  });

/* Field guides are chaptered documents, not application consoles. Navigation
 * stays in this trusted component; chapters and evidence remain ordinary blocks
 * and state. Nothing in the document supplies HTML, CSS or executable routes. */
  function guideChapters(value) {
    var seen = Object.create(null);
    return (Array.isArray(value) ? value : []).filter(function (c) {
      if (!c || typeof c.id !== "string" || !/^[a-z][a-z0-9-]{0,47}$/.test(c.id) || seen[c.id]) return false;
      seen[c.id] = true; return true;
    }).slice(0, 40);
  }
  function CoreGuide(p) {
    var R_ = R(), uid = R_.useId(), main = R_.useRef(null), menu = R_.useRef(null);
    var mobile = R_.useState(false), open = mobile[0], setOpen = mobile[1];
    var theme = R_.useState(false), dark = theme[0], setDark = theme[1];
    var chapters = guideChapters(p.chapters), at = Math.max(0, chapters.findIndex(function (c) { return c.id === p.value; }));
    var active = chapters[at], previous = R_.useRef(p.value), latest = R_.useRef(p); latest.current = p;
    R_.useEffect(function () {
      // Appearance belongs to this opaque artifact frame, not the dashboard.
      function sync() { setDark(document.documentElement.classList.contains("dark")); }
      sync(); var observer = new MutationObserver(sync);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return function () { observer.disconnect(); };
    }, []);
    function select(id, route) {
      if (!chapters.some(function (c) { return c.id === id; })) return;
      fire(latest.current.onChange, { id: id }); setOpen(false);
      if (route && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("kages-navigate", { detail: { chapter: id } }));
    }
    R_.useEffect(function () {
      function route(e) { var id = e ? e.detail.chapter : document.documentElement.dataset.kagesChapter; if (id) select(id, false); }
      route(); window.addEventListener("kages-location", route);
      return function () { window.removeEventListener("kages-location", route); };
    }, [chapters.map(function (c) { return c.id; }).join("|")]);
    R_.useEffect(function () {
      if (previous.current === p.value) return;
      previous.current = p.value;
      // A chapter is a new reading position. Focus follows it, but ordinary
      // input changes within the chapter must not reset the reader's scroll.
      if (main.current) { main.current.scrollIntoView({ block: "start", behavior: "instant" }); main.current.focus({ preventScroll: true }); }
    }, [p.value]);
    function link(c, label, className) { return h("a", { href: "#" + c.id, className: className, onClick: function (e) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); select(c.id, true); } } }, label); }
    return h("div", { className: "kg-guide", onKeyDown: function (e) { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); if (menu.current) menu.current.focus(); } } },
      h("a", { href: "#" + uid + "-main", className: "kg-guide__skip", onClick: function (e) { e.preventDefault(); if (main.current) main.current.focus(); } }, "Skip to chapter"),
      h("aside", { className: "kg-guide__rail kg-palette-" + regionPalette(p.palette) },
        h("div", { className: "kg-guide__brand" }, p.mark ? h("span", { className: "kg-guide__mark", "aria-hidden": "true" }, String(p.mark).slice(0, 4)) : null,
          h("div", null, h("strong", null, p.title), p.description ? h("p", null, p.description) : null)),
        h("button", { ref: menu, type: "button", className: "kg-guide__menu", "aria-expanded": open, "aria-controls": uid + "-nav", onClick: function () { setOpen(!open); } }, open ? "Close chapters" : "Chapters"),
        h("nav", { id: uid + "-nav", "aria-label": p.label || "Guide chapters", className: "kg-guide__nav" + (open ? " kg-guide__nav--open" : "") }, chapters.map(function (c, i) {
          return h("a", { key: c.id, href: "#" + c.id, "aria-current": i === at ? "page" : undefined, onClick: function (e) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); select(c.id, true); } } }, h("span", { "aria-hidden": "true" }, String(i + 1).padStart(2, "0")), String(c.label || c.id));
        })), p.note ? h("p", { className: "kg-guide__note" }, p.note) : null),
      h("div", { className: "kg-guide__body" },
        h("header", { className: "kg-guide__bar" }, h("span", null, p.eyebrow || "Field guide", active ? " / " + String(active.label || active.id) : ""), h("div", { className: "kg-guide__actions" }, p.themeToggle !== false ? h("button", { type: "button", className: "kg-guide__theme", "aria-label": dark ? "Switch to light theme" : "Switch to dark theme", onClick: function () { document.documentElement.classList.toggle("dark", !dark); } }, dark ? "Light theme" : "Dark theme") : null, p.actions)),
        h("main", { ref: main, id: uid + "-main", tabIndex: -1, className: "kg-guide__main", "aria-label": active ? String(active.label || active.id) : p.title }, p.children,
          h("nav", { className: "kg-guide__pagination", "aria-label": "Chapter navigation" }, at > 0 ? link(chapters[at - 1], h("span", null, h("small", null, "Previous chapter"), "← " + chapters[at - 1].label)) : h("span", null), at < chapters.length - 1 ? link(chapters[at + 1], h("span", null, h("small", null, "Next chapter"), chapters[at + 1].label + " →")) : null)),
        p.footer && p.footer.length ? h("footer", { className: "kg-guide__footer" }, p.footer) : null));
  }

  function CoreDisclosure(p) {
    var R_ = R(), state = R_.useState(!!p.open), open = typeof p.open === "boolean" ? p.open : state[0];
    return h("details", { className: "kg-disclosure kg-palette-" + regionPalette(p.palette), open: open, onToggle: function (e) {
      var next = e.currentTarget.open;
      if (next === open) return;
      state[1](next); fire(p.onChange, { open: next });
    } }, h("summary", null, p.eyebrow ? h("small", null, p.eyebrow) : null, h("span", { className: "kg-disclosure__title" }, p.title), p.badge ? h("span", { className: "kg-disclosure__badge" }, p.badge) : null),
      h("div", { className: "kg-disclosure__body" }, p.children));
  }
  var GUIDES = {
    guide: { summary: "Editorial field guide with chapter navigation, responsive menu, reading canvas and previous/next links. Compose each chapter from ordinary blocks.", props: {
      title: S("string", { required: true }), description: S("string"), mark: S("string"), eyebrow: S("string"), note: S("string"), label: S("string"), themeToggle: S("boolean", { default: true }), palette: S("string", { enum: REGION_PALETTES, default: "mint" }),
      chapters: S("array", { required: true, items: S("object", { properties: { id: S("string"), label: S("string") }, requiredKeys: ["id", "label"] }) }), value: S("string")
    }, slots: { children: {}, actions: {}, footer: {} }, local: { value: { type: "string", default: "" } }, events: { change: { payload: { id: "string" } } }, outputs: ["value"] },
    disclosure: { summary: "Expandable evidence or troubleshooting entry containing real blocks, including citations, code and actions.", props: {
      title: S("string", { required: true }), eyebrow: S("string"), badge: S("string"), palette: S("string", { enum: REGION_PALETTES, default: "inherit" }), open: S("boolean")
    }, slots: { children: {} }, local: { open: { type: "boolean", default: false } }, events: { change: { payload: { open: "boolean" } } }, outputs: ["open"] }
  };
  Object.assign(freeFlowExports, { CoreGuide: CoreGuide, CoreDisclosure: CoreDisclosure });
  Object.keys(GUIDES).forEach(function (name) {
    var I = GUIDES[name]; I.role = name; interfaces["kages/" + name + "@1"] = I;
    DEFAULTS[name] = { change: [{ do: "setLocal", key: name === "guide" ? "value" : "open", value: { $event: name === "guide" ? "id" : "open" } }] };
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", name === "guide" ? CoreGuide : CoreDisclosure, {
      tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "accent", "accent-soft", "accent-ink", "focus"],
      agent: { use: name === "guide" ? "Use as root for a field guide/handbook. chapters [{id,label}] has at most 40 unique lowercase slug ids. Initialize state.chapter to the first id, bind value to it and set chapter from change {id}. Put chapter sections in children with visible:$eq(state.chapter,id). Native host chapter links/history work in full preview and shared views; embedded copies keep local navigation. Add actions and footer slots. The rail follows scrolling in fill frames, collapses to a Chapters button in narrow containers, and preserves in-chapter state. Use heading level 1 for each chapter opening. One guide per artifact." : "Put rich detail in children: paragraphs, citations, code, links. title is the summary; eyebrow is category, badge is evidence status. Repeat a disclosure over a filtered dataset for searchable caveats or sources, with a stable repeat key. open is public; change emits {open}. Default behavior toggles without wiring. Native details gives keyboard access. Do not hide the only explanation of a critical risk." }
    });
  });

/* Presentation and data colors have separate lifetimes: moving a chart into a
 * colored chapter must not change what its categories mean. New contract refs
 * opt into this frame while old refs keep their original rendering. See
 * oracle/product-polish.feature. */
  var DATA_COLOR_COUNT = 8;
  function categoryPaint(domain, key) {
    var text = String(key == null ? "" : key), index = domain.indexOf(text);
    // Unknown categories remain stable across filtering and independently
    // rendered views. Authors declare a domain to avoid hash collisions.
    if (index < 0) {
      index = 0;
      for (var i = 0; i < Math.min(text.length, 512); i++) index = (index * 31 + text.charCodeAt(i)) >>> 0;
    }
    return "var(--kg-data-" + (index % DATA_COLOR_COUNT) + ")";
  }
  var CHART_CONTEXT = {
    colorDomain: S("array", { items: S("string") }),
    takeaway: S("string"), unit: S("string"), source: S("string"), updatedAt: S("string"),
    status: S("string", { enum: ["ready", "loading", "error", "stale"], default: "ready" }),
    statusMessage: S("string")
  };
  function chartContext(p, body) {
    var status = choice(p.status, ["ready", "loading", "error", "stale"], "ready");
    return h("section", { className: "kg-chart-frame" + (p.__sharp ? " kg-chart-frame--refined kg-chart-frame--" + choice(p.treatment, ["plain", "inset", "bordered"], "plain") : ""), "aria-label": p.label, "aria-busy": status === "loading" },
      h("header", { className: "kg-chart-frame__header" }, h("h3", null, p.label), p.unit ? h("span", { className: "kg-chart-frame__unit" }, p.unit) : null),
      p.takeaway ? h("p", { className: "kg-chart-frame__takeaway" }, p.takeaway) : null,
      status !== "ready" ? h("p", { className: "kg-chart-frame__status", role: status === "error" ? "alert" : "status" }, p.statusMessage || ({ loading: "Loading data…", error: "Data could not be loaded.", stale: "Showing the last available data; it may be out of date." })[status]) : null,
      status === "loading" || status === "error" ? null : h("div", { className: "kg-chart-frame__body" }, body),
      p.source || p.updatedAt ? h("footer", null, p.source ? h("span", null, "Source: " + p.source) : null, p.updatedAt ? h("span", null, "Updated: " + p.updatedAt) : null) : null);
  }
  function framedChart(impl) {
    return function (p) {
      var domain = (Array.isArray(p.colorDomain) ? p.colorDomain : []).slice(0, 256).filter(function (v) { return typeof v === "string"; });
      var props = Object.assign({}, p, { __dataPaint: function (key) { return categoryPaint(domain, key); } });
      return chartContext(p, h(impl, props));
    };
  }
  function CoreAnalyticalBars(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && typeof it.value === "number" && isFinite(it.value); }).slice(0, 200);
    if (!items.length) return emptyChart(p);
    // Normalize before subtraction: opposite finite extremes otherwise create
    // an infinite span. The data table keeps the unmodified original values.
    var magnitude = Math.max.apply(null, [1].concat(items.map(function (it) { return Math.abs(it.value); })));
    var lo = Math.min.apply(null, [0].concat(items.map(function (it) { return it.value / magnitude; })));
    var hi = Math.max.apply(null, [0].concat(items.map(function (it) { return it.value / magnitude; })));
    if (lo === hi) hi = 1;
    var span = hi - lo, zero = -lo / span * 100;
    var ticks = Array.from({ length: 5 }, function (_, i) { return (lo + span * i / 4) * magnitude; });
    function number(value, compact) {
      if (!compact) return fmt(value, p.format === "text" ? "number" : p.format || "number");
      return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1, style: p.format === "currency" ? "currency" : p.format === "percent" ? "percent" : "decimal", currency: "USD" }).format(value);
    }
    return h("figure", { className: "kg-analytical-bars", "aria-label": p.label },
      h("figcaption", null, p.label),
      h("div", { className: "kg-analytical-bars__rows" }, items.map(function (it, i) {
        var end = (it.value / magnitude - lo) / span * 100, key = it.category || it.label;
        var paint = p.colorBy === "category" ? dataPaint(p, i, key) : "var(--kg-data-0)";
        var attrs = { key: i, className: "kg-analytical-bars__row", "data-category": String(key) };
        if (p.interactive) {
          attrs.type = "button"; attrs["aria-pressed"] = p.selected === it.label;
          attrs.onClick = function () { fire(p.onSelect, { label: String(it.label), value: it.value, index: i }); };
        }
        return h(p.interactive ? "button" : "div", attrs,
          h("span", { className: "kg-analytical-bars__label" }, it.label),
          h("span", { className: "kg-analytical-bars__track", "aria-hidden": "true" },
            h("span", { className: "kg-analytical-bars__zero", style: { left: zero + "%" } }),
            h("span", { className: "kg-analytical-bars__bar", style: { left: Math.min(zero, end) + "%", width: Math.abs(end - zero) + "%", background: paint } })),
          h("span", { className: "kg-analytical-bars__value", title: number(it.value) }, number(it.value, p.compactValues)));
      })),
      h("div", { className: "kg-analytical-bars__axis", "aria-hidden": "true" }, h("span"), h("div", null, ticks.map(function (v, i) { return h("span", { key: i }, number(v, true)); })), h("span")),
      dataTable(p.label, ["Category", p.unit || "Value"], items.map(function (it) { return [it.label, number(it.value)]; })));
  }
  ["bar-chart", "line-chart", "scatter-chart", "area-chart", "donut-chart", "combo-chart", "stacked-bar-chart", "funnel-chart", "treemap", "sankey", "map", "heatmap", "gauge", "sparkline"].forEach(function (name) {
    var previous = contracts[core[name]], parts = previous.version.split("."), version = parts[0] + "." + (Number(parts[1]) + 1) + ".0";
    var iface = previous.implements[0];
    if (name === "bar-chart") {
      // New optional events are installed before contract() maps their named
      // handlers; legacy refs retain their earlier event-free contract.
      interfaces[iface] = Object.assign({}, interfaces[iface], {
        props: Object.assign({}, interfaces[iface].props, { interactive: S("boolean"), selected: S("string"), compactValues: S("boolean"), colorBy: S("string", { enum: ["uniform", "category"], default: "uniform" }) }),
        local: { selected: { type: "string", default: "" } }, outputs: ["selected"],
        events: { select: { payload: { label: "string", value: "number", index: "number" } } }
      });
      DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $if: [{ $eq: [{ $self: "selected" }, { $event: "label" }] }, "", { $event: "label" }] } }] };
    }
    interfaces[iface] = Object.assign({}, interfaces[iface], { props: Object.assign({}, interfaces[iface].props, CHART_CONTEXT) });
    var next = contract("core", name, version, iface, framedChart(name === "bar-chart" ? CoreAnalyticalBars : impls[previous.ref]), {
      props: Object.assign({}, previous.props, CHART_CONTEXT), tokens: previous.tokens,
      agent: { use: previous.agent.use + " Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit." }
    });
    if (name === "bar-chart") {
      var itemSpec = previous.props.items.items;
      contracts[next].props.items = Object.assign({}, previous.props.items, { items: Object.assign({}, itemSpec, { properties: Object.assign({}, itemSpec.properties, { category: S("string") }) }) });
    }
    core[name] = next;
  });

  function CoreCanvas(p) {
    return h("div", { className: "kg-canvas kg-canvas--" + choice(p.personality, ["editorial", "analytical", "exploratory", "teaching", "showcase"], "analytical") + " kg-canvas--" + choice(p.density, ["comfortable", "compact"], "comfortable"), "data-appearance": choice(p.appearance, ["inherit", "light", "dark"], "inherit") },
      h("div", { className: "kg-canvas__inner" },
        p.title || p.eyebrow || p.description ? h("header", { className: "kg-canvas__header" },
          p.eyebrow ? h("p", { className: "kg-canvas__eyebrow" }, p.eyebrow) : null,
          p.title ? h("h1", null, p.title) : null,
          p.description ? h("p", { className: "kg-canvas__description" }, p.description) : null) : null,
        p.actions && p.actions.length ? h("div", { className: "kg-canvas__actions" }, p.actions) : null,
        h("main", { className: "kg-canvas__content" }, p.children),
        p.footer && p.footer.length ? h("footer", { className: "kg-canvas__footer" }, p.footer) : null));
  }
  interfaces["kages/canvas@1"] = { role: "canvas", summary: "A complete artifact with a coherent presentation personality and optional explicit theme.", props: {
    title: S("string"), eyebrow: S("string"), description: S("string"),
    personality: S("string", { enum: ["editorial", "analytical", "exploratory", "teaching", "showcase"], default: "analytical" }),
    density: S("string", { enum: ["comfortable", "compact"], default: "comfortable" }),
    appearance: S("string", { enum: ["inherit", "light", "dark"], default: "inherit" })
  }, slots: { children: {}, actions: {}, footer: {} }, events: {}, outputs: [] };
  core.canvas = contract("core", "canvas", "1.0.0", "kages/canvas@1", CoreCanvas, { agent: { use: "Root for polished reports and tools. Choose analytical for compact metrics/charts, editorial for reading, exploratory for controls, teaching for progressive lessons, showcase for spacious stories. appearance:dark recreates a restrained dark analytical report; inherit follows the reader. Put metric grids and charts directly in children. Use one personality per artifact and inherit section palettes. Always label illustrative data." } });
  Object.assign(freeFlowExports, { CoreCanvas: CoreCanvas });

  // table 1.1.0: reference tables (field, type, meaning) need identifiers set apart from prose, and on a phone
  // the section's overflow-wrap:anywhere squeezed columns until words split mid-letter ("Signatu|re"). A
  // column with format:"code" renders mono, and cells now wrap only between words, so a table too wide for
  // its column scrolls inside its own frame instead. Documents pinned to 1.0.0 render as before.
  function CoreTableV2(p) {
    var cols = p.columns || [], rows = p.rows || [];
    function cell(c, v) { return c.format === "code" ? (v == null ? "" : String(v)) : fmt(v, c.format); }
    return h("div", { className: "kg-tablewrap" },
      h("table", { className: cx("kg-table", "kg-table--words", p.dense && "is-dense") },
        h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { key: c.key, scope: "col", style: { textAlign: c.align || "left" } }, c.label); }))),
        h("tbody", null, rows.length ? rows.map(function (row, i) {
          return h("tr", { key: row.id != null ? row.id : i, onClick: p.onRowSelect ? function () { fire(p.onRowSelect, { row: row, index: i }); } : undefined, className: p.onRowSelect ? "is-clickable" : undefined },
            cols.map(function (c) { return h("td", { key: c.key, className: c.format === "code" ? "kg-table__code" : undefined, style: { textAlign: c.align || "left" } }, cell(c, row[c.key])); }));
        }) : h("tr", null, h("td", { colSpan: cols.length || 1, className: "kg-table__empty" }, p.empty || "Nothing to show")))));
  }
  var tableBase = contracts[core.table];
  var TABLE_COLUMN = S("object", { requiredKeys: ["key", "label"], properties: { key: S("string"), label: S("string"), align: S("string", { enum: ["left", "right", "center"] }), format: S("string", { enum: ["text", "number", "currency", "percent", "code"] }) } });
  core.table = contract("core", "table", "1.1.0", tableBase.implements[0], CoreTableV2, {
    props: Object.assign({}, tableBase.props, { columns: S("array", { items: TABLE_COLUMN, required: true }) }), tokens: tableBase.tokens,
    agent: { use: tableBase.agent.use + " format:\"code\" sets a column in mono for identifiers, field names and types. Cells wrap only between words; a table wider than its column scrolls sideways in its own frame.", avoid: tableBase.agent.avoid }
  });
  Object.assign(freeFlowExports, { CoreTableV2: CoreTableV2 });

/* Cartesian charts share one bounded coordinate model. Responsive geometry
 * uses the container width, not a scaled desktop SVG, so phone labels remain
 * readable. Selection and range changes are data events, never callbacks from
 * an artifact. Existing refs retain the earlier plot implementations. */
  function plotNumber(v) { return typeof v === "number" && isFinite(v); }
  function plotScale(values, min, max, start, end, zero) {
    var lo = plotNumber(min) ? min : Math.min.apply(null, values), hi = plotNumber(max) ? max : Math.max.apply(null, values);
    if (zero) { if (!plotNumber(min)) lo = Math.min(0, lo); if (!plotNumber(max)) hi = Math.max(0, hi); }
    if (lo > hi) { var swap = lo; lo = hi; hi = swap; }
    if (lo === hi) { if (lo > 0) lo = 0; else if (hi < 0) hi = 0; else hi = 1; }
    var magnitude = Math.max(Math.abs(lo), Math.abs(hi), 1), a = lo / magnitude, b = hi / magnitude;
    return { lo: lo, hi: hi,
      // A bounded offscreen coordinate can be clipped; Infinity cannot. This
      // also protects explicitly narrow domains against extreme input values.
      position: function (v) { return start + Math.max(-1, Math.min(2, a === b ? .5 : (v / magnitude - a) / (b - a))) * (end - start); },
      tick: function (i) { return (a + (b - a) * i / 4) * magnitude; }
    };
  }
  function plotLabel(value, format) {
    if (format === "date") {
      var date = new Date(value);
      return isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date) : "Invalid date";
    }
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1, style: format === "currency" ? "currency" : format === "percent" ? "percent" : "decimal", currency: "USD" }).format(value);
  }
  function CoreCartesianPlot(p) {
    var React = R(), element = React.useRef(null), size = React.useState(640), width = size[0];
    React.useEffect(function () {
      if (!element.current || typeof W.ResizeObserver !== "function") return;
      var observer = new W.ResizeObserver(function (entries) { size[1](Math.max(240, Math.min(1600, entries[0].contentRect.width))); });
      observer.observe(element.current); return function () { observer.disconnect(); };
    }, []);
    var focus = React.useState(""), points = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && plotNumber(it.x) && plotNumber(it.y); }).slice(0, 2000);
    if (!points.length) return emptyChart(p);
    var plotHeight = p.__sharp ? Math.max(180, Math.min(480, plotNumber(p.height) ? p.height : 260)) : 290;
    var left = width < 400 ? 48 : 62, right = width - 20, top = 24, bottom = plotHeight - 40;
    var x = plotScale(points.map(function (it) { return it.x; }), p.xMin, p.xMax, left, right, false);
    var ys = []; points.forEach(function (it) { ys.push(it.y); if (plotNumber(it.lower)) ys.push(it.lower); if (plotNumber(it.upper)) ys.push(it.upper); });
    var y = plotScale(ys, p.yMin, p.yMax, bottom, top, p.kind === "area");
    var rangeInput = p.range && plotNumber(p.range.min) && plotNumber(p.range.max) ? p.range : { min: x.lo, max: x.hi };
    var range = { min: Math.max(x.lo, Math.min(x.hi, Math.min(rangeInput.min, rangeInput.max))), max: Math.max(x.lo, Math.min(x.hi, Math.max(rangeInput.min, rangeInput.max))) };
    var domain = Array.isArray(p.colorDomain) ? p.colorDomain.slice(0, 256) : [];
    function id(it, i) { return String(it.id == null ? it.label == null ? i : it.label : it.id); }
    function inRange(it) { return it.x >= range.min && it.x <= range.max; }
    function coords(it) { return r2(x.position(it.x)) + " " + r2(y.position(it.y)); }
    var groups = Object.create(null);
    points.forEach(function (it) { var key = String(it.series || "Series"); (groups[key] || (groups[key] = [])).push(it); });
    var hidden = Array.isArray(p.hiddenSeries) ? p.hiddenSeries : [];
    var shapes = [];
    for (var t = 0; t <= 4; t++) {
      var integerStep = Math.max(1, Math.ceil((x.hi - x.lo) / 4));
      var xv = p.__sharp && p.xTicks === "integer" ? Math.ceil(x.lo) + t * integerStep : x.tick(t), yv = y.tick(t), px = x.position(xv), py = y.position(yv);
      shapes.push(h("line", { key: "grid" + t, x1: left, x2: right, y1: py, y2: py, stroke: "var(--kg-line)" }));
      shapes.push(h("text", { key: "ytick" + t, x: left - 8, y: py + 4, textAnchor: "end", fill: "var(--kg-ink-muted)", fontSize: 11 }, plotLabel(yv, p.yFormat)));
      // Three ticks on phones avoid colliding long date labels.
      if (xv <= x.hi && (p.__sharp && p.xTicks === "integer" || width >= 400 || t % 2 === 0)) shapes.push(h("text", { key: "xtick" + t, x: px, y: bottom + 20, textAnchor: t === 0 ? "start" : t === 4 ? "end" : "middle", fill: "var(--kg-ink-muted)", fontSize: 11 }, plotLabel(xv, p.xFormat)));
    }
    var axes = shapes; shapes = [];
    if (p.rangeControls) shapes.push(h("rect", { key: "range", x: x.position(range.min), y: top, width: Math.max(0, x.position(range.max) - x.position(range.min)), height: bottom - top, fill: "var(--kg-data-0)", fillOpacity: .06, pointerEvents: "none" }));
    Object.keys(groups).forEach(function (key) {
      if (hidden.indexOf(key) >= 0) return;
      var series = groups[key].slice().sort(function (a, b) { return a.x - b.x; }), paint = Object.keys(groups).length === 1 && !series[0].series ? "var(--kg-data-0)" : categoryPaint(domain, key);
      var path = series.map(function (it, i) { return (i ? "L" : "M") + coords(it); }).join(" ");
      var bands = series.filter(function (it) { return plotNumber(it.lower) && plotNumber(it.upper) && it.lower <= it.upper; });
      if (bands.length === series.length && bands.length > 1) {
        var band = bands.map(function (it, i) { return (i ? "L" : "M") + r2(x.position(it.x)) + " " + r2(y.position(it.upper)); }).concat(bands.slice().reverse().map(function (it) { return "L" + r2(x.position(it.x)) + " " + r2(y.position(it.lower)); })).join(" ") + " Z";
        shapes.push(h("path", { key: key + "band", d: band, fill: paint, fillOpacity: .16 }, h("title", null, key + " supplied lower/upper bounds")));
      }
      if (p.kind === "area") shapes.push(h("path", { key: key + "area", d: path + " L" + r2(x.position(series[series.length - 1].x)) + " " + y.position(0) + " L" + r2(x.position(series[0].x)) + " " + y.position(0) + " Z", fill: paint, fillOpacity: .15 }));
      if (p.kind !== "scatter") shapes.push(h("path", { key: key + "line", d: path, fill: "none", stroke: paint, strokeWidth: 2.5 }));
    });
    points.forEach(function (it, i) {
      if (hidden.indexOf(String(it.series || "Series")) >= 0) return;
      var key = id(it, i), selected = p.selected === key, active = focus[0] === key, outside = !inRange(it);
      var label = (it.label || key) + ": " + (p.xLabel || "X") + " " + plotLabel(it.x, p.xFormat) + ", " + (p.yLabel || "Y") + " " + plotLabel(it.y, p.yFormat);
      var attrs = { key: "point" + i, "data-point-id": key, cx: r2(x.position(it.x)), cy: r2(y.position(it.y)), r: selected || active ? 7 : 4, fill: it.series ? categoryPaint(domain, String(it.series)) : "var(--kg-data-0)", opacity: outside ? .25 : 1, stroke: selected || active ? "var(--kg-ink)" : "var(--kg-paper)", strokeWidth: selected || active ? 2 : 1, "aria-label": label };
      attrs.onMouseEnter = function () { focus[1](key); }; attrs.onMouseLeave = function () { focus[1](""); };
      attrs.onFocus = function () { focus[1](key); }; attrs.onBlur = function () { focus[1](""); };
      if (p.interactive) {
        var select = function () { fire(p.onSelect, { id: key, label: String(it.label || key), x: it.x, y: it.y, index: i }); };
        attrs.role = "button"; attrs.tabIndex = 0; attrs["aria-pressed"] = selected; attrs.onClick = select;
        attrs.onKeyDown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } };
      }
      if (p.__sharp && p.interactive) {
        // Keep the visible mark small while providing a 28px pointer target.
        var visible = { cx: attrs.cx, cy: attrs.cy, r: attrs.r, fill: attrs.fill, stroke: attrs.stroke, strokeWidth: attrs.strokeWidth, opacity: attrs.opacity, pointerEvents: "none", "aria-hidden": true };
        shapes.push(h("g", { key: attrs.key }, h("circle", Object.assign({}, attrs, { r: 14, fill: "transparent", stroke: "none" }), h("title", null, label)), h("circle", visible)));
      } else shapes.push(h("circle", attrs, h("title", null, label)));
    });
    (Array.isArray(p.annotations) ? p.annotations : []).slice(0, 20).forEach(function (a, i) {
      if (!a || !plotNumber(a.value)) return;
      var vertical = a.axis === "x", pos = vertical ? x.position(a.value) : y.position(a.value);
      if (vertical ? pos < left || pos > right : pos < top || pos > bottom) return;
      shapes.push(h("line", { key: "rule" + i, x1: vertical ? pos : left, x2: vertical ? pos : right, y1: vertical ? top : pos, y2: vertical ? bottom : pos, stroke: "var(--kg-ink-muted)", strokeDasharray: "4 4" }));
      shapes.push(h("text", { key: "rulelabel" + i, x: vertical ? pos + 4 : right, y: vertical ? top + 12 : pos - 5, textAnchor: vertical ? "start" : "end", fontSize: 11, fill: "var(--kg-ink)" }, shortLabel(a.label || String(a.value), 28)));
    });
    var chosen = points.find(function (it, i) { return hidden.indexOf(String(it.series || "Series")) < 0 && id(it, i) === (focus[0] || p.selected); });
    if (chosen) shapes.push(h("path", { key: "crosshair", d: "M" + left + " " + y.position(chosen.y) + " H" + right + " M" + x.position(chosen.x) + " " + top + " V" + bottom, fill: "none", stroke: "var(--kg-ink-muted)", strokeDasharray: "2 4", pointerEvents: "none" }));
    function changeRange(min, max) { fire(p.onRangeChange, { min: min, max: max }); }
    return h("div", { ref: element, className: "kg-cartesian" },
      h("div", { className: "kg-cartesian__labels" }, h("span", null, p.yLabel || p.unit || "Value"), h("span", null, p.xLabel || "Position")),
      h("svg", { viewBox: "0 0 " + width + " " + plotHeight, style: { width: "100%", height: plotHeight }, role: p.interactive ? "group" : "img", "aria-label": p.label }, h("title", null, p.label), axes,
        h("svg", { x: left - 8, y: top - 8, width: right - left + 16, height: bottom - top + 16, viewBox: (left - 8) + " " + (top - 8) + " " + (right - left + 16) + " " + (bottom - top + 16), overflow: "hidden" }, shapes)),
      p.__sharp && !chosen ? null : h("p", { className: "kg-cartesian__detail", "aria-live": "polite" }, chosen ? (chosen.label || "Point") + " · " + (p.xLabel || "X") + ": " + plotLabel(chosen.x, p.xFormat) + " · " + (p.yLabel || "Y") + ": " + plotLabel(chosen.y, p.yFormat) : p.interactive ? "Select a point to inspect it. Tab and Enter work too." : "Hover a point for its values; the full data is available below."),
      p.rangeControls && x.lo < x.hi ? h(p.__sharp ? "details" : "div", { className: "kg-cartesian__range" },
        p.__sharp ? h("summary", null, "Adjust range") : null,
        h("label", null, "Range start: " + plotLabel(range.min, p.xFormat), h("input", { type: "range", min: x.lo, max: x.hi, step: "any", value: range.min, onChange: function (e) { changeRange(Math.min(Number(e.target.value), range.max), range.max); } })),
        h("label", null, "Range end: " + plotLabel(range.max, p.xFormat), h("input", { type: "range", min: x.lo, max: x.hi, step: "any", value: range.max, onChange: function (e) { changeRange(range.min, Math.max(range.min, Number(e.target.value))); } })),
        h("button", { type: "button", onClick: function () { changeRange(x.lo, x.hi); } }, "Reset range")) : null,
      Object.keys(groups).length > 1 ? h("ul", { className: "kg-legend kg-legend--row" }, Object.keys(groups).map(function (key) {
        var toggle = typeof p.onLegendChange === "function";
        return h("li", { key: key }, h(toggle ? "button" : "span", toggle ? { type: "button", className: "kg-cartesian__legend", "aria-pressed": hidden.indexOf(key) < 0, onClick: function () { fire(p.onLegendChange, { hidden: hidden.indexOf(key) >= 0 ? hidden.filter(function (name) { return name !== key; }) : hidden.concat([key]) }); } } : {}, h("span", { className: "kg-legend__swatch", style: { background: categoryPaint(domain, key) } }), key));
      })) : null,
      dataTable(p.label, ["Label", p.xLabel || "X", p.yLabel || "Y", "Series", "Lower", "Upper"], points.map(function (it, i) { return [it.label || id(it, i), it.x, it.y, it.series || "–", plotNumber(it.lower) ? it.lower : "–", plotNumber(it.upper) ? it.upper : "–"]; })));
  }
  HANDLER.rangeChange = "onRangeChange";
  HANDLER.legendChange = "onLegendChange";
  ["line-chart", "scatter-chart", "area-chart"].forEach(function (name) {
    var previous = contracts[core[name]], iface = previous.implements[0];
    var extras = {
      interactive: S("boolean"), selected: S("string"), rangeControls: S("boolean"), range: S("object"), hiddenSeries: S("array", { items: S("string") }),
      xMin: S("number"), xMax: S("number"), yMin: S("number"), yMax: S("number"),
      xFormat: S("string", { enum: ["number", "date"], default: "number" }), yFormat: S("string", { enum: ["number", "currency", "percent"], default: "number" }),
      annotations: S("array", { items: S("object", { properties: { axis: S("string", { enum: ["x", "y"] }), value: S("number"), label: S("string") }, requiredKeys: ["axis", "value"] }) })
    };
    var itemSpec = previous.props.items.items;
    extras.items = Object.assign({}, previous.props.items, { items: Object.assign({}, itemSpec, { properties: Object.assign({}, itemSpec.properties, { id: S("string"), series: S("string"), lower: S("number"), upper: S("number") }) }) });
    interfaces[iface] = Object.assign({}, interfaces[iface], { props: Object.assign({}, interfaces[iface].props, extras), local: { selected: { type: "string", default: "" }, range: { type: "object", default: {} }, hiddenSeries: { type: "array", default: [] } }, outputs: ["selected", "range", "hiddenSeries"], events: { select: { payload: { id: "string", label: "string", x: "number", y: "number", index: "number" } }, rangeChange: { payload: { min: "number", max: "number" } }, legendChange: { payload: { hidden: "array" } } } });
    DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $event: "id" } }], rangeChange: [{ do: "setLocal", key: "range", value: { min: { $event: "min" }, max: { $event: "max" } } }], legendChange: [{ do: "setLocal", key: "hiddenSeries", value: { $event: "hidden" } }] };
    core[name] = contract("core", name, "1.2.0", iface, framedChart(function (p) { return h(CoreCartesianPlot, Object.assign({}, p, { kind: name.split("-")[0] })); }), {
      props: Object.assign({}, previous.props, extras), tokens: previous.tokens,
      agent: { use: "items [{id?,x,y,label?,series?,lower?,upper?}]. Uses responsive axes, optional supplied uncertainty bounds and reference annotations [{axis:x|y,value,label?}]. xFormat:date interprets numeric milliseconds in UTC. Set xMin/xMax/yMin/yMax for comparable scales. interactive:true selects points and exposes selected; select emits {id,label,x,y,index}. rangeControls:true exposes range {min,max} and rangeChange {min,max} for linked filters. Supply unique IDs for stable identity. colorDomain maps series names to stable colors. Bounds are supplied evidence, never inferred confidence. " + previous.agent.use }
    });
  });
  Object.assign(freeFlowExports, { CoreCartesianPlot: CoreCartesianPlot });

/* Graph exploration is an optional reader surface over bounded diagram data.
 * It never intercepts wheel events: ordinary scrolling must remain usable in
 * embedded previews and published pages. Collapsing groups preserves edges by
 * projecting them onto explicit summary nodes rather than dropping relations. */
  function CoreGraphExplorer(p) {
    var React = R(), query = React.useState(""), zoom = React.useState(1), neighbors = React.useState(false), viewport = React.useRef(null);
    var nodes = (Array.isArray(p.nodes) ? p.nodes : []).filter(function (n) { return n && typeof n.id === "string"; }).slice(0, 200);
    var edges = (Array.isArray(p.edges) ? p.edges : []).filter(function (e) { return e && typeof e.from === "string" && typeof e.to === "string"; }).slice(0, 400);
    var groups = []; nodes.forEach(function (n) { if (n.group && groups.indexOf(n.group) < 0) groups.push(n.group); });
    var collapsed = Array.isArray(p.collapsedGroups) ? p.collapsedGroups : [], projected = Object.create(null), summary = Object.create(null), shown = [];
    groups.forEach(function (group) {
      if (collapsed.indexOf(group) < 0) return;
      var key = "group:" + group;
      while (nodes.some(function (n) { return n.id === key; }) || summary[key]) key = "_" + key;
      summary[key] = group;
      var members = nodes.filter(function (n) { return n.group === group; });
      shown.push({ id: key, label: group + " · " + members.length + " nodes", group: "Select to expand", palette: members[0].palette });
      members.forEach(function (n) { projected[n.id] = key; });
    });
    nodes.forEach(function (n) { if (!projected[n.id]) { projected[n.id] = n.id; shown.push(n); } });
    var projectedEdges = [], used = Object.create(null);
    edges.forEach(function (e) {
      var from = projected[e.from], to = projected[e.to]; if (!from || !to || from === to) return;
      var key = JSON.stringify([from, to]);
      if (used[key]) { used[key].count++; used[key].label = used[key].count + " connections"; }
      else { var copy = Object.assign({}, e, { from: from, to: to, count: 1 }); used[key] = copy; projectedEdges.push(copy); }
    });
    var connected = p.selected ? [projected[p.selected] || p.selected] : [];
    projectedEdges.forEach(function (e) { if (e.from === connected[0]) connected.push(e.to); if (e.to === connected[0]) connected.push(e.from); });
    var matches = query[0].trim() ? nodes.filter(function (n) { return String(n.label || n.id).toLowerCase().indexOf(query[0].trim().toLowerCase()) >= 0; }) : [];
    function setGroups(value) { fire(p.onGroupsChange, { groups: value }); }
    function select(id) {
      if (summary[id]) { setGroups(collapsed.filter(function (g) { return g !== summary[id]; })); return; }
      var node = nodes.find(function (n) { return n.id === id; });
      if (node && collapsed.indexOf(node.group) >= 0) setGroups(collapsed.filter(function (g) { return g !== node.group; }));
      fire(p.onSelect, { id: id });
    }
    function fit() {
      if (!viewport.current) return;
      var svg = Array.from(viewport.current.querySelectorAll("svg")).find(function (el) { return el.getClientRects().length && getComputedStyle(el).display !== "none"; });
      if (svg && svg.viewBox.baseVal.width) zoom[1](Math.max(.25, Math.min(1, viewport.current.clientWidth / svg.viewBox.baseVal.width)));
      viewport.current.scrollTo({ left: 0, top: 0 });
    }
    var layout = choice(p.layout, ["auto", "horizontal", "vertical", "grid", "tree", "swimlane", "sequence"], "auto");
    var content = h(p.__sharp ? CorePreciseDiagram : CoreDiagramV2, Object.assign({}, p, { nodes: shown, edges: projectedEdges, selected: projected[p.selected] || p.selected, interactive: p.explore || p.interactive, layout: layout === "tree" ? "vertical" : layout === "swimlane" || layout === "sequence" ? "horizontal" : layout, __layout: layout, __connected: neighbors[0] && connected.length ? connected : null, onSelect: function (e) { select(e.id); } }));
    var table = p.__route && edges.length ? dataTable(p.label + " connections", ["From", "To", "Relationship"], edges.map(function (edge) {
      var from = nodes.find(function (n) { return n.id === edge.from; }), to = nodes.find(function (n) { return n.id === edge.to; });
      return [from ? from.label || from.id : edge.from, to ? to.label || to.id : edge.to, edge.label || "Connected"];
    }), { summary: "View connections" }) : null;
    if (!p.explore) return table ? h("section", { className: "kg-graph-explorer" }, content, table) : content;
    return h("section", { className: "kg-graph-explorer", "aria-label": p.label },
      h("div", { className: "kg-graph-explorer__tools" },
        h("label", null, "Find a node", h("input", { type: "search", value: query[0], placeholder: "Search labels", onChange: function (e) { query[1](e.target.value.slice(0, 200)); } })),
        h("button", { type: "button", onClick: fit }, "Fit graph"),
        h("button", { type: "button", disabled: zoom[0] <= .25, "aria-label": "Zoom out", onClick: function () { zoom[1](Math.max(.25, zoom[0] - .25)); } }, "−"),
        h("output", { "aria-label": "Graph zoom" }, Math.round(zoom[0] * 100) + "%"),
        h("button", { type: "button", disabled: zoom[0] >= 2, "aria-label": "Zoom in", onClick: function () { zoom[1](Math.min(2, zoom[0] + .25)); } }, "+"),
        h("label", { className: "kg-graph-explorer__check" }, h("input", { type: "checkbox", checked: neighbors[0], onChange: function (e) { neighbors[1](e.target.checked); } }), "Highlight neighbors")),
      query[0].trim() ? h("div", { className: "kg-graph-explorer__matches" }, h("p", { role: "status" }, matches.length + " matching nodes"), matches.slice(0, 20).map(function (n) { return h("button", { key: n.id, type: "button", onClick: function () { select(n.id); } }, n.label || n.id); })) : null,
      groups.length ? h("div", { className: "kg-graph-explorer__groups" }, h("span", null, "Groups"), groups.map(function (group) { var open = collapsed.indexOf(group) < 0; return h("button", { key: group, type: "button", "aria-expanded": open, onClick: function () { setGroups(open ? collapsed.concat([group]) : collapsed.filter(function (g) { return g !== group; })); } }, (open ? "Collapse " : "Expand ") + group); })) : null,
      // At normal scale, mobile diagrams belong to the page's scroll flow.
      // Constrain only deliberate zoom so small screens do not hide lower nodes.
      h("div", { ref: viewport, className: "kg-graph-explorer__viewport", style: p.__route && zoom[0] <= 1 ? { maxHeight: "none" } : undefined, tabIndex: 0, "aria-label": "Graph viewport; scroll to explore" }, h("div", { style: { zoom: zoom[0] } }, content)),
      h("p", { className: "kg-graph-explorer__hint" }, "Use the zoom buttons to inspect the graph. Mouse wheel continues to scroll."), table);
  }
  HANDLER.groupsChange = "onGroupsChange";
  var graphPrevious = contracts[core.diagram], graphInterface = graphPrevious.implements[0];
  var graphProps = { explore: S("boolean"), collapsedGroups: S("array", { items: S("string") }), layout: S("string", { enum: ["auto", "horizontal", "vertical", "grid", "tree", "swimlane", "sequence"], default: "auto" }) };
  interfaces[graphInterface] = Object.assign({}, interfaces[graphInterface], { props: Object.assign({}, interfaces[graphInterface].props, graphProps), events: Object.assign({}, interfaces[graphInterface].events, { groupsChange: { payload: { groups: "array" } } }), local: Object.assign({}, graphPrevious.local, { collapsedGroups: { type: "array", default: [] } }), outputs: ["selected", "collapsedGroups"] });
  DEFAULTS.diagram = Object.assign({}, graphPrevious.defaults, { groupsChange: [{ do: "setLocal", key: "collapsedGroups", value: { $event: "groups" } }] });
  core.diagram = contract("core", "diagram", "1.3.0", graphInterface, CoreGraphExplorer, { props: Object.assign({}, graphPrevious.props, graphProps), tokens: graphPrevious.tokens, agent: { use: graphPrevious.agent.use + " explore:true adds search, fit, zoom, neighbor highlighting and collapsible groups without intercepting wheel input. collapsedGroups is public state; groupsChange emits {groups}. layout:tree is vertical; swimlane groups rows, sequence keeps input order. Group summaries preserve external connections and expand on selection." } });
  Object.assign(freeFlowExports, { CoreGraphExplorer: CoreGraphExplorer });

  function CoreGraphExplorerV2(p) { return h(CoreGraphExplorer, Object.assign({}, p, { __route: true })); }
  var routedGraph = contracts[core.diagram];
  core.diagram = contract("core", "diagram", "1.4.0", graphInterface, CoreGraphExplorerV2, { props: routedGraph.props, tokens: routedGraph.tokens, agent: { use: routedGraph.agent.use + " Connections route through layout gutters. Labels avoid node boxes and other labels; the connection table preserves full text when there is insufficient room." } });
  Object.assign(freeFlowExports, { CoreGraphExplorerV2: CoreGraphExplorerV2 });

/* Distribution and change views accept bounded data and keep exact values in
 * tables. Box plots render supplied summaries: the renderer never invents a
 * statistical test or confidence interval. Small multiples share domains so
 * independently autoscaled panels cannot exaggerate a comparison. */
  function CoreHistogram(p) {
    var values = (Array.isArray(p.values) ? p.values : []).filter(plotNumber).slice(0, 10000);
    if (!values.length) return emptyChart(p);
    var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values), magnitude = Math.max(1, Math.abs(lo), Math.abs(hi));
    var a = lo / magnitude, b = hi / magnitude, count = lo === hi ? 1 : Math.max(2, Math.min(30, Math.floor(richNum(p.bins, 10))));
    var buckets = Array.from({ length: count }, function (_, i) { return { lo: (a + (b - a) * i / count) * magnitude, hi: (a + (b - a) * (i + 1) / count) * magnitude, value: 0 }; });
    values.forEach(function (v) { var at = lo === hi ? 0 : Math.min(count - 1, Math.floor((v / magnitude - a) / (b - a) * count)); buckets[Math.max(0, at)].value++; });
    var max = Math.max.apply(null, buckets.map(function (bucket) { return bucket.value; }));
    return h("figure", { className: "kg-histogram", "aria-label": p.label }, h("figcaption", null, p.label),
      h("p", { className: "kg-chart-frame__unit" }, values.length + " observations · " + count + " equal-width bins"),
      h("div", { className: "kg-histogram__bars" }, buckets.map(function (bucket, i) {
        var label = plotLabel(bucket.lo) + " to " + plotLabel(bucket.hi), chosen = p.selected === String(i);
        // The visible count and range are the button's name, with the missing words hidden for screen readers.
        // An aria-label that reworded them failed WCAG 2.5.3 (label in name): voice users say what they see.
        return h("button", { key: i, type: "button", className: "kg-histogram__bin", "aria-pressed": chosen, onClick: function () { fire(p.onSelect, { id: String(i), min: bucket.lo, max: bucket.hi, count: bucket.value }); } },
          h("span", { className: "kg-histogram__column", style: { height: (bucket.value / max * 100) + "%" } }, h("span", null, bucket.value), h("span", { className: "kg-sr-only" }, " observations, ")),
          count <= 8 ? h("span", { className: "kg-histogram__index" }, label) : h("span", { className: "kg-sr-only" }, label));
      })),
      h("div", { className: "kg-histogram__extent" }, h("span", null, plotLabel(lo)), h("span", null, plotLabel(hi))),
      p.selected !== "" && buckets[Number(p.selected)] ? h("p", { role: "status" }, "Selected bin " + (Number(p.selected) + 1) + ": " + buckets[Number(p.selected)].value + " observations, " + plotLabel(buckets[Number(p.selected)].lo) + " to " + plotLabel(buckets[Number(p.selected)].hi)) : null,
      h("p", { className: "kg-chart-frame__unit" }, "Bins include the lower edge and exclude the upper edge, except the last bin includes both."),
      dataTable(p.label, ["Bin", "From", "To", "Count"], buckets.map(function (bucket, i) { return [i + 1, bucket.lo, bucket.hi, bucket.value]; })));
  }
  function CoreBoxPlot(p) {
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && [it.min, it.q1, it.median, it.q3, it.max].every(plotNumber) && it.min <= it.q1 && it.q1 <= it.median && it.median <= it.q3 && it.q3 <= it.max; }).slice(0, 50);
    if (!items.length) return emptyChart(p);
    var all = []; items.forEach(function (it) { all.push(it.min, it.max); });
    var scale = plotScale(all, p.min, p.max, 8, 92, false), domain = Array.isArray(p.colorDomain) ? p.colorDomain : [];
    return h("figure", { className: "kg-box-plot", "aria-label": p.label }, h("figcaption", null, p.label),
      items.map(function (it, i) { var paint = domain.length ? categoryPaint(domain, it.label) : "var(--kg-data-0)"; return h("div", { className: "kg-box-plot__row", key: i }, h("strong", null, it.label),
        h("svg", { viewBox: "0 0 100 16", role: "img", "aria-label": it.label + ": median " + it.median + ", range " + it.min + " to " + it.max, preserveAspectRatio: "none" },
          h("line", { x1: scale.position(it.min), x2: scale.position(it.max), y1: 8, y2: 8, stroke: "var(--kg-ink-muted)", strokeWidth: .4 }),
          [it.min, it.max].map(function (v, j) { return h("line", { key: j, x1: scale.position(v), x2: scale.position(v), y1: 5, y2: 11, stroke: "var(--kg-ink-muted)", strokeWidth: .4 }); }),
          h("rect", { x: scale.position(it.q1), y: 3, width: Math.max(.2, scale.position(it.q3) - scale.position(it.q1)), height: 10, fill: paint, fillOpacity: .3, stroke: paint, strokeWidth: .4 }),
          h("line", { x1: scale.position(it.median), x2: scale.position(it.median), y1: 3, y2: 13, stroke: "var(--kg-ink)", strokeWidth: .6 })),
        h("span", null, "Median " + plotLabel(it.median)));
      }),
      h("div", { className: "kg-histogram__extent" }, h("span", null, plotLabel(scale.lo)), h("span", null, plotLabel(scale.hi))),
      h("p", { className: "kg-chart-frame__unit" }, "Box: supplied first to third quartile. Line: median. Whiskers: supplied minimum and maximum."),
      dataTable(p.label, ["Group", "Minimum", "Q1", "Median", "Q3", "Maximum"], items.map(function (it) { return [it.label, it.min, it.q1, it.median, it.q3, it.max]; })));
  }
  function CoreWaterfall(p) {
    var running = 0, invalid = false;
    var items = (Array.isArray(p.items) ? p.items : []).filter(function (it) { return it && plotNumber(it.value); }).slice(0, 50).map(function (it) {
      var start = it.total ? 0 : running, end = it.total ? it.value : running + it.value;
      if (!isFinite(end)) invalid = true;
      running = end; return { label: it.label, value: it.value, total: !!it.total, start: start, end: end };
    });
    if (invalid) return h("p", { role: "alert" }, "The cumulative values exceed the supported numeric range. Rescale the units.");
    if (!items.length) return emptyChart(p);
    var values = [0]; items.forEach(function (it) { values.push(it.start, it.end); });
    var scale = plotScale(values, undefined, undefined, 100, 0, true);
    return h("figure", { className: "kg-waterfall", "aria-label": p.label }, h("figcaption", null, p.label),
      h("div", { className: "kg-waterfall__columns" }, items.map(function (it, i) {
        var top = Math.min(scale.position(it.start), scale.position(it.end)), height = Math.abs(scale.position(it.end) - scale.position(it.start));
        return h("div", { key: i, className: "kg-waterfall__column" },
          h("div", { className: "kg-waterfall__plot", "aria-label": it.label + ": " + it.value + ", running total " + it.end },
            h("span", { className: "kg-waterfall__zero", style: { top: scale.position(0) + "%" } }),
            h("span", { className: "kg-waterfall__bar", style: { top: top + "%", height: Math.max(.5, height) + "%", background: it.total ? "var(--kg-data-2)" : it.value >= 0 ? "var(--kg-data-0)" : "var(--kg-data-1)" } })),
          h("strong", null, plotLabel(it.value, p.format)), h("span", null, it.label));
      })),
      h("p", { className: "kg-chart-frame__unit" }, "Blue adds; cyan subtracts; violet is an explicit total. Final value: " + plotLabel(running, p.format)),
      dataTable(p.label, ["Step", "Value", "Running total", "Explicit total"], items.map(function (it) { return [it.label, it.value, it.end, it.total ? "Yes" : "No"]; })));
  }
  function CoreSmallMultiples(p) {
    var panels = (Array.isArray(p.panels) ? p.panels : []).filter(function (panel) { return panel && Array.isArray(panel.items); }).slice(0, 12);
    var xs = [], ys = [];
    panels.forEach(function (panel) { panel.items.slice(0, 1000).forEach(function (it) { if (it && plotNumber(it.x) && plotNumber(it.y)) { xs.push(it.x); ys.push(it.y); if (plotNumber(it.lower)) ys.push(it.lower); if (plotNumber(it.upper)) ys.push(it.upper); } }); });
    if (!xs.length) return emptyChart(p);
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
    return h("div", { className: "kg-small-multiples" }, panels.map(function (panel, i) {
      var props = Object.assign({}, p, { label: String(panel.label || "Panel " + (i + 1)), items: panel.items.slice(0, 1000), kind: p.kind === "scatter" ? "scatter" : "line", xMin: xmin, xMax: xmax, yMin: ymin, yMax: ymax, rangeControls: false, selected: p.selected && p.selected.panel === String(i) ? p.selected.id : "", onSelect: function (e) { fire(p.onSelect, Object.assign({}, e, { panel: String(i) })); } });
      return h("section", { key: i, className: "kg-small-multiples__panel" }, h("h4", null, props.label), h(CoreCartesianPlot, props));
    }));
  }
  var STATISTICAL = {
    "histogram-chart": { summary: "Frequency distribution with equal-width bins, selectable ranges and exact counts.", props: { label: S("string", { required: true }), values: S("array", { required: true, items: S("number") }), bins: S("number"), selected: S("string"), empty: S("string") }, local: { selected: { type: "string", default: "" } }, outputs: ["selected"], events: { select: { payload: { id: "string", min: "number", max: "number", count: "number" } } } },
    "box-plot": { summary: "Compare supplied five-number summaries on a shared horizontal scale.", props: { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { label: S("string"), min: S("number"), q1: S("number"), median: S("number"), q3: S("number"), max: S("number") }, requiredKeys: ["label", "min", "q1", "median", "q3", "max"] }) }), min: S("number"), max: S("number"), empty: S("string") } },
    "waterfall-chart": { summary: "Explain positive/negative contributions and explicit totals in sequence.", props: { label: S("string", { required: true }), items: S("array", { required: true, items: S("object", { properties: { label: S("string"), value: S("number"), total: S("boolean") }, requiredKeys: ["label", "value"] }) }), format: S("string", { enum: ["number", "currency", "percent"] }), empty: S("string") } },
    "small-multiples": { summary: "Compare up to twelve line or scatter panels using the same X/Y domains.", props: { label: S("string", { required: true }), panels: S("array", { required: true, items: S("object", { properties: { label: S("string"), items: contracts[core["line-chart"]].props.items }, requiredKeys: ["label", "items"] }) }), kind: S("string", { enum: ["line", "scatter"], default: "line" }), interactive: S("boolean"), selected: S("object"), xLabel: S("string"), yLabel: S("string"), empty: S("string") }, local: { selected: { type: "object", default: {} } }, outputs: ["selected"], events: { select: { payload: { panel: "string", id: "string", label: "string", x: "number", y: "number", index: "number" } } } }
  };
  var statisticalImpls = { "histogram-chart": CoreHistogram, "box-plot": CoreBoxPlot, "waterfall-chart": CoreWaterfall, "small-multiples": CoreSmallMultiples };
  Object.keys(STATISTICAL).forEach(function (name) {
    var I = STATISTICAL[name]; I.role = name; I.props = Object.assign({}, I.props, CHART_CONTEXT); I.slots = {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    if (name === "histogram-chart") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { $event: "id" } }] };
    if (name === "small-multiples") DEFAULTS[name] = { select: [{ do: "setLocal", key: "selected", value: { panel: { $event: "panel" }, id: { $event: "id" } } }] };
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", framedChart(statisticalImpls[name]), { agent: { use: I.summary + " Supply a takeaway, unit and source; label sample data illustrative. Histogram: values and bins (2–30); select emits bin id/min/max/count. Box: ordered min/q1/median/q3/max, never inferred confidence. Waterfall: items {label,value,total?}; total sets the running value. Small multiples: panels [{label,items:[{x,y,id?,label?}]}], shared domains and optional point selection." } });
  });
  Object.assign(freeFlowExports, { CoreHistogram: CoreHistogram, CoreBoxPlot: CoreBoxPlot, CoreWaterfall: CoreWaterfall, CoreSmallMultiples: CoreSmallMultiples });

/* Local CSV intake has an explicit preview/commit boundary. Parsing treats
 * cells as data (including formula-looking strings), bounds work and rejects
 * prototype-shaped headers before rows can enter expression state. */
  function parseCsvPreview(input, overrides) {
    var text = typeof input === "string" ? input.replace(/^\uFEFF/, "") : "", errors = [];
    if (text.length > 1000000) return { columns: [], rows: [], types: {}, errors: ["CSV exceeds 1,000,000 characters."] };
    if (!text.trim()) return { columns: [], rows: [], types: {}, errors: [] };
    var matrix = [], row = [], cell = "", quoted = false, closed = false;
    function pushCell() { row.push(cell); cell = ""; closed = false; }
    function pushRow() { pushCell(); if (row.some(function (value) { return value !== ""; })) matrix.push(row); row = []; }
    for (var i = 0; i < text.length; i++) {
      var char = text[i];
      if (quoted) {
        if (char === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } }
        else cell += char;
      } else if (char === ',' || char === '\n' || char === '\r') {
        if (char === ',') pushCell();
        else { if (char === '\r' && text[i + 1] === '\n') i++; pushRow(); }
      } else if (char === '"' && !cell && !closed) quoted = true;
      else if (closed || char === '"') { errors.push("Unexpected text or quote after a CSV field at character " + (i + 1) + "."); break; }
      else cell += char;
      if (row.length > 50 || matrix.length > 5001) { errors.push("CSV supports at most 50 columns and 5,000 data rows."); break; }
    }
    if (quoted) errors.push("A quoted field was not closed.");
    if (cell || row.length || closed) pushRow();
    var columns = (matrix.shift() || []).map(function (name) { return name.trim(); }), seen = Object.create(null);
    columns.forEach(function (name) { if (!name || seen[name] || ["__proto__", "prototype", "constructor"].indexOf(name) >= 0) errors.push("Headers must be nonempty, unique and safe: " + name); seen[name] = true; });
    if (columns.length > 50 || matrix.length > 5000) errors.push("CSV supports at most 50 columns and 5,000 data rows.");
    matrix.forEach(function (r, index) { if (r.length !== columns.length) errors.push("Row " + (index + 2) + " has " + r.length + " fields; expected " + columns.length + "."); });
    if (errors.length) return { columns: columns.slice(0, 50), rows: [], types: {}, errors: errors.slice(0, 8) };
    var types = Object.create(null);
    function numeric(value) { return /^[-+]?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(value) && isFinite(Number(value)); }
    columns.forEach(function (name, index) {
      var nonempty = matrix.map(function (r) { return r[index].trim(); }).filter(Boolean);
      var inferred = nonempty.length && nonempty.every(numeric) ? "number" : nonempty.length && nonempty.every(function (v) { return /^(true|false)$/i.test(v); }) ? "boolean" : "string";
      types[name] = overrides && Object.prototype.hasOwnProperty.call(overrides, name) ? choice(overrides[name], ["string", "number", "boolean"], inferred) : inferred;
    });
    var rows = matrix.map(function (cells, index) {
      var result = Object.create(null);
      columns.forEach(function (name, j) {
        var value = cells[j], trimmed = value.trim(), type = types[name];
        if (type === "number") {
          if (trimmed && !numeric(trimmed)) errors.push("Row " + (index + 2) + ", " + name + ": expected a finite number.");
          result[name] = trimmed && numeric(trimmed) ? Number(trimmed) : null;
        } else if (type === "boolean") {
          if (trimmed && !/^(true|false)$/i.test(trimmed)) errors.push("Row " + (index + 2) + ", " + name + ": expected true or false.");
          result[name] = trimmed ? trimmed.toLowerCase() === "true" : null;
        } else result[name] = value;
      });
      return result;
    });
    return { columns: columns, rows: errors.length ? [] : rows, types: types, errors: errors.slice(0, 8) };
  }
  function CoreCsvImport(p) {
    var React = R(), uid = React.useId(), draft = React.useState(p.text || ""), overrides = React.useState({}), notice = React.useState(""), revision = React.useRef(0);
    React.useEffect(function () { revision.current++; draft[1](p.text || ""); overrides[1]({}); notice[1](""); }, [p.text]);
    var parsed = React.useMemo(function () { return parseCsvPreview(draft[0], overrides[0]); }, [draft[0], overrides[0]]);
    function change(text) { revision.current++; draft[1](text); overrides[1]({}); notice[1](""); }
    function pick(e) {
      var file = e.target.files && e.target.files[0], token = ++revision.current;
      if (!file) return;
      if (file.size > 1000000) { notice[1]("File exceeds 1 MB; choose a smaller CSV."); return; }
      file.text().then(function (text) { if (token === revision.current) change(text); }, function () { if (token === revision.current) notice[1]("Could not read the selected file."); });
    }
    return h("section", { className: "kg-csv-import", "aria-label": p.label },
      h("h3", null, p.label), h("p", { className: "kg-chart-frame__unit" }, "Preview and choose column types before importing. Preview is local. Import applies this Kage's configured data actions."),
      h("label", { htmlFor: uid + "-file" }, "Choose CSV"), h("input", { id: uid + "-file", type: "file", accept: ".csv,text/csv", onChange: pick }),
      h("label", { htmlFor: uid + "-text" }, "Or paste CSV"), h("textarea", { id: uid + "-text", rows: 5, value: draft[0], maxLength: 1000000, onChange: function (e) { change(e.target.value); } }),
      parsed.columns.length ? h("div", { className: "kg-csv-import__types" }, parsed.columns.map(function (name) { return h("label", { key: name }, name, h("select", { value: parsed.types[name] || "string", onChange: function (e) { var next = Object.assign(Object.create(null), overrides[0]); next[name] = e.target.value; overrides[1](next); notice[1](""); } }, ["string", "number", "boolean"].map(function (type) { return h("option", { key: type, value: type }, type); }))); })) : null,
      parsed.errors.length ? h("ul", { role: "alert" }, parsed.errors.map(function (error, i) { return h("li", { key: i }, error); })) : null,
      parsed.rows.length ? h("div", { className: "kg-csv-import__preview" }, h("p", null, parsed.rows.length + " rows · preview of the first five"), dataTable("Import preview", parsed.columns, parsed.rows.slice(0, 5).map(function (row) { return parsed.columns.map(function (key) { return row[key] == null ? "–" : String(row[key]); }); }), { open: true, summary: "Preview rows" })) : null,
      h("button", { type: "button", disabled: !parsed.rows.length || !!parsed.errors.length, onClick: function () { fire(p.onImport, { rows: parsed.rows, columns: parsed.columns, types: parsed.types }); notice[1]("Imported " + parsed.rows.length + " rows into this session. Saving or sharing depends on the Kage's configured actions."); } }, "Import data"),
      notice[0] ? h("p", { role: "status" }, notice[0]) : null);
  }
  HANDLER.import = "onImport";
  interfaces["kages/csv-import@1"] = { role: "csv-import", summary: "Preview local CSV, choose safe column types, then explicitly import rows into artifact state.", props: { label: S("string", { required: true }), text: S("string"), rows: S("array"), columns: S("array", { items: S("string") }), types: S("object") }, slots: {}, local: { rows: { type: "array", default: [] }, columns: { type: "array", default: [] }, types: { type: "object", default: {} } }, outputs: ["rows", "columns", "types"], events: { import: { payload: { rows: "array", columns: "array", types: "object" } } } };
  DEFAULTS["csv-import"] = { import: [{ do: "setLocal", key: "rows", value: { $event: "rows" } }, { do: "setLocal", key: "columns", value: { $event: "columns" } }, { do: "setLocal", key: "types", value: { $event: "types" } }] };
  core["csv-import"] = contract("core", "csv-import", "1.0.0", "kages/csv-import@1", CoreCsvImport, { agent: { use: "Local CSV intake with quoted fields, type preview and explicit Import data. Bounds: 1 MB, 50 columns, 5,000 rows. Leading-zero identifiers remain strings. Public rows/columns/types update only after import; wire import to state for charts and tables. Does not upload, persist or share data by itself; make configured storage scope visible before saving." } });
  Object.assign(freeFlowExports, { CoreCsvImport: CoreCsvImport });
  freeFlowExports.parseCsvPreview = parseCsvPreview;

  // Status comes from the runtime's actual fetch outcome. This block performs
  // no network request itself; the refresh event goes through declared actions.
  function CoreSourceStatus(p) {
    var status = p.loading ? "loading" : choice(p.status, ["idle", "ready", "sample", "imported", "stale", "error"], "idle");
    var labels = { idle: "Not refreshed", ready: "Live data", sample: "Sample data", imported: "Imported data", stale: "Previous snapshot", error: "Refresh failed", loading: "Refreshing" };
    var scope = choice(p.scope, ["session", "personal", "shared"], "session");
    return h("section", { className: "kg-source-status", "aria-label": p.label, "aria-busy": status === "loading" },
      h("header", null, h("h3", null, p.label), h("span", { className: "kg-source-status__badge", "data-status": status }, labels[status])),
      h("p", { role: status === "error" ? "alert" : "status" }, p.loading ? "Waiting for the configured data source." : p.message || (status === "sample" ? "Illustrative data; this is not a successful live refresh." : status === "stale" ? "Showing the last available snapshot." : status === "error" ? "The source could not be loaded." : status === "imported" ? "Data was imported into this session." : status === "idle" ? "Refresh has not run in this session." : "The source completed successfully.")),
      p.source ? h("p", null, "Source: " + p.source) : null,
      p.updatedAt ? h("p", null, "Last successful update: " + p.updatedAt) : null,
      h("p", { className: "kg-chart-frame__unit" }, scope === "session" ? "State belongs to this session. Saving requires an explicit export or a configured host." : scope === "personal" ? "Personal storage requested. Saving depends on the host's storage configuration." : "Shared storage requested. When enabled, saved values are visible to other readers with access."),
      p.refreshable ? h("button", { type: "button", disabled: !!p.loading, onClick: function () { fire(p.onRefresh, {}); } }, p.loading ? "Refreshing…" : "Refresh data") : null);
  }
  HANDLER.refresh = "onRefresh";
  interfaces["kages/source-status@1"] = { role: "source-status", summary: "Show actual data provenance, refresh outcomes and requested persistence scope.", props: {
    label: S("string", { required: true }), source: S("string"), status: S("string", { enum: ["idle", "ready", "sample", "imported", "stale", "error"], default: "idle" }), loading: S("boolean"), message: S("string"), updatedAt: S("string"), refreshable: S("boolean"), scope: S("string", { enum: ["session", "personal", "shared"], default: "session" })
  }, slots: {}, events: { refresh: { payload: {} } }, outputs: [] };
  core["source-status"] = contract("core", "source-status", "1.0.0", "kages/source-status@1", CoreSourceStatus, { agent: { use: "Bind status/message/updatedAt to the object written by a fetch action's statusInto. Bind loading to pendingInto. Wire refresh to fetch; refreshable is false unless configured. statusInto distinguishes ready, sample, stale and error. retainOnError:true keeps an existing snapshot when refresh fails. Only a real successful load advances updatedAt. scope describes requested storage, not proof that a host saved anything; the default published viewer is session-only." } });
  Object.assign(freeFlowExports, { CoreSourceStatus: CoreSourceStatus });

/* Refined contracts add composition without changing old pinned renderers.
 * Lead content precedes supporting controls in the DOM and on phones; desktop
 * supporting panes retain one instance of each block and its state. */
  function CoreCanvasV2(p) {
    var React = R(), controls = React.useState(false), personality = choice(p.personality, ["analytical", "editorial", "exploratory", "teaching", "showcase"], "analytical");
    var supported = (p.actions && p.actions.length) || (p.support && p.support.length);
    return h("div", { className: "kg-canvas kg-canvas--refined kg-canvas--" + personality + " kg-canvas--" + choice(p.density, ["comfortable", "compact"], "comfortable"), "data-appearance": choice(p.appearance, ["inherit", "light", "dark"], "inherit") },
      h("div", { className: "kg-canvas__inner" },
        p.title || p.eyebrow || p.description ? h("header", { className: "kg-canvas__header" }, p.eyebrow ? h("p", { className: "kg-canvas__eyebrow" }, p.eyebrow) : null, p.title ? h("h1", null, p.title) : null, p.description ? h("p", { className: "kg-canvas__description" }, p.description) : null) : null,
        supported ? h("button", { type: "button", className: "kg-canvas__controls-toggle", "aria-expanded": controls[0], onClick: function () { controls[1](!controls[0]); } }, controls[0] ? "Hide controls" : "Controls and details") : null,
        h("div", { className: "kg-canvas__workspace" + (supported ? " kg-canvas__workspace--supported" : "") },
          h("div", { className: "kg-canvas__lead" }, p.lead),
          supported ? h("aside", { className: "kg-canvas__support" + (controls[0] ? " is-open" : ""), "aria-label": "Controls and supporting detail" }, p.actions, p.support) : null),
        h("main", { className: "kg-canvas__content" }, p.children),
        p.footer && p.footer.length ? h("footer", { className: "kg-canvas__footer" }, p.footer) : null));
  }
  var canvasBase = contracts[core.canvas], canvasInterface = canvasBase.implements[0];
  interfaces[canvasInterface] = Object.assign({}, interfaces[canvasInterface], { slots: Object.assign({}, interfaces[canvasInterface].slots, { lead: {}, support: {} }) });
  core.canvas = contract("core", "canvas", "1.1.0", canvasInterface, CoreCanvasV2, { agent: { use: canvasBase.agent.use + " Put the primary chart or figure in lead. actions and support form a supporting pane on wide screens and a toggled controls region on phones, after the primary visual. children is supporting content. Editorial/showcase keep an open reading composition; analytical/exploratory/teaching use a two-pane work area. Avoid repeating a block in two slots." } });
  Object.keys(core).filter(function (name) { return /chart|box-plot|small-multiples|treemap|sankey|heatmap|gauge|sparkline/.test(name); }).forEach(function (name) {
    var previous = contracts[core[name]], impl = impls[previous.ref], iface = previous.implements[0];
    var props = { treatment: S("string", { enum: ["plain", "inset", "bordered"], default: "plain" }) };
    interfaces[iface] = Object.assign({}, interfaces[iface], { props: Object.assign({}, interfaces[iface].props, props) });
    if (name === "line-chart" || name === "area-chart" || name === "scatter-chart") {
      props.xTicks = S("string", { enum: ["auto", "integer"], default: "auto" });
      props.height = S("number", { min: 180, max: 480, default: 260 });
      interfaces[iface].props = Object.assign({}, interfaces[iface].props, props);
    }
    var version = previous.version.split(".");
    core[name] = contract("core", name, version[0] + "." + (Number(version[1]) + 1) + ".0", iface, function (p) { return h(impl, Object.assign({}, p, { __sharp: true })); }, { props: Object.assign({}, previous.props, props), tokens: previous.tokens, agent: { use: previous.agent.use + " treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand." } });
  });
  function CoreGuideV2(p) { return h("div", { className: "kg-guide-refined" }, h(CoreGuide, p)); }
  var guideBase = contracts[core.guide];
  core.guide = contract("core", "guide", "1.1.0", guideBase.implements[0], CoreGuideV2, { props: guideBase.props, tokens: guideBase.tokens, agent: guideBase.agent });
  Object.assign(freeFlowExports, { CoreCanvasV2: CoreCanvasV2, CoreGuideV2: CoreGuideV2 });

  function CorePreciseDiagram(p) {
    var React = R(), element = React.useRef(null), size = React.useState(640);
    React.useEffect(function () { if (!element.current || !W.ResizeObserver) return; var observer = new W.ResizeObserver(function (entries) { size[1](entries[0].contentRect.width); }); observer.observe(element.current); return function () { observer.disconnect(); }; }, []);
    var seen = Object.create(null);
    var nodes = (Array.isArray(p.nodes) ? p.nodes : []).filter(function (n) { if (!n || typeof n.id !== "string" || seen[n.id]) return false; seen[n.id] = true; return true; }).slice(0, 200);
    if (nodes.some(function (n) { return typeof n.x === "number" || typeof n.y === "number"; })) return h(CoreDiagramV2, Object.assign({}, p, { __sharp: false }));
    var vertical = size[0] < 500 || p.layout === "vertical" || p.__layout === "tree", positions = Object.create(null), boxes = [], groups = [];
    var columns = vertical ? 1 : 2, height = 100, width = vertical ? 280 : 560;
    // 1.6 (__flow): cards grow to carry an optional mono `detail` line, and the drawing is sized to its content.
    var flow = !!p.__flow, H = flow && nodes.some(function (n) { return n && n.detail; }) ? 80 : 64;
    // Cards widen (to a cap) so a mono detail line reads whole; ~6.4 units per mono character at 10.5px.
    var W = flow ? Math.max(176, Math.min(248, Math.max.apply(null, nodes.map(function (n) { return n && n.detail ? String(n.detail).length * 6.4 + 30 : 0; })))) : 176;
    if (flow) { width = 0; height = 0; }
    // Rank-based flow when it fits: a DAG whose layers fit the measured container
    // reads left-to-right in one pass, like a hand-drawn pipeline. The serpentine
    // two-column grid is the fallback for cycles and graphs wider than the box,
    // not the default — wrapping a four-step chain into 2×2 is what made these
    // diagrams read as a maze of rails instead of a flow.
    var edgeList = (Array.isArray(p.edges) ? p.edges : []).filter(function (e) { return e && e.from !== e.to; });
    var flowRanks = null, flowLanes = Object.create(null);
    if (!vertical && (!p.__layout || p.__layout === "auto" || p.__layout === "horizontal")) {
      var ranks = diagramLayers(nodes, edgeList.filter(function (e) { var ok = Object.create(null); nodes.forEach(function (n) { ok[n.id] = true; }); return ok[e.from] && ok[e.to]; }));
      if (ranks) {
        var layerCount = 0, laneCounts = Object.create(null);
        nodes.forEach(function (n) { layerCount = Math.max(layerCount, ranks[n.id] + 1); laneCounts[ranks[n.id]] = (laneCounts[ranks[n.id]] || 0) + 1; });
        // 260 is the node pitch; the measured width decides how many layers fit.
        var fits = layerCount <= Math.max(2, Math.floor((size[0] - 16) / (flow ? W + 84 : 260)));
        if (fits && layerCount > 1) { flowRanks = ranks; }
      }
    }
    // 1.6 (__flow): a DAG that does not fit across the container reads top to bottom by rank, one lane per
    // branch. The serpentine grid stays only for cycles: its exterior rails turned a six-step pipeline on a
    // reading-width page into a maze of wrap-around links.
    var downRanks = null;
    if (flow && !flowRanks && p.__layout !== "sequence" && p.__layout !== "swimlane") {
      var known = Object.create(null); nodes.forEach(function (n) { known[n.id] = true; });
      downRanks = diagramLayers(nodes, edgeList.filter(function (e) { return known[e.from] && known[e.to]; }));
    }
    var px = downRanks ? W + 32 : W + 84, py = H + 44;
    nodes.forEach(function (n, i) {
      var row = Math.floor(i / columns), col = i % columns;
      if (flowRanks) { col = flowRanks[n.id]; row = flowLanes[col] || 0; flowLanes[col] = row + 1; }
      if (downRanks) { row = downRanks[n.id]; col = flowLanes[row] || 0; flowLanes[row] = col + 1; }
      if (p.__layout === "sequence") { col = i; row = 0; }
      if (p.__layout === "swimlane" && !vertical) { if (groups.indexOf(n.group) < 0) groups.push(n.group); row = groups.indexOf(n.group); col = nodes.slice(0, i).filter(function (other) { return other.group === n.group; }).length; }
      var at = flow ? { x: 16 + col * px, y: 16 + row * py, w: W, h: H } : { x: 16 + col * 260, y: 16 + row * 132, w: 176, h: 64 };
      positions[n.id] = at; boxes.push(at);
      if (flow) { height = Math.max(height, at.y + H + 36); width = Math.max(width, at.x + W + (downRanks ? 40 : 64)); }
      else { height = Math.max(height, at.y + 108); width = Math.max(width, at.x + 240); }
    });
    // Flow routes: neighbours connect straight; a branch to the next rank bends once inside the gutter; anything
    // longer takes an exterior rail so no segment crosses a card. Ends stop short of the card for the arrowhead.
    function flowRoute(a, b, i) {
      var half = H / 2;
      if (!downRanks && a.y === b.y && b.x === a.x + px) return [[a.x + W, a.y + half], [b.x - 8, b.y + half]];
      if (downRanks && a.x === b.x && b.y === a.y + py) return [[a.x + W / 2, a.y + H], [b.x + W / 2, b.y - 8]];
      if (!downRanks && b.x === a.x + px) { var mx = a.x + W + (px - W) / 2; return [[a.x + W, a.y + half], [mx, a.y + half], [mx, b.y + half], [b.x - 8, b.y + half]]; }
      if (downRanks && b.y === a.y + py) { var my = a.y + H + (py - H) / 2; return [[a.x + W / 2, a.y + H], [a.x + W / 2, my], [b.x + W / 2, my], [b.x + W / 2, b.y - 8]]; }
      var rail = width - 20 + (i % 4) * 6, exit = a.y + half, enter = b.y + half;
      return [[a.x + W, exit], [rail, exit], [rail, enter], [b.x + W + 8, enter]];
    }
    var occupied = [], edges = (Array.isArray(p.edges) ? p.edges : []).filter(function (e) { return e && positions[e.from] && positions[e.to] && e.from !== e.to; }).slice(0, 400);
    var paths = edges.map(function (edge, i) {
      var a = positions[edge.from], b = positions[edge.to], offset = (i % 3 - 1) * 10, points;
      if (flow) points = flowRoute(a, b, i);
      else if (a.y === b.y && b.x > a.x) points = [[a.x + 176, a.y + 32 + offset], [b.x - 8, b.y + 32 + offset]];
      else if (a.x === b.x && b.y === a.y + 132) points = [[a.x + 88 + offset, a.y + 64], [b.x + 88 + offset, b.y - 8]];
      else {
        // Long and feedback links use separate exterior rails. Exit/entry legs
        // stay inside row gutters so no route passes through a node body.
        var rail = width - 36 + (i % 4) * 10, exit = a.y + 82 + (i % 3) * 8, enter = Math.max(4, b.y - 18 - (i % 2) * 8);
        points = [[a.x + 88 + offset, a.y + 64], [a.x + 88 + offset, exit], [rail, exit], [rail, enter], [b.x + 88 + offset, enter], [b.x + 88 + offset, b.y - 6]];
      }
      var last = points[points.length - 1], before = points[points.length - 2], dx = Math.sign(last[0] - before[0]), dy = Math.sign(last[1] - before[1]);
      var label = null, lines = diagramLines(edge.label || "", 20, 2);
      if (edge.label) {
        var segments = points.slice(1).map(function (pt, j) { return { a: points[j], b: pt, length: Math.abs(pt[0] - points[j][0]) + Math.abs(pt[1] - points[j][1]) }; }).sort(function (a, b) { return b.length - a.length; });
        segments.some(function (segment) {
          var x = (segment.a[0] + segment.b[0]) / 2, y = (segment.a[1] + segment.b[1]) / 2, w = Math.max.apply(null, lines.map(function (line) { return line.length * 6; })) + 12, hh = lines.length * 14 + 4, box = { x: x - w / 2, y: y - hh / 2, w: w, h: hh };
          function overlap(other) { return box.x < other.x + other.w + 3 && box.x + box.w > other.x - 3 && box.y < other.y + other.h + 3 && box.y + box.h > other.y - 3; }
          if (box.x < 0 || box.y < 0 || box.x + w > width || boxes.some(overlap) || occupied.some(overlap)) return false;
          occupied.push(box); label = h("g", null, h("rect", { x: box.x, y: box.y, width: w, height: hh, rx: 3, fill: "var(--kg-paper)" }), lines.map(function (line, n) { return h("text", { key: n, x: x, y: box.y + 12 + n * 14, textAnchor: "middle", fontSize: 11, fill: "var(--kg-ink-muted)" }, line); })); return true;
        });
      }
      return h("g", { key: i, opacity: Array.isArray(p.__connected) && (p.__connected.indexOf(edge.from) < 0 || p.__connected.indexOf(edge.to) < 0) ? .16 : 1 }, h("title", null, edge.from + " → " + edge.to + ": " + (edge.label || "Connected")), h("path", { d: points.map(function (pt, j) { return (j ? "L" : "M") + pt.join(" "); }).join(" "), fill: "none", stroke: "var(--kg-ink-muted)", strokeWidth: 1.25, strokeLinejoin: "round" }), h("polygon", { points: last.join(",") + " " + [last[0] - dx * 7 - dy * 3, last[1] - dy * 7 + dx * 3].join(",") + " " + [last[0] - dx * 7 + dy * 3, last[1] - dy * 7 - dx * 3].join(","), fill: "var(--kg-ink-muted)" }), label);
    });
    return h("figure", { ref: element, className: "kg-precise-diagram", "aria-label": p.label }, h("svg", { viewBox: "0 0 " + width + " " + height, style: flow ? { width: "100%", maxWidth: width, minWidth: Math.min(width, 280), margin: "0 auto" } : { width: "100%", minWidth: Math.min(width, 280) }, role: "group", "aria-label": p.label }, paths, nodes.map(function (n) {
      var at = positions[n.id], selected = p.selected === n.id;
      function select() { fire(p.onSelect, { id: n.id }); }
      return h("g", { key: n.id, transform: "translate(" + at.x + " " + at.y + ")", className: "kg-diagram__node kg-palette-" + regionPalette(n.palette), role: p.interactive ? "button" : undefined, tabIndex: p.interactive ? 0 : undefined, "aria-label": String(n.label || n.id), "aria-pressed": p.interactive ? selected : undefined, opacity: p.__connected && p.__connected.indexOf(n.id) < 0 ? .3 : 1, onClick: p.interactive ? select : undefined, onKeyDown: function (event) { if (p.interactive && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); select(); } } }, h("rect", { width: flow ? W : 176, height: flow ? H : 64, rx: 6, fill: "var(--kg-surface)", stroke: selected ? "var(--kg-accent)" : "var(--kg-line-control)", strokeWidth: selected ? 2 : 1 }),
        // In 1.6 the stripe marks a node whose palette carries meaning; on every node it was decoration.
        !flow || (n.palette && n.palette !== "inherit") ? h("rect", { x: 0, y: 12, width: 3, height: (flow ? H : 64) - 24, rx: 1.5, fill: "var(--kg-accent)" }) : null, h("text", { x: 14, y: 19, fontSize: 10, fill: "var(--kg-accent)" }, shortLabel(String(n.group || ""), 24)), diagramLines(n.label || n.id, 22, 2).map(function (line, i) { return h("text", { key: i, x: 14, y: 37 + i * 14, fontSize: 12, fontWeight: 600, fill: "var(--kg-ink)" }, line); }),
        flow && n.detail ? h("text", { x: 14, y: 37 + diagramLines(n.label || n.id, 22, 2).length * 14 + 6, fontSize: 10.5, fontFamily: "var(--kg-font-mono)", fill: "var(--kg-ink-muted)" }, h("title", null, String(n.detail)), shortLabel(String(n.detail), Math.floor((W - 28) / 6.4))) : null);
    })), p.caption ? h("figcaption", null, p.caption) : null);
  }
  var preciseBase = contracts[core.diagram];
  function CoreGraphExplorerV3(p) { return h(CoreGraphExplorer, Object.assign({}, p, { __route: true, __sharp: true })); }
  core.diagram = contract("core", "diagram", "1.5.0", preciseBase.implements[0], CoreGraphExplorerV3, { props: preciseBase.props, tokens: preciseBase.tokens, agent: { use: preciseBase.agent.use + " Compact nodes, separated ports and exterior feedback lanes keep the primary flow legible. Adaptive two-column/vertical layout preserves label size. Selection should reveal a concise supporting explanation." } });
  // 1.6.0: flows read across when they fit and down by rank when they do not (never a serpentine for a DAG),
  // cards carry an optional mono `detail` line, the stripe marks meaningful palettes only, and the drawing is
  // never stretched past its natural size. Documents pinned to 1.5.0 keep that renderer.
  function CoreGraphExplorerV4(p) { return h(CoreGraphExplorer, Object.assign({}, p, { __route: true, __sharp: true, __flow: true })); }
  var flowBase = contracts[core.diagram];
  core.diagram = contract("core", "diagram", "1.6.0", flowBase.implements[0], CoreGraphExplorerV4, { props: flowBase.props, tokens: flowBase.tokens, agent: { use: flowBase.agent.use.replace(" Adaptive two-column/vertical layout preserves label size.", "") + " nodes may add detail: one short mono line (a command, protocol or file) under the label. Flows read left to right when every rank fits the container and top to bottom by rank otherwise; give a node a palette only when its colour means something, since that also draws its accent stripe." } });
  Object.assign(freeFlowExports, { CorePreciseDiagram: CorePreciseDiagram, CoreGraphExplorerV3: CoreGraphExplorerV3, CoreGraphExplorerV4: CoreGraphExplorerV4 });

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


  var HTML_REACT_NAMES = { colspan: "colSpan", rowspan: "rowSpan", datetime: "dateTime" };
  function htmlCamel(property) { return property.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }

  function CoreHtml(p) {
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
      if (tag === "a") {
        props.rel = "noopener noreferrer nofollow ugc";
        props.referrerPolicy = "no-referrer";
        if (/^[a-z][a-z0-9+.-]*:/i.test(props.href || "")) props.target = "_blank";
      }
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
  Object.assign(freeFlowExports, { CoreHtml: CoreHtml, sanitizeHtml: sanitizeHtml });

/* Claude-parity additions. A diff is structured data — file paths, hunks,
 * line kinds and margin annotations — rendered as text in React nodes. No
 * patch parser runs on untrusted source here and nothing is ever HTML.
 * See oracle/parity-artifacts.feature. */
  var DIFF_KINDS = ["context", "add", "del", "meta"];
  var DIFF_STATUS = ["modified", "added", "deleted", "renamed"];
  var DIFF_SEVERITIES = ["info", "warning", "danger"];
  function CoreDiff(p) {
    var files = (Array.isArray(p.files) ? p.files : []).filter(function (f) { return f && typeof f.path === "string" && f.path; }).slice(0, 50);
    var lineBudget = 5000, noteBudget = 500;
    var total = 0;
    files.forEach(function (f) { (Array.isArray(f.hunks) ? f.hunks : []).forEach(function (h) { total += Array.isArray(h && h.lines) ? h.lines.length : 0; }); });
    var body = files.map(function (f, fi) {
      var status = DIFF_STATUS.indexOf(f.status) >= 0 ? f.status : "modified";
      var hunks = (Array.isArray(f.hunks) ? f.hunks : []).slice(0, 200);
      return h("section", { key: fi, className: "kg-diff__file" },
        h("header", { className: "kg-diff__filehead" },
          h("span", { className: "kg-diff__status kg-diff__status--" + status }, status),
          h("code", { className: "kg-diff__path" }, f.oldPath && f.oldPath !== f.path ? f.oldPath + " → " + f.path : f.path)),
        hunks.map(function (hun, hi) {
          var lines = (Array.isArray(hun && hun.lines) ? hun.lines : []).slice(0, lineBudget);
          lineBudget -= lines.length;
          var notes = Object.create(null);
          (Array.isArray(hun && hun.annotations) ? hun.annotations : []).forEach(function (a) {
            if (!a || noteBudget <= 0) return;
            var at = typeof a.line === "number" && isFinite(a.line) ? Math.floor(a.line) : 0;
            if (at < 1 || at > lines.length || typeof a.text !== "string") return;
            noteBudget--;
            (notes[at] = notes[at] || []).push(a);
          });
          var row = 0;
          var rows = [];
          lines.forEach(function (line, li) {
            var kind = line && DIFF_KINDS.indexOf(line.kind) >= 0 ? line.kind : "context";
            var text = String(line && line.text != null ? line.text : "");
            var mark = kind === "add" ? "+" : kind === "del" ? "-" : kind === "meta" ? "…" : " ";
            rows.push(h("li", { key: "l" + row++, className: "kg-diff__line kg-diff__line--" + kind },
              h("span", { className: "kg-diff__num", "aria-hidden": "true" }, line && line.old != null ? String(line.old) : ""),
              h("span", { className: "kg-diff__num", "aria-hidden": "true" }, line && line.new != null ? String(line.new) : ""),
              h("span", { className: "kg-diff__mark", "aria-hidden": "true" }, mark),
              h("code", { className: "kg-diff__code" }, p.language ? highlightCode(text, p.language) : text)));
            (notes[li + 1] || []).forEach(function (a, ai) {
              var severity = DIFF_SEVERITIES.indexOf(a.severity) >= 0 ? a.severity : "info";
              rows.push(h("li", { key: "n" + row++, className: "kg-diff__note kg-diff__note--" + severity },
                h("span", { className: "kg-diff__note-tag" }, severity),
                h("span", null, a.text)));
            });
          });
          return h("div", { key: hi, className: "kg-diff__hunk" },
            hun && hun.header ? h("div", { className: "kg-diff__hunkhead" }, String(hun.header)) : null,
            h("ol", { className: "kg-diff__lines" }, rows));
        }));
    });
    return h("figure", { className: "kg-diff" },
      h("figcaption", null, p.caption || p.label),
      body.length ? h("div", { className: "kg-diff__files", role: "group", "aria-label": p.label }, body) : h("p", null, p.empty || "No diff to show"));
  }

  /* A prompt-ready text control: copies a bound template and keeps the exact
   * text visible and keyboard-selectable, so a refused clipboard write never
   * traps the result on the page. Text stays literal. */
  function CoreCopy(p) {
    var R_ = R(), st = R_.useState("idle"), copied = st[0], setCopied = st[1];
    var text = String(p.text == null ? "" : p.text).slice(0, 20000);
    function copy() {
      try {
        var w = typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText(text);
        if (!w || !w.then) { setCopied("failed"); return; }
        w.then(function () { setCopied("copied"); setTimeout(function () { setCopied("idle"); }, 1600); }, function () { setCopied("failed"); });
      } catch (e) { setCopied("failed"); }
    }
    return h("div", { className: "kg-copy" },
      h("div", { className: "kg-copy__bar" },
        h("button", { type: "button", className: "kg-btn kg-btn--primary", onClick: copy }, copied === "copied" ? "Copied" : String(p.label || "Copy text")),
        h("span", { className: "kg-copy__status", role: "status", "aria-live": "polite" }, copied === "copied" ? "Copied to clipboard" : copied === "failed" ? "Clipboard unavailable — select the text below to copy it." : "")),
      h("pre", { className: "kg-copy__text", tabIndex: 0, "aria-label": p.label || "Text to copy" }, text));
  }

  /* A live cubic-bezier preview. Values bind from state; any change replays the
   * motion immediately. There is no external action and no URL or markup input.
   * Readers who prefer reduced motion get the resting state, never autoplay. */
  function CoreMotionPreview(p) {
    var R_ = R(), dot = R_.useRef(null), track = R_.useRef(null), st = R_.useState(0), replay = st[0], setReplay = st[1];
    function num(v, fallback, min, max) { var n = typeof v === "number" && isFinite(v) ? v : fallback; return Math.max(min, Math.min(max, n)); }
    var x1 = num(p.x1, 0.25, 0, 1), y1 = num(p.y1, 0.1, -1, 2), x2 = num(p.x2, 0.25, 0, 1), y2 = num(p.y2, 1, -1, 2);
    var duration = Math.round(num(p.duration, 900, 100, 5000));
    var bezier = "cubic-bezier(" + x1 + ", " + y1 + ", " + x2 + ", " + y2 + ")";
    R_.useEffect(function () {
      if (typeof window === "undefined" || !track.current || !dot.current || typeof dot.current.animate !== "function") return;
      var reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) { dot.current.style.transform = "translateX(0px)"; return; }
      var travel = Math.max(0, track.current.clientWidth - dot.current.offsetWidth);
      var anim = dot.current.animate(
        [{ transform: "translateX(0px)" }, { transform: "translateX(" + travel + "px)" }],
        { duration: duration, easing: bezier, fill: "both" }
      );
      return function () { try { anim.cancel(); } catch (e) { /* ignore */ } };
    }, [x1, y1, x2, y2, duration, replay]);
    return h("figure", { className: "kg-motion" },
      h("figcaption", null, p.caption || p.label),
      h("div", { className: "kg-motion__track", ref: track, role: "img", "aria-label": p.label, style: { "--kg-motion-duration": duration + "ms", "--kg-motion-ease": bezier } },
        h("span", { className: "kg-motion__dot", ref: dot, "aria-hidden": "true" })),
      h("div", { className: "kg-motion__bar" },
        h("button", { type: "button", className: "kg-btn", onClick: function () { setReplay(replay + 1); } }, "Replay motion"),
        h("code", { className: "kg-motion__value" }, bezier)),
      h("p", { className: "kg-motion__hint" }, "Changes replay automatically; motion is skipped when the reader prefers reduced motion."));
  }

  var PARITY = {
    diff: { summary: "Annotated diff with file headers, hunks, line numbers and severity-tagged margin notes.", props: { label: S("string", { required: true }), files: S("array", { required: true, items: S("object", { requiredKeys: ["path"] }) }), language: S("string"), caption: S("string"), empty: S("string") } },
    copy: { summary: "Button that copies bound text to the clipboard, with the exact text visible as a selectable fallback.", props: { label: S("string", { required: true }), text: S("string", { required: true }) } },
    "motion-preview": { summary: "Live cubic-bezier motion preview that replays as its four curve values change, with reduced-motion respect.", props: { label: S("string", { required: true }), caption: S("string"), x1: S("number", { default: 0.25 }), y1: S("number", { default: 0.1 }), x2: S("number", { default: 0.25 }), y2: S("number", { default: 1 }), duration: S("number", { default: 900 }) } }
  };
  var PARITY_NOTES = {
    diff: "files: [{path, oldPath?, status?: modified|added|deleted|renamed, hunks: [{header?, lines: [{kind: context|add|del|meta, text, old?, new?}], annotations?: [{line, text, severity?: info|warning|danger}]}]}] where line is the 1-based line index inside its hunk. Up to 50 files and 5000 lines; text stays literal. Use for PR walkthroughs; put the biggest finding first.",
    copy: "label is the button verb (e.g. 'Copy as prompt'); bind `text` from state or data with $tpl when the result changes. The full text stays visible in a focusable pre block if the clipboard is refused. Keep prompt text under 20,000 characters.",
    "motion-preview": "Bind x1, y1, x2, y2 to state from sliders; x stays in 0..1, y in -1..2, duration 100..5000ms. Changes replay automatically and Replay restarts it. Prefers-reduced-motion shows the resting state. Pair with a code block showing the exact cubic-bezier() value."
  };
  Object.assign(freeFlowExports, { CoreDiff: CoreDiff, CoreCopy: CoreCopy, CoreMotionPreview: CoreMotionPreview });
  Object.keys(PARITY).forEach(function (name) {
    var I = PARITY[name]; I.role = name; I.slots = I.slots || {}; I.events = I.events || {}; I.outputs = I.outputs || [];
    interfaces["kages/" + name + "@1"] = I;
    var exportKey = "Core" + name.split("-").map(function (part) { return part[0].toUpperCase() + part.slice(1); }).join("");
    core[name] = contract("core", name, "1.0.0", "kages/" + name + "@1", freeFlowExports[exportKey], { tokens: ["paper", "surface", "sunken", "ink", "ink-muted", "line", "success", "danger", "accent", "focus"], agent: { use: PARITY_NOTES[name] } });
    contracts[core[name]].a11y = { keyboard: name === "copy" ? "The copy button is a native button; the visible text is focusable and selectable." : "Semantic reading order; every line and annotation is text. No pointer-only affordance." };
  });

  var ledger = {
    sidebar: contract("ledger", "sidebar", "2.0.0", "kages/nav@1", LedgerSidebar, { tokens: ["ledger-sunken", "ledger-line", "ledger-accent"], agent: { use: "Grouped nav: set `group` on items for section headers, `code` for 2–4 char tickers.", avoid: "Long labels; Ledger truncates at one line." } }),
    dropdown: contract("ledger", "dropdown", "2.0.0", "kages/select@1", LedgerDropdown, { limits: { maxOptions: 6 }, tokens: ["ledger-line-control", "ledger-accent", "ledger-accent-ink"], agent: { use: "Segmented control: every option visible, one tap. Up to 6 short options.", avoid: "Long or dynamic option lists — pin `core/dropdown@1` for those." } }),
    tabs: contract("ledger", "tabs", "2.0.0", "kages/tabs@1", LedgerTabs, { tokens: ["ledger-line", "ledger-ink", "ledger-wire"], agent: { use: "Mono uppercase tabs; `count` renders as [n].", avoid: "Tab labels over 14 characters." } }),
    button: contract("ledger", "button", "2.1.0", "kages/button@1", LedgerButton, { props: { kbd: S("string") }, tokens: ["ledger-accent", "ledger-line-control"], agent: { use: "`kbd` shows a keyboard hint (display only).", avoid: "Sentence-case labels; Ledger uppercases." } }),
    card: contract("ledger", "card", "2.0.0", "kages/card@1", LedgerCard, { props: { code: S("string") }, tokens: ["ledger-surface", "ledger-line", "ledger-sunken"], agent: { use: "Panels in dense grids; `code` is a short panel id like PNL-01.", avoid: "Padding-heavy content; bodies sit flush." } }),
    stat: contract("ledger", "stat", "2.0.0", "kages/stat@1", LedgerStat, { props: { trend: S("array", { items: S("number") }) }, tokens: ["ledger-ink", "ledger-wire"], agent: { use: "`trend` (8–30 numbers) draws a sparkline.", avoid: "Decorative trends with no data." } })
  };
  var atelier = {
    sidebar: contract("atelier", "sidebar", "1.0.0", "kages/nav@1", AtelierSidebar, { tokens: ["atelier-surface", "atelier-accent-soft", "atelier-radius-lg"], agent: { use: "Up to 6 items, each may carry a one-line `description`.", avoid: "Dense tool navigation — that is Ledger's job." } }),
    dropdown: contract("atelier", "dropdown", "1.0.0", "kages/select@1", AtelierDropdown, { limits: { maxOptions: 10 }, tokens: ["atelier-line-control", "atelier-accent", "atelier-accent-soft"], agent: { use: "Chips that wrap; good for 2–10 friendly choices.", avoid: "Options over 3 words." } }),
    tabs: contract("atelier", "tabs", "1.0.0", "kages/tabs@1", AtelierTabs, { tokens: ["atelier-sunken", "atelier-surface", "atelier-radius-pill"], agent: { use: "Pill switcher for 2–4 views.", avoid: "More than 4 tabs." } }),
    button: contract("atelier", "button", "1.0.0", "kages/button@1", AtelierButton, { tokens: ["atelier-ink", "atelier-accent-soft", "atelier-radius-pill"], agent: { use: "Pill buttons; primary is ink-filled.", avoid: "More than one primary per card." } }),
    card: contract("atelier", "card", "1.0.0", "kages/card@1", AtelierCard, { props: { eyebrow: S("string"), tone: S("string", { enum: ["default", "tinted"] }) }, tokens: ["atelier-surface", "atelier-sunken", "atelier-radius-lg", "atelier-shadow-soft"], agent: { use: "`eyebrow` is a short kicker above a serif title; actions sit at the bottom.", avoid: "Tables inside Atelier cards on narrow screens." } }),
    stat: contract("atelier", "stat", "1.0.0", "kages/stat@1", AtelierStat, { tokens: ["atelier-ink", "atelier-wire"], agent: { use: "Big serif figure with a sentence `caption`.", avoid: "More than 3 per row." } })
  };
  function extend(base, own) { var o = {}, k; for (k in base) o[k] = base[k]; for (k in own) o[k] = own[k]; return o; }
  var systems = {
    core: { id: "core", name: "Kages Core", version: "1.27.0", className: "kg-sys-core", extends: null, summary: "Neutral lattice system. The base every other system extends.", components: core },
    ledger: { id: "ledger", name: "Ledger", version: "2.24.0", className: "kg-sys-ledger", extends: "core@1", summary: "Dense, square, mono-numeral system for data and operations tools.", components: extend(core, ledger) },
    atelier: { id: "atelier", name: "Atelier", version: "1.23.0", className: "kg-sys-atelier", extends: "core@1", summary: "Soft, editorial, serif system for consumer and storytelling artifacts.", components: extend(core, atelier) }
  };

  /* resolve a block `type` against a system:
     "dropdown"                 -> the system's dropdown
     "dropdown@1"               -> the system's dropdown if its major is 1
     "core/dropdown@1.3.0" / "core/dropdown@1" -> that exact implementation (cross-system pin) */
  function semverMatch(have, want) { if (!want) return true; var a = have.split("."), b = String(want).split("."); for (var i = 0; i < b.length; i++) if (a[i] !== b[i]) return false; return true; }
  function resolve(systemId, type) {
    var sys = systems[systemId]; if (!sys) return { error: "Unknown design system '" + systemId + "'" };
    var m = /^(?:([a-z][a-z0-9-]*)\/)?([a-z][a-z0-9-]*)(?:@([0-9.]+))?$/.exec(type || "");
    if (!m) return { error: "Malformed type '" + type + "'" };
    var ref;
    if (m[1]) { var src = systems[m[1]]; if (!src) return { error: "Unknown design system '" + m[1] + "' in '" + type + "'" }; ref = src.components[m[2]]; if (ref && ref.indexOf(m[1] + "/") !== 0) { /* inherited: fine */ } }
    else ref = sys.components[m[2]];
    if (!ref) return { error: "'" + m[2] + "' is not a component of " + (m[1] || systemId) };
    if (m[1] && ref.split("@")[0] !== m[1] + "/" + m[2]) { var direct = Object.keys(contracts).filter(function (k) { return k.indexOf(m[1] + "/" + m[2] + "@") === 0; })[0]; if (direct) ref = direct; }
    var c = contracts[ref];
    if (!semverMatch(c.version, m[3])) return { error: type + " requested but " + c.ref + " is installed" };
    return { ref: ref, contract: c, impl: impls[ref] };
  }

  /* ============================== EXPRESSIONS ============================== */
  function getPath(obj, path) { if (path == null || path === "") return obj; var ps = String(path).split("."); for (var i = 0; i < ps.length; i++) { if (obj == null || typeof obj !== "object" || !Object.prototype.hasOwnProperty.call(obj, ps[i])) return undefined; obj = obj[ps[i]]; } return obj; }
  function setPath(obj, path, val) { var ps = String(path).split("."), o = obj; if (ps.some(function (k) { return k === "__proto__" || k === "constructor" || k === "prototype"; })) return; for (var i = 0; i < ps.length - 1; i++) { if (o[ps[i]] == null || typeof o[ps[i]] !== "object") o[ps[i]] = {}; o = o[ps[i]]; } o[ps[ps.length - 1]] = val; }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  var OPS = ["$state", "$block", "$self", "$event", "$data", "$item", "$not", "$eq", "$neq", "$and", "$or", "$if", "$tpl", "$filter", "$count", "$sum", "$find", "$map"];
  function isExpr(x) { if (!x || typeof x !== "object" || Array.isArray(x)) return false; var ks = Object.keys(x); return ks.length >= 1 && OPS.indexOf(ks[0]) >= 0; }

  function evaluate(x, ctx) {
    if (Array.isArray(x)) return x.map(function (v) { return evaluate(v, ctx); });
    if (!x || typeof x !== "object") return x;
    if (!isExpr(x)) { var o = {}; for (var k in x) o[k] = evaluate(x[k], ctx); return o; }
    var op = Object.keys(x)[0], a = x[op];
    switch (op) {
      case "$state": return getPath(ctx.state, a);
      case "$block": { var dot = a.indexOf("."), id = dot < 0 ? a : a.slice(0, dot), key = dot < 0 ? "" : a.slice(dot + 1); return getPath(ctx.output(id), key); }
      case "$self": return getPath(ctx.self ? ctx.output(ctx.self) : undefined, a);
      case "$event": return getPath(ctx.event, a);
      case "$data": return getPath(ctx.data, a);
      case "$item": return getPath(ctx.item, a);
      case "$not": return !evaluate(a, ctx);
      case "$eq": return evaluate(a[0], ctx) === evaluate(a[1], ctx);
      case "$neq": return evaluate(a[0], ctx) !== evaluate(a[1], ctx);
      case "$and": return a.every(function (v) { return !!evaluate(v, ctx); });
      case "$or": return a.some(function (v) { return !!evaluate(v, ctx); });
      case "$if": return evaluate(a[0], ctx) ? evaluate(a[1], ctx) : evaluate(a[2], ctx);
      case "$tpl": return String(a).replace(/\{\{\s*([a-zA-Z]+)\.([^}\s]+)\s*\}\}/g, function (_, ns, p) { var e = {}; e["$" + ns] = p; var v = evaluate(e, ctx); return v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); });
      case "$filter": {
        var list = evaluate(a.list, ctx) || [], eq = evaluate(a.equals, ctx), skip = a.skipIf !== undefined ? evaluate(a.skipIf, ctx) : undefined;
        var q = a.contains !== undefined ? String(evaluate(a.contains, ctx) || "").toLowerCase() : null;
        return list.filter(function (r) {
          if (a.equals !== undefined && !(skip !== undefined && eq === skip) && eq != null && getPath(r, a.field) !== eq) return false;
          if (q) { var hay = (a.fields || [a.field]).map(function (f) { return String(getPath(r, f) || ""); }).join(" ").toLowerCase(); if (hay.indexOf(q) < 0) return false; }
          return true;
        });
      }
      case "$count": { var l = evaluate(a, ctx); return Array.isArray(l) ? l.length : 0; }
      case "$sum": { var l2 = evaluate(a[0], ctx) || []; return l2.reduce(function (s, r) { return s + (Number(getPath(r, a[1])) || 0); }, 0); }
      case "$find": { var l3 = evaluate(a.list, ctx) || [], v3 = evaluate(a.equals, ctx); for (var i = 0; i < l3.length; i++) if (getPath(l3[i], a.field) === v3) return l3[i]; return null; }
      case "$map": { var l4 = evaluate(a.list, ctx) || []; return l4.map(function (it) { return evaluate(a.to, merge(ctx, { item: it })); }); }
    }
    return undefined;
  }
  function walkExpr(x, fn) { if (Array.isArray(x)) return x.forEach(function (v) { walkExpr(v, fn); }); if (!x || typeof x !== "object") return; if (isExpr(x)) fn(Object.keys(x)[0], x[Object.keys(x)[0]]); if (Object.keys(x)[0] === '$literal') return; for (var k in x) walkExpr(x[k], fn); }

  /* ============================== RUNTIME ============================== */
  function systemOf(doc, override) { if (override) return override; var s = String(doc.system || "core@1"); return s.split("@")[0]; }
  function initLocals(doc, sysId) {
    var L = {};
    Object.keys(doc.blocks || {}).forEach(function (id) {
      var b = doc.blocks[id], r = resolve(sysId, b.type); if (!r.contract) return;
      var loc = {}; for (var k in r.contract.local) loc[k] = r.contract.local[k].default;
      if (b.props) for (var k2 in r.contract.local) if (b.props[k2] !== undefined && !isExpr(b.props[k2])) loc[k2] = b.props[k2];
      L[id] = loc;
    });
    return L;
  }

  function makeCtx(doc, sysId, state, locals) {
    var cache = {}, busy = {};
    var ctx = { state: state, data: doc.data || {}, locals: locals };
    ctx.output = function (id) {
      if (cache[id]) return cache[id];
      if (busy[id]) throw new Error("Reference cycle through block '" + id + "'");
      var b = (doc.blocks || {})[id]; if (!b) return undefined;
      var r = resolve(sysId, b.type); if (!r.contract) return undefined;
      busy[id] = true;
      var out = {}, c = r.contract, sub = merge(ctx, { self: id });
      for (var k in c.props) if (c.props[k].default !== undefined) out[k] = c.props[k].default;
      for (var k1 in c.local) out[k1] = locals[id] ? locals[id][k1] : c.local[k1].default;
      var own = b.props ? merge(b.props, (b.props.x && b.props.x[sysId]) || {}) : null;
      if (own) for (var k2 in own) { if (k2 === "x" || (c.local[k2] && !isExpr(own[k2]))) continue; out[k2] = evaluate(own[k2], sub); }
      if (b.bind) for (var k3 in b.bind) out[k3] = evaluate(b.bind[k3], sub);
      var outputType = b.type === 'composition' && doc.compositions && doc.compositions[b.props.name] && doc.compositions[b.props.name].outputType; if (outputType && !matchesInput(outputType, out.value)) throw new Error('Invalid composition output at ' + id);
      busy[id] = false; cache[id] = out; return out;
    };
    return ctx;
  }

  /* run a list of actions against drafts; returns nothing, mutates drafts */
  function runActions(doc, sysId, actions, draft, self, event, log, depth) {
    if (!actions) return; if ((depth || 0) > 8) { log.push({ level: "error", msg: "Action depth > 8 (loop?)" }); return; }
    (Array.isArray(actions) ? actions : [actions]).forEach(function (a) {
      var ctx = merge(makeCtx(doc, sysId, draft.state, draft.locals), { self: self, event: event });
      if (a.when !== undefined && !evaluate(a.when, ctx)) return;
      switch (a.do) {
        case "set": case "toggle": { var wp = actionPath(a.path, ctx, evaluate); if (wp === null) { log.push({ level: "error", msg: a.do + ": the path is not a state path" }); break; } setPath(draft.state, wp, a.do === "set" ? evaluate(a.value, ctx) : !getPath(draft.state, wp)); break; }
        case "setLocal": { var tgt = a.target && a.target !== "$self" ? a.target : self; draft.locals[tgt] = draft.locals[tgt] || {}; draft.locals[tgt][a.key] = evaluate(a.value, ctx); break; }
        case "call": {
          var tid = a.target === "$self" ? self : a.target, tb = doc.blocks[tid]; if (!tb) { log.push({ level: "error", msg: "call: no block '" + tid + "'" }); break; }
          var tr = resolve(sysId, tb.type), cmd = tr.contract && tr.contract.commands[a.command];
          if (!cmd) { log.push({ level: "error", msg: "call: " + tid + " has no command '" + a.command + "'" }); break; }
          runActions(doc, sysId, cmd, draft, tid, evaluate(a.args || {}, ctx), log, (depth || 0) + 1); break;
        }
        case "log": log.push({ level: "info", msg: String(evaluate(a.message, ctx)) }); break;
        case "ask": case "agent": case "fetch": case "emit":
          log.push({ level: "info", msg: a.do + " → host (" + JSON.stringify(evaluate(a.args || {}, ctx)) + ")" });
          if (a.into) setPath(draft.state, a.into, evaluate(a.mock !== undefined ? a.mock : null, ctx)); break;
        default: log.push({ level: "error", msg: "Unknown action '" + a.do + "'" });
      }
    });
  }

  var ACTIONS = ["set", "toggle", "setLocal", "call", "log", "ask", "agent", "fetch", "emit"];

  function Missing(p) { return h("div", { className: "kg-missing", role: "alert" }, h("strong", null, p.id), " — ", p.msg); }

  function KageRenderer(p) {
    var r = R(), doc = p.doc || { blocks: {} }, sysId = systemOf(doc, p.system);
    var s1 = r.useState(function () { return clone(doc.state || {}); }), state = s1[0], setState = s1[1];
    var s2 = r.useState(function () { return initLocals(doc, sysId); }), locals = s2[0], setLocals = s2[1];
    var logRef = r.useRef([]);
    var sys = systems[sysId];
    if (!sys) return h(Missing, { id: "system", msg: "Unknown design system '" + sysId + "'" });
    try { doc = expandDocument(doc, makeCtx(doc, sysId, state, locals), evaluate, getPath, function (d) { return makeCtx(d, sysId, state, merge(initLocals(d, sysId), locals)); }); } catch (e) { return h(Missing, { id: 'collection', msg: e.message }); }
    locals = merge(initLocals(doc, sysId), locals);
    var ctx = makeCtx(doc, sysId, state, locals);

    function dispatch(id, evName, payload) {
      var b = doc.blocks[id], rr = resolve(sysId, b.type), draft = { state: clone(state), locals: clone(locals) }, log = [];
      runActions(doc, sysId, rr.contract.defaults[evName], draft, id, payload, log);
      runActions(doc, sysId, (b.on || {})[evName], draft, id, payload, log);
      (function () { var prev = clone(state); for (var round = 0; round < WATCH_ROUNDS; round++) { var fired = watchedActions(doc, prev, draft.state, getPath); if (!fired.length) return; prev = clone(draft.state); fired.forEach(function (f) { runActions(doc, sysId, f[1], draft, f[0], {}, log); }); } })();
      logRef.current = log.concat(logRef.current).slice(0, 20);
      setState(draft.state); setLocals(draft.locals);
      if (p.onLog && log.length) p.onLog(log);
      if (p.onState) p.onState(draft.state);
    }

    function renderBlock(id, seen, preview) {
      seen = seen || {};
      if (seen[id]) return h(Missing, { key: id, id: id, msg: "slot cycle" });
      var b = doc.blocks[id]; if (!b) return h(Missing, { key: id, id: id, msg: "no such block" });
      var rr = resolve(sysId, b.type); if (rr.error) return h(Missing, { key: id, id: id, msg: rr.error });
      var c = rr.contract, sub = merge(ctx, { self: id });
      if (b.visible !== undefined && !evaluate(b.visible, sub)) return null;
      var props;
      try { props = merge({}, ctx.output(id)); } catch (e) { return h(Missing, { key: id, id: id, msg: e.message }); }
      var nseen = merge(seen, {}); nseen[id] = true;
      Object.keys(c.slots).forEach(function (sl) {
        var kids = ((b.slots || {})[sl] || []).map(function (cid) { return renderBlock(cid, nseen, preview); });
        if (sl === "children") props.children = kids; else props[sl] = kids;
      });
      Object.keys(c.events).forEach(function (ev) { if (preview) return; props[c.events[ev].handler] = function (payload) { dispatch(id, ev, payload); }; });
      if (c.name === "slides") { props._frames = (b.slots.children || []).map(function (sid) { var frame = doc.blocks[sid].props || {}; return {id:sid,title:frame.title,notes:frame.notes,layout:frame.layout}; }); props._presentation = p.presentation; props._fill = p.fill; props._renderSlide = function (index, readonly) { return renderBlock(b.slots.children[index], nseen, readonly); }; }
      props.key = id;
      return h("div", { key: id, className: "kg-block", "data-block": preview ? undefined : id, "data-preview-block": preview ? id : undefined, "data-type": rr.ref, style: { display: "contents" } }, h(rr.impl, props));
    }
    return h("div", { className: cx("kg-kage", sys.className, p.className), "data-system": sys.id + "@" + sys.version }, renderBlock(doc.root));
  }

  /* ============================== VALIDATOR ============================== */
  function typeOk(spec, v) {
    if (v === undefined || v === null || !spec || !spec.type) return true;
    return spec.type.split("|").some(function (t) { return t === "array" ? Array.isArray(v) : t === "object" ? typeof v === "object" && !Array.isArray(v) : typeof v === t; });
  }
  function validate(doc, override) {
    var errors = [], warnings = [], sysId = systemOf(doc, override), blocks = doc.blocks || {};
    function E(at, code, msg) { errors.push({ at: at, code: code, msg: msg }); }
    function Wn(at, code, msg) { warnings.push({ at: at, code: code, msg: msg }); }
    if (!doc.kages) Wn("/", "no-version", "Missing `kages` document version");
    if (!systems[sysId]) { E("/system", "unknown-system", "Unknown design system " + sysId); return { ok: false, errors: errors, warnings: warnings, system: sysId }; }
    if (!blocks[doc.root]) E("/root", "missing-root", "root '" + doc.root + "' is not a block");
    var parent = {}, resolved = {};
    Object.keys(blocks).forEach(function (id) {
      var b = blocks[id], at = "/blocks/" + id;
      if (!/^[a-z][a-zA-Z0-9_-]{0,47}$/.test(id)) E(at, "bad-id", "Block ids are lowerCamel/kebab, start with a letter");
      var r = resolve(sysId, b.type); if (r.error) { E(at + "/type", "unresolved-type", r.error); return; }
      resolved[id] = r; var c = r.contract;
      Object.keys(c.props).forEach(function (k) {
        var spec = c.props[k], given = (b.props || {})[k] !== undefined || (b.bind || {})[k] !== undefined;
        if (spec.required && !given) E(at + "/props/" + k, "missing-prop", c.ref + " requires `" + k + "`");
        var v = (b.props || {})[k];
        if (v !== undefined && !isExpr(v)) {
          if (!typeOk(spec, v)) E(at + "/props/" + k, "type", "`" + k + "` should be " + spec.type);
          if (spec.enum && spec.enum.indexOf(v) < 0) E(at + "/props/" + k, "enum", "`" + k + "` must be one of " + spec.enum.join(", "));
          if (spec.items && spec.items.requiredKeys && Array.isArray(v)) v.forEach(function (it, i) { spec.items.requiredKeys.forEach(function (rk) { if (!it || it[rk] === undefined) E(at + "/props/" + k + "/" + i, "missing-key", "item needs `" + rk + "`"); }); });
        }
      });
      var xp = ((b.props || {}).x || {});
      Object.keys(xp).forEach(function (xs) { if (!systems[xs]) Wn(at + "/props/x/" + xs, "unknown-system", "extension props for unknown system '" + xs + "'"); });
      Object.keys(xp[sysId] || {}).forEach(function (k) { if (!c.props[k]) Wn(at + "/props/x/" + sysId + "/" + k, "unknown-prop", c.ref + " has no prop `" + k + "`"); else if (!isExpr(xp[sysId][k]) && !typeOk(c.props[k], xp[sysId][k])) E(at + "/props/x/" + sysId + "/" + k, "type", "`" + k + "` should be " + c.props[k].type); });
      Object.keys(b.props || {}).filter(function (k) { return k !== "x"; }).concat(Object.keys(b.bind || {})).forEach(function (k) { if (!c.props[k] && !c.local[k]) Wn(at + "/props/" + k, "unknown-prop", c.ref + " has no prop `" + k + "` (it will be ignored)"); });
      if (c.limits.maxOptions && Array.isArray((b.props || {}).options) && b.props.options.length > c.limits.maxOptions) Wn(at, "limit", c.ref + " shows at most " + c.limits.maxOptions + " options; pin core/dropdown@1 or trim");
      Object.keys(b.slots || {}).forEach(function (sl) {
        if (!c.slots[sl]) E(at + "/slots/" + sl, "unknown-slot", c.ref + " has no slot `" + sl + "`");
        else if (c.slots[sl].max && b.slots[sl].length > c.slots[sl].max) E(at + "/slots/" + sl, "slot-max", "`" + sl + "` takes at most " + c.slots[sl].max);
        (b.slots[sl] || []).forEach(function (cid) {
          if (!blocks[cid]) E(at + "/slots/" + sl, "missing-child", "no block '" + cid + "'");
          else if (parent[cid]) E(at + "/slots/" + sl, "two-parents", "'" + cid + "' is already placed in '" + parent[cid] + "'");
          else parent[cid] = id;
        });
      });
      Object.keys(c.slots).forEach(function (sl) { if (c.slots[sl].required && !((b.slots || {})[sl] || []).length) E(at + "/slots/" + sl, "empty-slot", "`" + sl + "` needs at least one block"); });
      Object.keys(b.on || {}).forEach(function (ev) { if (!c.events[ev]) E(at + "/on/" + ev, "unknown-event", c.ref + " emits no `" + ev + "` (emits: " + (Object.keys(c.events).join(", ") || "nothing") + ")"); });
    });
    // refs + actions (after all types resolved)
    Object.keys(blocks).forEach(function (id) {
      var b = blocks[id], at = "/blocks/" + id;
      walkExpr([b.props, b.bind, b.visible, b.on, b.watch, b.repeat && b.repeat.each], function (op, arg) {
        if (op === "$block") {
          var tid = String(arg).split(".")[0], key = String(arg).split(".")[1];
          if (!blocks[tid]) E(at, "dangling-ref", "$block '" + arg + "': no block '" + tid + "'");
          else if (resolved[tid] && key && resolved[tid].contract.outputs.indexOf(key) < 0) E(at, "private-output", "$block '" + arg + "': " + resolved[tid].contract.ref + " outputs only " + (resolved[tid].contract.outputs.join(", ") || "nothing"));
        }
        if (op === "$state" && doc.state && getPath(doc.state, String(arg).split(".")[0]) === undefined) Wn(at, "undeclared-state", "$state '" + arg + "' is not declared in `state`");
        if (op === "$data" && getPath(doc.data || {}, String(arg).split(".")[0]) === undefined) E(at, "missing-data", "$data '" + arg + "' is not in `data`");
      });
      Object.keys(b.on || {}).forEach(function (ev) {
        (b.on[ev] || []).forEach(function (a, i) {
          var aat = at + "/on/" + ev + "/" + i;
          if (ACTIONS.indexOf(a.do) < 0) E(aat, "unknown-action", "Unknown action `" + a.do + "`");
          if ((a.do === "set" || a.do === "toggle") && doc.state && getPath(doc.state, String(a.path).split(".")[0]) === undefined) Wn(aat, "undeclared-state", "writes undeclared state '" + a.path + "'");
          if (a.do === "ask" && (!a.prompt || !a.into)) E(aat, "missing-field", "`ask` needs `prompt` and `into`");
          if (a.do === "agent" && (!a.agent || !a.into)) E(aat, "missing-field", "`agent` needs `agent` (a registered agent id) and `into`");
          if (a.do === "fetch" && a.source && !(doc.sources || {})[a.source]) E(aat, "missing-source", "`fetch` names source '" + a.source + "', which is not in `sources`");
          if (a.do === "setLocal") E(aat, "foreign-local", "Blocks change another block's local state only through its commands (`call`)");
          if (a.do === "call") { var t = a.target === "$self" ? id : a.target; if (!blocks[t]) E(aat, "dangling-ref", "call target '" + t + "' does not exist"); else if (resolved[t] && !resolved[t].contract.commands[a.command]) E(aat, "unknown-command", resolved[t].contract.ref + " has no command `" + a.command + "` (has: " + (Object.keys(resolved[t].contract.commands).join(", ") || "none") + ")"); }
        });
      });
    });
    // cycles through $block refs
    var color = {};
    function dfs(id, path) {
      if (color[id] === 1) { E("/blocks/" + id, "ref-cycle", "reference cycle: " + path.concat(id).join(" → ")); return; }
      if (color[id] === 2 || !blocks[id]) return; color[id] = 1;
      walkExpr([blocks[id].props, blocks[id].bind], function (op, arg) { if (op === "$block") dfs(String(arg).split(".")[0], path.concat(id)); });
      color[id] = 2;
    }
    Object.keys(blocks).forEach(function (id) { dfs(id, []); });
    Object.keys(blocks).forEach(function (id) { if (id !== doc.root && !parent[id]) Wn("/blocks/" + id, "orphan", "'" + id + "' is never placed in a slot"); });
    // portability: props outside the interface
    var portable = true;
    Object.keys(resolved).forEach(function (id) { var c = resolved[id].contract, I = interfaces[c.implements[0]]; Object.keys(blocks[id].props || {}).forEach(function (k) { if (k !== "x" && !I.props[k] && !(I.local || {})[k]) portable = false; }); if (/\//.test(blocks[id].type)) portable = false; });
    return { ok: errors.length === 0, errors: errors, warnings: warnings, system: sysId, portable: portable };
  }

  /* agent catalog: compact text an agent skill can embed */
  function catalog(systemId) {
    var sys = systems[systemId], out = ["# " + sys.name + " " + sys.version + " (" + sys.id + ")" + (sys.extends ? " extends " + sys.extends : ""), sys.summary, ""];
    Object.keys(sys.components).forEach(function (name) {
      var c = contracts[sys.components[name]];
      var props = Object.keys(c.props).map(function (k) { var s = c.props[k]; return k + (s.required ? "*" : "") + ":" + (s.enum ? s.enum.join("|") : s.type); }).join(", ");
      out.push("- " + name + " → " + c.ref + " [" + c.implements[0] + "] " + c.summary);
      out.push("  props: " + props + (Object.keys(c.slots).length ? " · slots: " + Object.keys(c.slots).join(", ") : "") + (Object.keys(c.events).length ? " · events: " + Object.keys(c.events).join(", ") : "") + (c.outputs.length ? " · outputs: " + c.outputs.join(", ") : "") + (Object.keys(c.commands).length ? " · commands: " + Object.keys(c.commands).join(", ") : ""));
      if (c.agent.use) out.push("  use: " + c.agent.use + (c.agent.avoid ? " · avoid: " + c.agent.avoid : ""));
    });
    return out.join("\n");
  }


  /* ============================== AGENT INTERFACES ============================== */
  /* describe(): a text view of a Kage for agents that cannot see pixels. It lists the tree,
     what each block shows right now, and how blocks are wired (reads / writes / calls). */
  function describe(doc, override, stateOverride) {
    var sysId = systemOf(doc, override), blocks = doc.blocks || {}, lines = [];
    var state = stateOverride || clone(doc.state || {}), locals = initLocals(doc, sysId), ctx = makeCtx(doc, sysId, state, locals);
    lines.push("Kage \"" + (doc.title || doc.id) + "\" · system " + sysId + (systems[sysId] ? "@" + systems[sysId].version : "") + " · " + Object.keys(blocks).length + " blocks");
    lines.push("state " + JSON.stringify(state));
    function short(v) { var t = JSON.stringify(v); return t && t.length > 60 ? t.slice(0, 57) + "…" : t; }
    function wiring(b) {
      var reads = [], writes = [], calls = [];
      walkExpr([b.props, b.bind, b.visible], function (op, arg) { if (op === "$state" || op === "$block" || op === "$data") { var rd = op.slice(1) + ":" + arg; if (reads.indexOf(rd) < 0) reads.push(rd); } });
      Object.keys(b.on || {}).forEach(function (ev) { (b.on[ev] || []).forEach(function (a) {
        if (a.do === "set" || a.do === "toggle") writes.push(ev + "→state." + a.path);
        if (a.do === "call") calls.push(ev + "→" + a.target + "." + a.command);
        if (a.do === "ask" || a.do === "agent" || a.do === "fetch" || a.do === "emit") calls.push(ev + "→" + a.do + (a.agent ? ":" + a.agent : "") + (a.into ? "⇒state." + a.into : ""));
      }); });
      var w = [];
      if (reads.length) w.push("reads " + reads.join(", "));
      if (writes.length) w.push("writes " + writes.join(", "));
      if (calls.length) w.push("calls " + calls.join(", "));
      return w.join(" · ");
    }
    function walk(id, depth, seen) {
      var pad = new Array(depth + 1).join("  "), b = blocks[id];
      if (!b || seen[id]) { lines.push(pad + "- " + id + " (missing)"); return; }
      seen[id] = true;
      var r = resolve(sysId, b.type), shown = true;
      if (b.visible !== undefined) { try { shown = !!evaluate(b.visible, merge(ctx, { self: id })); } catch (e) { shown = false; } }
      var head = pad + "- " + id + " [" + (r.ref || b.type) + "]" + (shown ? "" : " (hidden)");
      var out = {}; try { out = ctx.output(id) || {}; } catch (e) {}
      var keys = ["title", "label", "text", "value", "collapsed", "subtitle"].filter(function (k) { return out[k] !== undefined && out[k] !== null && out[k] !== ""; });
      if (out.rows) keys.push("rows");
      var facts = keys.map(function (k) { return k === "rows" ? "rows=" + out.rows.length : k + "=" + short(out[k]); });
      if (out.items) facts.push("items=" + out.items.map(function (i) { return i.id; }).join("|"));
      if (out.options) facts.push("options=" + out.options.map(function (o) { return o.value; }).join("|"));
      lines.push(head + (facts.length ? " " + facts.join(" ") : ""));
      var wr = wiring(b); if (wr) lines.push(pad + "    ↳ " + wr);
      var c = r.contract; if (!c) return;
      Object.keys(c.slots).forEach(function (sl) { var kids = (b.slots || {})[sl] || []; if (kids.length && Object.keys(c.slots).length > 1) lines.push(pad + "  " + sl + ":"); kids.forEach(function (k) { walk(k, depth + (Object.keys(c.slots).length > 1 ? 2 : 1), seen); }); });
    }
    walk(doc.root, 0, {});
    return lines.join("\n");
  }

  /* generationSchema(): compiles a design system into ONE strict JSON Schema that any model with
     structured outputs can be constrained to (every object closed, every key required, optional = nullable).
     Free-form values (expressions, actions, state, data, loosely typed props) travel as JSON strings
     ("*_json") and are parsed by fromGenerated(). */
  function strictOf(spec) {
    if (!spec || !spec.type) return null;
    var types = spec.type.split("|");
    if (types.length === 1 && types[0] === "array" && spec.items && strictOf(spec.items)) return { type: ["array", "null"], items: strictOf(spec.items) };
    if (types.length === 1 && types[0] === "object" && spec.properties) {
      var props = {}, req = [];
      Object.keys(spec.properties).forEach(function (k) { var sub = strictOf(spec.properties[k]); props[k] = sub || { type: ["string", "null"] }; req.push(k); });
      return { type: ["object", "null"], properties: props, required: req, additionalProperties: false };
    }
    if (types.every(function (t) { return t === "string" || t === "number" || t === "boolean"; })) {
      var o = { type: types.concat(["null"]) }; if (spec.enum) o.enum = spec.enum.concat([null]); return o;
    }
    return null; // not expressible strictly -> JSON string
  }
  function generationSchema(systemId) {
    var sys = systems[systemId], variants = [];
    Object.keys(sys.components).forEach(function (name) {
      var c = contracts[sys.components[name]], props = {}, preq = [], slots = {}, sreq = [];
      Object.keys(c.props).forEach(function (k) {
        var st = strictOf(c.props[k]);
        if (st) { props[k] = st; preq.push(k); } else { props[k + "_json"] = { type: ["string", "null"], description: "JSON-encoded value for `" + k + "`" }; preq.push(k + "_json"); }
      });
      Object.keys(c.slots).forEach(function (sl) { slots[sl] = { type: "array", items: { type: "string" } }; sreq.push(sl); });
      var evs = Object.keys(c.events), bindable = Object.keys(c.props);
      variants.push({ type: "object", description: c.ref + " — " + c.summary + (c.agent.use ? " Use: " + c.agent.use : ""), additionalProperties: false,
        required: ["id", "type", "props", "slots", "bind", "on", "visible_json"],
        properties: {
          id: { type: "string", description: "lowerCamel id, unique" },
          type: { type: "string", enum: [name] },
          props: { type: "object", properties: props, required: preq, additionalProperties: false },
          slots: { type: "object", properties: slots, required: sreq, additionalProperties: false },
          bind: { type: "array", items: { type: "object", additionalProperties: false, required: ["prop", "expr_json"], properties: { prop: { type: "string", enum: bindable.length ? bindable : ["_none"] }, expr_json: { type: "string", description: "A Kages expression as JSON, e.g. {\"$state\":\"region\"}" } } } },
          on: { type: "array", items: { type: "object", additionalProperties: false, required: ["event", "actions_json"], properties: { event: { type: "string", enum: evs.length ? evs : ["_none"] }, actions_json: { type: "string", description: "JSON array of actions" } } } },
          visible_json: { type: ["string", "null"], description: "Optional expression as JSON" }
        } });
    });
    return { $schema: "https://json-schema.org/draft/2020-12/schema", title: "Kage generation envelope for " + sys.name + " " + sys.version,
      type: "object", additionalProperties: false, required: ["title", "root", "state_json", "data_json", "blocks"],
      properties: {
        title: { type: "string" }, root: { type: "string" },
        state_json: { type: "string", description: "JSON object of initial app state" },
        data_json: { type: ["string", "null"], description: "JSON object of static datasets" },
        blocks: { type: "array", items: { anyOf: variants } }
      } };
  }
  function parseJ(s, fallback) { if (s == null || s === "") return fallback; try { return JSON.parse(s); } catch (e) { return { $parseError: String(e.message) }; } }
  function fromGenerated(gen, systemId) {
    var doc = { kages: "1.0", id: String(gen.title || "kage").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kage", title: gen.title, system: systemId + "@" + systems[systemId].version.split(".")[0], root: gen.root, state: parseJ(gen.state_json, {}), blocks: {} };
    var data = parseJ(gen.data_json, null); if (data) doc.data = data;
    (gen.blocks || []).forEach(function (g) {
      var b = { type: g.type }, props = {};
      Object.keys(g.props || {}).forEach(function (k) { var v = g.props[k]; if (v === null) return; if (/_json$/.test(k)) props[k.slice(0, -5)] = parseJ(v); else props[k] = stripNull(v); });
      if (Object.keys(props).length) b.props = props;
      var sl = {}; Object.keys(g.slots || {}).forEach(function (k) { if (g.slots[k].length) sl[k] = g.slots[k]; }); if (Object.keys(sl).length) b.slots = sl;
      if (g.bind && g.bind.length) { b.bind = {}; g.bind.forEach(function (x) { b.bind[x.prop] = parseJ(x.expr_json); }); }
      if (g.on && g.on.length) { b.on = {}; g.on.forEach(function (x) { b.on[x.event] = parseJ(x.actions_json, []); }); }
      if (g.visible_json) b.visible = parseJ(g.visible_json);
      doc.blocks[g.id] = b;
    });
    return doc;
  }
  function stripNull(v) { if (Array.isArray(v)) return v.map(stripNull); if (v && typeof v === "object") { var o = {}; for (var k in v) if (v[k] !== null) o[k] = stripNull(v[k]); return o; } return v; }
  function toGenerated(doc, systemId) {
    var sysId = systemId || systemOf(doc), out = { title: doc.title, root: doc.root, state_json: JSON.stringify(doc.state || {}), data_json: doc.data ? JSON.stringify(doc.data) : null, blocks: [] };
    Object.keys(doc.blocks).forEach(function (id) {
      var b = doc.blocks[id], r = resolve(sysId, b.type), c = r.contract, name = c.name, props = {}, slots = {};
      var own = merge(b.props || {}, ((b.props || {}).x || {})[sysId] || {});
      Object.keys(c.props).forEach(function (k) { var st = strictOf(c.props[k]), v = own[k]; if (st) props[k] = v === undefined || isExpr(v) ? null : fill(st, v); else props[k + "_json"] = v === undefined ? null : JSON.stringify(v); });
      Object.keys(c.slots).forEach(function (sl) { slots[sl] = (b.slots || {})[sl] || []; });
      out.blocks.push({ id: id, type: name, props: props, slots: slots,
        bind: Object.keys(b.bind || {}).map(function (k) { return { prop: k, expr_json: JSON.stringify(b.bind[k]) }; }),
        on: Object.keys(b.on || {}).map(function (k) { return { event: k, actions_json: JSON.stringify(b.on[k]) }; }),
        visible_json: b.visible === undefined ? null : JSON.stringify(b.visible) });
    });
    return out;
  }
  function fill(st, v) { // add explicit nulls so a value satisfies its strict schema
    if (v == null) return null;
    if (st.items && Array.isArray(v)) return v.map(function (x) { return fill(st.items, x); });
    if (st.properties && typeof v === "object") { var o = {}; Object.keys(st.properties).forEach(function (k) { o[k] = v[k] === undefined ? null : fill(st.properties[k], v[k]); }); return o; }
    return v;
  }

// Shared, framework-free extensions for the oracle and the pure engine. Keeping
// one implementation prevents an agent's generated formula or collection from
// validating on the server but behaving differently in the browser.
// See oracle/expressive-artifacts.feature.
const COMPUTE_OPERATORS = ["$literal", "$index", "$scope", "$input", "$add", "$sub", "$mul", "$div", "$mod", "$pow", "$min", "$max", "$round", "$lt", "$lte", "$gt", "$gte", "$concat", "$sort", "$format", "$floor", "$ceil", "$abs", "$join", "$truncate"];
const unary = ["$floor", "$ceil", "$abs"];
const binary = ["$sub", "$div", "$mod", "$pow", "$lt", "$lte", "$gt", "$gte"];
const variadic = ["$add", "$mul", "$min", "$max", "$concat"];
const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const object = (o) => o != null && typeof o === "object" && !Array.isArray(o);
const finite = (n) => typeof n === "number" && Number.isFinite(n);
const safeKey = (s) => typeof s === "string" && s.split(".").every(k => k && !["__proto__", "constructor", "prototype"].includes(k));

/** Malformed operator shapes are rejected before evaluation; numeric domain
 * errors yield null so NaN/Infinity never escape into document state. */
function computationArgError(op, a) {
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
function actionPath(path, ctx, evaluate) {
  if (typeof path === "string") return path;
  const v = object(path) ? evaluate(path, ctx) : null;
  return typeof v === "string" && /^[^.]+(\.[^.]+)*$/.test(v) ? v : null;
}

/** Which `watch` handlers fire after a transaction: a block lists state paths and the actions to run when that path's
 * value changed. Compared as JSON so an equal rewrite does not fire. The caller runs them on the same draft and repeats
 * a bounded number of times (a handler that keeps changing what it watches is a loop, not a feature). */
function watchedActions(doc, before, after, getPath) {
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
const WATCH_ROUNDS = 4;

/** Evaluate only closed operators; no coercive arithmetic, code, locale clock,
 * or mutable sorting. Formatting is pinned to en-US and UTC for reproducibility. */
function computeExpression(op, a, ctx, evaluate, getPath) {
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
function expandDocument(doc, ctx, evaluate, getPath, createCtx) {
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
function advancedFindings(doc, baseValidate, isExpr, walkExpr, contractFor) {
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
function matchesInput(spec, value) {
  return typeof spec.type === "string" && spec.type.split("|").some(type => type === "null" ? value === null : value != null && (type === "array" ? Array.isArray(value) : type === "object" ? object(value) : type === "number" ? finite(value) : typeof value === type)) && (!spec.enum || spec.enum.includes(value));
}

/** Fail closed on structured drawings: dropping an unknown endpoint would turn
 * an invalid architecture into a plausible but false picture. Geometry is
 * bounded before either the oracle or renderer consumes it. */
function boundaryFindings(p) {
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


const HTML_LIMITS = { markup: 100000, depth: 32, elements: 4000, attributes: 16, attributeValue: 2048, declarations: 24, value: 160, tokens: 12 };

const htmlOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const htmlObject = (o) => o != null && typeof o === "object" && !Array.isArray(o);
function htmlSet(words) { const o = Object.create(null); words.split(" ").forEach((w) => { o[w] = true; }); return o; }


function isHtmlType(type) {
  if (typeof type !== "string") return false;
  return type.split("@")[0].split("/").pop().trim().toLowerCase() === "html";
}

function isHtmlRef(ref) {
  return typeof ref === "string" && /^[^/@]*\/html@/i.test(ref.trim());
}

function htmlBlocks(doc) {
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


const HTML_NOT_LITERAL = "html-markup-not-literal";
const HTML_REFUSAL = "This Kage has an html block whose markup is not plain text, so it is not shown.";

function htmlRefusalLine(doc) {
  const name = htmlObject(doc) && typeof doc.title === "string" ? doc.title : htmlObject(doc) && typeof doc.id === "string" ? doc.id : "";
  return "Kage \"" + name + "\" · " + HTML_REFUSAL;
}

function htmlLiteralFindings(doc) {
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


function mediaUrl(value) {
  if (typeof value !== "string" || /[\s\\<>]/.test(value)) return undefined;
  if (/^https:\/\/[^/]+\//i.test(value) || /^\/(?!\/)/.test(value) || /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  return undefined;
}

function linkUrl(value) {
  if (typeof value !== "string" || /[\u0000- \u007f\\<>]/.test(value) || /^data:/i.test(value)) return undefined;
  if (/^#/.test(value) || /^mailto:[^/]/i.test(value)) return value;
  if (/^https:\/\/[^/]*@/i.test(value)) return undefined;
  return mediaUrl(value);
}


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


const HTML_RAW = htmlSet("script style xmp iframe noembed noframes noscript textarea title");
const HTML_WS = htmlSet("\t \n \f \r");
HTML_WS[" "] = true;
const htmlAlpha = (c) => c !== undefined && ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z"));

function htmlTokens(s) {
  const out = [];
  const n = s.length;
  let i = 0, text = "", lower = null;
  const flush = () => { if (text) { out.push({ t: "text", v: htmlDecode(text) }); text = ""; } };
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
const HTML_UTILITIES = ["cols-2", "cols-3", "row", "stack", "center", "muted", "lead", "small", "note"];

const HTML_GLOBAL_ATTRS = htmlSet("class id title lang dir style aria-label aria-hidden");
const HTML_ELEMENT_ATTRS = { a: htmlSet("href"), img: htmlSet("src alt width height"), td: htmlSet("colspan rowspan"), th: htmlSet("colspan rowspan scope"), ol: htmlSet("start reversed type"), li: htmlSet("value"), time: htmlSet("datetime"), col: htmlSet("span"), colgroup: htmlSet("span"), details: htmlSet("open") };
const HTML_HOSTILE_ATTRS = htmlSet("href src srcset style action formaction background poster ping data codebase dynsrc lowsrc target autofocus contenteditable form download rel srcdoc is nonce http-equiv content manifest");
const HTML_NO_ATTRS = Object.create(null); // never {}: "constructor" would read as allowed
const HTML_INT = { width: [1, 4000], height: [1, 4000], colspan: [1, 100], rowspan: [1, 100], span: [1, 100], start: [-1000000, 1000000], value: [-1000000, 1000000] };


const HTML_COLOURS = htmlSet("transparent currentcolor aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen");
const HTML_BANNED_VALUE = /url\(|image-set|expression|@|\\|\/\*|<|!important|["']/i;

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


function sanitizeHtml(markup) {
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
      if (!HTML_RAW[name] && !HTML_VOID[name] && !(tok.self && (name === "svg" || name === "math"))) { dropName = name; dropCount = 1; }
      return;
    }
    if (name === "h1") { report("warning", "element", "h1", "h1 rewritten to h2: the page's section owns the h1", where()); name = "h2"; }
    if (!HTML_KEEP[name]) {
      report("warning", "element", name.slice(0, 64), "element not allowed; its text is kept", where());
      for (const [an] of tok.attrs) if (/^on/.test(an) || /^(xlink|xmlns)/.test(an) || HTML_HOSTILE_ATTRS[an]) report("error", "attribute", an, "attribute not allowed on " + name.slice(0, 64), where());
      return;
    }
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

function htmlText(nodes) {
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
function htmlDescribeFacts(markup) {
  if (typeof markup !== "string") return [];
  const clean = sanitizeHtml(markup);
  const facts = ["text=" + JSON.stringify(htmlText(clean.nodes).slice(0, 200))];
  const removed = clean.removed.filter((r) => r.severity === "error").length;
  if (removed) facts.push("removed=" + removed);
  return facts;
}
const HTML_INLINE_TEXT = htmlSet("a strong b em i u s del ins mark small sub sup code kbd samp var abbr cite q dfn time span wbr");


function htmlFindings(doc) {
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

/* Extend the reference's public operations together. Old contracts stay intact;
 * shared pure capabilities supply only the new semantics and error findings. */
  OPS = OPS.concat(COMPUTE_OPERATORS);
  var baseEvaluate = evaluate;
  evaluate = function (x, ctx) {
    var op = x && typeof x === "object" && !Array.isArray(x) ? Object.keys(x)[0] : null;
    return COMPUTE_OPERATORS.indexOf(op) >= 0 ? computeExpression(op, x[op], ctx, evaluate, getPath) : baseEvaluate(x, ctx);
  };
  var baseValidate = validate;
  validate = function (doc, override) {
    // The html literal gate runs before anything expands or evaluates: markup
    // computed from state must never be evaluated, even to report on it. The
    // structural pass below evaluates nothing; it supplies system and portable.
    var literal = htmlLiteralFindings(doc);
    if (literal.length) { var base = baseValidate(doc, override); return { ok: false, errors: literal, warnings: [], system: base.system, portable: base.portable }; }
    var result = baseValidate(doc, override);
    var slides = slideFindings(doc, function (type) { return type ? resolve(result.system, type).contract : undefined; });
    var errors = advancedFindings(doc, function (d) { return baseValidate(d, override); }, isExpr, walkExpr, function (type) { return resolve(result.system, type).contract; });
    var html = htmlFindings(doc);
    errors = errors.concat(html.errors);
    if (result.ok && !errors.length) {
      try { var expanded = expandDocument(doc, makeCtx(doc, result.system, doc.state || {}, initLocals(doc, result.system)), evaluate, getPath, function (d) { return makeCtx(d, result.system, doc.state || {}, initLocals(d, result.system)); });
        var expandedSlides = slideFindings(expanded, function (type) { return type ? resolve(result.system, type).contract : undefined; });
        if (!slides.errors.length) expandedSlides.errors.forEach(function (f) { if (f.code === "slide-block-limit") errors.push(f); });
        var ctx = makeCtx(expanded, result.system, doc.state || {}, initLocals(expanded, result.system));
        Object.keys(expanded.blocks).forEach(function (id) { var b = expanded.blocks[id]; if (b.type === "composition" && doc.compositions && doc.compositions[b.props.name] && doc.compositions[b.props.name].outputType) ctx.output(id); });
      }
      catch (e) { errors.push({ at: "/blocks", code: "bad-expansion", msg: e.message }); }
    }
    return merge(result, { ok: result.ok && !errors.length && !slides.errors.length, errors: result.errors.concat(errors, slides.errors), warnings: result.warnings.concat(html.warnings, slides.warnings) });
  };
  var baseDescribe = describe;
  describe = function (doc, override, state) {
    if (htmlLiteralFindings(doc).length) return htmlRefusalLine(doc);
    var sys = systemOf(doc, override), count = Object.keys(doc.blocks || {}).length;
    var expanded = expandDocument(doc, makeCtx(doc, sys, state || doc.state || {}, initLocals(doc, sys)), evaluate, getPath, function (d) { return makeCtx(d, sys, state || doc.state || {}, initLocals(d, sys)); });
    var text = baseDescribe(expanded, override, state);
    // The reference describe knows no html role; append the same facts the
    // engine prints. Markup is literal (gated above), so it is props.markup,
    // overridden by props.x[<system>].markup, exactly what makeCtx evaluates.
    text = text.split("\n").map(function (line) {
      var m = /^\s*- (.+?) \[([^\]]+)\]/.exec(line);
      if (!m || !isHtmlRef(m[2]) || !Object.prototype.hasOwnProperty.call(expanded.blocks, m[1])) return line;
      var p = expanded.blocks[m[1]].props || {}, x = p.x && p.x[sys];
      var facts = htmlDescribeFacts(x && Object.prototype.hasOwnProperty.call(x, "markup") ? x.markup : p.markup);
      return facts.length ? line + " " + facts.join(" ") : line;
    }).join("\n");
    if (doc.kind === "slides") text = text.replace("\nstate ", "\nkind slides · " + (doc.blocks[doc.root].slots.children || []).length + " slides (speaker notes are authored data; audience exports omit them)\nstate ");
    var instances = Object.keys(expanded.blocks).length;
    return text.replace(" · " + instances + " blocks\n", " · " + count + " blocks" + (instances !== count ? " · " + instances + " instances" : "") + "\n");
  };
  // The reference renderer evaluates props (makeCtx) and expands compositions
  // before any block sees a plain string, so the html literal gate runs on the
  // raw document here and refuses it whole, before anything mounts.
  var baseRenderer = KageRenderer;
  KageRenderer = function (p) {
    if (htmlLiteralFindings(p.doc).length) return h("div", { className: "kg-missing", role: "alert" }, HTML_REFUSAL);
    return h(baseRenderer, p);
  };
  var baseSchema = generationSchema;
  generationSchema = function (sys) {
    var schema = baseSchema(sys);
    schema.required.splice(4, 0, "compositions_json");
    schema.required.push("kind"); schema.properties.kind = { type: ["string", "null"], enum: ["page", "slides", null] };
    schema.properties.compositions_json = { type: ["string", "null"], description: "JSON object of local compositions: typed inputs, root, blocks, optional output" };
    schema.properties.blocks.items.anyOf.forEach(function (v) {
      v.required.push("repeat_json");
      v.properties.repeat_json = { type: ["string", "null"], description: "Repeat template: JSON {each, as?, key?}; null for one instance" };
    });
    return schema;
  };
  var baseToGenerated = toGenerated;
  toGenerated = function (doc, sys) {
    var envelope = baseToGenerated(doc, sys);
    envelope.kind = doc.kind == null ? null : doc.kind;
    envelope.compositions_json = doc.compositions ? JSON.stringify(doc.compositions) : null;
    envelope.blocks.forEach(function (g) {
      var b = doc.blocks[g.id], c = resolve(systemOf(doc, sys), b.type).contract;
      g.repeat_json = b.repeat === undefined ? null : JSON.stringify(b.repeat);
      var props = merge(b.props || {}, ((b.props || {}).x || {})[systemOf(doc, sys)] || {});
      var expressions = {};
      Object.keys(props).forEach(function (key) { if (c.props[key] && strictOf(c.props[key]) && isExpr(props[key])) expressions[key] = props[key]; });
      expressions = merge(expressions, b.bind || {});
      g.bind = Object.keys(expressions).map(function (key) { return { prop: key, expr_json: JSON.stringify(expressions[key]) }; });
    });
    return envelope;
  };
  var baseFromGenerated = fromGenerated;
  fromGenerated = function (g, sys) {
    var doc = baseFromGenerated(g, sys);
    if (g.kind != null) doc.kind = g.kind;
    var compositions = parseJ(g.compositions_json, null); if (compositions) doc.compositions = compositions;
    (g.blocks || []).forEach(function (b) { if (b.repeat_json) doc.blocks[b.id].repeat = parseJ(b.repeat_json); });
    return doc;
  };

  var api = {
    version: "1.0.0",
    CoreShell: CoreShell, CoreSidebar: CoreSidebar, CoreDropdown: CoreDropdown, CoreTabs: CoreTabs, CoreButton: CoreButton, CoreTextInput: CoreTextInput, CoreCard: CoreCard, CoreStack: CoreStack, CoreText: CoreText, CoreBadge: CoreBadge, CoreStat: CoreStat, CoreTable: CoreTable,
    LedgerSidebar: LedgerSidebar, LedgerDropdown: LedgerDropdown, LedgerTabs: LedgerTabs, LedgerButton: LedgerButton, LedgerCard: LedgerCard, LedgerStat: LedgerStat,
    AtelierSidebar: AtelierSidebar, AtelierDropdown: AtelierDropdown, AtelierTabs: AtelierTabs, AtelierButton: AtelierButton, AtelierCard: AtelierCard, AtelierStat: AtelierStat,
    KageRenderer: KageRenderer,
    systems: systems, contracts: contracts, interfaces: interfaces, actions: ACTIONS, resolve: resolve, evaluate: evaluate, validate: validate, catalog: catalog,
    describe: describe, generationSchema: generationSchema, toGenerated: toGenerated, fromGenerated: fromGenerated
  };
  Object.keys(freeFlowExports).forEach(function (name) { api[name] = freeFlowExports[name]; });
  W.Kages = W.Kages || {};
  for (var k in api) W.Kages[k] = api[k];
})();
