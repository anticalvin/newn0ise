import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {browser} from './neural-net-play.mjs';import assert from 'node:assert/strict';
const entry=String.raw`import * as THREE from 'three';
import {Places} from './projects/templates/open-world/places.js';
import {HeightField,landMask,terrainGeometry} from './projects/templates/open-world/terrain.js';
import {RoadGraph,roadGeometries,toGeometry} from './projects/templates/open-world/roads.js';
import {BuildingIndex,buildGeometry,tileMaterial} from './projects/templates/open-world/buildings.js';
import {SurfaceMap,SURF} from './projects/templates/open-world/surface.js';
import {GROUND,loadSurfaces} from './projects/templates/open-world/ground.js';
import {isShopOpen} from './projects/templates/open-world/shop-hours.js';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1060,660);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;document.body.style.margin='0';document.body.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xa3b5bf);scene.fog=new THREE.FogExp2(0xa3b5bf,.002);const camera=new THREE.PerspectiveCamera(54,1060/660,.12,350);
const loaded=await loadSurfaces('/assets/world/surfaces-');if(!loaded)throw Error('native atlas absent');
const d=await(await fetch('/fixtures/long-street-tile.json')).json();d.region='capetown';
const hf=new HeightField(d),H=(x,z)=>hf.at(x,z),ox=d.tx*1000,oz=d.tz*1000,t={key:d.tx+'_'+d.tz,data:d,ox,oz,stations:[]},bi=new BuildingIndex(),graph=new RoadGraph(),surf=new SurfaceMap();bi.addTile(t.key,d,ox,oz);graph.addTile(t.key,d,ox,oz);surf.addTile(t.key,d,ox,oz);
const ground=surf.groundPixels(t.key),gt=new THREE.DataTexture(ground.data,ground.n,ground.n);gt.magFilter=THREE.LinearFilter;gt.minFilter=THREE.LinearMipmapLinearFilter;gt.generateMipmaps=true;gt.needsUpdate=true;
const places=new Places(),near=(x,z)=>{const r=graph.nearest(x+ox,z+oz,70,true);return r?{x:r.x-ox,z:r.z-oz,yaw:0}:null;};
const front=places.build(t,H,near,(x,z)=>!bi.inside(ox+x,oz+z),(x,z)=>surf.classAt(x+ox,z+oz)===SURF.PAVEMENT&&graph.clearOfRoads(x+ox,z+oz,.28),13);
const roller=front.userData.shutters;
const rows=roller.rows.filter(r=>isShopOpen(r,13)&&!isShopOpen(r,23)&&r.w>4&&Math.hypot(r.x-558,r.z-410)<190);
if(!rows.length)throw Error('no actual storefronts nearby');
const chosen=rows.sort((a,b)=>b.w-a.w)[0],nearby=rows.filter(r=>Math.hypot(r.x-chosen.x,r.z-chosen.z)<20);const tile=new THREE.Group();tile.position.set(-chosen.x,0,-chosen.z);scene.add(tile);tile.add(front);
const mats=[tileMaterial({side:THREE.DoubleSide,rough:1,org:{uOrg:GROUND.uOrg}}),tileMaterial({polygonOffset:4}),tileMaterial({windows:true,side:THREE.DoubleSide,rough:.85})];
for(const m of mats){m.userData.u.uFade.value=1;m.userData.u.uGround.value=gt;m.userData.u.uDetail.value=1;}
const land=new THREE.Mesh(terrainGeometry(hf,landMask(d),1,(x,z,q)=>surf.pavedNear(t.key,x,z,q)),mats[0]);land.receiveShadow=true;tile.add(land);
const roads=roadGeometries({...d,roads:d.roads.filter(r=>r.p.some((v,i)=>!(i%2)&&Math.hypot(v/10-chosen.x,r.p[i+1]/10-chosen.z)<150))},H,new Set(),undefined,(x,z)=>surf.pavedRound(t.key,x,z));
for(const a of Object.values(roads)){const g=toGeometry(a);if(g){const m=new THREE.Mesh(g,mats[1]);m.receiveShadow=true;tile.add(m);}}
const b=buildGeometry(d,H,r=>r.p.some((v,i)=>!(i%2)&&Math.hypot(v/10-chosen.x,r.p[i+1]/10-chosen.z)<130),{architecture:{maxTriangles:10000},street:(x,z)=>[SURF.ROAD,SURF.PAVEMENT,SURF.PLAZA,SURF.APRON,SURF.PATH].includes(surf.classAt(x+ox,z+oz))});
const m=new THREE.Mesh(b.geometry,mats[2]);m.castShadow=m.receiveShadow=true;tile.add(m);if(b.detailGeometry){const t=new THREE.Mesh(b.detailGeometry,mats[2]);t.castShadow=t.receiveShadow=true;tile.add(t);}
const hemi=new THREE.HemisphereLight(0xe5efff,0x8a7862,1.25);scene.add(hemi);const sun=new THREE.DirectionalLight(0xffefd9,2.1);sun.position.set(22,chosen.y+35,17);scene.add(sun);const nx=Math.sin(chosen.yaw),nz=Math.cos(chosen.yaw),tx=nz,tz=-nx;
camera.position.set(nx*8+tx*2.5,chosen.y+2.55,nz*8+tz*2.5);camera.lookAt(0,chosen.y+1.85,0);
window.draw=(hour,shutters=true)=>{roller.update(hour);roller.group.visible=shutters;renderer.render(scene,camera);return {shop:chosen.n,id:chosen.id,kind:chosen.k,hours:chosen.hours,tile:t.key,nearby:nearby.length,mounted:roller.n,closed:roller.panel?.count||0,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,chosenClosed:roller.slots?.has(chosen.id)}};
`;
const j=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const srv=createServer(async(q,r)=>{try{if(q.url==='/')return r.setHeader('Content-Type','text/html').end('<script type=module src=/scene.js></script>');if(q.url==='/scene.js')return r.setHeader('Content-Type','text/javascript').end(j);const p=q.url.split('?')[0],file=p.startsWith('/assets/world/')?'../night-lighting-work'+p:'.'+p;const b=await readFile(file);r.setHeader('Content-Type',p.endsWith('.webp')?'image/webp':p.endsWith('.json')?'application/json':'application/octet-stream');r.end(b);}catch{r.writeHead(404).end();}});await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const b=await browser({software:true,w:1060,h:660});
try{await mkdir('previews',{recursive:true});const p=await b.page('http://127.0.0.1:'+srv.address().port,'typeof draw==="function"');
 for(const [name,h,s] of [['closed',23.5,true],['open',13,true]]){const r=await p.eval('return draw('+h+','+s+')');console.log(name,JSON.stringify(r));const data=await p.eval('return document.querySelector("canvas").toDataURL("image/jpeg",.90)');await writeFile('previews/actual-front-'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'));if(s)assert.equal(r.chosenClosed,h>23);}
 assert(!p.errors.some(e=>/WebGLProgram|shader|TypeError|ReferenceError/i.test(e)),p.errors.join('\n'));
 console.log('PASS actual native Places mesh, exact Long Street tile and fixed-camera schedule comparison');
}finally{await b.close();srv.close();}
