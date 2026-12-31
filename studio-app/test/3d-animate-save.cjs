/* 3D: nothing you import is lost on save, deletes can be undone, scenes animate and export (browser).
   Needs node studio-app/test/serve.cjs 8791. PLAYWRIGHT_MODULE and CHROME as in the other suites. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..','..'),URL=process.env.URL3D||'http://127.0.0.1:8791/3d.html';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errs=[];
  const page=async(o={})=>{const ctx=await b.newContext({viewport:{width:1280,height:800},...o});await ctx.route(u=>u.hostname!=='127.0.0.1',r=>{const m=r.request().url().match(/three@[\d.]+\/([^?]*)/),f=m&&path.join(root,'node_modules/three',m[1]);return f&&fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.abort();});
    const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);await p.waitForFunction(()=>window.__n0proj&&window.__anim&&window.__studio);await p.click('#launch .skip');await p.waitForTimeout(400);return p;};
  const ok=(m)=>console.log('PASS '+m);
  try{
    const p=await page();
    const made=await p.evaluate(async()=>{
      const T=await import('three'),{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
      const cv=document.createElement('canvas');cv.width=cv.height=8;const x=cv.getContext('2d');x.fillStyle='#f30';x.fillRect(0,0,8,8);const png=await new Promise(r=>cv.toBlob(r,'image/png'));
      const g=new T.Group();g.add(new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({map:new T.CanvasTexture(cv),name:'red'})));
      const j=await new GLTFExporter().parseAsync(g,{binary:false}),bin=await (await fetch(j.buffers[0].uri)).blob();j.buffers[0].uri='my part.bin';j.images=[{uri:'skin.png'}];
      const obj='mtllib tri.mtl\no tri\nv 0 0 0\nv 1 0 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl a\nf 1/1 2/2 3/3\n',F=(d,n)=>new File([d],n);
      const input=document.querySelector('#file'),send=async l=>{const d=new DataTransfer();l.forEach(f=>d.items.add(f));input.files=d.files;input.dispatchEvent(new Event('change',{bubbles:true}));const n=window.__studio.S.objs.length;for(let i=0;i<80&&window.__studio.S.objs.length===n;i++)await new Promise(r=>setTimeout(r,100));};
      await send([F(JSON.stringify(j),'my part.gltf'),F(bin,'my part.bin'),F(png,'skin.png')]);await send([F(obj,'tri.obj'),F('newmtl a\nKd 0 1 0\n','tri.mtl')]);window.__n3.addPrimitive('Cube');
      return window.__studio.S.objs.map(o=>o.name);});
    assert.equal(made.length,3,JSON.stringify(made));ok('gltf folder, obj + mtl and a shape are in the scene');
    const id=await p.evaluate(()=>{const o=window.__studio.S.objs[0];o.holder.position.set(1,2,3);window.__anim.show(true);window.__n3.selectObj(o.id);window.__anim.seek(0);window.__anim.keyNow(true);window.__anim.seek(2);o.holder.position.set(4,2,3);window.__anim.keyNow(true);window.__anim.camSel=true;window.__anim.keyNow(true);window.__anim.camSel=false;window.__anim.seek(1);return [o.id,o.holder.position.x];});
    assert.ok(Math.abs(id[1]-2.5)<1e-4,'halfway '+id[1]);ok('two keys move the object');
    const undo=await p.evaluate(async id=>{const S=window.__studio.S,n=S.objs.length,w=ms=>new Promise(r=>setTimeout(r,ms));await w(100);document.body.dispatchEvent(new Event('keyup',{bubbles:true}));await w(120);window.__n3.removeObj(id);document.body.dispatchEvent(new Event('keyup',{bubbles:true}));await w(120);const gone=S.objs.length;document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}));await w(200);const o=S.objs.find(o=>o.id===id);return [n,gone,S.objs.length,!!(o&&o.keys),!!o?.holder.parent];},id[0]);
    assert.deepEqual(undo,[3,2,3,true,true]);ok('a deleted object comes back with undo, with its keys');
    const saved=await p.evaluate(async()=>{const x=await window.__n0proj.projectFiles(),u=new Uint8Array(await window.__n0proj.zipStore(x.files).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return{skipped:x.skipped,problems:x.problems,b:btoa(s)};});
    assert.deepEqual([saved.skipped,saved.problems],[[],[]]);
    const q=await page(),back=await q.evaluate(async b=>{const r=await window.__n0proj.loadProject(Uint8Array.from(atob(b),c=>c.charCodeAt(0))),S=window.__studio.S;let map=false,tris=[];for(const o of S.objs){let t=0;o.holder.traverse(n=>{if(n.isMesh){t+=(n.geometry.index?.count||n.geometry.attributes.position.count)/3;if([n.material].flat()[0].map)map=true;}});tris.push(t);}return{n:r.count,lost:r.notLoaded,map,tris,keys:S.objs[0].keys.p.length,cam:S.film.cam.p.length};},saved.b);
    assert.deepEqual(back,{n:3,lost:[],map:true,tris:[12,1,12],keys:2,cam:1});ok('a clean profile reopens everything: texture, geometry, keys and camera');
    const clip=await q.evaluate(()=>{const S=window.__studio.S,c=window.__anim.clips(S.objs,o=>o.holder.clone())[0];return[c.duration,c.tracks.length];});assert.deepEqual(clip,[4,3]);ok('objects export as glTF clips');
    const film=await q.evaluate(async()=>{const S=window.__studio.S;S.film.len=.5;S.film.fps=24;const A=window.__anim;A.show(true);let blob=null;const cr=window.URL.createObjectURL;window.URL.createObjectURL=f=>{if(f instanceof Blob&&/^video/.test(f.type))blob=f;return cr.call(window.URL,f);};await A.movie();window.URL.createObjectURL=cr;return blob&&[blob.type,blob.size];});
    assert.ok(film&&film[1]>2000,JSON.stringify(film));ok('exact movie: '+film.join(', ')+' bytes');
    await q.evaluate(()=>{document.title;return window.__recovery.flush();});const rec=await q.evaluate(async()=>(await window.__recovery.list()).map(e=>[e.count,e.slot]));assert.equal(rec[0][0],3);ok('the scene has its own recovery copy');
    if(process.env.SHOT){await p.evaluate(()=>window.__anim.show(true));await p.waitForTimeout(600);await p.screenshot({path:process.env.SHOT+'/anim-d.png'});
      const m=await page({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});await m.evaluate(()=>{const o=window.__n3.addPrimitive('Knot');window.__n3.selectObj(o.id);window.__anim.show(true);window.__anim.keyNow(true);window.__anim.seek(2);o.holder.position.x=1;window.__anim.keyNow(true);});await m.waitForTimeout(900);await m.click('#a3 button[aria-label^=Easing]');await m.waitForTimeout(600);await m.screenshot({path:process.env.SHOT+'/anim-m.png'});}
    assert.deepEqual(errs,[]);console.log('all passed');
  }catch(e){console.error('FAIL',e.message,errs);process.exitCode=1;}finally{await b.close();}
})();
