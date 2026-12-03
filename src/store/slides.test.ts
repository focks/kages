// The document discriminator is structural; the ordered list is an ordinary
// block edit. A converter root called slides keeps their claims distinct.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from './store.ts';
import { dispatch } from '../adapters/operations.ts';
import { slidesExample } from '../packs/slides-example.ts';
const author = { principal: 'agent:slides/author' }, other = { principal: 'agent:slides/reviewer' };
function setup() { const store = new Store(); for (const a of [author, other]) store.grant(a.principal, 'kages', ['write', 'read', 'admin']); assert.ok(store.create('kages', slidesExample(), author).ok); return store; }

test('slides create, patch, version and summary use the common adapter/store paths', () => {
  const store = setup(), ctx = { store, author };
  const patched = dispatch(ctx, 'patch_kage', { name: 'block-presentation', ops: [{ op: 'replace', path: '/blocks/opening/props/notes', value: 'Updated note' }] });
  assert.ok(patched.ok, JSON.stringify(patched));
  assert.equal(store.head('block-presentation')!.v, 2);
  assert.equal(store.head('block-presentation')!.doc.kind, 'slides');
  assert.ok(store.head('block-presentation')!.resolved.blocks.opening);
  const cards = dispatch(ctx, 'list_kages', {}); assert.ok(cards.ok);
  assert.equal((cards.data as any[])[0].docKind, 'slides'); assert.equal((cards.data as any[])[0].slideCount, 7);
  const converted = dispatch(ctx, 'outline_to_kage', { markdown: '# Talk\n---\n## Part two', docKind: 'slides' });
  assert.ok(converted.ok); assert.equal((converted.data as any).doc.root, 'slides');
});

test('slide-list claim blocks reorder while a structural claim alone does not', () => {
  const store = setup(), name = 'block-presentation';
  assert.ok(store.claimBlocks(name, ['root'], other).ok);
  const order = [...slidesExample().blocks.slides.slots!.children].reverse();
  assert.ok(store.patch(name, [{ op: 'replace', path: '/blocks/slides/slots/children', value: order }], author).ok);
  assert.ok(store.claimBlocks(name, ['slides'], other).ok);
  assert.equal(store.patch(name, [{ op: 'replace', path: '/blocks/slides/slots/children', value: order.reverse() }], author).ok, false);
});

test('kind is covered by the structural root claim even on a no-op patch', () => {
  const store = setup(); assert.ok(store.claimBlocks('block-presentation', ['root'], other).ok);
  const result = store.patch('block-presentation', [{ op: 'replace', path: '/kind', value: 'slides' }], author);
  assert.equal(result.ok, false, 'a kind patch must not bypass the structural claim');
});

test('REST and MCP create and patch a slides Kage through the same operation table', async () => {
  const { handleRest } = await import('../adapters/rest.ts');
  const { handleMcpMessage } = await import('../adapters/mcp.ts');
  for (const adapter of ['rest', 'mcp']) {
    const store = new Store(); store.grant(author.principal, 'kages', ['write', 'read', 'admin']); const ctx = { store, author };
    const call = async (operation: string, params: object) => {
      if (adapter === 'rest') { const r = await handleRest(ctx, operation, new Request('http://local.test/api/' + operation, { method: 'POST', body: JSON.stringify(params), headers: { 'content-type': 'application/json' } })); assert.equal(r.status, 200, await r.clone().text()); return r.json(); }
      const r = await handleMcpMessage(async (name, p) => dispatch(ctx, name, p), { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: operation, arguments: params } }) as any;
      assert.equal(r.result.isError, undefined, JSON.stringify(r)); return JSON.parse(r.result.content[0].text);
    };
    await call('create_kage', { doc: slidesExample() });
    await call('patch_kage', { name: 'block-presentation', ops: [{ op: 'replace', path: '/blocks/opening/props/title', value: 'Changed through ' + adapter }] });
    const doc = await call('get_kage', { name: 'block-presentation' }); assert.equal(doc.kind, 'slides'); assert.equal(doc.blocks.opening.props.title, 'Changed through ' + adapter);
  }
});

test('stale disjoint slide metadata merges; same-slide edits conflict', () => {
  const store = setup();
  assert.ok(store.patch('block-presentation', [{ op: 'replace', path: '/blocks/opening/props/title', value: 'First revision' }], author).ok);
  assert.ok(store.patch('block-presentation', [{ op: 'replace', path: '/blocks/evidence/props/title', value: 'Independent revision' }], author, { baseVersion: 1 }).ok);
  assert.equal(store.head('block-presentation')!.doc.blocks.opening.props!.title, 'First revision');
  assert.equal(store.patch('block-presentation', [{ op: 'replace', path: '/blocks/opening/props/title', value: 'Conflicting revision' }], author, { baseVersion: 1 }).ok, false);
});
