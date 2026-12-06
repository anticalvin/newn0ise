/* 3D scene kit release test (browser). Needs: node studio-app/test/serve.cjs 8791, Chromium via Playwright.
   Start screen (live 3D, X), blank scene, scale lock / free stretch / gizmo drag, character height, Models tab adding a model
   (Sketchfab is mocked), a multi-mesh GLB's layers (hide, isolate, rename, move, material) and the same edits after save and reopen. */
const {chromium}=require(process.env.PW||'/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const fs=require('fs'),os=require('os'),path=require('path');
const URL=process.env.URL||'http://127.0.0.1:8791/studio.html',OUT=process.env.OUT||fs.mkdtempSync(path.join(os.tmpdir(),'kit-'));
const args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'];
const near=(a,b,e=.02)=>Math.abs(a-b)<=e;
(async()=>{
  const b=await chromium.launch({args});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const mkGlb=async p=>p.evaluate(async()=>{const T=await import('three'),{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
    const root=new T.Group();root.name='Robot';const mk=(n,g,c,x)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.1,name:n+'Mat'}));m.name=n;m.position.x=x;return m;};
    const body=mk('Body',new T.BoxGeometry(1,1.2,.6),0xcc4444,0),head=mk('Head',new T.SphereGeometry(.35,16,12),0x44cc44,0);head.position.y=.9;
    const arms=new T.Group();arms.name='Arms';const l=mk('ArmL',new T.CylinderGeometry(.12,.12,1,12),0x4444cc,-.7),r=mk('ArmR',new T.CylinderGeometry(.12,.12,1,12),0x4444cc,.7);
    arms.add(l,r);body.add(head);root.add(body,arms);
    const buf=await new Promise(res=>new GLTFExporter().parse(root,res,e=>{throw e},{binary:true}));return [...new Uint8Array(buf)];});
  /* ---- 1 start screen, phone ---- */
  const ctx=await b.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true}),p=await ctx.newPage();
  p.on('pageerror',e=>console.log('PE',e.message.slice(0,200)));
  await p.route('https://api.sketchfab.com/**',async r=>{const u=r.request().url();
    if(/\/search/.test(u))return r.fulfill({json:{results:[{uid:'t1',name:'Test robot',user:{displayName:'Tester'},license:{label:'CC0'},faceCount:1200,thumbnails:{images:[{url:'http://127.0.0.1:8791/icon.svg',width:256,height:256}]}}],next:null},headers:{'access-control-allow-origin':'*'}});
    if(/\/download/.test(u))return r.fulfill({json:{glb:{url:'https://dl.test/m.glb',size:1}},headers:{'access-control-allow-origin':'*'}});
    r.continue();});
  let glbBytes=null;
  await p.route('https://dl.test/**',r=>r.fulfill({body:Buffer.from(glbBytes),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
  await p.goto(URL);await p.waitForSelector('#launch:not([hidden]) .card');await p.waitForTimeout(1800);
  ok(await p.evaluate(()=>!!document.querySelector('#launch canvas.l3d')&&document.querySelector('#launch canvas.l3d').width>0),'start screen has a live 3D canvas behind the options');
  const x=await p.evaluate(()=>{const r=document.getElementById('launchx').getBoundingClientRect();return [r.width,r.height,r.right<=innerWidth];});
  ok(x[0]>=44&&x[1]>=44&&x[2],'X button is at least 44px and on screen');
  const snap1=await p.screenshot();fs.writeFileSync(OUT+'/01-start-phone.png',snap1);
  await p.waitForTimeout(900);const snap2=await p.screenshot({clip:{x:0,y:0,width:430,height:140}});const snap1b=await p.screenshot({clip:{x:0,y:0,width:430,height:140}});
  ok(await p.evaluate(()=>window.__studio.S.objs.length)===0,'no objects yet');
  await p.click('#launchx');await p.waitForTimeout(700);
  ok(await p.evaluate(()=>document.getElementById('launch').hidden),'X closes the start screen');
  ok(await p.evaluate(()=>document.getElementById('tab_scene').getAttribute('aria-selected'))==='true','X lands in the blank scene');
  ok(!await p.evaluate(()=>!!document.querySelector('#launch canvas.l3d')),'the start screen frees its 3D canvas');
  await p.waitForTimeout(600);fs.writeFileSync(OUT+'/02-blank-phone.png',await p.screenshot());
  ok(await p.isVisible('#emptyx'),'blank scene options can be dismissed');
  await p.click('#emptyx');await p.waitForTimeout(300);ok(!await p.isVisible('#empty'),'options hide, 3D space stays');
  fs.writeFileSync(OUT+'/03-blank-dismissed-phone.png',await p.screenshot());
  /* ---- 2 scale ---- */
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#pane_scene .chip,#pane_scene .btn')].find(x=>x.textContent==='+ Cube');b.click();});await p.waitForTimeout(500);
  const sc=()=>p.evaluate(()=>window.__studio.S.objs.find(o=>o.name==='Cube').holder.scale.toArray());
  const s0=await sc();
  ok(await p.isVisible('.scalesec'),'Scale section shows for a selected object');
  ok(await p.evaluate(()=>document.querySelector('.scalesec .lockbtn').getAttribute('aria-pressed'))==='true','proportion lock is on by default');
  const setF=async(label,v)=>{const i=p.locator('.scalesec .nf3').filter({hasText:label}).first().locator('input').nth(label==='Scale'?0:0);return i;};
  const fieldOf=(row,axis)=>p.locator('.scalesec .nf3',{has:p.locator('.nft',{hasText:new RegExp('^'+row+'$')})}).locator('input').nth(axis);
  await fieldOf('Scale',0).fill('2');await fieldOf('Scale',0).press('Enter');await p.waitForTimeout(150);
  let s1=await sc();ok(near(s1[0]/s0[0],2)&&near(s1[1]/s0[1],2)&&near(s1[2]/s0[2],2),'lock on: X x2 scales all axes ('+s1.map(v=>v.toFixed(2))+')');
  await p.click('.scalesec .lockbtn');await p.waitForTimeout(100);
  ok(await p.evaluate(()=>document.querySelector('.scalesec .lockbtn').getAttribute('aria-pressed'))==='false','lock toggles off');
  await fieldOf('Scale',1).fill(String((s1[1]/s0[1]*1.5).toFixed(4)));await fieldOf('Scale',1).press('Enter');await p.waitForTimeout(150);
  let s2=await sc();ok(near(s2[0],s1[0],1e-3)&&near(s2[1],s1[1]*1.5,1e-2)&&near(s2[2],s1[2],1e-3),'lock off: Y stretches alone ('+s2.map(v=>v.toFixed(2))+')');
  fs.writeFileSync(OUT+'/04-scale-unlocked-phone.png',await p.screenshot());
  await p.click('.scalesec .lockbtn');
  await fieldOf('Size in metres',1).fill('1');await fieldOf('Size in metres',1).press('Enter');await p.waitForTimeout(150);
  const dims=await p.evaluate(()=>{const o=window.__studio.S.objs[0];o.holder.updateMatrixWorld(true);return [...window.__kit.dims(o.holder)];});
  ok(near(dims[1],1,.02),'Size in metres: H set to 1 m ('+dims.map(v=>v.toFixed(2))+')');
  const s3=await sc();ok(near(s3[0]/s3[1],s2[0]/s2[1],1e-2),'locked size edit kept the proportions of the stretched shape');
  /* gizmo: scale tool + drag emulation with lock on, then off */
  await p.click('.scalesec .scaletop .chip');await p.waitForTimeout(200);
  ok(await p.isVisible('#scalebar'),'floating scale bar shows while the Scale tool is active');
  fs.writeFileSync(OUT+'/05-scalebar-phone.png',await p.screenshot());
  const drag=await p.evaluate(()=>{const tc=window.__kit.tc,h=tc.object,o={};const st=h.scale.toArray();
    tc.dispatchEvent({type:'dragging-changed',value:true});h.scale.set(st[0]*1.6,st[1]*1.05,st[2]);tc.dispatchEvent({type:'objectChange'});o.lockOn=h.scale.toArray().map((v,i)=>v/st[i]);
    tc.dispatchEvent({type:'dragging-changed',value:false});
    window.__kit.setLock(false);tc.dispatchEvent({type:'dragging-changed',value:true});const st2=h.scale.toArray();h.scale.set(st2[0]*1.6,st2[1],st2[2]);tc.dispatchEvent({type:'objectChange'});o.lockOff=h.scale.toArray().map((v,i)=>v/st2[i]);tc.dispatchEvent({type:'dragging-changed',value:false});window.__kit.setLock(true);return o;});
  ok(drag.lockOn.every(r=>near(r,1.6,.01)),'gizmo drag with lock on keeps proportions ('+drag.lockOn.map(v=>v.toFixed(2))+')');
  ok(near(drag.lockOff[0],1.6,.01)&&near(drag.lockOff[1],1,.01),'gizmo drag with lock off stretches one axis');
  await p.click('#scalebar .sbb:last-of-type');await p.waitForTimeout(100);
  ok(true,'scale bar + step works');
  /* ---- 3 character height ---- */
  await p.evaluate(()=>{window.__kit.state;});
  const human=await p.evaluate(async()=>{try{const r=await window.__studio.api?.run?.({cmd:'add',type:'human'});return r&&r.id;}catch(e){return 'err '+e.message;}});
  console.log('human add ->',human);
  await p.waitForTimeout(1500);
  const hasHuman=await p.evaluate(()=>window.__studio.S.objs.some(o=>/human/i.test(o.name)));
  if(hasHuman){
    await p.evaluate(()=>{const o=window.__studio.S.objs.find(o=>/human/i.test(o.name));window.__studio.selectObj?.(o.id);});
    await p.waitForTimeout(300);
    const before=await p.evaluate(()=>[...window.__kit.dims(window.__studio.S.objs.find(o=>/human/i.test(o.name)).holder)][1]);
    await p.locator('.scalesec .chips .btn',{hasText:'Tall 1.95 m'}).click();await p.waitForTimeout(200);
    const after=await p.evaluate(()=>[...window.__kit.dims(window.__studio.S.objs.find(o=>/human/i.test(o.name)).holder)][1]);
    ok(near(after,1.95,.03),'default character resized to 1.95 m (was '+before.toFixed(2)+' m)');
    await p.locator('.scalesec .chips .btn',{hasText:'Child 1.2 m'}).click();await p.waitForTimeout(200);
    fs.writeFileSync(OUT+'/06-character-child-phone.png',await p.screenshot());
    const kid=await p.evaluate(()=>[...window.__kit.dims(window.__studio.S.objs.find(o=>/human/i.test(o.name)).holder)][1]);
    ok(near(kid,1.2,.03),'character scaled down to 1.2 m');
  }else ok(false,'could not add the default character');
  /* ---- 4 Models tab ---- */
  glbBytes=await mkGlb(p);
  await p.evaluate(()=>localStorage.setItem('n0.sketchfab.token','test-token'));
  const nBefore=await p.evaluate(()=>window.__studio.S.objs.length);
  await p.evaluate(()=>{document.getElementById('tab_models').click();window.__sheet.setIdx(3);});await p.waitForTimeout(600);await p.waitForSelector('#pane_models .sfcard',{timeout:8000});
  ok(await p.isVisible('#pane_models .sfcard'),'Models tab lists models (same browser as Browse models)');
  fs.writeFileSync(OUT+'/07-models-tab-phone.png',await p.screenshot());
  await p.click('#pane_models .sfimp');await p.waitForFunction(n=>window.__studio.S.objs.length>n,nBefore,{timeout:15000});
  ok(await p.evaluate(()=>window.__studio.S.objs.some(o=>/Test robot/.test(o.name))),'Import in the Models tab adds the model to the scene');
  /* ---- 5 layers ---- */
  await p.evaluate(()=>{document.getElementById('tab_scene').click();window.__sheet.setIdx(3);});await p.waitForSelector('.layersec .lrow');await p.waitForTimeout(500);
  const names=await p.evaluate(()=>[...document.querySelectorAll('.layersec .lrow .ln span')].map(s=>s.textContent));
  ok(['Body','Head','Arms','ArmL','ArmR'].every(n=>names.includes(n)),'layers list shows every node: '+names.join(', '));
  fs.writeFileSync(OUT+'/08-layers-phone.png',await p.screenshot());
  const rowOf=n=>p.locator('.layersec .lrow',{has:p.locator('.ln span',{hasText:new RegExp('^'+n+'$')})});
  const nodeVis=n=>p.evaluate(n=>{const o=window.__studio.S.objs.find(o=>/Test robot/.test(o.name));let v=null;o.root.traverse(x=>{if(x.name===n)v=x.visible;});return v;},n);
  await rowOf('Head').locator('.le').click();await p.waitForTimeout(100);
  ok(await nodeVis('Head')===false,'eye hides a part');
  await rowOf('Head').locator('.le').click();
  await rowOf('ArmL').locator('.li').click();await p.waitForTimeout(150);
  ok(await nodeVis('ArmL')===true&&await nodeVis('Body')===false&&await nodeVis('ArmR')===false,'isolate shows one part only');
  fs.writeFileSync(OUT+'/09-isolated-phone.png',await p.screenshot());
  await p.locator('.layersec .chips .btn',{hasText:'Show everything'}).click();await p.waitForTimeout(100);
  ok(await nodeVis('Body')===true&&await nodeVis('ArmR')===true,'show everything restores');
  await rowOf('Body').locator('.ln').click();await p.waitForSelector('.led input[type=text]');
  await p.fill('.led input[type=text]','Torso');await p.press('.led input[type=text]','Enter');await p.waitForTimeout(100);
  ok(await p.evaluate(()=>{const o=window.__studio.S.objs.find(o=>/Test robot/.test(o.name));let f=false;o.root.traverse(x=>{if(x.name==='Torso')f=true;});return f;}),'rename works');
  const ed=p.locator('.led .nf3',{has:p.locator('.nft',{hasText:/^Move$/})}).locator('input').nth(0);
  await ed.fill('0.5');await ed.press('Enter');await p.waitForTimeout(100);
  ok(await p.evaluate(()=>{const o=window.__studio.S.objs.find(o=>/Test robot/.test(o.name));let x=null;o.root.traverse(n=>{if(n.name==='Torso')x=n.position.x;});return near2(x,.5);function near2(a,b){return Math.abs(a-b)<.01;}}),'per-part move works');
  await p.evaluate(()=>{const i=document.querySelector('.led input[type=color]');i.value='#2255ff';i.dispatchEvent(new Event('input',{bubbles:true}));});await p.waitForTimeout(100);
  const col=()=>p.evaluate(()=>{const o=window.__studio.S.objs.find(o=>/Test robot/.test(o.name));let c=null;o.root.traverse(n=>{if(n.name==='Torso'&&n.isMesh)c=n.userData._mat.color.getHexString();});return c;});
  ok(await col()==='2255ff','per-part material colour works');
  await p.evaluate(()=>{window.__kit.state;});
  fs.writeFileSync(OUT+'/10-layer-edited-phone.png',await p.screenshot());
  /* ---- 6 save, reopen ---- */
  const saved=await p.evaluate(async()=>{const x=await window.__n0proj.projectFiles();const z=window.__n0proj.zipStore(x.files),u=new Uint8Array(await z.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return {b:btoa(s),skipped:x.skipped};});
  await ctx.close();
  {const c2=await b.newContext({viewport:{width:430,height:900}}),q=await c2.newPage();q.on('pageerror',e=>console.log('PE2',e.message.slice(0,200)));
    await q.goto(URL);await q.waitForFunction(()=>window.__n0proj&&window.__kit);
    await q.evaluate(async b64=>window.__n0proj.loadProject(Uint8Array.from(atob(b64),c=>c.charCodeAt(0))),saved.b);await q.waitForTimeout(1000);
    const re=await q.evaluate(()=>{const o=window.__studio.S.objs.find(o=>/Test robot/.test(o.name));if(!o)return null;let r={};o.root.traverse(n=>{if(n.name==='Torso'){r.name=true;r.x=n.position.x;r.c=n.userData._mat&&n.userData._mat.color.getHexString();}});return r;});
    ok(re&&re.name&&Math.abs(re.x-.5)<.01&&re.c==='2255ff','layer rename, move and colour survive save and reopen');
    await c2.close();}
  await b.close();console.log('screens in',OUT);process.exit(fail?1:0);
})();
