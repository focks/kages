// CLI persistence is a separate process-shaped boundary: validation alone does
// not prove the new kind survives create/get/patch/export on a file workspace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpDir } from '../test-support/tmp.ts';
import { runCli } from '../test-support/cli.ts';
import { slidesExample } from '../packs/slides-example.ts';

test('local CLI creates, validates, patches and exports versioned normal-block slides', async () => {
  const root = tmpDir('slides-cli-'), workspace = join(root, 'workspace'), file = join(root, 'talk.json'), patch = join(root, 'patch.json');
  writeFileSync(file, JSON.stringify(slidesExample()));
  writeFileSync(patch, JSON.stringify([{ op: 'replace', path: '/blocks/opening/props/title', value: 'CLI revision' }]));
  for (const args of [['create', file], ['validate', 'block-presentation'], ['patch', 'block-presentation', patch]]) {
    const r = await runCli(['--local', '-C', workspace, ...args, '--json']); assert.equal(r.code, 0, r.err + r.out);
  }
  const got = await runCli(['--local', '-C', workspace, 'get', 'block-presentation', '--json']); assert.equal(got.code, 0, got.err);
  const doc = JSON.parse(got.out); assert.equal(doc.kind, 'slides'); assert.equal(doc.blocks.opening.props.title, 'CLI revision');
  const versions = await runCli(['--local', '-C', workspace, 'versions', 'block-presentation', '--json']); assert.equal(JSON.parse(versions.out).length, 2);
  const exported = await runCli(['--local', '-C', workspace, 'export', 'block-presentation', '--format', 'markdown', '--json']); assert.equal(exported.code, 0, exported.err);
  assert.match(JSON.parse(exported.out), /## 2\. A chart, a mechanism/); assert.doesNotMatch(JSON.parse(exported.out), /SPEAKER NOTE/);
  const md = join(root, 'talk.md'); writeFileSync(md, '# Opening\n---\n## Section');
  const built = await runCli(['--local', '-C', workspace, 'from-outline', md, '--kind', 'slides', '--json']); assert.equal(built.code, 0, built.err); assert.equal(JSON.parse(built.out).doc.root, 'slides');
});
