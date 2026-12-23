'use strict';
// Independent real exporter/loader check. No WebGL renderer, no CDN, no mock canvas.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-gpu']});
 const url='http://export-fixture.local/';
 const root=path.resolve(__dirname,'../..');
 async function page(){
   const ctx=await browser.newContext({acceptDownloads:true});
   await ctx.route(url+'**',async r=>{
     const rel=new URL(r.request().url()).pathname;
     if(rel==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><title>GLB fixture</title>'});
     const f=rel.startsWith('/three/')?path.resolve(root,'node_modules',rel.slice(1)):path.resolve(root,rel.slice(1));
     if(!f.startsWith(root+'/')||!fs.existsSync(f))return r.abort();
     return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});
   });
   const p=await ctx.newPage();await p.goto(url);return {p,ctx};
 }
 try{
   const t=await page();const downloaded=t.p.waitForEvent('download');
   const source=await t.p.evaluate(async()=>{
     const THREE=await import('three'),{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
     const {glbMaterialLimits,glbMaterialWarningText}=await import('/src/glb-material-limits.js');
     const tex=(rep,vertical)=>{const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');g.fillStyle='#000000';g.fillRect(0,0,8,8);g.fillStyle=vertical?'#0000ff':'#00ff00';g.fillRect(0,0,vertical?4:8,vertical?8:4);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t;};
     const metal=tex(2,true),rough=tex(4,false),m=new THREE.MeshPhysicalMaterial({metalnessMap:metal,roughnessMap:rough,metalness:1,roughness:1});
     const mesh=new THREE.Mesh(new THREE.BoxGeometry(),m);const g=new THREE.Group();g.add(mesh);
     const warning=glbMaterialWarningText(glbMaterialLimits([{name:'Brass vessel',vis:true,kind:'prim',holder:g}]));
     const bytes=await new GLTFExporter().parseAsync(g,{binary:true,onlyVisible:true});
     const a=document.createElement('a');a.download='material-repeat-fixture.glb';a.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));a.click();
     return {warning,metal:metal.repeat.toArray(),rough:rough.repeat.toArray()};
   });
   const file=await (await downloaded).path(),bytes=fs.readFileSync(file);
   assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);
   const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
   const packed=json.materials[0].pbrMetallicRoughness.metallicRoughnessTexture;
   assert.deepEqual(packed.extensions.KHR_texture_transform.scale,[2,2]);
   assert.deepEqual(source.metal,[2,2]);assert.deepEqual(source.rough,[4,4]);
   assert.match(source.warning,/Brass vessel: tiling \(metal 2 × 2; roughness 4 × 4\)/);
   await t.ctx.close();
   const fresh=await page();
   const decoded=await fresh.p.evaluate(async b64=>{
     const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
     const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
     const scene=(await new GLTFLoader().parseAsync(b.buffer,'')).scene;let m;scene.traverse(n=>{if(n.isMesh)m=n.material;});
     const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');g.drawImage(m.roughnessMap.image,0,0,8,8);
     const px=(x,y)=>[...g.getImageData(x,y,1,1).data];
     return {rough:m.roughnessMap.repeat.toArray(),metal:m.metalnessMap.repeat.toArray(),samples:[px(1,1),px(6,1),px(1,6),px(6,6)]};
   },bytes.toString('base64'));
   assert.deepEqual(decoded.rough,[2,2]);assert.deepEqual(decoded.metal,[2,2]);
   // Both source data channels survive packing, but cannot preserve different UV repeat counts.
   assert.equal(new Set(decoded.samples.map(p=>p[1])).size,2);assert.equal(new Set(decoded.samples.map(p=>p[2])).size,2);
   console.log('PASS actual GLB bytes',bytes.length,'packed transform',packed.extensions.KHR_texture_transform.scale,'fresh decoded',JSON.stringify(decoded));
   await fresh.ctx.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
