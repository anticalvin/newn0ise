// Native renderer proof using the real surveyed roof, authored suite meshes,
// available packed furnishings and Core's Environment + FILM, same camera/time
// for old outdoor fill vs local aperture-aware light. Not a streamed world run.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {browser} from './neural-net-play.mjs';
const roof=await fs.readFile('data/world/za/capetown/t_-2_4.json'),manifest=JSON.parse(await fs.readFile('data/world/za/manifest.json'));
assert.equal(createHash('sha256').update(roof).digest('hex'),manifest.regions.capetown.tiles['-2_4'].sha256);
const composed=process.env.SUITE_POST==='1';
const fixture=`
import * as THREE from 'three';
import {suite} from './projects/templates/open-world/penthouse.js';
import {furnishings} from './projects/templates/open-world/suite-props.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {TERRACE_BAG} from './projects/templates/open-world/suite-loft.js';
import {Environment} from './src/core/env.js';
import {makeShared} from './src/core/glsl.js';
import {FILM,installFilm} from './src/core/filmtone.js';
import {Goods} from './projects/templates/open-world/goods.js';
import {createPost} from './src/core/post.js';
import {IDENTITY,gradeAt} from './projects/templates/open-world/identity.js';
const roof=await(await fetch('/fixture.json')).json(),hf=new HeightField(roof),scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;installFilm();renderer.toneMapping=FILM;renderer.toneMappingExposure=1;renderer.debug.checkShaderErrors=true;renderer.info.autoReset=false;document.body.append(renderer.domElement);
const env=new Environment(renderer,scene,makeShared());env.sky.material.uniforms.uCape.value=1;env.setRegionalSky('capetown',true);env.fogHeld=true;scene.fog.density=.0001;
const world={tiles:new Map([['-2_4',{hf,data:roof}]]),origin:{x:-1000,z:4000},a:{env},dark:0,life:{daily:{goods:new Goods({})}}};
const s=suite(world);if(!s)throw Error('surveyed suite absent');scene.add(s.group);s.group.updateMatrixWorld(true);
const camera=new THREE.PerspectiveCamera(58,960/600,.035,10000),focus=new THREE.Vector3(),point=p=>s.group.localToWorld(new THREE.Vector3(...p));
const angles={lounge:[[-.8,1.65,-3],[-3.3,1.5,3]],kitchen:[[-.45,1.72,-1.6],[-4.3,1.2,-5.4]],loft:[[4,4.55,-5.6],[-1,3.9,1.8]],pool:[[0,2.1,9.5],[0,.55,16.2]],training:[[-3.8,2.5,11.1],[-6.45,1.80,13.2]]};
let lastHour=null;
const composed=${composed},post=composed?createPost({renderer,scene,camera}):null;
function pixelStats(){const gl=renderer.getContext(),w=640,h=440,p=new Uint8Array(w*h*4);gl.readPixels(160,80,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);let sum=0,clip=0,dark=0;const bins=new Uint32Array(256);for(let i=0;i<p.length;i+=4){const L=Math.round(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]);bins[L]++;sum+=L;if(L>245)clip++;if(L<10)dark++;}const q=f=>{let n=0;for(let i=0;i<256;i++){n+=bins[i];if(n>=f*w*h)return i;}};return {mean:sum/(w*h),clip:clip/(w*h),dark:dark/(w*h),p10:q(.1),p50:q(.5),p90:q(.9),gl:gl.getError(),triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,postFrames:post?.frames??0};}
window.inspect=async(name,time,fixed)=>{const pose=angles[name],indoor=['lounge','kitchen','loft'].includes(name);camera.position.copy(point(pose[0]));focus.copy(point(pose[1]));camera.lookAt(focus);
 env.nightInterior=indoor;env.suiteLocal=fixed;env.glow=indoor&&!fixed?.9:.1;env.set({time,cloud:.26,wind:0});world.dark=1-env.day;s.lighting.setProofMix(fixed?1:0);s.updateLighting(env.day);
 // PMREM is the actual Core sky, identical for the same clock hour. Only the
 // local surface response and night global fill state are changed.
 env.envAt=0;if(time===lastHour)env.envDirty=false;camera.updateMatrixWorld(true);env.update(0,camera,focus);env.sun.shadow.needsUpdate=true;lastHour=time;renderer.info.reset();if(composed)post.renderWith({photographic:true,on:true,strength:.18,threshold:1.45,radius:.72,ao:.85,bounce:.85,edgeSafe:true,grain:0,vignette:.1,grade:gradeAt(IDENTITY.capetown,env.day,{}),samples:4});else renderer.render(scene,camera);return {...pixelStats(),hemi:env.hemi.intensity,environment:scene.environmentIntensity,day:env.day,sun:env.sun.intensity};};
window.assets=()=>{let loaded=0,fallback=0;const p=s.group.getObjectByName('Suite furnishings');p.traverse(o=>{if(o.isInstancedMesh)loaded++;if(o.name.startsWith('Roof fallback'))fallback++;});return {loaded,fallback,original:p.children.filter(o=>furnishings.some(f=>f[0]===o.name)).length,want:furnishings.length};};
window.ready=true;
`;
const JS=await build({stdin:{contents:fixture,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const server=createServer(async(q,r)=>{const p=q.url.split('?')[0];if(p==='/fixture.js')return r.setHeader('content-type','text/javascript').end(JS.outputFiles[0].contents);if(p==='/fixture.json')return r.end(roof);if(p.startsWith('/assets/')&&!p.includes('..')){try{const b=await fs.readFile('.'+p);return r.end(b);}catch{r.statusCode=404;return r.end('Asset not in sparse fixture');}}r.end('<!doctype html><style>body{margin:0;overflow:hidden}</style><script type="module" src="/fixture.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:960,h:600});
const out=process.argv[2]||'/tmp/mzanzi-suite-local-light';await fs.mkdir(out,{recursive:true});
try{
 const p=await B.page('http://127.0.0.1:'+server.address().port,'window.ready');await p.until('window.assets().fallback===0&&window.assets().original===window.assets().want',60000);console.log('assets',await p.eval('return assets()'));
 const results={};for(const [name,time] of (composed?[['lounge',13],['lounge',22]]:[['lounge',13],['lounge',22],['kitchen',13],['kitchen',22],['pool',13],['pool',22],['training',13]]))for(const fixed of [false,true]){
  const n=name+'-'+time+'-'+(fixed?'local':'old');results[n]=await p.eval('return await inspect('+JSON.stringify(name)+','+time+','+fixed+')');assert.equal(results[n].gl,0);assert.ok(results[n].triangles>10000&&(!composed||results[n].postFrames>0));await p.shot(out+'/'+n+'.jpg');console.log(n,results[n]);
 }
 for(const time of [13,22]){const a=results['lounge-'+time+'-old'],b=results['lounge-'+time+'-local'];assert.ok(b.mean<a.mean*.94&&b.p50>10,JSON.stringify({a,b}));if(!composed){const old=results['pool-'+time+'-old'],fix=results['pool-'+time+'-local'];assert.ok(Math.abs(old.mean-fix.mean)<1.0,JSON.stringify({old,fix}));}}
 if(composed){const n='training-13-local';results[n]=await p.eval('return await inspect("training",13,true)');assert.equal(results[n].gl,0);await p.shot(out+'/'+n+'.jpg');console.log(n,results[n]);}
 assert.equal(p.errors.length,0,p.errors.join('\n'));await fs.writeFile(out+'/measurements.json',JSON.stringify(results,null,2));
}finally{await B.close();server.close();}
