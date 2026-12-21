/* 3D save and reopen release test (browser). Needs: node studio-app/test/serve.cjs 8791, Chromium via Playwright.
   1. New scene is the default entry, and Skip opens an empty scene (no knot).
   2. Character handoff (IndexedDB n0fig -> #figure), place it, give it a look, save the project.
   3. A FRESH browser profile (new context, no original file, no IndexedDB) opens only the saved bytes: rig, placement and look intact.
   4. Transactional FORM regeneration: a failing run keeps the last good shape and the saved recipe agrees with it. */
const {chromium}=require(process.env.PW||'/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const fs=require('fs'),path=require('path'),assert=require('assert');
const URL=process.env.URL||'http://127.0.0.1:8791/3d.html',OUT=process.env.OUT||'/private/tmp/claude-502/s/136738053228/scratchpad';
const args=['--use-gl=swiftshader','--enable-unsafe-swiftshader',...(process.env.OFFLINE ? ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] : [])];
const snap=()=>{const st=window.__studio,o=st.S.objs[0];let skinned=0,bones=0;o.holder.traverse(n=>{if(n.isSkinnedMesh){skinned++;bones+=n.skeleton.bones.length;}});
  return {n:st.S.objs.length,name:o.name,skinned,bones,p:o.holder.position.toArray().map(x=>+x.toFixed(4)),r:[o.holder.rotation.x,o.holder.rotation.y,o.holder.rotation.z].map(x=>+x.toFixed(4)),s:o.holder.scale.toArray().map(x=>+x.toFixed(4)),mat:JSON.stringify(o.mat||null),tris:(()=>{let t=0;o.holder.traverse(n=>{if(n.isMesh&&n.geometry.index)t+=n.geometry.index.count/3;});return t;})()};};
(async()=>{
  const b=await chromium.launch({args});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  /* 1 entry */
  {const ctx=await b.newContext({viewport:{width:430,height:900}}),p=await ctx.newPage();p.on('pageerror',e=>console.log('PE',e.message.slice(0,160)));
    await p.goto(URL);await p.waitForSelector('#launch:not([hidden]) .card');await p.waitForTimeout(1500);
    ok(await p.evaluate(()=>document.querySelector('#launch .card').dataset.go)==='scene','first launch card opens a blank scene');
    /* parked feature (docs/PARKED.md): the card is hidden while PARKED.buildAGame; the check still runs under ?parked=1 */
    if(await p.evaluate(()=>window.PARKED&&window.PARKED.buildAGame))ok(await p.evaluate(()=>!document.querySelector('#launch [data-go=world]').offsetParent),'Build a game card is parked (hidden)');
    else ok(await p.evaluate(()=>document.querySelector('#launch [data-go=world] b').textContent)==='Build a game','World is now "Build a game"');
    ok(await p.evaluate(()=>document.querySelector('#resumecard').hidden),'Resume hidden on a fresh profile');
    await p.click('#launch .skip');await p.waitForTimeout(600);
    ok(await p.evaluate(()=>window.__studio.S.objs.length)===0,'Skip opens an empty scene (no knot)');
    await p.getByText('Creative tools',{exact:true}).click();
    ok(await p.isVisible('#eChar')&&await p.isVisible('#eSculpt')&&await p.isVisible('#eMat'),'Character, Sculpt, Materials reachable from the empty scene');
    await p.screenshot({path:OUT+'/empty-scene.png'});await ctx.close();}
  /* 2 save */
  let bytesB64,before;
  {const ctx=await b.newContext({viewport:{width:430,height:900}}),p=await ctx.newPage();p.on('pageerror',e=>console.log('PE',e.message.slice(0,160)));
    await p.goto(URL);await p.waitForSelector('#launch');
    const rigged=await p.evaluate(async()=>{const T=await import('three'),{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const g=new T.CylinderGeometry(.2,.2,1.8,8,6),pos=g.attributes.position,si=[],sw=[];for(let i=0;i<pos.count;i++){const y=pos.getY(i)+.9,b=Math.min(2,Math.floor(y/.6));si.push(b,0,0,0);sw.push(1,0,0,0);}g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));const bones=[0,1,2].map(i=>{const b=new T.Bone();b.name='b'+i;b.position.y=i?.6:-.9;return b;});bones[0].add(bones[1]);bones[1].add(bones[2]);const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial({color:0xd0a080}));m.add(bones[0]);m.bind(new T.Skeleton(bones));const root=new T.Group();root.add(m);const buf=await new Promise(r=>new GLTFExporter().parse(root,r,e=>{throw e},{binary:true}));return [...new Uint8Array(buf)];});
    await p.evaluate(buf=>new Promise((ok,no)=>{const r=indexedDB.open('n0fig',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{const tx=r.result.transaction('f','readwrite');tx.objectStore('f').put(new Uint8Array(buf).buffer,'glb');tx.oncomplete=ok;tx.onerror=no;};}),rigged);
    await p.goto(URL+'#figure');await p.reload();await p.waitForFunction(()=>window.__studio&&window.__studio.S.objs.length===1,null,{timeout:30000});
    await p.evaluate(async()=>{const st=window.__studio,o=st.S.objs[0],{PRESETS}=await import('/src/matsys.js');o.holder.position.set(1.25,0,-0.5);o.holder.rotation.y=0.7;o.holder.scale.multiplyScalar(1.3);o.holder.updateMatrixWorld(true);st.MAT.set(o,JSON.parse(JSON.stringify(PRESETS[0][1])));});
    before=await p.evaluate(snap);ok(before.skinned>0&&before.bones>0,'character is rigged before save ('+before.skinned+' skinned, '+before.bones+' bones)');
    const r=await p.evaluate(async()=>{const x=await window.__n0proj.projectFiles();const z=window.__n0proj.zipStore(x.files),u=new Uint8Array(await z.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return {skipped:x.skipped,count:x.count,b:btoa(s),keys:Object.keys(x.files)};});
    ok(r.count===1&&r.skipped.length===0,'project holds the character, nothing skipped ('+r.keys.join(', ')+')');bytesB64=r.b;
    await p.screenshot({path:OUT+'/character-before.png'});await ctx.close();}
  /* 3 reopen in a fresh profile */
  {const ctx=await b.newContext({viewport:{width:430,height:900}}),p=await ctx.newPage();p.on('pageerror',e=>console.log('PE',e.message.slice(0,160)));
    await p.goto(URL);await p.waitForFunction(()=>window.__n0proj);
    ok(!await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('n0fig',1);q.onupgradeneeded=()=>{q.result.createObjectStore('f');};q.onsuccess=()=>{try{const g=q.result.transaction('f').objectStore('f').get('glb');g.onsuccess=()=>r(!!g.result);}catch(e){r(false);}};})),'fresh profile has no character file');
    const res=await p.evaluate(async b64=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return window.__n0proj.loadProject(u);},bytesB64);
    await p.waitForTimeout(800);const after=await p.evaluate(snap);
    ok(res.count===1&&after.n===1,'reopened with one object');
    ok(after.skinned===before.skinned&&after.bones===before.bones,'rig intact (skinned '+after.skinned+', bones '+after.bones+')');
    ok(after.tris===before.tris,'geometry intact ('+after.tris+' tris)');
    ok(JSON.stringify([after.p,after.r,after.s])===JSON.stringify([before.p,before.r,before.s]),'placement intact');
    ok(after.mat===before.mat&&after.mat!=='null','look (material) intact');
    await p.evaluate(()=>{document.getElementById('launch').hidden=true;});await p.waitForTimeout(500);await p.screenshot({path:OUT+'/character-reopened.png'});await ctx.close();}
  /* 4 transactional FORM regeneration */
  {const ctx=await b.newContext({viewport:{width:430,height:900}}),p=await ctx.newPage();p.on('pageerror',e=>console.log('PE',e.message.slice(0,160)));
    await p.goto(URL);await p.waitForFunction(()=>window.__studio&&window.__studio.FORM());
    const r=await p.evaluate(async()=>{const st=window.__studio,F=st.FORM();
      const code="export default function create({geometry,params}){ if(params.n>10) throw new Error('too many'); const g=geometry.group('T'); for(let i=0;i<params.n;i++) g.tube({points:[[i,0,0],[i,1,0]],radius:.05}); return g; }";
      const recipe={id:'me.t',name:'T',version:'1.0.0',author:'me',licence:'CC0-1.0',code,schema:[{k:'n',label:'N',t:'r',min:1,max:20,def:4,step:1}],params:{n:4},seed:1,mats:{}};
      const o=await F.make(recipe,{origin:'local',pos:[0,0,0]});const f=o.meta.form;const meshes=()=>{let c=0;o.holder.traverse(n=>{if(n.isMesh)c++;});return c;};
      const out={};out.m0=meshes();out.root0=o.root.uuid;
      out.okRun=await F.regen(o,{params:{n:6}});out.m1=meshes();out.p1=f.recipe.params.n;out.root1=o.root.uuid;
      out.badRun=await F.regen(o,{params:{n:15}});out.m2=meshes();out.p2=f.recipe.params.n;out.root2=o.root.uuid;out.err=f.error&&f.error.message;
      out.saved=F.projectItem(o).recipe.params.n;
      /* a cancelled run's values are merged into the newer one, not lost */
      const a=F.regen(o,{params:{n:3}}),b2=F.regen(o,{seed:99});await Promise.all([a,b2]);out.merged=[f.recipe.params.n,f.recipe.seed];
      return out;});
    ok(r.okRun&&r.p1===6&&r.m1!==r.m0,'good regeneration swaps the shape and the recipe ('+r.m0+' -> '+r.m1+' meshes)');
    ok(r.badRun===false&&r.p2===6&&r.m2===r.m1&&r.root2===r.root1,'failed regeneration keeps the last good shape ('+r.err+')');
    ok(r.saved===6,'saved recipe agrees with the visible shape after a failure');
    ok(r.merged[0]===3&&r.merged[1]===99,'a cancelled run does not lose its values');
    /* paint on a generated object survives save and reopen (the FORM load branch used to skip the paint step) */
    const pr=await p.evaluate(async()=>{const st=window.__studio,F=st.FORM(),MS=st.MS;
      const code="export default function create({geometry}){const g=geometry.group('P');g.tube({points:[[0,0,0],[0,1,0],[1,2,0]],radius:.2,radialSegments:12});return g;}";
      const o=await F.make({id:'me.p',name:'P',version:'1.0.0',author:'me',licence:'CC0-1.0',code,schema:[],params:{},seed:1,mats:{}},{origin:'local',pos:[0,0,0]});
      let uv=false;o.holder.traverse(n=>{if(n.isMesh&&n.geometry.attributes.uv)uv=true;});
      MS.PNT.addLayer(o);MS.PNT.fill(o);
      const x=await window.__n0proj.projectFiles();const names=Object.keys(x.files).filter(k=>/^pt/.test(k)).length;
      const z=window.__n0proj.zipStore(x.files),u=new Uint8Array(await z.arrayBuffer());
      await window.__n0proj.loadProject(u);const o2=st.S.objs[st.S.objs.length-1];const again=await MS.paintFiles(o2,'chk');window.__dbg={n:st.S.objs.length,paint:!!o2.paint,pend:o2.paint&&!!o2.paint.pending,sets:o2.paint&&Object.keys(o2.paint.sets)};
      return {uv,names,restored:!!again,dbg:window.__dbg,kind:o2.meta&&o2.meta.form?'form':'?'};});
    console.log(JSON.stringify(pr));ok(pr.uv,'generated tube has UVs');ok(pr.names>0,'paint files saved for a generated object');ok(pr.restored&&pr.kind==='form','paint restored on the rebuilt generated object');
    await ctx.close();}
  /* Broken/unsupported entries cannot count as loaded. A malformed header cannot clear the working scene. */
  {
    const ctx=await b.newContext({viewport:{width:1100,height:760}}),p=await ctx.newPage();
    await p.goto(URL);await p.locator('button.card[data-go="scene"]').click();await p.waitForFunction(()=>!!window.__studio);
    const asZip=async manifest=>Buffer.from(await p.evaluate(async j=>Array.from(new Uint8Array(await window.__n0proj.zipStore({'project.json':new TextEncoder().encode(JSON.stringify(j))}).arrayBuffer())),manifest));
    const open=async manifest=>p.locator('input#file').setInputFiles({name:'test.n03d.zip',mimeType:'application/zip',buffer:await asZip(manifest)});
    const tr={p:[0,0,0],r:[0,0,0],s:[1,1,1]};
    await open({n0ise:'studio',items:[{kind:'prim',primitive:'Cube',name:'Kept Cube',color:0xffaa88,tr},{kind:'modelkit',name:'Broken cloth',script:'not_a_shape()',tr}]});
    await p.getByText('Opened project: 1 object. Not loaded: Broken cloth',{exact:true}).first().waitFor();
    ok(await p.evaluate(()=>window.__studio.S.objs.some(o=>o.name==='Kept Cube')&&!window.__studio.S.objs.some(o=>o.name==='Broken cloth')),'partial project reports only the object actually restored');
    await open({n0ise:'studio',items:null});
    await p.getByText('That project has an invalid object list. Your current scene was not changed.',{exact:true}).first().waitFor();
    ok(await p.evaluate(()=>window.__studio.S.objs.some(o=>o.name==='Kept Cube')),'invalid native object list leaves the open scene intact');
    await ctx.close();
  }
  await b.close();console.log(fail?'FAILED '+fail:'ALL PASSED');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
