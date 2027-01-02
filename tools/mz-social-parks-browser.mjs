// Real native WebGL proof of original authored meshes on exact packed map
// terrain/roof fixtures. Not the complete streamed world or character renderer.
import {build} from 'esbuild';import {launch} from './cdp.mjs';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
const entry=`
import * as THREE from 'three';
import {PARKS,parkSite,buildSocialPark} from './projects/templates/open-world/social-parks.js';
import {roofPad,makeRoofHangout} from './projects/templates/open-world/roof-hangouts.js';
import {SurfaceMap} from './projects/templates/open-world/surface.js';
import {HeightField,landMask,terrainGeometry} from './projects/templates/open-world/terrain.js';
import {carveRoads} from './projects/templates/open-world/roads.js';
import {buildGeometry} from './projects/templates/open-world/buildings.js';
import {Skin} from './projects/templates/open-world/climb.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(960,640);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;document.body.append(r.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1.5,.05,500);scene.background=new THREE.Color(0xa0b7c6);scene.fog=new THREE.FogExp2(0xa0b7c6,.004);scene.add(new THREE.HemisphereLight(0xe8f4ff,0x6e5942,2.3));const sun=new THREE.DirectionalLight(0xffe3bb,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.5,far:90});scene.add(sun,sun.target);let group;
function render(f,x,y,z){if(group){scene.remove(group);group.traverse(m=>{m.geometry?.dispose();for(const q of [].concat(m.material||[]))q.dispose();});}group=f;scene.add(group);sun.position.set(x+16,y+29,z-18);sun.target.position.set(x,y,z);cam.lookAt(x,y,z);r.render(scene,cam);return {gl:r.getContext().getError(),draws:r.info.render.calls,triangles:r.info.render.triangles};}
const ids={capetown:[736583807,659872960],johannesburg:[62217941,621328546],durban:[25744025,638244716]};
window.preview=async(city,mode)=>{
 const s=PARKS[city],d=await(await fetch('/fixture/'+city)).json(),hf=new HeightField(d),H=(x,z)=>hf.at(x,z);if(!hf.baked)carveRoads(hf,d);const group=new THREE.Group(),ground=new THREE.Mesh(terrainGeometry(hf,landMask(d),1),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));ground.receiveShadow=true;group.add(ground);let x=s.x,z=s.z,y=H(x,z);
 if(mode==='park'){const surface=new SurfaceMap();surface.addTile('0_0',d,0,0);const p=parkSite(city,s.tile,d,H,(x,z)=>surface.classAt(x,z)),art=buildSocialPark(p,H);group.add(...art.meshes);y=art.sample(x,z).y;cam.position.set(x+19,y+15,z+18);}
 else{const b=d.buildings.find(b=>b.id===ids[city][mode==='social'?0:1]),g=buildGeometry({...d,buildings:[b]},H,()=>true,{}),mesh=g.geometry.index?g.geometry.toNonIndexed():g.geometry,skin=new Skin(mesh.attributes.position.array),p=roofPad(skin,mode==='activity');if(!p)throw Error('missing exact pad');x=p.x;z=p.z;y=p.y;const art=makeRoofHangout(p,city);art.group.position.set(x,y,z);group.add(art.group);cam.position.set(x+10,y+7,z+9);if(mesh!==g.geometry)mesh.dispose();g.geometry.dispose();}
 const nearby=d.buildings.filter(b=>b.p.some((v,i)=>i%2===0&&Math.hypot(v/10-x,b.p[i+1]/10-z)<75)),build=buildGeometry({...d,buildings:nearby},H,()=>true,{});if(build){const m=new THREE.Mesh(build.geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide}));m.receiveShadow=m.castShadow=true;group.add(m);}
 return render(group,x,y+.5,z);
};window.ready=true;`;
const JS=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const keys={capetown:'1_5',johannesburg:'0_-2',durban:'1_-1'};
const B=await launch({width:960,height:640,request:async(q,r)=>{if(q.url==='/scene.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(JS);return true;}if(q.url==='/proof'){r.writeHead(200,{'content-type':'text/html'});r.end('<body style="margin:0"><script type="module" src="/scene.js"></script>');return true;}if(q.url.startsWith('/fixture/')){const city=q.url.split('/').at(-1);r.end(await fs.readFile('data/world/za/'+city+'/t_'+keys[city]+'.json'));return true;}return false;}});
try{assert(await B.open('/proof','window.ready'));for(const [city,mode] of [['capetown','park'],['johannesburg','park'],['durban','park'],['capetown','social'],['durban','activity']]){const q=await B.eval('preview('+JSON.stringify(city)+','+JSON.stringify(mode)+')');console.log(city,mode,q);assert.equal(q.gl,0);assert(q.draws>=3&&q.triangles>1000);if(process.env.SOCIAL_SHOTS)await B.shot(process.env.SOCIAL_SHOTS+'-'+city+'-'+mode+'.png');}assert.deepEqual(B.errors,[]);}finally{B.close();}
