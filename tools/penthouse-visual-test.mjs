// Native suite WebGL inspection, using the surveyed Cape Town roof part and actual props.
// This is an isolated GPU scene, not a claim of a full streamed/tile-world visit.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
const roof=JSON.parse(fs.readFileSync(new URL('../data/world/za/capetown/t_-2_4.json',import.meta.url)));
assert(roof.buildings.some(b=>b.id===1125233758&&b.parts.some(p=>p.id===1420022504)));
const code=`import * as THREE from 'three'; import { suite } from '../projects/templates/open-world/penthouse.js';
const roof=await (await fetch('/fixture.json')).json();
const world={tiles:new Map([['-2_4',{hf:{at:()=>10},data:roof}]]),origin:{x:20,z:-10},dark:0};
const s=suite(world); if(!s)throw Error('suite missing');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0xaec4cf);
// Inspect actual suite local coordinates, with simple neutral sky and no simulated city backdrop.
s.group.position.set(0,0,0); s.group.rotation.set(0,0,0);scene.add(s.group);
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;document.body.append(renderer.domElement);
const ambient=new THREE.HemisphereLight(0xcde7fb,0x8e765b,2.35);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xffe3ba,3.2);sun.position.set(-16,24,9); sun.target.position.set(0,0,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-23,right:23,top:24,bottom:-24,near:1,far:60});sun.shadow.bias=-.0003;scene.add(sun,sun.target);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.035,200);
const angles={pool:[[11,9,20],[0,.5,12.6]],entry:[[0,1.7,8.9],[0,1.4,0.0]],lounge:[[-.8,1.65,-4],[-3.3,1.5,3]],garden:[[6.4,1.65,9.2],[0,.3,15.2]],bath:[[3.01,1.62,-1.25],[5.45,1.3,-1.05]],art:[[-1.1,1.9,-5.7],[1.928,2.0,-5.7]],roof:[[23,27,28],[0,1,5]],night:[[10,8,20],[0,.4,12.7]]};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
window.inspectSuite=async(name)=>{const pose=angles[name];if(!pose)throw Error('unknown shot');world.dark=name==='night'?1:0; scene.background.set(name==='night'?0x172331:0xaec4cf);ambient.intensity=name==='night'?.48:2.35;sun.intensity=name==='night'?.06:3.2;camera.position.set(...pose[0]);camera.lookAt(...pose[1]);renderer.render(scene,camera);await sleep(150);renderer.render(scene,camera);const result={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,props:[],programs:renderer.info.programs.length};s.group.traverse(o=>{if(o.isGroup&&o.name)result.props.push(o.name);});return result;};
window.suiteReadyInfo=()=>{let count=0,materials=0,slots=0,fallbacks=0; s.group.traverse(o=>{if(o.isMesh){count++;materials+=Array.isArray(o.material)?o.material.length:1}if(o.name.startsWith('Roof slot '))slots++;if(o.name.startsWith('Roof fallback '))fallbacks++;});return {count,materials,slots,fallbacks,oldProps:(s.group.getObjectByName('Suite furnishings')?.children||[]).filter(o=>!/^Roof slot |^0[1-4]-/.test(o.name)).length};};
window.inspectWaterMotion=async()=>{await window.inspectSuite('pool');const pool=s.group.getObjectByName('Roof pool');if(!pool)throw Error('Missing pool');const c=pool.getWorldPosition(new THREE.Vector3()).project(camera);const gl=renderer.getContext(),x=Math.round((c.x+1)*innerWidth/2),y=Math.round((c.y+1)*innerHeight/2),w=100,h=74;const read=()=>{const a=new Uint8Array(w*h*4);gl.readPixels(x-w/2,y-h/2,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};const a=read();await sleep(600);renderer.render(scene,camera);const b=read();let changed=0,delta=0;for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>3)changed++;delta+=d;}return {changed,pixels:w*h,meanChannelDelta:delta/(w*h*3),waterTransparent:pool.material.transparent,waterDepthWrite:pool.material.depthWrite};};
window.suiteInspected=true;`;
const compiled=await build({stdin:{contents:code,resolveDir:new URL('.',import.meta.url).pathname,sourcefile:'penthouse-gpu-fixture.mjs',loader:'js'},bundle:true,write:false,format:'esm',platform:'browser'});
const files={'/fixture.html':['text/html','<!doctype html><html><body style="margin:0;overflow:hidden"><script type="module" src="/fixture.js"></script></body></html>'],'/fixture.json':['application/json',JSON.stringify(roof)],'/fixture.js':['text/javascript',compiled.outputFiles[0].contents]};
const browser=await launch({width:1440,height:900,request:(q,r)=>{const f=files[q.url];if(!f)return false;r.writeHead(200,{'content-type':f[0]});r.end(f[1]);return true;}});
const output=process.argv[2]||'tools/out/penthouse';fs.mkdirSync(output,{recursive:true});
try{assert(await browser.open('/fixture.html','window.suiteInspected===true'),browser.errors.join('\n'));for(let i=0;i<75;i++){await browser.sleep(400);const stats=await browser.eval('suiteReadyInfo()');if(stats.slots===12&&stats.fallbacks===0&&stats.oldProps===24)break;}
const results={stats:await browser.eval('suiteReadyInfo()')};for(const shot of ['pool','entry','lounge','garden','bath','art','roof','night']){results[shot]=await browser.eval('inspectSuite('+JSON.stringify(shot)+')');await browser.shot(output+'/'+shot+'.png');}
results.water=await browser.eval('inspectWaterMotion()');results.errors=browser.errors;results.logs=browser.logs;fs.writeFileSync(output+'/metrics.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results));assert.equal(browser.errors.length,0,browser.errors.join('\n'));assert(results.pool.triangles>0);assert(results.pool.calls>0);assert.equal(results.stats.slots,12);assert.equal(results.stats.fallbacks,0);assert.equal(results.stats.oldProps,24);assert(results.water.changed>100,JSON.stringify(results.water));assert.equal(results.water.waterTransparent,true);assert.equal(results.water.waterDepthWrite,false);assert(!browser.logs.some(x=>x.includes('Suite model unavailable')),browser.logs.join('\n'));
}finally{browser.close()}
