// Actual built editor, genuine mouse/keyboard and emulated touch; generated
// native recipes only. No user files, accounts or actual downloads.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {launch} from './cdp.mjs';
import {evaluate as modelEvaluate} from '../src/model/eval.js';
import {modelDiff as nativeDiff} from './model-diff.mjs';
const require=createRequire(import.meta.url),version=require('../node_modules/three/package.json').version;
const html=readFileSync(new URL('../3d.html',import.meta.url),'utf8'),pin='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pin));const candidate=html.split(pin).join('/node_modules/three/');
const src='units("mm")\npanel = poly([[0,0],[100,0],[100,100],[60,77],[40,100],[0,100]]) | extrude(8) | mat("paint","#3c6356",roughness=.32,metallic=.48)\ntrim = box(10,4,2) | move(120,0,0) | mat("steel")\nold_piece = box(4) | move(130,0,0)';
const edited=src.replace('[60,77]','[60,70]').replace('#3c6356','#214e70').replace('roughness=.32','roughness=.57').replace('old_piece','new_piece').replace('box(4)','box(6)');
const expected=nativeDiff(modelEvaluate(src),modelEvaluate(edited));
for(const phone of [false,true]){
 const b=await launch({width:phone?390:1320,height:phone?844:900,mobile:phone,request(q,r){if(q.url.split('?')[0]!=='/3d.html')return false;r.writeHead(200,{'content-type':'text/html'});r.end(candidate);return true;}});
 const evaluate=async expr=>{new Function('return ('+expr+');');const result=await b.eval(expr);if(typeof result==='string'&&result.startsWith('threw:'))throw Error(expr+' : '+result);return result;};
 const wait=async(expr,ms=35000)=>{const end=Date.now()+ms;do{if(await evaluate('Boolean('+expr+')')===true)return;await b.sleep(100);}while(Date.now()<end);throw Error(expr+' timed out: '+JSON.stringify(b.errors));};
 const click=async selector=>{
  const js=`(()=>{const all=[...document.querySelectorAll(${JSON.stringify(selector)})],visible=e=>{if(!e.getClientRects().length||e.closest('[hidden],[inert]'))return false;for(let n=e;n;n=n.parentElement){if(getComputedStyle(n).visibility==='hidden'||getComputedStyle(n).display==='none')return false;if(n.tagName==='DETAILS'&&!n.open&&!n.querySelector(':scope > summary')?.contains(e))return false;}return true;},e=all.find(visible)||all[0];if(!e)return null;if(visible(e))e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect(),points=[[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5]],hits=[];for(const [u,v] of points){const x=r.left+r.width*u,y=r.top+r.height*v,h=document.elementFromPoint(x,y);if(visible(e)&&h&&(h===e||e.contains(h)))return {ok:true,x,y,w:r.width,h:r.height};hits.push(h?.outerHTML?.slice(0,120));}return {ok:false,rect:[r.x,r.y,r.width,r.height],hits,open:e.closest('details')?.open,stage:document.body.dataset.stageIdx};})()`;
  let p;for(let i=0;i<20;i++){p=await evaluate(js);if(p?.ok)break;await b.sleep(150);}assert.ok(p?.ok,selector+' is covered: '+JSON.stringify(p));
  if(phone){await b.sleep(140);p=await evaluate(js);assert.ok(p?.ok,selector+' lost touch target after settling: '+JSON.stringify(p));await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(p.x),y:Math.round(p.y)}]});await b.sleep(65);await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else await b.click(p.x,p.y);
 };
 const native=()=>evaluate(`(async()=>JSON.parse(new TextDecoder().decode((await window.__studio.projectFiles()).files['project.json'])).items)()`);
 const hash=async()=>{const r=await evaluate('window.__studio.api.run({cmd:"export",format:"glb"})');assert.ok(r?.base64);return createHash('sha256').update(Buffer.from(r.base64,'base64')).digest('hex');};
 const cam=()=>evaluate('({p:window.__studio.camera.position.toArray(),t:window.__studio.controls.target.toArray(),near:window.__studio.camera.near,far:window.__studio.camera.far,sel:window.__studio.S.sel})');

 const panel='.mk-compare',toggle=panel+' .mk-c-toggle',pinButton=panel+' .mk-c-pin',runButton=panel+' .mk-c-run',renderButton=panel+' .mk-c-render',query=panel+' input[type=search]';
 const active=async(selector,condition)=>{
  for(let i=0;i<(phone?3:1);i++){
   if(await evaluate('Boolean('+condition+')'))return;
   await click(selector);const until=Date.now()+1300;
   do{if(await evaluate('Boolean('+condition+')'))return;await b.sleep(100);}while(Date.now()<until);
   if(await evaluate('Boolean(document.querySelector('+JSON.stringify(selector)+')?.disabled)'))break;
  }
  await wait(condition);
 };
 const setText=async(selector,value)=>{
  await active(selector,'document.activeElement===document.querySelector('+JSON.stringify(selector)+')');
  for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,modifiers:2,key:'a',code:'KeyA',windowsVirtualKeyCode:65});
  await b.send('Input.insertText',{text:value});await wait('document.querySelector('+JSON.stringify(selector)+').value==='+JSON.stringify(value));
 };
 const button=async label=>{
  const tagged=await evaluate(`(()=>{const b=[...document.querySelectorAll('.mk .mk-row button')].find(e=>e.textContent.trim()===${JSON.stringify(label)});if(!b)return false;b.dataset.compareFixtureButton=${JSON.stringify(label)};return true;})()`);
  assert.equal(tagged,true,'missing real Model button '+label);return '[data-compare-fixture-button='+JSON.stringify(label)+']';
 };
 const modelHash=()=>evaluate(`(async()=>{const {toGLB}=await import('/src/model/export.js');const bytes=toGLB(window.__model.result);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');})()`);
 const canvasHash=()=>evaluate(`(async()=>{const c=document.querySelector('.mk-c-picture'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),x=>x.toString(16).padStart(2,'0')).join('');})()`);
 try{
  await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});await b.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}"});
  assert.equal(await b.open('/3d.html','!!(window.__studio&&window.__model&&window.N0Model)'),true);
  assert.equal(await evaluate('!!(window.__renderer.ok&&window.__renderer.webgl===2)'),true,'actual WebGL2 required');
  if(await evaluate('!!document.querySelector("#launch:not([hidden])")'))await click('#launchx');
  assert.equal(await evaluate(`(async()=>{await window.__studio.api.run({cmd:'add',type:'cube',name:'Protected scene cube',pos:[2,0,0]});return window.__studio.S.objs.length;})()`),1);
  await wait('!window.__studio.S.needFrame');await b.sleep(650);
  await evaluate(`(()=>{window.__setTab('model');if(${phone})window.__sheet.setIdx(3);window.__model.setSource(${JSON.stringify(src)},'Baseline fixture');return true;})()`);
  await wait('window.__model.result?.ok&&window.__model.result.parts.length===3');await b.sleep(650);
  const before=await native(),beforeHash=await hash(),beforeBundle=await evaluate('JSON.stringify(window.N0Model.bundle())'),beforeModel=await modelHash(),beforeCam=await cam();
  await active(toggle,'document.querySelector(".mk-c-toggle").getAttribute("aria-expanded")==="true"');
  await active(pinButton,'window.__model.comparison.baseline?.label==="Baseline fixture"');
  assert.equal(await evaluate('JSON.stringify(window.N0Model.bundle())'),beforeBundle);assert.equal(await modelHash(),beforeModel);assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);
  assert.deepEqual(await cam(),beforeCam);
  await active(runButton,'window.__model.comparison.report?.summary.unchanged===3');
  assert.equal(await evaluate('window.__model.comparison.report.changes.length'),0);
  // User edits the actual native source textarea. Live build must invalidate
  // the old comparison immediately, but retain the ephemeral pinned baseline.
  await setText('.mk-ta',edited);
  await wait('window.__model.src==='+JSON.stringify(edited)+'&&window.__model.result.ok&&window.__model.result.parts.some(p=>p.name==="new_piece")');
  assert.equal(await evaluate('window.__model.comparison.report===null&&window.__model.comparison.baseline?.label==="Baseline fixture"'),true);
  const editedBundle=await evaluate('JSON.stringify(window.N0Model.bundle())'),editedModel=await modelHash(),editedCam=await cam();
  assert.notEqual(editedModel,beforeModel);
  await active(runButton,'window.__model.comparison.report?.summary.modified===1');
  const report=await evaluate('window.__model.comparison.report');
  assert.deepEqual(report,expected,'built browser semantic descriptors/fingerprints must match native CLI for this fixture');
  const sourceOracle=await evaluate(`(async()=>{const {evaluate}=await import('/src/model/eval.js'),{modelDiff}=await import('/src/model/model-diff-core.js');return modelDiff(evaluate(${JSON.stringify(src)}),evaluate(${JSON.stringify(edited)}));})()`);
  assert.deepEqual(report,sourceOracle);
  await setText(query,'panel');await wait('document.querySelectorAll(".mk-c-list button").length===1');
  await active(panel+' button[data-part=panel]','window.__model.comparison.selected==="panel"');
  assert.match(await evaluate('document.querySelector(".mk-c-detail").textContent'),/Oriented triangle set changed/);
  assert.match(await evaluate('document.querySelector(".mk-c-detail").textContent'),/paint.roughness/);
  // Real matched CPU visual, then inspect three full-resolution cells with
  // actual touch/mouse. No scene camera movement and no authored edits.
  await active(renderButton,'!!window.__model.comparison.picture');
  const pic=await evaluate('window.__model.comparison.picture'),row=pic.rows[0];
  assert.ok(row.changedPixels>0&&row.compared);assert.deepEqual(row.partsBefore,['panel']);assert.deepEqual(row.partsAfter,['panel']);
  assert.deepEqual(row.cameraBefore.target,row.cameraAfter.target);assert.equal(row.cameraBefore.verticalSpan,row.cameraAfter.verticalSpan);assert.equal(pic.orthographic,true);
  assert.equal(await evaluate(`(()=>{const c=document.querySelector('.mk-c-picture'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return !c.hidden&&c.width===384&&c.height===384&&d.some((v,i)=>i%4!==3&&v!==d[0]);})()`),true);
  const oldCell=await canvasHash();
  await active(panel+' button[data-side=after]','document.querySelector(".mk-c-picture").dataset.side==="after"');const newCell=await canvasHash();assert.notEqual(newCell,oldCell);
  await active(panel+' button[data-side=difference]','document.querySelector(".mk-c-picture").dataset.side==="difference"');const diffCell=await canvasHash();assert.notEqual(diffCell,oldCell);assert.notEqual(diffCell,newCell);
  await active(panel+' button[data-side=before]','document.querySelector(".mk-c-picture").dataset.side==="before"');assert.equal(await canvasHash(),oldCell);
  assert.equal(await evaluate('JSON.stringify(window.N0Model.bundle())'),editedBundle);assert.equal(await modelHash(),editedModel);assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);assert.deepEqual(await cam(),editedCam);
  // Deleted part renders only its baseline; never fake an RGB metric for absence.
  await setText(query,'old_piece');await wait('document.querySelectorAll(".mk-c-list button").length===1');
  await active(panel+' button[data-part=old_piece]','window.__model.comparison.selected==="old_piece"&&window.__model.comparison.picture===null');
  await active(renderButton,'!!window.__model.comparison.picture');
  const gone=await evaluate('window.__model.comparison.picture.rows[0]');assert.ok(!gone.compared);assert.equal(gone.changedPixels,null);assert.deepEqual(gone.partsBefore,['old_piece']);assert.deepEqual(gone.partsAfter,[]);
  assert.match(await evaluate('document.querySelector(".mk-compare .mk-c-body").textContent'),/part absent on one side; no RGB metric/);
  assert.equal(await modelHash(),editedModel);assert.equal(await hash(),beforeHash);
  // Invalid text must invalidate report and image without touching baseline.
  await setText('.mk-ta','bad = nonexistent(1)');await wait('!window.__model.result.ok');
  assert.equal(await evaluate('window.__model.comparison.report===null&&window.__model.comparison.picture===null&&!!window.__model.comparison.baseline&&document.querySelector(".mk-c-run").disabled'),true);
  // Compare, pin, render and selection never create script-history entries.
  await active(await button('Undo'),'window.__model.src==='+JSON.stringify(edited));assert.equal(await modelHash(),editedModel);
  await active(await button('Undo'),'window.__model.src==='+JSON.stringify(src));assert.equal(await modelHash(),beforeModel);assert.equal(await evaluate('JSON.stringify(window.N0Model.bundle())'),beforeBundle);
  await active(panel+' .mk-c-clear','window.__model.comparison.baseline===null');assert.equal(await evaluate('window.__model.comparison.report===null&&window.__model.comparison.picture===null'),true);assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);
  assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
  console.log('PASS '+(phone?'touch':'desktop')+' ephemeral baseline, real native source edit, exact semantic report, matched visual cells, absent part, stale invalidation, exact scene/camera/source/export and Undo preservation');
 }finally{b.close();}
}
