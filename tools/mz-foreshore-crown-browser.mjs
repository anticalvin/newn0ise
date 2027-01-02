import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {browser} from './neural-net-play.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=new URL('../data/world/za/',import.meta.url),file=await readFile(new URL('capetown/blocks.bin',root)),man=JSON.parse(await readFile(new URL('manifest.json',root)));
assert.equal(createHash('sha256').update(file).digest('hex'),man.regions.capetown.blocks.sha256);
const entry=String.raw`
import * as THREE from 'three';
import {Blocks,BYTES} from './projects/templates/open-world/skyline.js';
import {GROUND} from './projects/templates/open-world/ground.js';
import {FORESHORE_CROWN} from './projects/templates/open-world/foreshore-crown.js';
import {Environment} from './src/core/env.js';import {makeShared} from './src/core/glsl.js';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(840,480);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.style.margin='0';document.body.append(renderer.domElement);
const scene=new THREE.Scene(),E=new Environment(renderer,scene,makeShared()),camera=new THREE.PerspectiveCamera(45,840/480,.5,4000);E.sky.material.uniforms.uCape.value=1;E.p.cloud=.1;
const data=await(await fetch('/blocks.bin')).arrayBuffer(),I=new Int16Array(data),rows=[],O={x:-965,z:3864};
for(let i=0;i<data.byteLength/BYTES;i++)if(Math.hypot(I[i*8]-O.x,I[i*8+1]-O.z)<800)rows.push(i);
const sample=new Uint8Array(rows.length*BYTES);rows.forEach((i,j)=>sample.set(new Uint8Array(data,i*BYTES,BYTES),j*BYTES));
const B=new Blocks(sample.buffer,null,'capetown');scene.add(B.mesh);
window.draw=(hour,visible,shift=0)=>{const origin={x:O.x+shift,z:O.z-shift};E.set({time:hour});GROUND.uNight.value=1-E.day;GROUND.uOrg.value.set(origin.x,origin.z);B.update({origin,tiles:new Map()});B.foreshore.visible=visible;camera.position.set(-210-shift,155,330+shift);camera.lookAt(-shift,100,shift);E.sky.position.copy(camera.position);E.sun.target.position.set(-shift,65,shift);E.sun.position.copy(E.sun.target.position).addScaledVector(E.lightDir,180);scene.fog.color.set(hour>20?'#151c26':'#a8becf');scene.fog.density=.0007;renderer.render(scene,camera);return {n:B.shown,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,gl:renderer.getContext().getError(),emission:B.foreshore.children[1].material.emissiveIntensity}};
`;
const bundle=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const s=createServer((q,r)=>q.url==='/blocks.bin'?r.end(file):q.url==='/script.js'?r.setHeader('Content-type','text/javascript').end(bundle):r.setHeader('Content-type','text/html').end('<script type="module" src="/script.js"></script>'));
await new Promise(r=>s.listen(0,'127.0.0.1',r));const out=process.argv[2]||'/tmp/mz-foreshore-crown';await mkdir(out,{recursive:true});const b=await browser({software:true,w:840,h:480});
try{const p=await b.page('http://127.0.0.1:'+s.address().port,'!!window.draw');for(const [hour,name] of [[14,'day'],[22,'night']]){const old=await p.eval('return draw('+hour+',false)');await p.shot(out+'/'+name+'-before.jpg');const local=await p.eval('return draw('+hour+',true)');await p.shot(out+'/'+name+'-crown.jpg');console.log(name,old,local,p.errors);assert.equal(old.n,local.n);assert.equal(local.calls-old.calls,2);assert.equal(local.triangles-old.triangles,4312);assert.equal(local.gl,0);assert.equal(p.errors.length,0);assert.ok(name==='day'?local.emission===0:local.emission>1);}
const r=await p.eval('return draw(14,true,1000)');assert.equal(r.gl,0);await p.close();
}finally{await b.close();s.close();}
