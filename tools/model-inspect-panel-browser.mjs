// Actual built editor, real desktop mouse/keyboard and emulated phone touch.
// Generated geometry only: no user files, accounts, downloads or storage reads.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {launch} from './cdp.mjs';
const require=createRequire(import.meta.url),version=require('../node_modules/three/package.json').version;
const html=readFileSync(new URL('../3d.html',import.meta.url),'utf8'),pin='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pin));const candidate=html.split(pin).join('/node_modules/three/');
const src='units("mm")\npanel = box(200,100,50) | mat("paint", "#229955", pattern="brick", scale=20)\nfastener = cyl(5,10,24) | move(80,0,30) | mat("steel", "#aabbcc", roughness=.3, metallic=1)';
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
 const panel='.mk-inspect',panelToggle=panel+' .mk-i-toggle';
 try{
  await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});
  await b.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}"});
  assert.equal(await b.open('/3d.html','!!(window.__studio&&window.__model&&window.N0Model)'),true);
  assert.equal(await evaluate('!!(window.__renderer.ok&&window.__renderer.webgl===2)'),true,'actual WebGL2 required');
  if(await evaluate('!!document.querySelector("#launch:not([hidden])")'))await click('#launchx');
  // Seed a real protected scene object and a separate, unplaced evaluated Model.
  assert.equal(await evaluate(`(async()=>{await window.__studio.api.run({cmd:'add',type:'cube',name:'Protected scene cube',pos:[2,0,0]});return window.__studio.S.objs.length;})()`),1);
  await wait('!window.__studio.S.needFrame');await b.sleep(650);
  // Model mode is the actual editor; switch using its established page API in fixture setup.
  await evaluate(`(()=>{window.__setTab('model');if(${phone})window.__sheet.setIdx(3);window.__model.setSource(${JSON.stringify(src)},'Detail fixture');return true;})()`);
  await wait('window.__model.result?.ok&&window.__model.result.parts.length===2');
  await b.sleep(650);
  const before=await native(),beforeHash=await hash(),beforeBundle=await evaluate('JSON.stringify(window.N0Model.bundle())'),beforeCam=await cam();
  // All feature interactions below are through the real visible controls.
  for(let i=0;i<3&&!(await evaluate('document.querySelector(".mk-i-toggle").getAttribute("aria-expanded")==="true"'));i++){await click(panelToggle);await b.sleep(400);}
  await wait('document.querySelector(".mk-i-toggle").getAttribute("aria-expanded")==="true"&&!document.querySelector("#mk-inspect-body").hidden');
  await click('.mk-inspect input[type=search]');await b.send('Input.insertText',{text:'fastener'});
  await wait('document.querySelectorAll(".mk-i-parts button").length===1');
  await click('.mk-i-parts button');
  await wait('window.__model.inspector.selected===1');
  await click('.mk-i-actions .btn');await wait('window.__model.inspector.report?.name==="fastener"');
  const r=await evaluate('window.__model.inspector.report'),expected=await evaluate(`window.N0Model.inspect(${JSON.stringify(src)},{only:['fastener']}).parts[0]`);
  assert.deepEqual(r.bounds,expected.bounds);assert.equal(r.triangles,expected.triangles);assert.equal(r.materials[0].metallic,1);
  await click('.mk-i-modes button[data-mode=metallic]');await click('.mk-i-render');await wait('window.__model.inspector.picture?.mode==="metallic"');
  let pic=await evaluate('window.__model.inspector.picture');
  assert.deepEqual(pic.renderedParts,['fastener']);assert.equal(pic.camera.projection,'orthographic');assert.ok(pic.span_m<.05&&pic.span_m>0);
  assert.equal(await evaluate(`(()=>{const x=document.querySelector('.mk-i-picture'),a=x.getContext('2d').getImageData(0,0,x.width,x.height).data;let nonzero=0;for(let i=3;i<a.length;i+=4)if(a[i]>0)nonzero++;return !x.hidden&&nonzero>100&&nonzero<x.width*x.height;})()`),true,'macro canvas must contain actual rendered pixels');
  await click('.mk-i-context');await click('.mk-i-render');await wait('window.__model.inspector.picture?.renderedParts.length===2');
  const context=await evaluate('window.__model.inspector.picture');assert.equal(context.span_m,pic.span_m);assert.deepEqual(context.camera.target,pic.camera.target);
  await click('.mk-i-context');await click('.mk-i-worst');await click('.mk-i-render');await wait('Number.isInteger(window.__model.inspector.picture?.triangle)');
  const worst=await evaluate('window.__model.inspector.picture');assert.equal(worst.triangle,expected.worstTriangles[0].triangle);assert.ok(worst.span_m<=pic.span_m);
  assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);assert.equal(await evaluate('JSON.stringify(window.N0Model.bundle())'),beforeBundle);
  const afterCam=await cam();assert.equal(afterCam.sel,beforeCam.sel);assert.deepEqual(afterCam.p,beforeCam.p);assert.deepEqual(afterCam.t,beforeCam.t);assert.equal(afterCam.near,beforeCam.near);assert.equal(afterCam.far,beforeCam.far);
  // Rebuild from a new invalid script through actual model API; stale report/image must vanish.
  await evaluate('window.__model.setSource("bad = nonexistent(1)")');await wait('!window.__model.result.ok&&window.__model.inspector.report===null&&window.__model.inspector.picture===null&&document.querySelector(".mk-i-picture").hidden');
  assert.deepEqual(await native(),before);assert.equal(await hash(),beforeHash);
  assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
  console.log('PASS '+(phone?'touch':'desktop')+' actual Model part metrics, channel macro, context, triangle crop, canvas pixels, invalidation, exact scene/export/camera preservation');
 }finally{b.close();}
}
