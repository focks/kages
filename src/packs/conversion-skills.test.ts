// A named guide is useful only when every distribution retrieves the same text and its
// advertised tool example actually passes transport and engine checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversionSkills } from './conversion-skills.ts';
import { RENAMED, shippedSkills } from './shipped-skills.ts';
import { CONVERT_SOURCES } from './convert-skill.ts';
import { generatePlugins } from '../plugin/generate.ts';
import { filesFor } from '../install/files.ts';
import { dispatch } from '../adapters/operations.ts';
import { handleMcpMessage } from '../adapters/mcp.ts';
import { Store } from '../store/store.ts';
import { validate } from '../engine/validate.ts';

test('named guides are discoverable and identical through tools, prompts, resources and plugins',async()=>{
 const store=new Store({workspace:'test'}),exec=async(name:string,args:Record<string,unknown>)=>dispatch({store,author:{principal:'anon'}},name,args);
 const rpc=async(method:string,params?:any)=>(await handleMcpMessage(exec,{id:1,method,params}) as any).result;
 const prompts=await rpc('prompts/list'),resources=await rpc('resources/list');
 const context=await exec('get_context',{});assert.ok(context.ok);
 const current=['kages-design','kages-design-systems','kages-visuals','kages-page-forms','kages-convert','kages-review'];
 assert.deepEqual((context.data as any).authoring.conversionSkills.map((s:any)=>s.name),current,'get_context preloads the six task skills, never the old names');
 const guides=conversionSkills();
 assert.deepEqual(guides.filter(g=>!g.movedTo).map(g=>g.name),current);
 assert.deepEqual(guides.filter(g=>g.movedTo).map(g=>g.name),Object.keys(RENAMED).filter(n=>!/^kages-(core|ledger|atelier)$/.test(n)),'old names stay reachable; per-system names keep their own prompt');
 const shipped=new Map(shippedSkills({shellEscape:false}).map(s=>[s.name as string,s]));
 for(const g of guides){
  const tool=await exec('get_authoring_guide',{name:g.name});assert.ok(tool.ok);assert.equal((tool.data as any).content,g.markdown);
  assert.equal(prompts.prompts.filter((p:any)=>p.name===g.name).length,1,g.name);
  assert.equal((await rpc('prompts/get',{name:g.name})).messages[0].content.text,g.markdown);
  const uri='kages://workflow/'+g.name;assert.ok(resources.resources.some((r:any)=>r.uri===uri));
  assert.equal((await rpc('resources/read',{uri})).contents[0].text,g.markdown);
  if(g.movedTo){for(const t of generatePlugins().targets)assert.equal(t.files[`skills/${g.name}/SKILL.md`],undefined,`${t.id} must not ship ${g.name}`);continue;}
  assert.equal(g.markdown,shipped.get(g.name)!.files['SKILL.md']);
  for(const t of generatePlugins().targets)assert.equal(t.files[`skills/${g.name}/SKILL.md`],g.markdown);
  for(const provider of ['claude','codex'] as const)for(const scope of ['project','global'] as const){
   const planned=filesFor(provider,scope,{project:'/project',home:'/user'}).files.find(f=>f.path.endsWith(`/skills/${g.name}/SKILL.md`));assert.ok(planned);assert.ok(planned.content.includes(g.markdown.split('\n')[2]));
  }
 }
 assert.equal((await exec('get_authoring_guide',{name:'../../.env'})).ok,false);
});

test('the documented Markdown workflow converts through the real operation with supported toc options',()=>{
 const s=CONVERT_SOURCES[0];assert.equal(s.file,'markdown');const example=JSON.parse(s.body.match(/```json\n([\s\S]+?)\n```/)![1]);
 const store=new Store({workspace:'test'});const before=store.snapshot();
 for(const toc of ['auto','always','never']){
  const r=dispatch({store,author:{principal:'anon'}},'outline_to_kage',{...example,toc});assert.ok(r.ok,JSON.stringify(r));
  const doc=(r.data as any).doc;assert.ok(validate(doc).ok);assert.ok(JSON.stringify(doc).includes('https://example.com/handbook'));
  assert.equal(Object.values(doc.blocks).some((b:any)=>b.type==='toc'),toc==='always');
 }
 assert.deepEqual(store.snapshot(),before,'conversion returns a draft without writing or publishing');
});
