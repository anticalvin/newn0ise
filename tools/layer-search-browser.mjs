// Real local editor, generated neutral nested GLB, desktop mouse/keyboard and
// emulated phone touch. Run after npm ci and node tools/build.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {launch} from './cdp.mjs';
const require=createRequire(import.meta.url),version=require('../node_modules/three/package.json').version;
const html=readFileSync(new URL('../3d.html',import.meta.url),'utf8'),pin='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pin));const candidate=html.split(pin).join('/node_modules/three/');
// Runtime.evaluate receives JavaScript source, not a CSS selector literal.
// Serialize once so embedded quotes survive the host string boundary.
const activeLayers='#pane_scene:not([hidden]) .scene-page:not([hidden]) .layersec';
const layerSummary='#pane_scene:not([hidden]) .scene-page:not([hidden]) .scene-group:has(> .layersec) > summary';
const layerTarget=s=>activeLayers+' '+s;
const labelSelector=layerTarget('.led input[aria-label="Layer name"]');
const labelExpr='document.querySelector('+JSON.stringify(labelSelector)+')';
assert.equal(new Function('document','return '+labelExpr)({querySelector:x=>x}),labelSelector,'selector expression preflight');
for(const phone of [false,true]){
 const b=await launch({width:phone?390:1320,height:phone?844:900,mobile:phone,request(q,r){if(q.url.split('?')[0]!=='/3d.html')return false;r.writeHead(200,{'content-type':'text/html'});r.end(candidate);return true;}});
 const evaluate=async expr=>{
   // Avoid treating a Runtime.evaluate syntax/exception string as a false
   // condition until the timeout. Every fixture expression is a JS expression.
   try{new Function('return ('+expr+');');}catch(e){throw Error('Invalid fixture expression: '+expr+' : '+e.message);}
   const result=await b.eval(expr);
   if(typeof result==='string'&&result.startsWith('threw:'))throw Error('Runtime.evaluate failed: '+expr+' : '+result);
   return result;
 };
 const wait=async(expr,ms=25000)=>{const end=Date.now()+ms;do{if(await evaluate('Boolean('+expr+')')===true)return;await b.sleep(100);}while(Date.now()<end);throw Error(expr+' timed out: '+JSON.stringify(b.errors));};
 const click=async selector=>{
   const js=`(()=>{
     const candidates=[...document.querySelectorAll(${JSON.stringify(selector)})];
     const available=e=>{
       if(e.closest('[hidden],[inert]')||!e.getClientRects().length)return false;
       for(let n=e;n;n=n.parentElement){
         const cs=getComputedStyle(n);if(cs.display==='none'||cs.visibility==='hidden')return false;
         if(n.tagName==='DETAILS'&&!n.open&&!n.querySelector(':scope > summary')?.contains(e))return false;
       }
       return true;
     };
     const e=candidates.find(available)||candidates[0];if(!e)return null;
     const ready=available(e);
     if(ready)e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
     const r=e.getBoundingClientRect(),view=[0,0,innerWidth,innerHeight],parents=[];
     for(let n=e;n;n=n.parentElement){
       const q=n.getBoundingClientRect(),cs=getComputedStyle(n);
       if(n!==e&&/(auto|scroll|hidden|clip)/.test(cs.overflowX)){view[0]=Math.max(view[0],q.left);view[2]=Math.min(view[2],q.right);}
       if(n!==e&&/(auto|scroll|hidden|clip)/.test(cs.overflowY)){view[1]=Math.max(view[1],q.top);view[3]=Math.min(view[3],q.bottom);}
       parents.push({node:n.tagName+(n.id?'#'+n.id:''),className:String(n.className).slice(0,80),rect:[q.x,q.y,q.width,q.height],overflow:[cs.overflowX,cs.overflowY],scroll:[n.scrollLeft,n.scrollTop,n.scrollWidth,n.scrollHeight],visibility:cs.visibility,details:n.tagName==='DETAILS'?{open:n.open,summary:n.querySelector(':scope > summary')?.textContent}:undefined});
     }
     const left=Math.max(r.left,view[0]),right=Math.min(r.right,view[2]),top=Math.max(r.top,view[1]),bottom=Math.min(r.bottom,view[3]);
     const points=[[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5]];
     let x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y),ok=false;
     if(ready&&right-left>=8&&bottom-top>=8){
       for(const [fx,fy] of points){
         const tx=left+(right-left)*fx,ty=top+(bottom-top)*fy,h=document.elementFromPoint(tx,ty);
         if(h&&(h===e||e.contains(h))){x=tx;y=ty;hit=h;ok=true;break;}
       }
     }
     return {x,y,w:r.width,h:r.height,ok,ready,count:candidates.length,hit:hit?.outerHTML?.slice(0,160),view,parents:ok?undefined:parents};
   })()`;
   let p;for(let i=0;i<20;i++){p=await evaluate(js);if(p?.ok)break;await b.sleep(150);}
   assert.ok(p?.ok,selector+' is covered: '+JSON.stringify(p));
   if(phone){await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(p.x),y:Math.round(p.y)}]});await b.sleep(70);await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else await b.click(p.x,p.y);
 };
 const layerState=()=>evaluate(`(()=>{
   const nodes=[...document.querySelectorAll(${JSON.stringify(activeLayers)})],s=nodes[0],d=s?.closest('details');
   const blocked=[];for(let n=s;n;n=n.parentElement)if(n.tagName==='DETAILS'&&!n.open)blocked.push(n.querySelector(':scope > summary')?.textContent);
   return {count:nodes.length,exists:!!s,open:!!s&&blocked.length===0,blocked,summary:d?.querySelector(':scope > summary')?.textContent,sheet:document.body.dataset.stageIdx,scroll:document.getElementById('sheet')?.scrollTop};
 })()`);
 const ensureLayersOpen=async()=>{
   for(let attempt=0;attempt<3;attempt++){
     const state=await layerState();
     assert.equal(state.count,1,'expected exactly one Layers section in the active scene inspector: '+JSON.stringify(state));
     if(state.open)return;
     assert.equal(state.summary,'Layers','expected existing Layers disclosure: '+JSON.stringify(state));
     // Closed <details> descendants can report nonempty rectangles without being
     // painted. Open the actual disclosure by a genuine tap/click, not a DOM toggle.
     await click(layerSummary);
     const end=Date.now()+3500;
     do{const next=await layerState();if(next.open)return;await b.sleep(100);}while(Date.now()<end);
   }
   throw Error('Layers disclosure failed to open through genuine input: '+JSON.stringify(await layerState()));
 };
 const layerClick=async s=>{await ensureLayersOpen();await click(layerTarget(s));};
 const native=()=>evaluate(`(async()=>{const f=await window.__studio.projectFiles();return JSON.parse(new TextDecoder().decode(f.files['project.json'])).items;})()`);
 const exportHash=async()=>{const r=await evaluate('window.__studio.api.run({cmd:"export",format:"glb"})');assert.ok(r?.base64,'real GLB API export failed: '+JSON.stringify(r).slice(0,180));return createHash('sha256').update(Buffer.from(r.base64,'base64')).digest('hex');};
 const input='.lsearch input';
 const setQuery=async q=>{await layerClick(input);await b.send('Input.insertText',{text:q});};
 const names=()=>evaluate('Array.from(document.querySelectorAll('+JSON.stringify(layerTarget('.lrow .ln span:first-child'))+'),e=>e.textContent)');
 try{
  await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});
  await b.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}"});
  assert.equal(await b.open('/3d.html','!!window.__studio'),true);
  assert.equal(await evaluate('!!(window.__renderer.ok&&window.__renderer.webgl===2)'),true,'actual WebGL2 required');
  if(await evaluate('!!document.querySelector("#launch:not([hidden])")'))await click('#launchx');
  const seed=await evaluate(`(async()=>{const T=await import('three'),{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const root=new T.Group();root.name='Fixture';let G=root;for(const name of ['Shell','Rear','Inner','Bracket']){const n=new T.Group();n.name=name;G.add(n);G=n;}
    const geo=new T.BoxGeometry(.12,.12,.12),mat=new T.MeshStandardMaterial({name:'OrdinarySteel',color:0x777788}),special=new T.MeshStandardMaterial({name:'NeedleBrassOnly',color:0xff9922});
    for(let i=0;i<62;i++){const m=new T.Mesh(geo,mat);m.name='Seam_'+String(i).padStart(2,'0');m.position.set((i%8)*.16,Math.floor(i/8)*.16,0);G.add(m);}
    const m=new T.Mesh(geo,special);m.name='NeedleWeld';m.position.z=.12;G.add(m);
    const buf=await new Promise((res,rej)=>new GLTFExporter().parse(root,res,rej,{binary:true}));const data=btoa(String.fromCharCode(...new Uint8Array(buf)));
    const s=window.__studio;await s.api.run({cmd:'add',data,filename:'Layer-fixture.glb',name:'Layer-fixture',pos:[0,0,0]});return s.S.objs.length;})()`);
  assert.equal(seed,1,'synthetic GLB import');
  await b.sleep(750);
  // Open the existing Layers disclosure using genuine touch/mouse if folded.
  await evaluate(`(()=>{window.__studio.selectObj(window.__studio.S.objs[0].id);if(window.__sheet.idx<3)window.__sheet.setIdx(3);return true;})()`);
  await wait('!!document.querySelector('+JSON.stringify(layerTarget('.lrow'))+')');
  await ensureLayersOpen();
  assert.ok((await layerState()).open,'Layers must really be open before taking the baseline');
  assert.ok(!(await names()).includes('NeedleWeld'),'default collapsed hierarchy must hide deep leaf before search');
  const before=await native(),hash=await exportHash();
  const original=await evaluate(`(()=>{const o=window.__studio.S.objs[0];return JSON.stringify([o.meta.layers||null,o.root.toJSON()]);})()`);
  await setQuery('seam');
  await wait('document.querySelectorAll('+JSON.stringify(layerTarget('.lmatch'))+').length===48');
  assert.ok((await evaluate('document.querySelector('+JSON.stringify(layerTarget('.lsearch-status'))+').textContent')).includes('62'));
  assert.ok((await evaluate('document.querySelector('+JSON.stringify(layerTarget('.lsearch-nav .btn:last-child'))+')?.getBoundingClientRect().height'))>=44);
  await layerClick('[data-layer-page=next]');await wait('document.querySelectorAll('+JSON.stringify(layerTarget('.lmatch'))+').length===14');
  assert.ok((await names()).includes('Seam_61'));assert.ok(!(await names()).includes('Seam_00'));
  await layerClick('.lsearch .btn');await wait('document.querySelectorAll('+JSON.stringify(layerTarget('.lmatch'))+').length===0');
  assert.ok(!(await names()).includes('NeedleWeld'),'clear returns original tree collapse state');
  await setQuery('needlebrassonly');
  await wait('document.querySelectorAll('+JSON.stringify(layerTarget('.lmatch'))+').length===1');assert.deepEqual(await names(),['NeedleWeld']);
  if(!phone){await b.tap('Enter');assert.equal(await evaluate('document.activeElement?.classList.contains("ln")'),true,'keyboard Enter focuses matching result');await b.tap('Enter');}
  else await layerClick('.lmatch .ln');
  const selected=()=>evaluate(labelExpr+'?.value||null');
  try{await wait('!!'+labelExpr);}catch(e){
    const state=await evaluate('({selected:window.__kit.state.sel,active:document.activeElement?.outerHTML?.slice(0,200),row:document.querySelector(".lmatch")?.outerHTML?.slice(0,300)})');
    throw Error(e.message+' : '+JSON.stringify(state));
  }
  assert.equal(await selected(),'NeedleWeld');
  if(!phone){
    // Space is also a global compare-view shortcut. It must activate selection
    // exactly once, rather than reach the viewport or toggle twice.
    await b.tap(' ');await wait('!'+labelExpr);
    await b.tap(' ');await wait('!!'+labelExpr);
    assert.equal(await selected(),'NeedleWeld');assert.equal(await evaluate('!!window.__studio.S.hold'),false);
  }
  assert.deepEqual(await native(),before,'selecting a result must not alter saved items');
  assert.equal(await exportHash(),hash,'selection must not add view bookkeeping to GLB');
  // The selected part is real; isolation must affect only temporary view.
  await layerClick('.lmatch .li');await wait('window.__studio.inspection.part?.node?.name==="NeedleWeld"');
  assert.equal(await evaluate(`(()=>{const s=window.__studio,o=s.S.objs[0];let full=0,view=0;o.root.traverse(n=>{if(n.isMesh){full++;if(s.inspection.nodeVisible(o,n))view++;}});return full===63&&view===1;})()`),true);
  assert.deepEqual(await native(),before);
  assert.equal(await exportHash(),hash,'search and inspect must preserve byte-identical full GLB');
  assert.equal(await evaluate(`(()=>{const o=window.__studio.S.objs[0];return JSON.stringify([o.meta.layers||null,o.root.toJSON()]);})()`),original,'search/selection/solo must not mutate authored model');
  await layerClick('.lmatch .li');await wait('!window.__studio.inspection.part');
  if(phone)await layerClick('.lsearch .btn');else{await layerClick(input);await b.tap('Escape');}
  await wait('document.querySelector('+JSON.stringify(layerTarget(input))+').value===""');
  assert.ok(!(await names()).includes('NeedleWeld'),'clear preserves collapse');
  assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
  console.log('PASS '+(phone?'touch':'desktop keyboard/mouse')+' nested material search, bounded 48/14 results, selected/isolated exact part, native and full GLB unchanged');
 }finally{b.close();}
}
