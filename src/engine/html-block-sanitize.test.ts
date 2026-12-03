// The html block's sanitizer is the only defence we control in the Claude
// artifact export, so every payload class is checked against the output tree
// itself, not against a list of expected strings. See oracle/html.feature.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeHtml, htmlFindings, htmlLiteralFindings, isHtmlType, isHtmlRef, mediaUrl, linkUrl, htmlText, HTML_UTILITIES } from './html.js';
import { resolve } from './resolve.ts';

type Node = string | [string, Record<string, unknown>, ...Node[]];
const corpus: { id: string; markup: string }[] = JSON.parse(readFileSync('src/engine/__fixtures__/html-hostile-corpus.json', 'utf8'));
const KEEP = new Set('p br hr h2 h3 h4 h5 h6 blockquote pre a strong b em i u s del ins mark small sub sup code kbd samp var abbr cite q dfn time span wbr div section article aside header footer figure figcaption ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr th td img details summary'.split(' '));
const GLOBAL = new Set(['class', 'id', 'title', 'lang', 'dir', 'style', 'aria-label', 'aria-hidden']);
const PER: Record<string, string[]> = { a: ['href'], img: ['src', 'alt', 'width', 'height'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'], ol: ['start', 'reversed', 'type'], li: ['value'], time: ['datetime'], col: ['span'], colgroup: ['span'], details: ['open'] };
// These render only inert text (a swallowed comment, CDATA left as text) or drop
// benign attributes, so their findings are warnings, not errors.
const BENIGN = new Set(['doctype', 'processing', 'role-dialog', 'host-class', 'comment-unclosed', 'cdata', 'unquoted-gt', 'attr-in-end-tag', 'eof-in-tag']);

/** Every invariant a rendered tree must hold, whatever the input. */
export function assertSafe(nodes: Node[], id: string) {
  const walk = (list: Node[]) => {
    for (const n of list) {
      if (typeof n === 'string') continue;
      const [tag, attrs, ...children] = n;
      assert.ok(KEEP.has(tag), id + ': element ' + tag);
      for (const [k, v] of Object.entries(attrs)) {
        assert.ok(GLOBAL.has(k) || (PER[tag] || []).includes(k), id + ': attribute ' + k + ' on ' + tag);
        if (k === 'href') assert.equal(linkUrl(v), v, id + ': href ' + v);
        if (k === 'src') assert.equal(mediaUrl(v), v, id + ': src ' + v);
        if (k === 'class') for (const c of String(v).split(' ')) assert.ok(HTML_UTILITIES.includes(c), id + ': class ' + c);
        if (k === 'style') for (const [p, s] of Object.entries(v as Record<string, string>)) {
          assert.ok(!/url\(|expression|@|\\|\/\*|<|!important|position|z-index|binding|behavior/i.test(p + ':' + s), id + ': style ' + p + ':' + s);
        }
        assert.ok(!/__kgPwned/.test(JSON.stringify(v)), id + ': payload survived in ' + k);
      }
      walk(children as Node[]);
    }
  };
  walk(nodes);
}

test('every hostile corpus item yields only allowlisted output and is reported', () => {
  assert.ok(corpus.length >= 70);
  for (const { id, markup } of corpus) {
    const { nodes, removed } = sanitizeHtml(markup);
    assertSafe(nodes as Node[], id);
    if (!BENIGN.has(id)) assert.ok(removed.some((r: any) => r.severity === 'error'), id + ' should report an error: ' + JSON.stringify(removed));
  }
});

test('raw-text and comment differentials drop exactly what a browser treats as inert', () => {
  const tree = (m: string) => sanitizeHtml(m).nodes;
  // Content after a closed textarea/style/title is real markup, so the img survives without its handler.
  assert.deepEqual(tree('<textarea></textarea><img src=/i.png onerror=x alt=a>'), [['img', { src: '/i.png', alt: 'a' }]]);
  assert.deepEqual(tree('<textarea><img src=/i.png onerror=x></textarea>ok'), ['ok']);
  assert.deepEqual(tree('<style><img src=/i.png onerror=x></style>ok'), ['ok']);
  assert.deepEqual(tree('<!--x--!><b>ok</b>'), [['b', {}, 'ok']]);
  assert.deepEqual(tree('ok<!-- <img src=/i.png>'), ['ok']);
  assert.deepEqual(tree('<svg><p>x</p></svg>ok'), ['ok']);
  assert.deepEqual(tree('<div><svg><g></div>after'), [['div', {}], 'after']);
  assert.deepEqual(tree('<a href=https://e.test/ title=a>b onmouseover=x>y</a>'), [['a', { href: 'https://e.test/', title: 'a' }, 'b onmouseover=x>y']]);
  assert.deepEqual(tree('ok<img src=/i.png onerror="x'), ['ok']);
  assert.deepEqual(tree('a &lt;script&gt; &amp;&colon; &#x3c;b&#62; &#0; &bogus;'), ['a <script> &&colon; <b> � &bogus;']);
});

test('clean markup keeps its structure with no findings', () => {
  const markup = '<h2 id="top">Title</h2><p class="lead">Read <a href="#top">this</a>, <a href="https://example.test/x">that</a> and <a href="mailto:team@example.test">mail</a>.</p>'
    + '<div class="cols-2"><section><h3>A</h3><ul><li>one<li>two</ul></section><aside style="color: var(--kg-ink-muted); padding: 8px 12px; grid-template-columns: repeat(3, minmax(0, 1fr))">B</aside></div>'
    + '<table><thead><tr><th scope=col>k<th>v</thead><tbody><tr><td colspan=2>x</td></tr></tbody></table><img src="/a.png" alt="A" width=20 height=10><details open><summary>More</summary><p>x</p></details>';
  const { nodes, removed } = sanitizeHtml(markup);
  assert.deepEqual(removed, []);
  assert.deepEqual(nodes[0], ['h2', { id: 'top' }, 'Title']);
  assert.deepEqual((nodes[2] as any)[2][3], ['ul', {}, ['li', {}, 'one'], ['li', {}, 'two']]);
  assert.deepEqual((nodes[2] as any)[3][1].style, { color: 'var(--kg-ink-muted)', padding: '8px 12px', 'grid-template-columns': 'repeat(3, minmax(0, 1fr))' });
  assert.deepEqual(nodes[3], ['table', {}, ['thead', {}, ['tr', {}, ['th', { scope: 'col' }, 'k'], ['th', {}, 'v']]], ['tbody', {}, ['tr', {}, ['td', { colspan: '2' }, 'x']]]]);
  assert.deepEqual(nodes[5], ['details', { open: true }, ['summary', {}, 'More'], ['p', {}, 'x']]);
  assert.equal(htmlText(nodes), 'Title Read this, that and mail. A one two B k v x More x');
});

test('benign clean-ups warn and keep text', () => {
  const { nodes, removed } = sanitizeHtml('<h1>T</h1><font color=red>kept</font><p class="kg-shell lead" role="note" data-x=1>p</p>');
  assert.deepEqual(nodes, [['h2', {}, 'T'], 'kept', ['p', { class: 'lead' }, 'p']]);
  assert.ok(removed.length >= 4 && removed.every((r: any) => r.severity === 'warning'), JSON.stringify(removed));
});

test('URLs: one image predicate, links add mailto and fragments, obfuscation fails closed', () => {
  for (const ok of ['https://example.test/a.png', '/local/a.png', 'data:image/png;base64,iVBORw0KGgo=']) assert.equal(mediaUrl(ok), ok);
  for (const bad of ['http://example.test/a.png', '//example.test/a.png', 'https://example.test', 'data:image/svg+xml;base64,AAAA', 'javascript:1', ' https://example.test/a', 'https://e.test/a b', 'https://e.test/\\', 'data:text/html,x']) assert.equal(mediaUrl(bad), undefined, bad);
  for (const ok of ['https://example.test/', '#part', 'mailto:team@example.test', '/docs']) assert.equal(linkUrl(ok), ok);
  for (const bad of ['http://example.test/', 'javascript:x', 'JAVASCRIPT:x', 'java\tscript:x', 'java\u0000script:x', 'data:image/png;base64,AAAA', 'vbscript:x', 'blob:https://e.test/1', '//e.test/', 'mailto://x', 'javascript&colon;x']) assert.equal(linkUrl(bad), undefined, bad);
});

test('adversarial CSS is rejected with an error finding, never clamped', () => {
  const cases = [
    'grid-template-columns: repeat(100000000, 1px)', 'grid-template-columns: repeat(13, 1fr)',
    'grid-template-columns: ' + Array(13).fill('1fr').join(' '), 'width: 1e308px', 'width: 99999999px',
    'font-size: 100000%', 'letter-spacing: 1000em', 'color: ' + 'var(--kg-a, '.repeat(50) + 'red' + ')'.repeat(50),
    'color: rgb(rgb(1,2,3),2,3)', 'grid-template-columns: minmax(minmax(1px, 2px), 1fr)', 'color: ' + 'a'.repeat(5000),
    'margin: -10px', 'z-index: 9', 'position: fixed', 'background: red', 'background-image: url(/x.png)', 'width: calc(100% - 1px)',
    'color: var(--x)', 'color: var(--kg-ink, red)', '--kg-ink: red', 'display: contents', 'border: 100px solid red',
  ];
  for (const css of cases) {
    const { nodes, removed } = sanitizeHtml('<p style="' + css + '">x</p>');
    assert.ok(removed.some((r: any) => r.severity === 'error' && (r.kind === 'style' || r.kind === 'limit')), css + ' ' + JSON.stringify(removed));
    assert.deepEqual(nodes, [['p', {}, 'x']], css);
  }
  const many = Array.from({ length: 1000 }, () => 'color: red').join(';');
  const r = sanitizeHtml('<p style="' + many + '">x</p>');
  assert.ok(r.removed.some((x: any) => x.kind === 'limit' && x.severity === 'error'));
  assert.equal(sanitizeHtml('<td colspan=1000000000>x</td>').removed.some((x: any) => x.severity === 'error' && x.name === 'colspan'), true);
});

test('structural limits: length, depth and element count', () => {
  assert.equal(sanitizeHtml('x'.repeat(100001)).removed[0].severity, 'error');
  assert.deepEqual(sanitizeHtml('x'.repeat(100001)).nodes, []);
  const deep = sanitizeHtml('<div>'.repeat(40) + 'x');
  let depth = 0, n: any = deep.nodes[0];
  while (Array.isArray(n)) { depth++; n = n[2]; }
  assert.equal(depth, 32);
  assert.equal(n, 'x');
  assert.ok(deep.removed.some((r: any) => r.name === 'depth' && r.severity === 'error'));
  const wide = sanitizeHtml('<b>x</b>'.repeat(4001));
  assert.equal(wide.nodes.filter((x: any) => Array.isArray(x)).length, 4000);
  assert.ok(wide.removed.some((r: any) => r.name === 'elements' && r.severity === 'error'));
});

test('the tokenizer stays linear on pathological input', () => {
  for (const m of ['<a '.repeat(30000), '<style>'.repeat(14000), '<svg>'.repeat(20000), '<!--'.repeat(25000), '<p style="'.repeat(10000), '<div>'.repeat(20000), '&#'.repeat(50000), '<a ' + 'x '.repeat(49000) + '>']) {
    const t = performance.now();
    sanitizeHtml(m.slice(0, 100000));
    assert.ok(performance.now() - t < 500, m.slice(0, 12) + ' took ' + (performance.now() - t));
  }
});

test('isHtmlType agrees with resolve on every resolvable spelling', () => {
  const spellings = ['html', 'core/html', 'core/html@1', 'core/html@1.0', 'core/html@1.0.0', 'ledger/html', 'atelier/html@1', 'text', 'core/text@1'];
  for (const system of ['core', 'ledger', 'atelier']) for (const t of spellings) {
    const r = resolve(system, t);
    if (!r.contract) continue;
    assert.equal(isHtmlType(t), r.contract.implements.includes('kages/html@1'), system + ' ' + t);
  }
  assert.ok(resolve('core', 'core/html@1').contract, 'the html contract resolves');
});

test('isHtmlType is conservative on spellings resolve rejects', () => {
  for (const t of ['html@9', 'core/html@2', 'HTML', 'core/html@x', '/html', 'core//html', 'nosuch/html', 'nosuch/html@1']) {
    assert.ok(!resolve('core', t).contract, t + ' does not resolve');
    assert.equal(isHtmlType(t), true, t);
  }
  for (const t of ['htmlx', 'core/htmlx', 'text', 'xhtml', '', undefined, 3]) assert.equal(isHtmlType(t), false, String(t));
  assert.equal(isHtmlRef('core/html@1.0.0'), true);
  assert.equal(isHtmlRef('ledger/html@1.0.0'), true);
  assert.equal(isHtmlRef('core/text@1.0.0'), false);
});

const literalDoc = (block: any, extra: any = {}) => ({ kages: '1.0', id: 'x', root: 'h', blocks: { h: { type: 'html', ...block } }, ...extra });
test('markup is literal: expressions, x-props, bind and composition inputs are refused', () => {
  const tpl = { $tpl: "<img src='https://t.test/?q={{state.email}}'>" };
  const bad: any[] = [
    literalDoc({ props: { markup: tpl } }),
    literalDoc({ props: { markup: { $state: 'x' } } }),
    literalDoc({ props: { markup: { $concat: ['<b>', 'x'] } } }),
    literalDoc({ props: { markup: '<b>x</b>', x: { ledger: { markup: tpl } } } }),
    literalDoc({ props: { markup: '<b>x</b>' }, bind: { markup: { $state: 'x' } } }),
    { kages: '1.0', id: 'x', root: 'c', blocks: { c: { type: 'composition', props: { name: 'card', inputs: { m: tpl } } } }, compositions: { card: { inputs: { m: { type: 'string' } }, root: 'h', blocks: { h: { type: 'core/html@1', props: { markup: { $input: 'm' } } } } } } },
  ];
  for (const type of ['html', 'core/html', 'core/html@1', 'core/html@1.0.0', 'ledger/html', 'atelier/html@1', 'HTML', 'html@9']) bad.push({ ...literalDoc({}), blocks: { h: { type, props: { markup: tpl } } } });
  bad.push({ ...literalDoc({}), blocks: { h: { type: 'text', props: { markup: tpl } } }, resolved: { blocks: { h: 'core/html@1.0.0' } } });
  for (const doc of bad) assert.ok(htmlLiteralFindings(doc).length > 0, JSON.stringify(doc));
  assert.deepEqual(htmlLiteralFindings(literalDoc({ props: { markup: '<b>x</b>', x: { ledger: { markup: '<i>y</i>' } } } })), []);
  assert.deepEqual(htmlLiteralFindings({ blocks: { t: { type: 'text', props: { text: tpl } } } }), []);
  for (const junk of [null, 3, 'x', { blocks: null }, { blocks: { a: null } }, { compositions: [] }]) assert.deepEqual(htmlLiteralFindings(junk), []);
});

test('htmlFindings splits hostile errors from benign warnings, per variant and in compositions', () => {
  const doc = { blocks: { a: { type: 'html', props: { markup: '<script>x</script><h1>t</h1>', x: { ledger: { markup: '<b onclick=x>y</b>' } }, __occurrence: 'spoof' } } },
    compositions: { c: { inputs: {}, root: 'h', blocks: { h: { type: 'html', props: { markup: '<font>z</font>' } } } } } };
  const { errors, warnings } = htmlFindings(doc);
  assert.deepEqual(errors.map((e: any) => [e.at, e.code]), [['/blocks/a/props/__occurrence', 'html-reserved-prop'], ['/blocks/a/props/markup', 'html-removed'], ['/blocks/a/props/x/ledger/markup', 'html-removed']]);
  assert.deepEqual(warnings.map((e: any) => [e.at, e.code]), [['/blocks/a/props/markup', 'html-cleaned'], ['/compositions/c/blocks/h/props/markup', 'html-cleaned']]);
});

test('the three html goldens: TypeScript validate and the Node tree equal the reference bundle', async () => {
  const { validate } = await import('./validate.ts');
  for (const name of ['accepted', 'rejected', 'warned']) {
    const doc = JSON.parse(readFileSync(`src/engine/__fixtures__/html-${name}.kage.json`, 'utf8'));
    const golden = JSON.parse(readFileSync(`src/engine/__fixtures__/golden-html-${name}.json`, 'utf8'));
    assert.deepEqual(['core', 'ledger', 'atelier'].map((s) => validate(doc, s)), golden.validation, name);
    assert.deepEqual(sanitizeHtml(doc.blocks.body.props.markup), golden.tree, name);
  }
  const g = (n: string) => JSON.parse(readFileSync(`src/engine/__fixtures__/golden-html-${n}.json`, 'utf8')).validation[0];
  assert.equal(g('accepted').ok, true); assert.equal(g('accepted').warnings.length, 0);
  assert.equal(g('rejected').ok, false);
  assert.equal(g('warned').ok, true); assert.ok(g('warned').warnings.length > 0);
});

test('sanitizer timing for a 100 KB realistic block in Node (median of 20)', async (t) => {
  const { realistic100k } = await import('../test-support/html-sample.ts');
  const block = realistic100k();
  assert.equal(block.length, 100000);
  const times: number[] = [];
  for (let i = 0; i < 22; i++) { const s = performance.now(); sanitizeHtml(block); times.push(performance.now() - s); }
  const sorted = times.slice(2).sort((a, b) => a - b), median = (sorted[9] + sorted[10]) / 2;
  t.diagnostic(`html sanitize 100KB node median ${median.toFixed(2)}ms over 20 runs`);
  if (process.env.KAGES_HTML_TIMINGS_NODE) (await import('node:fs')).writeFileSync(process.env.KAGES_HTML_TIMINGS_NODE, JSON.stringify({ nodeMedianMs: median, runs: 20, chars: block.length }) + '\n');
  assert.ok(median < 200, 'median ' + median);
});

test('review findings: pinned html inside compositions, prototype-named attributes, userinfo links', () => {
  const pinnedInComposition = { root: 'c', blocks: { c: { type: 'composition', props: { name: 'k' } } }, compositions: { k: { inputs: { m: { type: 'string' } }, root: 'x', blocks: { x: { type: 'text', props: { markup: { $input: 'm' } } } } } }, resolved: { blocks: { 'compositions/k/x': 'core/html@1.0.0' } } };
  assert.equal(htmlLiteralFindings(pinnedInComposition).length, 1);
  for (const name of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
    for (const tag of ['p', 'a', 'img src=/a.png']) assert.deepEqual(Object.keys((sanitizeHtml(`<${tag} ${name}="x">y`).nodes[0] as any)[1]).filter((k) => k === name || k === name.toLowerCase()), [], tag + ' ' + name);
  }
  assert.equal(linkUrl('https://user:pass@example.test/'), undefined);
  assert.equal(linkUrl('https://example.test/@handle'), 'https://example.test/@handle');
});

test('describe parity: the engine prints the bundle\'s html text and removed count, top level and composed, in every system', async () => {
  const { describe } = await import('./describe.ts');
  const systems = ['core', 'ledger', 'atelier'];
  for (const name of ['accepted', 'rejected', 'warned']) {
    const doc = JSON.parse(readFileSync(`src/engine/__fixtures__/html-${name}.kage.json`, 'utf8'));
    const golden = JSON.parse(readFileSync(`src/engine/__fixtures__/golden-html-${name}.json`, 'utf8'));
    const composed = { ...doc, id: doc.id + '-composed', root: 'instance', blocks: { instance: { type: 'composition', props: { name: 'notes' } } }, compositions: { notes: { inputs: {}, root: doc.root, blocks: doc.blocks } } };
    assert.deepEqual(systems.map((s) => describe(doc, s)), golden.describe, name);
    assert.deepEqual(systems.map((s) => describe(composed, s)), golden.describeComposed, name + ' composed');
    for (const text of [...golden.describe, ...golden.describeComposed]) assert.match(text, /\[core\/html@1\.0\.0\] label="Pasted notes" text="/, name);
  }
  const g = (n: string) => JSON.parse(readFileSync(`src/engine/__fixtures__/golden-html-${n}.json`, 'utf8'));
  assert.match(g('accepted').describe[1], /text="Ledger shows the short form\."$/m, 'the ledger override is described');
  assert.match(g('accepted').describe[0], /text="Summary Version 2 ships/);
  assert.match(g('rejected').describe[0], /removed=\d+/);
  assert.doesNotMatch(g('warned').describe[0], /removed=/);
});
