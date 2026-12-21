/* Existing 3D Build workflow. Serve the repo root/browser bundle, then run:
   PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/3d-build-room.cjs
   Optional BUNDLE is an isolated build of src/studio3d.js; no live browsing needed. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const root=path.resolve(__dirname,'../..'),three=path.join(root,'node_modules','three'),out=process.env.OUT||fs.mkdtempSync(path.join(os.tmpdir(),'n0-build-room-'));
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2'};
const serving=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=url.pathname==='/assets/studio.js'&&process.env.BUNDLE?process.env.BUNDLE:path.resolve(root,'.'+url.pathname);
  if((f!==process.env.BUNDLE&&!f.startsWith(root+path.sep))||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
  await new Promise(ok=>serving.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+serving.address().port+'/3d.html';
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const read=p=>p.evaluate(()=>{const st=window.__studio,h=st.S.objs.find(o=>o.meta?.build);return h?.meta.build||null;});
  const project=(p,point)=>p.evaluate(a=>{const st=window.__studio,o=st.S.objs.find(x=>x.meta?.build),c=document.querySelector('#gl').getBoundingClientRect();
    const q=o.holder.localToWorld(new st.THREE.Vector3(...a)).project(st.camera);return [c.left+c.width*(1+q.x)/2,c.top+c.height*(1-q.y)/2];},point);
  const wallPoint=(w,at,y)=>{const l=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return [w.a[0]+(w.b[0]-w.a[0])*at/l,y,w.a[1]+(w.b[1]-w.a[1])*at/l];};
  const boot=async (viewport,touch)=>{
    const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,acceptDownloads:true,serviceWorkers:'block'});
    await c.route('**/*',r=>{const u=new URL(r.request().url()),pin='/npm/three@0.187.0/';if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith(pin)){const f=path.resolve(three,u.pathname.slice(pin.length));if(f.startsWith(three+path.sep)&&fs.existsSync(f))return r.fulfill({path:f,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});}
      if(u.origin===new URL(url).origin||u.protocol==='blob:'||u.protocol==='data:')return r.continue();return r.abort();});
    const p=await c.newPage();await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__studio&&window.__bd);return {c,p};
  };
  const run=async (tag,viewport,touch)=>{
    console.log(tag+' start');const {c,p}=await boot(viewport,touch),btn=(s,n)=>s.getByRole('button',{name:n,exact:true});
    try{
      await p.locator('[data-go="build"]').click();
      await p.locator('#launch').waitFor({state:'hidden'});
      assert.ok(await p.evaluate(()=>document.querySelector('#gl').getContext('webgl2')!==null),'browser must render real 3D');
      const tools=p.getByRole('toolbar',{name:'Build tools'}),pane=p.locator('#pane_build');
      const region=await tools.locator('.bd-actions').first().evaluate(el=>{const c=document.querySelector('#gl').getBoundingClientRect(),r=el.getBoundingClientRect();
        return {left:r.left,right:r.right,w:innerWidth,overlap:Math.max(0,Math.min(c.bottom,r.bottom)-Math.max(c.top,r.top))*Math.max(0,Math.min(c.right,r.right)-Math.max(c.left,r.left)),sizes:[...el.querySelectorAll('button')].map(x=>x.getBoundingClientRect().height)};});
      assert.ok(region.left>=0&&region.right<=region.w&&region.overlap===0&&region.sizes.every(h=>h>=44),JSON.stringify(region));
      await btn(pane,'Top view').click();await btn(tools,'Room').click();await p.waitForTimeout(550);
      const press=async pos=>{const q=await project(p,pos);return touch?p.touchscreen.tap(...q):p.mouse.click(...q);};
      const vertices=[[-2.4,.14,-1.6],[2.4,.14,-1.6],[2.4,.14,1.6],[-2.4,.14,1.6]];
      for(const v of [...vertices,vertices[0]])await press(v);
      await p.waitForFunction(()=>window.__studio.S.objs.some(o=>o.meta?.build?.walls.length===4));
      console.log(tag+' room created');let d=await read(p);const floor=d.floors[0].id;
      await btn(pane,'Coastal oak').click();d=await read(p);
      assert.equal(d.floors[0].m,'oak');assert.ok(d.walls.every(w=>w.m==='limewash'));
      await btn(pane,'Angled view').click();await p.waitForTimeout(530);
      const wall=d.walls.reduce((a,b)=>a.a[1]+a.b[1]>b.a[1]+b.b[1]?a:b),L=Math.hypot(wall.b[0]-wall.a[0],wall.b[1]-wall.a[1]);
      await press(wallPoint(wall,L*.52,1.1));
      await pane.getByText('Selected: Wall',{exact:true}).waitFor();
      await btn(tools,'Window').click();const place=p.locator('#bd-place');
      await p.waitForTimeout(620);
      const windowAt=wallPoint(wall,L*.64,1.5);
      if(touch)await press(windowAt);else await p.mouse.move(...await project(p,windowAt));
      await place.getByText('Preview ready. Tap Place, or click the wall with a mouse.',{exact:true}).waitFor();
      assert.equal((await read(p)).walls.flatMap(w=>w.items).length,0,'preview must not mutate room');
      if(process.env.OUT)await p.screenshot({path:path.join(out,tag+'-window-preview.png')});
      if(touch)await btn(place,'Place window').click();else await press(windowAt);
      let openings=(await read(p)).walls.find(w=>w.id===wall.id).items;
      assert.equal(openings.length,1);const id=openings[0].id;assert.ok(id);
      // Re-tapping on the existing window cannot delete it.
      await btn(tools,'Window').click();await press(windowAt);
      assert.ok(await btn(place,'Place window').isDisabled());assert.equal((await read(p)).walls.find(w=>w.id===wall.id).items[0].id,id);
      await btn(place,'Cancel').click();
      await btn(tools,'Undo').click();assert.equal((await read(p)).walls.find(w=>w.id===wall.id).items.length,0);
      await btn(tools,'Redo').click();assert.equal((await read(p)).walls.find(w=>w.id===wall.id).items[0].id,id);
      await btn(tools,'Door').click();await press(wallPoint(wall,L*.23,1.14));
      if(touch)await btn(place,'Place door').click();
      d=await read(p);openings=d.walls.find(w=>w.id===wall.id).items;assert.deepEqual(openings.map(x=>x.t),['window','door']);
      const clearance=await p.evaluate(async wallID=>{const st=window.__studio,o=st.S.objs.find(x=>x.meta?.build),w=o.meta.build.walls.find(x=>x.id===wallID),L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),solids=o.meta.colliders();
        const occupied=(at,y)=>{const t=o.holder.localToWorld(new st.THREE.Vector3(w.a[0]+(w.b[0]-w.a[0])*at/L,y,w.a[1]+(w.b[1]-w.a[1])*at/L));return solids.some(b=>b.containsPoint(t));};
        const wi=w.items.find(x=>x.t==='window'),dr=w.items.find(x=>x.t==='door');
        return {window:occupied(wi.at,1.5),sill:occupied(wi.at,.55),door:occupied(dr.at,1.1),header:occupied(dr.at,2.5)};
      },wall.id);
      assert.deepEqual(clearance,{window:false,sill:true,door:false,header:true},'real openings, not decals or invisible solid blockers');
      if(process.env.OUT)await p.screenshot({path:path.join(out,tag+'-wall-openings.png')});
      console.log(tag+' window/door fit, undo/redo and real collision checked');
      await btn(pane,'Top view').click();await p.waitForTimeout(400);await press([0,.14,0]);
      await btn(pane,'Add floor above').click();
      d=await read(p);const upper=d.floors.find(f=>f.l===1);assert.ok(upper&&upper.id!==floor);assert.equal(d.floors.find(f=>f.id===floor).l,0);
      await pane.getByText('Floor height & individual finishes',{exact:true}).click();
      const number=pane.getByRole('spinbutton',{name:'Storey below'});
      await number.fill('3.15');await number.press('Tab');
      assert.equal((await read(p)).heights[0],3.15);
      await btn(pane,'Ink terrazzo').click();assert.equal((await read(p)).floors.find(f=>f.id===upper.id).m,'terrazzo');
      assert.equal((await read(p)).floors[0].m,'oak');
      console.log(tag+' Level 2 height and separate finishes set');
      if(process.env.OUT)await p.screenshot({path:path.join(out,tag+'-built.png')});
      const [download]=await Promise.all([p.waitForEvent('download'),btn(pane,'Save project').click()]);const f=path.join(out,tag+'.n03d.zip');await download.saveAs(f);
      const fresh=await boot(viewport,touch);
      try{
        await fresh.p.locator('[data-go="build"]').click();await fresh.p.locator('#launch').waitFor({state:'hidden'});
        const [picker]=await Promise.all([fresh.p.waitForEvent('filechooser'),btn(fresh.p.locator('#pane_build'),'Open project').click()]);await picker.setFiles(f);
        await fresh.p.waitForFunction(()=>window.__studio.S.objs.some(o=>o.meta?.build?.floors.length===2));
        const after=await read(fresh.p);assert.equal(after.heights[0],3.15);assert.equal(after.floors.find(x=>x.id===upper.id).m,'terrazzo');assert.equal(after.walls.find(x=>x.id===wall.id).items[0].id,id);
        const slabY=await fresh.p.evaluate(upperId=>{const st=window.__studio,o=st.S.objs.find(x=>x.meta?.build),fi=o.meta.build.floors.findIndex(f=>f.id===upperId);let top=-1;o.root.traverse(x=>{if(x.userData.bk?.t==='floor'&&x.userData.bk.i===fi)top=new st.THREE.Box3().setFromObject(x).max.y;});return top;},upper.id);
        assert.ok(Math.abs(slabY-3.43)<.02,'the raised slab renders at '+slabY+' m, expected 3.43 m');
        console.log(tag+' upper floor, 3.15 m storey, finishes and openings survive native download/reopen');
      }finally{await fresh.c.close();}
    }finally{await c.close();}
  };
  try{
    for(const [tag,view,touch] of [['portrait',{width:390,height:844},true],['landscape',{width:844,height:390},true],['desktop',{width:1280,height:820},false]]){
      if(!process.env.MODE||process.env.MODE===tag)await run(tag,view,touch);
    }
  }finally{await browser.close();serving.close();}
})().catch(e=>{console.error(e);serving.close();process.exitCode=1;});
