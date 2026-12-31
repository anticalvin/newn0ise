/* Real 3D editor workflow: N0ISE_BLENDER_FIXTURE must point to output from tools/blender-native-test.py. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../..'),fixture=path.resolve(process.env.N0ISE_BLENDER_FIXTURE||'');
assert(fixture.endsWith('.n0blender.glb')&&fs.statSync(fixture).size>0,'Run the native Blender fixture first.');
const body=fs.readFileSync(fixture),addon=fs.readFileSync(path.join(root,'plugins/blender/n0ise_blender_bridge.py'));
const type=f=>({'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.py':'text/x-python'}[path.extname(f)]||'application/octet-stream');
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(!p.startsWith(root+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':type(p)});fs.createReadStream(p).pipe(res);});
const snapshot=()=>{const s=window.__studio,o=s.S.objs[0],parts=[];o.root.traverse(n=>{if(n.isMesh){const m=Array.isArray(n.material)?n.material[0]:n.material;parts.push({name:n.name,vertices:n.geometry.attributes.position.count,triangles:(n.geometry.index?.count||n.geometry.attributes.position.count)/3,map:m.map?[(m.map.image||{}).width,(m.map.image||{}).height]:null});}});return {name:o.name,source:o.meta.src.name,bytes:o.meta.src.buf.length,parts,position:o.holder.position.toArray(),rotation:o.holder.rotation.toArray(),scale:o.holder.scale.toArray(),renderer:window.__renderer?.ok}};
function invalidGLB(){
 const n=body.readUInt32LE(12),j=JSON.parse(body.subarray(20,20+n));j.images[0].uri='https://example.invalid/never-load.png';
 const d=Buffer.from(JSON.stringify(j)),padded=Buffer.alloc((d.length+3)&~3,32);d.copy(padded);const h=Buffer.from(body.subarray(0,20)),bin=body.subarray(20+n);h.writeUInt32LE(20+padded.length+bin.length,8);h.writeUInt32LE(padded.length,12);return Buffer.concat([h,padded,bin]);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/3d.html';
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-blender-ui-'));
 try{
  const ctx=async()=>{
   const c=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
   // Supply the repository's own pinned Three.js to its unmodified importmap URLs.
   const local=path.join(root,'node_modules/three');
   await c.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{const m=/\/three@([^/]+)\/(.+)$/.exec(new URL(r.request().url()).pathname);if(!m||require(path.join(local,'package.json')).version!==m[1])return r.abort();const f=path.resolve(local,m[2]);if(!f.startsWith(local+'/')||!fs.existsSync(f))return r.abort();return r.fulfill({contentType:type(f),body:fs.readFileSync(f)});});
   return c;
  };
  const c=await ctx(),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')console.log('browser console',e.text().slice(0,200));});p.on('request',r=>{assert(!r.url().includes('never-load.png'),'rejected bridge file unexpectedly reached network');});
  await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__studio?.MS,null,{timeout:90000});if(await p.locator('#launchx').isVisible())await p.locator('#launchx').click();
  const summary=p.locator('summary').filter({hasText:/^Blender bridge$/});if(!await summary.isVisible())await p.locator('#quick [data-q="add"]').click();await summary.click();
  const dlWait=p.waitForEvent('download',{timeout:30000});await p.getByRole('link',{name:'Get Blender add-on',exact:true}).click();const dl=await dlWait;assert.deepEqual(fs.readFileSync(await dl.path()),addon);
  const importer=p.getByRole('button',{name:'Import Blender output',exact:true});
  const pick=async(file)=>{const wait=p.waitForEvent('filechooser');await importer.click();await(await wait).setFiles(file);};
  await pick({name:'rejected.n0blender.glb',mimeType:'model/gltf-binary',buffer:invalidGLB()});
  await p.getByText(/Couldn’t read rejected.n0blender.glb: Blender bridge: external references/).first().waitFor({timeout:15000});
  assert.equal(await p.evaluate(()=>__studio.S.objs.length),0);
  await pick(fixture);await p.waitForFunction(()=>__studio.S.objs.length===1,null,{timeout:30000});
  const before=await p.evaluate(snapshot);assert.equal(before.name,path.basename(fixture).replace(/\.n0blender\.glb$/i,''));assert.equal(before.bytes,body.length);assert.equal(before.parts.length,2);assert(before.parts.some(x=>x.map&&x.map[0]===4&&x.map[1]===4));assert(before.parts.reduce((n,x)=>n+x.triangles,0)>500);assert.equal(before.renderer,true);
  assert(!errors.length,errors.join('\n'));
  const f=await p.evaluate(async()=>{const {files}=await __studio.projectFiles();const item=JSON.parse(new TextDecoder().decode(files['project.json'])).items[0];return {names:Object.keys(files),source:item.file,bytes:files[item.id+'.glb'].length};});
  assert.equal(f.source,path.basename(fixture));assert.equal(f.bytes,body.length);
  await p.screenshot({path:path.join(temp,'imported.png')});
  // Real Save project control, then a new context opens the downloaded project via native file input.
  const save=p.getByRole('button',{name:'Save project',exact:true}).first();if(!await save.isVisible()){await p.locator('#quick [data-q="scene"]').click();await p.getByText('Project & files',{exact:true}).click();}
  const saved=p.waitForEvent('download',{timeout:30000});await save.click();const down=await saved;const dest=path.join(temp,'saved.zip');await down.saveAs(dest);assert(fs.statSync(dest).size>body.length);
  await c.close();
  const c2=await ctx(),p2=await c2.newPage();await p2.goto(base,{waitUntil:'domcontentloaded'});await p2.waitForFunction(()=>window.__studio?.MS,null,{timeout:90000});if(await p2.locator('#launchx').isVisible())await p2.locator('#launchx').click();
  await p2.locator('#file').setInputFiles(dest);await p2.waitForFunction(()=>__studio.S.objs.length===1,null,{timeout:30000});
  const after=await p2.evaluate(snapshot);assert.deepEqual(after,before);await p2.screenshot({path:path.join(temp,'reopened.png')});await c2.close();
  console.log('PASS original native add-on download; invalid external URI refused; native 3D file chooser; actual WebGL '+JSON.stringify(before)+'; Save project download '+fs.statSync(dest).size+' bytes; fresh profile reopened identical. Evidence directory '+temp);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
