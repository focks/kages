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
