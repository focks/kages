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
