// Run after npm ci && npm run build: node tools/editor-detail-browser.mjs.
// Genuine CDP mouse/touch through the local candidate's 3D page. The pinned
// Three import uses the identical npm version locally; no accounts or user files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {launch} from './cdp.mjs';
const require=createRequire(import.meta.url), html=readFileSync(new URL('../3d.html',import.meta.url),'utf8');
const version=require('../node_modules/three/package.json').version;
const pinned='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pinned),'fixture requires the exact browser-pinned Three version');
const candidate=html.split(pinned).join('/node_modules/three/');
const close=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-6);
const stateExpr=`(()=>{const {camera:c,controls:k,S}=window.__studio,
 o=S.objs.find(q=>q.id===S.sel),g=o?.root?.geometry?.attributes?.position;
 return {p:c.position.toArray(),t:k.target.toArray(),near:c.near,far:c.far,min:k.minDistance,max:k.maxDistance,sel:S.sel,geo:g?Array.from(g.array):[],count:S.objs.length};})()`;
for(const phone of [false,true]){
 const b=await launch({width:phone?390:1320,height:phone?844:900,mobile:phone,request(q,r){
   if(q.url.split('?')[0]!=='/3d.html')return false;
   r.writeHead(200,{'content-type':'text/html'});r.end(candidate);return true;
 }});
 const wait=async(expr,ms=20000)=>{const until=Date.now()+ms;do{if(await b.eval('Boolean('+expr+')')===true)return;await b.sleep(100);}while(Date.now()<until);throw Error('Timed out: '+expr+' '+JSON.stringify(b.errors));};
 const visible=s=>`(()=>{const e=document.querySelector(${JSON.stringify(s)});return !!(e&&e.getClientRects().length&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden')})()`;
 const coord=async(selector)=>{
   const js=`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return {x,y,ok:!!hit&&(e===hit||e.contains(hit)),hit:hit?.id};})()`;
   let point;for(let i=0;i<20;i++){point=await b.eval(js);if(point?.ok)break;await b.sleep(100);}
   assert.ok(point?.ok,selector+' is covered: '+JSON.stringify(point));
   return point;
 };
 const at=async(x,y)=>{
   if(phone){await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(x),y:Math.round(y)}]});await b.sleep(70);await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else await b.click(x,y);
 };
 const click=async s=>{const {x,y}=await coord(s);await at(x,y);};
 const detail=async()=>{if(phone)await click('#bTools');await click('#bDetail');};
 const detailText=s=>`document.querySelector('#bDetail').textContent===${JSON.stringify(s)}`;
 const distance=s=>Math.hypot(...s.p.map((v,i)=>v-s.t[i]));
 const camFields=({p,t,near,far,min,max})=>({p,t,near,far,min,max});
 const sameAim=(a,c)=>close(a.p,c.p)&&close(a.t,c.t);
 const diag=(...states)=>JSON.stringify(states.map(camFields));
 try{
   await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});
   await b.send('Network.setBlockedURLs',{urls:['https://*']});
   await b.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});
   await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}`});
   assert.equal(await b.open('/3d.html','!!(window.__studio&&window.__n3)'),true,'3D candidate must boot');
   assert.equal(await b.eval('!!(window.__renderer.ok&&window.__renderer.webgl===2)'),true,'real software WebGL2 required');
   if(await b.eval(visible('#launchx')))await click('#launchx');
   await click('[data-shape="Cube"]');await wait('!window.__studio.S.needFrame&&!!window.__studio.S.sel');
   // addPrimitive deliberately schedules one narrow-canvas auto-fit at 450 ms.
   // Let that settle before taking a pre-Detail baseline on slower software GL.
   await b.sleep(650);
   const old=await b.eval(stateExpr);
   await detail();await wait(detailText('Cancel'));
   const armed=await b.eval(stateExpr);
   assert.ok(sameAim(old,armed),'Opening View/arming Detail moved camera: '+diag(old,armed));
   const aim=await b.eval(`(()=>{const {camera:c,controls:k}=window.__studio,r=document.querySelector('#gl').getBoundingClientRect(),
     v=k.target.clone().project(c),x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;
     return {x,y,hit:document.elementFromPoint(x,y)?.id};})()`);
   assert.equal(aim.hit,'gl','the selected surface must be reachable on this viewport');
   await at(aim.x,aim.y);await wait(detailText('Back view'));
   const picked=await b.eval(stateExpr);assert.ok(!close(old.t,picked.t),'ray hit actual surface, not centre');
   assert.ok(distance(picked)<distance(old),'surface inspection got closer');
   assert.equal(picked.sel,old.sel);assert.deepEqual(picked.geo,old.geo);assert.equal(picked.count,old.count);
   await detail();await wait(detailText('Detail'));const back=await b.eval(stateExpr);
   assert.ok(close(old.p,back.p)&&close(old.t,back.t),'Back view restores exact pre-Detail aim: '+diag(old,armed,picked,back));
   for(const k of ['near','far','min','max'])assert.equal(back[k],old[k],k+' '+diag(old,armed,picked,back));
   await detail();await wait(detailText('Cancel'));await b.tap('Escape');await wait(detailText('Detail'));
   // Fixture size is synthetic; invoke the normal keyboard/frame path after shrinking it.
   await b.eval(`(()=>{const s=window.__studio.S,o=s.objs.find(o=>o.id===s.sel);o.holder.scale.setScalar(.005);o.holder.updateMatrixWorld(true);return true})()`);
   await b.tap('f');const tiny=await b.eval(stateExpr),d=distance(tiny);
   assert.ok(d<.1&&tiny.min<d&&tiny.near<d,'framed a millimetre-scale selection');
   assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
   console.log('PASS '+(phone?'touch':'desktop')+': real surface pick, unchanged geometry, exact return, Escape and tiny-object frame');
 }finally{b.close();}
}
