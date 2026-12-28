// Real Model editor, actual desktop mouse/keyboard and emulated phone touch.
// All source and export bytes here are generated test data, not user projects.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {launch} from './cdp.mjs';
import {evaluate as modelEvaluate,toGLB,rewriteRecipeParameters} from '../src/model/index.js';
const require=createRequire(import.meta.url),version=require('../node_modules/three/package.json').version;
const html=readFileSync(new URL('../3d.html',import.meta.url),'utf8'),pin='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pin));const candidate=html.split(pin).join('/node_modules/three/');
const src='# exact test recipe\nunits("mm")\nwidth = 2e2  # @param 100 400 25\ndivisor = 2 # @param 1 4 .5\nbody = box(width,50/(divisor-1),30) | mat("paint","#218275")\n';
const edited=rewriteRecipeParameters(src,{width:225,divisor:2.5}).source;
const expectedGLB=source=>Buffer.from(toGLB(modelEvaluate(source)));
function splitGLB(b){
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const n=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a);
 const offset=20+n,len=b.readUInt32LE(offset);assert.equal(b.readUInt32LE(offset+4),0x004e4942);assert.equal(offset+8+len,b.length);
 return {json:JSON.parse(b.subarray(20,offset).toString()),bin:b.subarray(offset+8)};
}
function crossEngineExactExceptConversion(actual,expected){
 const a=splitGLB(actual),e=splitGLB(expected);
 // Node 22 and newer V8 disagree in Math.pow's sRGB -> linear rounding by one
 // double ULP for baseColorFactor blue: .17788841598362912 vs .17788841598362914.
 // The CI SHA mismatch was reproduced by changing that value alone, with an
 // identical BIN chunk. Allow only sub-femtounit RGB conversion drift; all
 // remaining descriptors and EVERY position/normal/index byte must match.
 assert.equal(a.json.materials.length,e.json.materials.length);let max=0;
 for(let i=0;i<a.json.materials.length;i++){
  const x=a.json.materials[i].pbrMetallicRoughness.baseColorFactor,y=e.json.materials[i].pbrMetallicRoughness.baseColorFactor;
  assert.equal(x.length,4);assert.equal(y.length,4);assert.equal(x[3],y[3]);
  for(let k=0;k<3;k++){assert.ok(Number.isFinite(x[k])&&Number.isFinite(y[k]));const delta=Math.abs(x[k]-y[k]);max=Math.max(max,delta);assert.ok(delta<=1e-15,'unexpected cross-engine PBR RGB drift '+delta);x[k]=y[k];}
 }
 assert.deepEqual(a.json,e.json,'all non-RGB descriptors and accessors must match exactly');assert.deepEqual(a.bin,e.bin,'all binary geometry and indices must match exactly');
 return max;
}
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

 const panel='.mk-params',toggle=panel+' .mk-p-toggle',apply=panel+' .mk-p-apply',reset=panel+' .mk-p-reset';
 const getSource=()=>evaluate('window.__model.src'),getBundle=()=>evaluate('JSON.stringify(window.N0Model.bundle())');
 const input=name=>panel+' input[data-parameter='+name+']';
 const value=name=>evaluate('document.querySelector('+JSON.stringify(input(name))+').value');
 const setValue=async(name,text)=>{
  await click(input(name));await wait('document.activeElement===document.querySelector('+JSON.stringify(input(name))+')');
  // Native select-all and IME text insertion work in both actual CDP input modes.
  for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,modifiers:2,key:'a',code:'KeyA',windowsVirtualKeyCode:65});
  await b.send('Input.insertText',{text});await wait('document.querySelector('+JSON.stringify(input(name))+').value==='+JSON.stringify(text));
 };
 const button=async label=>{
  const tagged=await evaluate(`(()=>{const b=[...document.querySelectorAll('.mk .mk-row button')].find(e=>e.textContent.trim()===${JSON.stringify(label)});if(!b)return false;b.dataset.recipeFixtureButton=${JSON.stringify(label)};return true;})()`);
  assert.equal(tagged,true,'missing real Model button '+label);await click('[data-recipe-fixture-button='+JSON.stringify(label)+']');
 };
 const browserExpectedGLB=async source=>{
  // Independent native source evaluator/exporter, running in the same actual
  // browser engine as the built bundle. No UI source, result or scene mutation.
  const base64=await evaluate(`(async()=>{const {evaluate}=await import('/src/model/eval.js'),{toGLB}=await import('/src/model/export.js'),r=evaluate(${JSON.stringify(source)});if(!r.ok)throw Error(JSON.stringify(r.errors));const a=toGLB(r);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s);})()`);
  return Buffer.from(base64,'base64');
 };
 const capture=async label=>{
  await evaluate('window.__recipeDownload=null');
  // Scrolling a distant Model export control into the mobile inspector sheet
  // may consume the first touch to end scrolling. Re-tap the genuine, visible
  // button only if no export Blob has arrived; never use a programmatic click.
  for(let attempt=0;attempt<(phone?3:1);attempt++){
   await button(label);
   const until=Date.now()+1200;while(Date.now()<until&&!await evaluate('!!window.__recipeDownload'))await b.sleep(100);
   if(await evaluate('!!window.__recipeDownload'))break;
  }
  await wait('!!window.__recipeDownload');
  const d=await evaluate('window.__recipeDownload');return {mime:d.type,bytes:Buffer.from(d.base64,'base64')};
 };
 try{
  await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});
  await b.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}"});
  assert.equal(await b.open('/3d.html','!!(window.__studio&&window.__model&&window.N0Model)'),true);
  assert.equal(await evaluate('!!(window.__renderer.ok&&window.__renderer.webgl===2)'),true,'actual WebGL2 required');
  if(await evaluate('!!document.querySelector("#launch:not([hidden])")'))await click('#launchx');
  assert.equal(await evaluate(`(async()=>{await window.__studio.api.run({cmd:'add',type:'cube',name:'Protected scene cube',pos:[2,0,0]});return window.__studio.S.objs.length;})()`),1);
  await wait('!window.__studio.S.needFrame');await b.sleep(650);
  await evaluate(`(()=>{window.__setTab('model');if(${phone})window.__sheet.setIdx(3);window.__model.setSource(${JSON.stringify(src)},'Recipe fixture');return true;})()`);
  await wait('window.__model.result?.ok&&window.__model.result.parts.length===1');await b.sleep(650);
  const before=await native(),beforeHash=await hash(),beforeBundle=await getBundle();
  const beforeResult=await evaluate('window.__model.result.parts.map(p=>p.bbox)');
  // Capture the actual Model export Blob at the existing download boundary.
  // Suppress only its test download navigation, not export computation.
  await evaluate(`(()=>{const make=URL.createObjectURL.bind(URL),aClick=HTMLAnchorElement.prototype.click;URL.createObjectURL=blob=>{if(blob.type==='model/gltf-binary'||blob.type==='application/json'){blob.arrayBuffer().then(buf=>{const a=new Uint8Array(buf);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));window.__recipeDownload={type:blob.type,base64:btoa(s)};});}return make(blob);};HTMLAnchorElement.prototype.click=function(){if(!this.download)return aClick.call(this);};return true;})()`);
  const baselineGLB=await capture('GLB');assert.equal(baselineGLB.mime,'model/gltf-binary');assert.deepEqual(baselineGLB.bytes,await browserExpectedGLB(src),'baseline actual browser export exact');
  for(let i=0;i<3&&!(await evaluate('document.querySelector(".mk-p-toggle").getAttribute("aria-expanded")==="true"'));i++){await click(toggle);await b.sleep(300);}
  await wait('document.querySelector(".mk-p-toggle").getAttribute("aria-expanded")==="true"&&document.querySelectorAll(".mk-p-list input").length===2');
  assert.equal(await value('width'),'200');assert.equal(await value('divisor'),'2');
  await click(panel+' button[aria-label="Increase width"]');await wait('document.querySelector(".mk-p-list input[data-parameter=width]").value==="225"');
  await setValue('divisor','2.5');assert.equal(await getSource(),src);assert.deepEqual(await evaluate('window.__model.result.parts.map(p=>p.bbox)'),beforeResult);
  assert.equal(await evaluate('document.querySelector(".mk-p-apply").disabled'),false);
  await click(apply);await wait('window.__model.src==='+JSON.stringify(edited));
  assert.equal(await evaluate('document.querySelector(".mk-ta").value'),edited);assert.equal(await value('width'),'225');assert.equal(await value('divisor'),'2.5');
  const observed=await evaluate('window.__model.result.parts.map(p=>p.bbox)');assert.deepEqual(observed,modelEvaluate(edited).parts.map(p=>p.bbox));assert.notDeepEqual(observed,beforeResult);
  assert.equal(JSON.parse(await getBundle()).script,edited);assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);
  assert.equal(await evaluate(`window.N0Model.rewriteParameters(${JSON.stringify(src)},{width:225,divisor:2.5}).source`),edited);
  // Export actual draft, then restore exact source and geometry in one Undo/Redo.
  const glb=await capture('GLB');assert.equal(glb.mime,'model/gltf-binary');assert.deepEqual(glb.bytes,await browserExpectedGLB(edited),'actual browser GLB equals independent same-engine exporter byte for byte');
  const drift=crossEngineExactExceptConversion(glb.bytes,expectedGLB(edited));console.log('Cross-engine GLB binary/descriptors exact; max sRGB linear drift '+drift);
  const bundle=await capture('Bundle');assert.equal(bundle.mime,'application/json');assert.equal(JSON.parse(bundle.bytes.toString()).script,edited);
  await button('Undo');await wait('window.__model.src==='+JSON.stringify(src));assert.equal(await getBundle(),beforeBundle);assert.deepEqual(await evaluate('window.__model.result.parts.map(p=>p.bbox)'),beforeResult);assert.equal(await value('width'),'200');assert.deepEqual((await capture('GLB')).bytes,baselineGLB.bytes,'Undo restores exact baseline GLB bytes');
  await button('Redo');await wait('window.__model.src==='+JSON.stringify(edited));assert.deepEqual(await evaluate('window.__model.result.parts.map(p=>p.bbox)'),observed);assert.deepEqual((await capture('GLB')).bytes,glb.bytes,'Redo restores exact edited GLB bytes');
  // Out-of-range input cannot apply. An in-range but unbuildable candidate does
  // not modify source, result or history. Discard is not an Undo step.
  await setValue('divisor','9');assert.equal(await evaluate('document.querySelector(".mk-p-apply").disabled'),true);assert.equal(await getSource(),edited);
  await click(reset);await wait('document.querySelector(".mk-p-list input[data-parameter=divisor]").value==="2.5"');
  await setValue('divisor','1');await click(apply);await wait('document.querySelector(".mk-p-status").textContent.includes("Division by zero")');
  assert.equal(await getSource(),edited);assert.deepEqual(await evaluate('window.__model.result.parts.map(p=>p.bbox)'),observed);
  await click(reset);await wait('document.querySelector(".mk-p-list input[data-parameter=divisor]").value==="2.5"');
  await button('Undo');await wait('window.__model.src==='+JSON.stringify(src));await button('Redo');await wait('window.__model.src==='+JSON.stringify(edited));
  assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);
  // Explicit placement, not changing values, is what modifies native project.
  await button('Add to scene');await wait('window.__studio.S.objs.length===2');
  const placed=await native();assert.equal(placed.length,2);assert.equal(placed.find(p=>p.kind==='modelkit').script,edited);assert.deepEqual(placed[0],before[0]);assert.notEqual(await hash(),beforeHash);
  assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
  console.log('PASS '+(phone?'touch':'desktop')+' actual recipe controls, unchanged draft until Apply, strict validation, failed build, exact Undo/Redo and source plus GLB/Bundle, explicit native placement');
 }finally{b.close();}
}
