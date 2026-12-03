// Measure the actual opaque frame. No store writes, network fixtures or estimated
// numbers: warm render receipt and trusted key-to-DOM commit have distinct clocks.
import { Cdp, findChrome, launch } from '../src/cli/screenshot.ts';
import { slidesExample } from '../src/packs/slides-example.ts';
import { activateFrame } from '../src/test-support/trusted-input.ts';
import { writeFileSync, readFileSync } from 'node:fs';
const url = process.env.KAGES_TEST_URL;
if (!url || !['localhost','127.0.0.1'].includes(new URL(url).hostname)) throw Error('Set a local KAGES_TEST_URL');
const browser = await launch(findChrome(), false), cdp = await Cdp.connect(browser.wsUrl);
const delay = ms => new Promise(r => setTimeout(r, ms));
try {
  let child;
  cdp.on((m,p) => { if (m === 'Target.attachedToTarget' && p.targetInfo.type === 'iframe') child = p.sessionId; });
  const {targetId} = await cdp.send('Target.createTarget',{url:'about:blank'});
  const {sessionId} = await cdp.send('Target.attachToTarget',{targetId,flatten:true});
  await cdp.send('Page.enable',{},sessionId);
  await cdp.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true},sessionId);
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:1200,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  const ev=async(expression,target=child)=>(await cdp.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},target)).result.value;
  const routeStarted=performance.now();await cdp.send('Page.navigate',{url:url+'/render'},sessionId);
  for(let i=0;i<120;i++){if(await ev('!!window.__kages?.ready',sessionId))break;await delay(100);}
  const doc=slidesExample();doc.blocks={slides:{type:'slides',props:{label:'Thirty slides'},slots:{children:[]}}};
  const rich = slidesExample();
  for(let i=0;i<30;i++){
    const remap = id => 's'+i+'-'+id;
    doc.blocks.slides.slots.children.push(remap('evidence'));
    for(const original of ['evidence','trend','flow','picture-small']){
      const block=structuredClone(rich.blocks[original]);
      if(block.slots)for(const [slot,ids] of Object.entries(block.slots))block.slots[slot]=ids.map(remap);
      doc.blocks[remap(original)]=block;
    }
  }
  const samples=[];let routeToFirstSettledSlideMs;
  for(let i=0;i<9;i++){
    const start=performance.now();const r=await ev(`window.__kages.render(${JSON.stringify(doc)})`,sessionId);
    if(!r.ok)throw Error(JSON.stringify(r));
    const metrics=await ev('window.__kages.metrics',sessionId);
    samples.push({frameFirstSlideMs:metrics.firstSlideMs,toolRenderToSettledMs:performance.now()-start});
    routeToFirstSettledSlideMs??=performance.now()-routeStarted;
  }
  await activateFrame(cdp,sessionId,ev);await ev('document.querySelector("[data-current-stage]").focus()');
  await ev(`window.__switches=[];window.__switchStart=undefined;addEventListener('keydown',e=>{if(e.key==='ArrowRight')window.__switchStart=performance.now()},{capture:true});new MutationObserver(()=>{if(window.__switchStart!==undefined){window.__switches.push(performance.now()-window.__switchStart);window.__switchStart=undefined}}).observe(document.querySelector('.kg-slides'),{attributes:true,attributeFilter:['data-slide-index']})`);
  for(let i=0;i<15;i++){await cdp.send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight'},sessionId);await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight'},sessionId);await delay(50);}
  const switches=await ev('window.__switches');if(switches.length!==15)throw Error('Missing switch samples');
  const summary=xs=>{const a=[...xs].sort((a,b)=>a-b);return {medianMs:a[Math.floor(a.length/2)],p95Ms:a[Math.ceil(a.length*.95)-1]}};
  const output={conditions:{slides:30,content:'each slide contains a bar chart, diagram and embedded procedural raster; no network-dependent images',app:'local webpack development',browser:await cdp.send('Browser.getVersion'),viewport:'1200x1000',system:'core',theme:'light',cache:'fresh Chrome profile; first render cold assets, subsequent eight renders reuse browser cache'},routeToFirstSettledSlideMs,samples,firstSlide:summary(samples.map(s=>s.frameFirstSlideMs)),switchesMs:switches,switch:summary(switches)};
  // The old deck is a simpler comparison, not a pre-feature rich-slide baseline.
  const legacy = slidesExample(); delete legacy.kind; legacy.root = 'legacy';
  legacy.blocks = {legacy:{type:'deck',props:{label:'Text-only comparison',slides:Array.from({length:30},(_,i)=>({title:'Slide '+(i+1),text:'One short text paragraph.',layout:'content'}))}}};
  const legacySamples=[];
  for(let i=0;i<9;i++){
    const start=performance.now();const r=await ev(`window.__kages.render(${JSON.stringify(legacy)})`,sessionId);
    if(!r.ok)throw Error(JSON.stringify(r));
    const metrics=await ev('window.__kages.metrics',sessionId);
    legacySamples.push({frameFirstSlideMs:metrics.firstSlideMs,toolRenderToSettledMs:performance.now()-start});
  }
  output.legacyDeckComparison={content:'30 text-only deck records; simpler content, shared assets already warm; no pre-feature rich-slides baseline exists',samples:legacySamples,firstSlide:summary(legacySamples.map(s=>s.frameFirstSlideMs))};
  if(process.env.KAGES_PRINT_TIMINGS)output.print=JSON.parse(readFileSync(process.env.KAGES_PRINT_TIMINGS,'utf8'));
  writeFileSync(process.argv[2],JSON.stringify(output,null,2)+'\n');
  process.stdout.write(JSON.stringify({firstSlide:output.firstSlide,switch:output.switch,routeToFirstSettledSlideMs,print:output.print})+'\n');
} finally { cdp.close();browser.stop(); }
