import { WheelWake, streamedWheelWake } from '../../../src/core/wheelwake.js';
// Renderer adapter for the original streamed-world Car. All logical positions
// remain in the signed forest coordinates; visual geometry is rebased by chunk.
import * as THREE from 'three';
import {Car} from '../open-world/vehicle.js';
import {forestMood} from './journey-motifs.js';
import {ForestKit} from './forest-kit.js';
import {ForestJourney,CHUNK,WINDOW,WIDTH,ROAD_HALF,forestCentre,forestHeading,forestGround,chunkAt,nearestForestStation,forestClimate} from './forest-region.js';
const T=Math.PI*2,V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.88,...extra});
function mesh(g,m){const o=new THREE.Mesh(g,m);o.receiveShadow=true;return o;}
function disposeTree(root){
 const geo=new Set(),materials=new Set(),tex=new Set();
 root.traverse(n=>{if(n.geometry&&!n.geometry.userData.shared)geo.add(n.geometry);for(const m of [].concat(n.material||[])){if(!m)continue;materials.add(m);for(const k of Object.keys(m))if(m[k]?.isTexture)tex.add(m[k]);}});
 for(const g of geo)g.dispose();for(const m of materials)m.dispose();for(const t of tex)t.dispose();
}
// Sculpted tier silhouettes, not just one triangle or a single cone. Irregular
// branches narrow from a dark skirt to a lighter tip under the fog canopy.
function coniferGeo(species){
 const vertices=[],colors=[],indices=[],s=9;
 const tiers=species===0?[[.06,1.05],[.18,1.22],[.30,.44],[.33,1.03],[.47,.84],[.55,.36],[.57,.71],[.71,.50],[.78,.22],[.80,.45],[.94,.16],[1,0.02]]
 : [[0,.78],[.10,1.05],[.23,.81],[.35,1.08],[.46,.56],[.49,.78],[.62,.54],[.70,.22],[.74,.50],[.88,.31],[1,.01]];
 for(let i=0;i<tiers.length;i++)for(let j=0;j<s;j++){
  const [y,r]=tiers[i],a=j*T/s+.07*Math.sin(i+j*2.1),v=r*(.88+.14*Math.sin(j*2.7+i*.8));
  vertices.push(Math.cos(a)*v,y+.018*Math.sin(j*2.1+i),Math.sin(a)*v);
  const c=new THREE.Color().setHSL(.335+(species===1?.018:0)+.024*Math.sin(j*2.1+i),.29+.06*y,.23+.15*y+.025*Math.sin(i*1.7+j));
  colors.push(c.r,c.g,c.b);
 }
 for(let i=0;i<tiers.length-1;i++)for(let j=0;j<s;j++){const k=(j+1)%s,a=i*s+j,b=i*s+k,c=(i+1)*s+k,d=(i+1)*s+j;indices.push(a,d,c,a,c,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
// Near understory includes visible radial limbs and tapered branching stems.
// Leaf whorls stay above the vehicle; only trunks/rocks are rigid obstacles.
function branchesGeo(){
 const p=[],ix=[];
 for(let tier=0;tier<2;tier++)for(let j=0;j<4;j++){
  const a=j*T/4+tier*.53,y=.26+tier*.14,dx=Math.cos(a),dz=Math.sin(a),len=.66-tier*.11,base=p.length/3;
  for(let e=0;e<2;e++)for(let k=0;k<5;k++){const q=k*T/5,r=e?.009:.035;
   p.push(dx*(e?len:.04)-dz*Math.cos(q)*r,y+(e?.035:0)+Math.sin(q)*r*.24,dz*(e?len:.04)+dx*Math.cos(q)*r);}
  for(let k=0;k<5;k++){const q=(k+1)%5;ix.push(base+k,base+5+k,base+5+q,base+k,base+5+q,base+q);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
function trunkGeo(){
 const p=[],c=[],ix=[],n=8;
 for(let i=0;i<5;i++)for(let j=0;j<n;j++){const a=j*T/n,t=i/4,r=.50-.28*t+.045*Math.sin(j*2.3+i);p.push(Math.cos(a)*r+.035*Math.sin(t*4),t-.5,Math.sin(a)*r);const q=new THREE.Color().setHSL(.085,.24,.30+.08*Math.sin(j*2.1+i*.4));c.push(q.r,q.g,q.b);}
 for(let i=0;i<4;i++)for(let j=0;j<n;j++){const k=(j+1)%n,a=i*n+j,b=i*n+k,d=(i+1)*n+j,e=(i+1)*n+k;ix.push(a,d,e,a,e,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
function fernGeo(){
 const p=[],i=[];
 for(let a=0;a<8;a++){
  const yaw=a*T/8+.15*Math.sin(a*4),x=Math.cos(yaw),z=Math.sin(yaw);
  for(let j=0;j<5;j++){
   const t=j/5,u=(j+1)/5,w=.12*Math.sin(Math.PI*t),v=.12*Math.sin(Math.PI*u);
   const q=p.length/3;p.push(x*t-z*w,.5*Math.sin(t*Math.PI*.8),z*t+x*w,x*u-z*v,.5*Math.sin(u*Math.PI*.8),z*u+x*v,x*u+z*v,.5*Math.sin(u*Math.PI*.8),z*u-x*v,x*t+z*w,.5*Math.sin(t*Math.PI*.8),z*t-x*w);i.push(q,q+1,q+2,q,q+2,q+3);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();return g;
}
const obj=new THREE.Object3D();
function instance(g,m,entries,write){
 const o=new THREE.InstancedMesh(g,m,entries.length);o.receiveShadow=true;o.castShadow=false;
 for(let i=0;i<entries.length;i++){const e=entries[i];obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.scale.set(1,1,1);const color=write(obj,e);obj.updateMatrix();o.setMatrixAt(i,obj.matrix);if(color)o.setColorAt(i,color);}
 if(o.instanceColor)o.instanceColor.needsUpdate=true;o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();return o;
}
function strip(start,lo,hi,steps,offset,colors){
 const p=[],c=[],ix=[];
 for(let iz=0;iz<=steps;iz++){
  const z=start+iz*CHUNK/steps,mid=forestCentre(z);
  for(let j=0;j<2;j++){const x=mid+(j?hi:lo),h=forestGround(x,z)+offset,q=colors(j,z);p.push(x,h,z-start);c.push(q.r,q.g,q.b);}
  if(iz<steps){const k=iz*2;ix.push(k,k+2,k+3,k,k+3,k+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
function groundGeometry(start){
 const nx=40,nz=22,p=[],c=[],ix=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=-WIDTH+i*WIDTH*2/nx,z=start+j*CHUNK/nz,y=forestGround(x,z),q=new THREE.Color().setHSL(.22+.037*Math.sin(x*.27+z*.16)+.022*Math.cos(z*.031),.30+.12*Math.sin(x*.18-z*.043),.25+.065*Math.sin(x*.46)*Math.cos(z*.36)+.018*Math.sin(z*.98+x*.41));
  const dry=forestClimate(z).dryness,sand=new THREE.Color().setHSL(.088+.018*Math.sin(x*.1+z*.04),.51+.10*Math.sin(z*.037),.52+.06*Math.sin(x*.2+z*.055));q.lerp(sand,dry);
  p.push(x,y,z-start);c.push(q.r,q.g,q.b);
  if(i<nx&&j<nz){const o=j*(nx+1)+i;ix.push(o,o+nx+1,o+nx+2,o,o+nx+2,o+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
class ForestArt {
 constructor(scene){
  this.scene=scene;this.root=new THREE.Group();scene.add(this.root);this.chunks=new Map();this.origin=0;this.kit=new ForestKit();this.kit.ready.then(()=>{if(!this.dead)this.refresh=true;});
  this.geos={stationBase:new THREE.CylinderGeometry(1.40,1.40,.20,24),stationPost:new THREE.CylinderGeometry(.15,.23,1.4,12),stationRing:new THREE.TorusGeometry(.62,.075,8,32),stationDisc:new THREE.CylinderGeometry(.52,.52,.11,28),stationSlab:new THREE.BoxGeometry(1.18,.70,.23),stationPetal:new THREE.LatheGeometry([new THREE.Vector2(.10,0),new THREE.Vector2(.36,.14),new THREE.Vector2(.32,.42),new THREE.Vector2(.20,.55)],24),pine:coniferGeo(0),spruce:coniferGeo(1),broad:new THREE.IcosahedronGeometry(1,1),trunk:trunkGeo(),branches:branchesGeo(),fern:fernGeo(),stone:new THREE.IcosahedronGeometry(1,0),line:new THREE.BoxGeometry(.115,.014,3.1)};
  this.mats={stationStone:mat('#545c62'),stationBronze:mat('#be9966',{roughness:.45,metalness:.37}),stationMilk:mat('#d0dedd',{roughness:.45}),ground:mat('white',{vertexColors:true}),road:mat('white',{vertexColors:true,roughness:.87}),shoulder:mat('white',{vertexColors:true}),pine:mat('white',{vertexColors:true,side:THREE.DoubleSide}),broad:mat('#62785c'),trunk:mat('white',{vertexColors:true}),branch:mat('#665344',{side:THREE.DoubleSide}),fern:mat('#748861',{side:THREE.DoubleSide}),stone:mat('#696d62'),line:mat('#e1cf9b',{roughness:.95})};
 }
 build(data,detail){
  let g=new THREE.Group(),start=data.start;g.userData.owned=[];
  const add=(geo,material)=>{g.userData.owned.push(geo);g.add(mesh(geo,material));};
  const dryness=data.climate?.dryness||0,groundMat=dryness>.1?this.mats.ground.clone():this.mats.ground;if(groundMat!==this.mats.ground){groundMat.emissive.set('#ad7950');groundMat.emissiveIntensity=.13*dryness;g.userData.owned.push(groundMat);}add(groundGeometry(start),groundMat);
  const grey=(j,z)=>new THREE.Color().setHSL(.12,.075,.26+.016*Math.sin(z*.6+j*.7)+.009*Math.cos(z*1.8));
  const verge=(j,z)=>new THREE.Color().setHSL(.09+.035*Math.sin(z*.031),.31,.29+.055*Math.sin(z*.43+j*2.4)).lerp(new THREE.Color('#a58358'),forestClimate(z).dryness);
  add(strip(start,-ROAD_HALF,ROAD_HALF,36,.045,grey),this.mats.road);
  for(const s of [-1,1])add(strip(start,s<0?-7.55:ROAD_HALF,s<0?-ROAD_HALF:7.55,36,.024,verge),this.mats.shoulder);
  for(const s of [-1,1])add(strip(start,s<0?-ROAD_HALF+.16:ROAD_HALF-.27,s<0?-ROAD_HALF+.27:ROAD_HALF-.16,36,.056,()=>new THREE.Color('#d6c7ac')),this.mats.line);
  for(const s of [-1,1])add(strip(start,s*2.05-.40,s*2.05+.40,36,.049,(j,z)=>new THREE.Color().setHSL(.09,.055,.244+.013*Math.sin(z*.47+j))),this.mats.road);
  const lines=[];for(let n=Math.ceil(start/9);n*9<start+CHUNK;n++)lines.push({z:n*9});
  g.add(instance(this.geos.line,this.mats.line,lines,(o,t)=>{o.position.set(forestCentre(t.z),forestGround(forestCentre(t.z),t.z)+.059,t.z-start);o.rotation.y=forestHeading(t.z);}));
  const trees=detail?data.trees.filter(t=>!this.kit.tree(t)):data.trees;
  g.add(instance(this.geos.trunk,this.mats.trunk,trees,(o,t)=>{o.scale.set(t.rad*2,t.h*.86,t.rad*2);o.position.set(t.x,t.y+t.h*.43,t.z-start);o.rotation.y=t.yaw;return new THREE.Color().setHSL(.085,.20,.27+.15*t.tint);}));
  g.add(instance(this.geos.branches,this.mats.branch,trees,(o,t)=>{o.position.set(t.x,t.y,t.z-start);o.scale.set(t.crown,t.h,t.crown);o.rotation.y=t.yaw;}));
  for(const [sp,key] of [[0,'pine'],[1,'spruce'],[2,'broad']]){
   const list=trees.filter(t=>t.species===sp);
   if(sp<2)g.add(instance(this.geos[key],this.mats.pine,list,(o,t)=>{o.scale.set(t.crown,t.h*.79,t.crown);o.position.set(t.x,t.y+t.h*.23,t.z-start);o.rotation.y=t.yaw;return new THREE.Color().setHSL(.31+.08*t.tint,.18,.63+.26*t.tint);}));
   else g.add(instance(this.geos.broad,this.mats.broad,list.flatMap(t=>[0,1,2].map(k=>({...t,k}))),(o,t)=>{const a=t.yaw+t.k*T/3;o.position.set(t.x+Math.cos(a)*t.crown*.65,t.y+t.h*(.69+.045*t.k),t.z-start+Math.sin(a)*t.crown*.65);o.scale.set(t.crown*1.02,t.h*.28,t.crown*.97);o.rotation.y=a;return new THREE.Color().setHSL(.24+.07*t.tint,.29,.38+.15*t.tint);}));
  }
  g.add(instance(this.geos.fern,this.mats.fern,detail?data.plants.filter(t=>!this.kit.shapes.has(this.kit.plant(t))):data.plants,(o,t)=>{o.position.set(t.x,t.y+.04,t.z-start);o.scale.setScalar(t.scale);o.rotation.y=t.yaw;return new THREE.Color().setHSL(.23+.075*t.tint,.34,.48+.2*t.tint);}));
  g.add(instance(this.geos.stone,this.mats.stone,detail?data.stones.filter(t=>!this.kit.shapes.has(this.kit.stone(t))):data.stones,(o,t)=>{o.position.set(t.x,t.y+t.r*.34,t.z-start);o.scale.set(t.r,t.r*.64,t.r);o.rotation.y=t.yaw;}));
  if(detail){this.kit.trees(g,data);this.kit.plants(g,data);this.kit.stones(g,data);}this.kit.props(g,data);
  const missing=(data.props||[]).filter(t=>!this.kit.shapes.has(t.id));if(missing.length)g.add(instance(this.geos.stone,this.mats.stone,missing,(o,t)=>{o.position.set(t.x,t.y+t.r*.34,t.z-start);o.scale.set(t.r,t.r*.64,t.r);o.rotation.y=t.yaw;}));g.userData.detail=detail;
  if(data.station){
   const s=data.station,k=new THREE.Group();k.position.set(s.x,s.y,s.z-start);k.rotation.y=s.yaw;
   const part=(id,material,x,y,z)=>{const q=mesh(this.geos[id],this.mats[material]);q.position.set(x,y,z);k.add(q);return q;};
   part('stationBase','stationStone',0,.10,0);part('stationPost','stationBronze',0,.88,0);
   if(s.motif.id==='ring'){part('stationRing','stationBronze',0,2.09,0);const inner=part('stationRing','stationMilk',0,2.09,.045);inner.scale.setScalar(.81);}
   else if(s.motif.id==='clock'){part('stationRing','stationBronze',0,2.09,0);part('stationDisc','stationMilk',0,2.09,0).rotation.x=Math.PI/2;}
   else if(s.motif.id==='lamp'){part('stationPetal','stationBronze',0,1.65,0);part('stationPetal','stationMilk',0,2.03,0).rotation.z=Math.PI;}
   else part('stationSlab','stationBronze',0,1.88,0);
   // A legible original sign, no external texture or hidden content.
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const cx=canvas.getContext('2d');cx.fillStyle='#233841';cx.fillRect(0,0,256,128);cx.strokeStyle=s.motif.tone;cx.lineWidth=4;cx.strokeRect(6,6,244,116);cx.fillStyle=s.motif.tone;cx.font='bold 24px sans-serif';cx.textAlign='center';cx.fillText('WAYMARK',128,33);cx.font='17px sans-serif';cx.fillText(s.motif.name,128,65);cx.font='14px monospace';cx.fillText((s.ordinal<0?'−':'+')+String(Math.abs(s.ordinal)).padStart(4,'0'),128,99);
   const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const geo=new THREE.PlaneGeometry(1.17,.585),material=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});const plate=mesh(geo,material);plate.position.set(0,1.05,.19);k.add(plate);g.userData.owned.push(geo,material,tex);g.userData.stationId=s.id;g.add(k);
  }
  this.root.add(g);return g;
 }
 sync(region,z){
  const centre=chunkAt(z),origin=centre*CHUNK,rebased=origin!==this.origin;this.origin=origin;
  for(const [i,g] of this.chunks)if(Math.abs(i-centre)>WINDOW||this.refresh||g.userData.detail!==(Math.abs(i-centre)<=1)){g.removeFromParent();for(const o of g.userData.owned)o.dispose();for(const o of g.children)if(o.isInstancedMesh)o.dispose?.();this.chunks.delete(i);}
  this.refresh=false;
  for(let i=centre-WINDOW;i<=centre+WINDOW;i++){let q=this.chunks.get(i);if(!q){q=this.build(region.chunk(i),Math.abs(i-centre)<=1);this.chunks.set(i,q);}q.position.z=i*CHUNK-origin;q.visible=Math.abs(i-centre)<WINDOW; // the two outer chunks are retained, but beyond the visible fog
  }
  return rebased;
 }
 dispose(){this.dead=true;this.kit.dispose();for(const g of this.chunks.values()){for(const q of g.userData.owned)q.dispose();for(const o of g.children)if(o.isInstancedMesh)o.dispose?.();}this.chunks.clear();for(const g of Object.values(this.geos))g.dispose();for(const m of Object.values(this.mats))m.dispose();this.root.removeFromParent();}
}
function dreamDoor(){
 const g=new THREE.Group(),brass=mat('#c3a16e',{roughness:.41,metalness:.36}),dark=mat('#252d38',{metalness:.5}),light=mat('#afc9cd',{emissive:'#83c3c9',emissiveIntensity:.24,roughness:.45});
 const post=new THREE.BoxGeometry(.12,2.6,.20);
 for(const s of [-1,1]){const o=mesh(post,brass);o.position.set(s*.83,1.30,0);g.add(o);}
 const lintel=mesh(new THREE.BoxGeometry(1.78,.13,.20),brass);lintel.position.y=2.60;g.add(lintel);
 const sill=mesh(new THREE.BoxGeometry(1.76,.10,.64),dark);sill.position.y=.05;g.add(sill);
 const q=mesh(new THREE.PlaneGeometry(1.59,2.47),new THREE.MeshBasicMaterial({color:'#2b5259',transparent:true,opacity:.88,side:THREE.DoubleSide,depthWrite:false}));q.position.y=1.28;g.add(q);
 const inner=mesh(new THREE.RingGeometry(.59,.64,44),new THREE.MeshBasicMaterial({color:'#6d9c96',transparent:true,opacity:.70,side:THREE.DoubleSide,depthWrite:false}));inner.position.set(0,1.3,.015);g.add(inner);g.userData.ring=inner;
 const glow=mesh(new THREE.BoxGeometry(1.57,.025,.18),light);glow.position.y=2.52;g.add(glow);g.visible=false;return g;
}
export class ForestDrive {
 constructor(place,snapshot){
  this.place=place;this.scene=place.scene;this.art=new ForestArt(this.scene);this.journey=new ForestJourney({car:new Car(),snapshot});this.car=this.journey.car;this.car.root.visible=true;this.scene.add(this.car.root);
  for(const s of [-1,1]){const l=new THREE.SpotLight('#f2e1be',19,31,.29,.65,1.7);l.position.set(s*.65,.82,2.1);l.target.position.set(s*.7,-.1,18);this.car.root.add(l,l.target);}
  this.wake=new WheelWake(this.scene,{particles:300,marks:800,seed:51});this.door=dreamDoor();this.scene.add(this.door);this.cameraReady=false;this.doorT=0;this.fogBase=this.scene.fog?.isFogExp2?this.scene.fog.density:null;this.fogColor=this.scene.fog?.isFogExp2?this.scene.fog.color.clone():null;this.dustColor=new THREE.Color('#b9aa92');this.art.sync(this.journey.region,this.car.z);
 }
 enterUI(g){this.help0={text:g.hud.help.textContent,hidden:g.hud.help.hidden};g.hud.note('The Green Distance · local drive. W/S throttle/reverse, A/D steer, Space brake. Pause at a waymark or stop for a dream door.');if(g.hands?.buttons?.[3]){this.button0=g.hands.buttons[3][1];g.hands.buttons[3][1]='Brake';g.hands.buttons[3][0].textContent='Brake';}}
 frame(g,dt,P){
  const j=this.journey,c=this.car,paused=g.busy()||g.hud.typing||g.hud.dialEl||g.hud.sideEl||g.hud.cab,s=paused?{x:0,y:0}:g.stick();
  if(!paused&&g.keys.has('r')){if(!this.recovered){j.recover();this.recovered=true;g.hud.note('Car returned to the road.');}}else this.recovered=false;
  j.tick(dt,s.y,-s.x,paused||g.keys.has(' '));
  const rebased=this.art.sync(j.region,c.z);c.apply(0,this.art.origin);streamedWheelWake(this.wake,c,j.region,.12,dt,{brake:paused||g.keys.has(' ')});
  this.door.visible=!!j.door;
  if(j.door){const d=j.door;this.door.position.set(d.x,d.y,d.z-this.art.origin);this.door.rotation.y=d.yaw;this.door.userData.ring.rotation.z+=dt*.28;}
  const x=c.x,z=c.z-this.art.origin,y=c.y,hx=Math.sin(c.yaw),hz=Math.cos(c.yaw),target=new V3(x-hx*8.5,y+3.9,z-hz*8.5),look=new V3(x+hx*10,y+1.6,z+hz*10);
  if(!this.cameraReady||rebased){g.camera.position.copy(target);this.cameraReady=true;}else g.camera.position.lerp(target,1-Math.exp(-7*dt));g.camera.lookAt(look);this.wake.tick(dt,{originZ:this.art.origin,camera:g.camera,wind:.16,light:[.65,.77,.86]});
  P.update(dt,g.time,{camera:g.camera,tall:g.vh,p:{x,y,z}});
  const mood=forestMood(c.z),climate=forestClimate(c.z);if(this.fogBase!==null&&this.scene.fog?.isFogExp2){this.scene.fog.density=this.fogBase*(.80+.48*mood.mist)*(1-.27*climate.dryness);this.scene.fog.color.copy(this.fogColor).lerp(this.dustColor,climate.dryness*.78);}
  const speed=Math.round(Math.abs(c.speed)*3.6),dist=(j.distance/1000).toFixed(2),station=nearestForestStation(c.z),way=station&&Math.abs(station.z-c.z)<160?' · '+station.motif.name+' '+Math.round(Math.abs(station.z-c.z))+' m':'',help='LOCAL DRIVE · '+climate.biome.toUpperCase()+' · '+speed+' km/h · '+dist+' km'+way+' · W/S drive · A/D steer · Space brake · R recover · Tab dial';
  if(g.hud.help.textContent!==help)g.hud.help.textContent=help;g.hud.help.hidden=false;
  g.hint=null;if(j.canEnter()&&!paused){const mark=j.stationHere();g.hud.ask('E',mark&&j.readStation!==mark.id?'Read waymark · '+mark.motif.name:'Step through the dream door · First Light Reservoir');}else g.hud.ask(null);
  // Shared presence remains at its bounded doorway. No local car coordinates,
  // path, distance or RNG state are sent into the shared multiplayer room.
  g.say();
 }
 use(g){if(g.busy())return;if(!this.journey.canEnter()){g.hud.note('Bring the car to a complete stop near the road.');return;}const mark=this.journey.readWaymark();if(mark){g.hud.note(mark.motif.name+'. '+mark.motif.note+' Continue driving, or use the dream door.','item');return;}g.depart({k:'dial',to:'reservoir'});}
 leaveUI(g){if(this.fogBase!==null&&this.scene.fog?.isFogExp2){this.scene.fog.density=this.fogBase;this.scene.fog.color.copy(this.fogColor);}if(this.help0){g.hud.help.textContent=this.help0.text;g.hud.help.hidden=this.help0.hidden;}if(g.hands?.buttons?.[3]&&this.button0){g.hands.buttons[3][1]=this.button0;g.hands.buttons[3][0].textContent=this.button0;}g.hud.ask(null);}
 snapshot(){return this.journey.snapshot();}
 dispose(){this.wake.dispose();this.art.dispose();this.car.root.removeFromParent();if(this.car.mesh.userData.model?.dispose)this.car.mesh.userData.model.dispose();else disposeTree(this.car.root);this.door.removeFromParent();disposeTree(this.door);}
}
