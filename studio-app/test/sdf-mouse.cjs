/* SDF parts with the mouse: click a part in the scene to select it, drag its gizmo to move it, keys act on the part, whole-shape mode returns the object gizmo.
   Run: node studio-app/test/serve.cjs 8797 &  BASE=http://127.0.0.1:8797/ node studio-app/test/sdf-mouse.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8797/';
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const p=await(await b.newContext({viewport:{width:1100,height:800}})).newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html');await p.waitForFunction(()=>window.n0&&window.__studio&&window.__sdfParts,null,{timeout:120000});await p.waitForTimeout(1500);
  await p.getByText('Skip, go to the editor').click().catch(()=>{});await p.waitForTimeout(500);
  const lamp={sdf:1,res:40,materials:[{name:'brass',color:'#b08d57'}],tree:{t:'union',k:.05,children:[
    {t:'cylinder',r:.28,h:.06,name:'base',pos:[0,.03,0]},{t:'capsule',h:.9,r:.05,name:'stem',pos:[0,.5,0]},{t:'sphere',r:.14,name:'bulb',pos:[0,1.1,0]}]}};
  const id=await p.evaluate(async l=>{const r=await window.n0.run({cmd:'sdf',op:'add',recipe:l,name:'Lamp'});return r.id;},lamp);
  await p.evaluate(id=>window.__studio.selectObj(id),id);await p.waitForTimeout(1200);
  ok(await p.evaluate(()=>window.__sdfParts.active&&!!window.__sdfParts.gizmo.object),'selecting an SDF shape puts a gizmo on a part');
  const recipe=()=>p.evaluate(id=>window.__sdfo.recipeOf(window.__studio.S.objs.find(o=>o.id===id)),id);
  const screen=(x,y,z)=>p.evaluate(([x,y,z])=>{const {camera}=window.__cam,o=window.__studio.S.objs[0],V=camera.position.constructor;const v=new V(x,y,z);o.root.updateMatrixWorld(true);v.applyMatrix4(o.root.matrixWorld).project(camera);const r=document.querySelector('canvas:not(.l3d)').getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},[x,y,z]);
  const settle=async()=>{let last='';for(let i=0;i<30;i++){const c=await p.evaluate(()=>window.__cam.camera.position.toArray().map(v=>v.toFixed(3)).join());if(c===last)return;last=c;await p.waitForTimeout(250);}};
  const selName=()=>p.evaluate(()=>{const b=[...document.querySelectorAll('#panes .olist button.pri')].map(x=>x.textContent);return b.join('|');});
  // frame the object so every part is on screen
  await p.evaluate(()=>window.__studio.frameAll&&window.__studio.frameAll());await settle();
  // click the bulb with a real mouse
  await settle();let [x,y]=await screen(0,1.1,0.14);await p.mouse.click(x,y);await p.waitForTimeout(500);
  ok(/Sphere|bulb/i.test(await selName()),'clicking the bulb selects it ('+await selName()+')');
  ok(await p.evaluate(id=>window.__studio.S.sel===id,id),'the shape itself stays selected');
  await settle();[x,y]=await screen(0.18,0.06,0.05);await p.mouse.click(x,y);await p.waitForTimeout(500);
  ok(/base|Cylinder/i.test(await selName()),'clicking the base selects the base ('+await selName()+')');
  // drag: simulate the gizmo
  await settle();[x,y]=await screen(0,1.1,0.14);await p.mouse.click(x,y);await p.waitForTimeout(400);
  const before=(await recipe()).tree.children[2].pos.slice();
  await p.evaluate(()=>{const P=window.__sdfParts;P.gizmo.dispatchEvent({type:'dragging-changed',value:true});P.proxy.position.x+=0.3;P.gizmo.dispatchEvent({type:'objectChange'});});await p.waitForTimeout(600);
  await p.evaluate(()=>{window.__sdfParts.gizmo.dispatchEvent({type:'dragging-changed',value:false});});await p.waitForTimeout(2500);
  const after=(await recipe()).tree.children[2].pos;
  ok(Math.abs(after[0]-before[0]-0.3)<0.01&&Math.abs(after[1]-before[1])<0.01,'dragging the gizmo moves only that part ('+before+' to '+after+')');
  await p.waitForTimeout(500);ok(await p.evaluate(()=>!window.__sdfParts.wholeGizmoOn),'only the part handles are shown, not the whole-shape ones');
  await p.screenshot({path:(process.env.OUT||'/tmp')+'/sdf-mouse.png'});
  // keys act on the part, not the whole shape
  await p.keyboard.press('d');await p.waitForTimeout(400);
  ok((await recipe()).tree.children.length===4,'D duplicates the selected part');
  await p.keyboard.press('Delete');await p.waitForTimeout(400);
  const r2=await recipe();ok(r2.tree.children.length===3&&await p.evaluate(id=>!!window.__studio.S.objs.find(o=>o.id===id),id),'Delete removes the part, not the whole shape');
  // whole-shape mode
  await p.getByText('Move whole shape').click();await p.waitForTimeout(500);
  ok(await p.evaluate(()=>!window.__sdfParts.active),'Move whole shape hands the gizmo back to the object');
  await p.getByText('Edit parts in the scene').click();await p.waitForTimeout(500);
  ok(await p.evaluate(()=>window.__sdfParts.active),'Edit parts brings the part gizmo back');
  ok(errs.length===0,'no page errors '+errs.join('|').slice(0,160));
  await b.close();process.exit(fail?1:0);
})();
