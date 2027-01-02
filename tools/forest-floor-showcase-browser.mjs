// Reproducible WebGL witness of the actual Core/FilmKit live scene stack.
// CHROME=/path/to/chromium node tools/forest-floor-showcase-browser.mjs
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const out=process.env.SHOWCASE_OUT||'/tmp/n0-showcase-preview';
await mkdir(out,{recursive:true});
const spec=JSON.parse(await readFile('docs/media/core-showcase/forest-floor-study.json','utf8')),wasm=await readFile('assets/engine/trace/n0trace_bg.wasm');
const source=`
import * as THREE from 'three';
import {compile} from './src/film/film.js';import {buildWorld,buildSky,meter} from './src/film/three.js';import init,{bake_material,material_colors,sky_map} from './assets/engine/trace/n0trace.js';import {installFilm,FILM} from './src/core/filmtone.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.debug.checkShaderErrors=true;installFilm();r.toneMapping=FILM;document.body.append(r.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.04,250);
await init({module_or_path:await (await fetch('/trace.wasm')).arrayBuffer()});
const f=compile(${JSON.stringify(spec)}),live=buildWorld({THREE,film:f,bake:bake_material,colors:material_colors,size:512,maxCopies:60000,lights:8,detail:1.4,anisotropy:8,practicalShadows:true});
scene.add(live.group);const air=buildSky({THREE,renderer:r,scene,film:f,skyMap:sky_map,shadow:55});r.toneMappingExposure=air.exposure;
window.proof={counts:f.counts,warnings:f.warnings,shots:f.shots.map(x=>x.name)};
window.capture=i=>{
 const s=f.shots[i],p=s.camera(s.seconds*.5);camera.position.set(...p.pos);camera.up.set(...p.up);camera.lookAt(...p.tgt);camera.fov=p.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);air.aim(camera.position);live.at(s.start+s.seconds*.5);live.update(camera,r.domElement.height);
 r.render(scene,camera);const e=meter({THREE,renderer:r,scene,camera,key:f.sky.key})*1.12;if(Number.isFinite(e)&&e>0)r.toneMappingExposure=e;
 r.render(scene,camera);r.getContext().finish();return {image:r.domElement.toDataURL('image/jpeg',.94).split(',')[1],name:s.name,exposure:r.toneMappingExposure,triangles:r.info.render.triangles,calls:r.info.render.calls,error:r.getContext().getError()};
};
`;
const {outputFiles}=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:1200,height:675,args:['--disable-dev-shm-usage'],request:async(q,res)=>{
 if(q.url==='/study'){res.writeHead(200,{'content-type':'text/html'});res.end('<style>body{margin:0;overflow:hidden}</style><script type="module" src="/study.js"></script>');return true;}
 if(q.url==='/study.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(outputFiles[0].contents);return true;}
 if(q.url==='/trace.wasm'){res.writeHead(200,{'content-type':'application/wasm'});res.end(wasm);return true;}
 return false;
}});
try{
 assert.ok(await b.open('/study','!!window.capture'),JSON.stringify(b.errors));const meta=await b.eval('window.proof');assert.equal(meta.shots.length,3);assert.deepEqual(meta.warnings,[]);console.log(meta);
 for(const [i,name] of ['forest-floor','bark-undergrowth','autumn-canopy'].entries()){
  const r=await b.eval('window.capture('+i+')',180000);assert.ok(r.image&&r.triangles>10000&&r.calls>2&&r.error===0,JSON.stringify(r).slice(0,300));await writeFile(out+'/'+name+'.jpg',Buffer.from(r.image,'base64'));delete r.image;console.log(r);
 }
 assert.deepEqual(b.errors,[]);console.log('PASS genuine FilmKit WebGL framebuffer captures');
}finally{b.close();}
