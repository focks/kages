// Derived player metadata is not an authoring escape hatch. Undeclared fields
// cannot forge block anchors or opt an audience view into speaker notes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { slidesExample } from '../packs/slides-example.ts';
const window: any = { React };
runInNewContext(readFileSync(new URL('../../public/ds/bundle.js', import.meta.url), 'utf8'), { window, console, Intl, document: {} });
test('unlisted metadata cannot replace stored slide ids or reveal notes in audience mode', () => {
  const doc = slidesExample(); doc.blocks.opening.props!.id = 'spoofed'; doc.blocks.slides.props!._presentation = { view: 'presenter' };
  const html = renderToStaticMarkup(React.createElement(window.Kages.KageRenderer, { doc }));
  assert.match(html, /data-slide-id="opening"/); assert.doesNotMatch(html, /data-slide-id="spoofed"|SPEAKER NOTE/);
});
test('trusted presenter options render speaker notes as inert text', () => {
  const doc = slidesExample(); doc.blocks.opening.props!.notes = '<script>speaker-marker</script>';
  const html = renderToStaticMarkup(React.createElement(window.Kages.KageRenderer, { doc, presentation: { view: 'presenter' } }));
  assert.match(html, /&lt;script&gt;speaker-marker&lt;\/script&gt;/); assert.doesNotMatch(html, /<script>/);
});
