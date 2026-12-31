// Native 3D editor journey; uses the production studio bundle, not a fixture UI.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {launch} from './cdp.mjs';
import {ASSET_VARIANTS} from '../src/model/asset-variants.js';
import {evaluate, toGLB, rewriteRecipeParameters} from '../src/model/index.js';
const require=createRequire(import.meta.url);
const version=require('../node_modules/three/package.json').version;
const html=readFileSync(new URL('../3d.html',import.meta.url),'utf8'), pin='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pin));
const local=html.split(pin).join('/node_modules/three/');
const b=await launch({width:1360,height:900,request(q,r){if(q.url.split('?')[0]!=='/3d.html')return false;r.writeHead(200,{'content-type':'text/html'});r.end(local);return true;}});
const ev=async x=>{const r=await b.eval(x);if(typeof r==='string'&&r.startsWith('threw:'))throw Error(r);return r;};
const wait=async (x,ms=30000)=>{const end=Date.now()+ms;do{if(await ev('Boolean('+x+')'))return;await b.sleep(100);}while(Date.now()<end);throw Error(x+' timed out: '+JSON.stringify(b.errors));};
const click=async selector=>{
  const pt=await ev(`(()=>{let e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(n=>n.getClientRects().length&&!n.closest('[hidden],[inert]'));if(!e)return; e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  assert.ok(pt,'missing visible control '+selector);await b.sleep(200);await b.click(pt.x,pt.y);await b.sleep(200);
};
const button=async label=>{assert.equal(await ev(`(()=>{const e=[...document.querySelectorAll('.mk .mk-row button')].find(n=>n.textContent.trim()===${JSON.stringify(label)});if(!e)return false;e.dataset.variantTest='target';return true;})()`),true);await click('[data-variant-test="target"]');await ev('document.querySelector("[data-variant-test=target]").removeAttribute("data-variant-test")');};
const project=()=>ev(`(async()=>JSON.parse(new TextDecoder().decode((await window.__studio.projectFiles()).files['project.json'])).items)()`);
try {
  await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}"});
  assert.equal(await b.open('/3d.html','!!(window.__studio&&window.__model&&window.N0Model)'),true);
  assert.ok(await ev('window.__renderer.ok && window.__renderer.webgl===2'));
  if(await ev('!!document.querySelector("#launch:not([hidden])")'))await click('#launchx');
  await ev("window.__setTab('model')");await b.sleep(500);
  const groups=await ev(`[...document.querySelectorAll('select[aria-label="Example"] optgroup')].map(g=>[g.label,[...g.querySelectorAll("option")].map(o=>o.value)])`);
  assert.deepEqual(groups.slice(1).map(g=>[g[0],g[1].length]),[['Tables',4],['Crates',4],['Windows',4]]);
  const selected=ASSET_VARIANTS.find(e=>e.id==='variant_workshop_window');
  // Native select UI's change handler is the actual public entry point. Assigning
  // its option value makes this selection independent of OS dropdown chrome.
  await ev(`(()=>{const el=document.querySelector('select[aria-label="Example"]');el.value=${JSON.stringify(selected.id)};el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await wait('window.__model.result?.ok&&window.__model.src==='+JSON.stringify(selected.script));
  assert.equal(await ev('window.__model.name'),selected.title);
  assert.deepEqual(await ev('window.__model.result.parts.map(p=>p.name)'),['frame','bars','glass','sill']);
  await b.shot('/tmp/n0-variant-window-initial.png');
  // Real numerical recipe control and apply interaction.
  await click('.mk-p-toggle');await wait('!!document.querySelector(".mk-p-list input[data-parameter=width]")');
  await click('.mk-params button[aria-label="Increase width"]');
  const edited=rewriteRecipeParameters(selected.script,{width:2.12}).source;
  await click('.mk-p-apply');await wait('window.__model.src==='+JSON.stringify(edited));
  assert.deepEqual(await ev('window.__model.result.parts.map(p=>p.bbox)'),evaluate(edited).parts.map(p=>p.bbox));
  const bundle=await ev('JSON.stringify(window.N0Model.bundle())');assert.equal(JSON.parse(bundle).script,edited);
  await button('Add to scene');await wait('window.__studio.S.objs.length===1');
  const before=await project();assert.equal(before.length,1);assert.equal(before[0].kind,'modelkit');assert.equal(before[0].script,edited);
  await ev('window.__studio.frameAll()');await b.sleep(500);await b.shot('/tmp/n0-variant-window-placed.png');
  // Real editor-native compressed project and restore, not a shape-only export.
  await ev('window.__studio.roundTrip()');await wait('window.__studio.S.objs.length===1');const reopened=await project();
  assert.equal(reopened[0].kind,'modelkit');assert.equal(reopened[0].script,edited);
  assert.deepEqual(reopened[0].script,before[0].script);
  const exportData=await ev('window.__studio.api.run({cmd:"export",format:"glb"})');assert.ok(exportData.base64);
  const glb=Buffer.from(exportData.base64,'base64');assert.equal(glb.readUInt32LE(),0x46546c67);assert.ok(glb.byteLength>1000);
  const check=await ev(`window.N0Model.load(${JSON.stringify(bundle)})`);assert.ok(check.ok);
  await wait('window.__model.src==='+JSON.stringify(edited));
  assert.deepEqual(await ev('window.__model.result.parts.map(p=>p.bbox)'),evaluate(edited).parts.map(p=>p.bbox));
  assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
  console.log('PASS: actual 3D Model grouped families, source selection, real width control, Add to scene, native ZIP save/reopen and actual GLB export. '+glb.byteLength+' bytes.');
}finally{b.close();}
