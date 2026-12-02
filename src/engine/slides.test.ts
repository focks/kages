// Oracle parity, generation and static slide ownership are one document contract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate, validateDocument } from './validate.ts';
import { toGenerated, fromGenerated, generationSchema } from './generate.ts';
import { slidesExample } from '../packs/slides-example.ts';
import { outlineToKage } from './outline.ts';
import { kageMarkdown } from '../export/markdown.ts';
import { slideLocation } from '../runtime/slide-navigation.ts';
import { sharedView } from '../runtime/shared-view.ts';
import type { KageDoc } from './types.ts';

test('slides validation and generation equal captured oracle goldens in all systems', () => {
  const doc = slidesExample(), cases: KageDoc[] = [doc];
  for (const [field, value] of [['kind', 'unknown'], ['root', 'root']]) { const d = structuredClone(doc); (d as any)[field] = value; cases.push(d); }
  const empty = structuredClone(doc); empty.blocks.comparison.slots = {}; cases.push(empty);
  const dense = structuredClone(doc); dense.blocks.paragraph.props!.text = 'Evidence '.repeat(400); cases.push(dense);
  const overfull = structuredClone(doc); overfull.blocks.comparison.slots!.children = []; for (let i = 0; i < 41; i++) { const id = 'dense-' + i; overfull.blocks.comparison.slots!.children.push(id); overfull.blocks[id] = { type: 'text', props: { text: 'Row' } }; } cases.push(overfull);
  const repeated = structuredClone(doc); repeated.blocks.comparison.slots!.children = ['repeated']; repeated.blocks.repeated = { type: 'text', props: { text: 'Row' }, repeat: { each: { $literal: Array(41).fill(1) } } }; cases.push(repeated);
  const unattributed = structuredClone(doc); unattributed.blocks.words.props!.text = '> A quotation.'; cases.push(unattributed);
  for (const system of ['core', 'ledger', 'atelier']) {
    const golden = JSON.parse(readFileSync(new URL('./__fixtures__/golden-slides-' + system + '.json', import.meta.url), 'utf8'));
    assert.deepEqual(cases.map(d => ({ validation: validate(d, system), envelope: toGenerated(d, system) })), golden);
    const back = fromGenerated(toGenerated(doc, system), system);
    assert.equal(back.kind, 'slides'); assert.equal(validateDocument(back).ok, true);
    assert.ok(generationSchema(system).required.includes('kind'));
  }
});

test('slide bounds, placement, static metadata and root-claim collision are explicit', () => {
  const doc = slidesExample();
  doc.blocks.opening.bind = { title: { $state: 'x' } };
  assert.ok(validate(doc).errors.some(e => e.code === 'slide-static'));
  delete doc.blocks.opening.bind;
  doc.blocks.root = doc.blocks.slides; delete doc.blocks.slides; doc.root = 'root';
  assert.equal(validate(doc).ok, true);
  assert.ok(validate(doc).warnings.some(e => e.code === 'slide-root-claim'));
  doc.blocks.root.slots!.children = Array(61).fill('opening');
  assert.ok(validate(doc).errors.some(e => e.code === 'slide-count'));
});

test('markdown slide breaks preserve fences and heading-only frames; audience markdown omits notes', () => {
  const built = outlineToKage('# Talk\n---\n## Part two\n---\n## Proof\n\n```text\n---\n```', { docKind: 'slides' });
  assert.equal(built.doc.root, 'slides');
  assert.deepEqual(built.doc.blocks.slides.slots!.children.map(id => built.doc.blocks[id].props!.layout), ['title', 'section', 'content']);
  assert.equal(validateDocument(built.doc).ok, true);
  assert.ok(Object.values(built.doc.blocks).some(b => b.props?.code === '---'));
  const fenced = outlineToKage('```md\n## Not the title\n---\n```\n\n## Actual title', { docKind: 'slides' }).doc;
  assert.equal(fenced.blocks['slide-1'].props!.title, 'Actual title');
  assert.ok(Object.values(fenced.blocks).some(b => b.props?.code === '## Not the title\n---'));
  const md = kageMarkdown(slidesExample()).markdown;
  assert.match(md, /A chart, a mechanism/); assert.doesNotMatch(md, /SPEAKER NOTE/);
});

test('slide fragment mode and shared-state JSON have one canonical order', () => {
  const doc = slidesExample(); doc.state = { filter: 'all' }; doc.meta = { shareState: ['filter'] };
  const view = encodeURIComponent(JSON.stringify({ filter: 'new' }));
  assert.deepEqual(slideLocation(doc, '#3~mode=presenter~view=' + view), { chapter: '3', mode: 'presenter' });
  assert.deepEqual(sharedView(doc, '#3~mode=presenter~view=' + view), { filter: 'new' });
  for (const hash of ['#3~view=' + view + '~mode=presenter', '#3~mode=presenter~mode=normal', '#3~view=' + view + '~view=' + view, '#99', '#2~other=x']) {
    assert.equal(slideLocation(doc, hash), undefined); assert.deepEqual(sharedView(doc, hash), {});
  }
});
