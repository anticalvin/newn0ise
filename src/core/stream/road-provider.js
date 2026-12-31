// Finite creator-authored, sector-loaded road. All samples are absolute, deterministic
// and shared by editor preview, detailed and proxy geometry. No separate driving engine.
import * as THREE from 'three';import {createWindingRoad,climateAt} from '../road-stream.js';
const SIZE=64,GROUND=.025,Y=GROUND+.004;
export const STREAM_ROAD_DEFAULTS={seed:24911,length:1536,span:240,amplitude:14,detailSpan:120,detailAmplitude:2,width:8,shoulder:.7,biome:'changing',dashed:true};
export function roadRecipe(parameters={},origin=[0,0,0]){
 const p={...STREAM_ROAD_DEFAULTS,...parameters};if(!Number.isInteger(p.length)||p.length<512||p.length>4096||p.length%64||!Number.isFinite(p.width)||p.width<4||p.width>14||!Number.isFinite(p.shoulder)||p.shoulder<0||p.shoulder>2||!['changing','woodland','dry scrub','desert'].includes(p.biome))throw Error('Use a 512–4096 m road in 64 m increments with supported width, shoulders and biome.');
 const r=createWindingRoad(p),[ox,,oz]=origin;
 const sample=z=>{const q=r.sample(z-oz);return {...q,x:q.x+ox};},edge=(z,offset)=>{const q=sample(z);return q.x+offset*Math.sqrt(1+q.dx*q.dx);};
 const climate=z=>p.biome==='changing'?climateAt(z-oz,{seed:p.seed}):{biome:p.biome,dryness:p.biome==='woodland'?0:p.biome==='dry scrub'?.48:1};
 return {p,ox,oz,sample,edge,climate,bounds:[Math.floor((ox-128)/SIZE)*SIZE,Math.floor((oz-64)/SIZE)*SIZE,Math.ceil((ox+128)/SIZE)*SIZE,Math.ceil((oz+p.length)/SIZE)*SIZE],start:oz,end:oz+p.length};
}
export function validateRoadRecord(records,app){const rr=[...records].filter(r=>r.prefab==='drive.stream');if(!rr.length)return null;if(rr.length!==1)throw Error('Place only one Streamed road recipe per Blank scene.');const r=rr[0],t=r.transform;if(!app.level||app.terrain.preset!=='blank'||app.voxelGround?.active||app.levelSurface==='reactive-sand'||app.phys?.failed||(app.terrain.h&&app.terrain.h.some(h=>Math.abs(h)>.025)))throw Error('Streamed road needs ordinary flat Blank ground.');if(r.parent||r.link||Math.abs(t.position[1])>.001||t.rotation.some(x=>Math.abs(x)>.001)||t.scale.some(x=>Math.abs(x-1)>.001))throw Error('Keep the road recipe unparented, on y=0, with no rotation or scale. Move it horizontally if needed.');return r;}
function clip(poly,x,sign){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],inside=q=>sign*(q[0]-x)>=0,ia=inside(a),ib=inside(b);if(ia)out.push(a);if(ia!==ib){const t=(x-a[0])/(b[0]-a[0]);out.push([x,a[1]+t*(b[1]-a[1])]);}}return out;}
// Exact clipped road strips, including dashes aligned to world route rather than each sector.
export function stripVertices(recipe,sx,sz,step=2){const x0=sx*SIZE,x1=x0+SIZE,z0=Math.max(sz*SIZE,recipe.start),z1=Math.min((sz+1)*SIZE,recipe.end),v={road:[],shoulder:[],mark:[]};if(z1<=z0)return v;
 const {width:w,shoulder:s,dashed}=recipe.p;const strip=(key,l,h,a,b)=>{if(b-a<1e-6||h-l<1e-6)return;let q=[[recipe.edge(a,l),a],[recipe.edge(a,h),a],[recipe.edge(b,h),b],[recipe.edge(b,l),b]];q=clip(clip(q,x0,1),x1,-1);for(let i=1;i+1<q.length;i++)for(const p of [q[0],q[i+1],q[i]])v[key].push(p[0],key==='mark'?Y+.003:key==='road'?Y:Y-.001,p[1]);};
 for(let a=z0;a<z1-1e-7;){const b=Math.min(z1,a+step);strip('road',-w/2,w/2,a,b);strip('shoulder',-w/2-s,-w/2,a,b);strip('shoulder',w/2,w/2+s,a,b);for(const k of [-1,1])strip('mark',k*(w/2-.2)-.05,k*(w/2-.2)+.05,a,b);if(dashed){const n=Math.floor((a-recipe.start)/6);for(let d=n;d<=Math.floor((b-recipe.start)/6);d++){const q=recipe.start+d*6;strip('mark',-.06,.06,Math.max(a,q),Math.min(b,q+2.6));}}a=b;}
 return v;
}
function mesh(verts,color){if(!verts.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.95,side:THREE.DoubleSide}));m.receiveShadow=true;return m;}
function sectorVisual(recipe,sx,sz,full=true){const group=new THREE.Group(),x=sx*SIZE,z=sz*SIZE;const g=new THREE.PlaneGeometry(SIZE,SIZE,1,4).rotateX(-Math.PI/2),pos=g.attributes.position,col=[];for(let i=0;i<pos.count;i++){const cl=recipe.climate(z+SIZE/2+pos.getZ(i));col.push(...new THREE.Color('#607451').lerp(new THREE.Color('#af9775'),cl.dryness).toArray());}g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const ground=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.position.set(x+SIZE/2,GROUND,z+SIZE/2);ground.receiveShadow=true;group.add(ground);const d=stripVertices(recipe,sx,sz,full?2:4);for(const [k,color] of [['shoulder','#61594e'],['road','#3b4043'],['mark','#e8dfa9']]){const m=mesh(d[k],color);if(m)group.add(m);}return group;}
// Preview only a short representative span. The recipe, not generated chunks, is serialized.
export function buildRoadPreview(r){const recipe=roadRecipe(r.parameters),root=new THREE.Group();for(const sx of [-1,0])root.add(sectorVisual(recipe,sx,0));return {object:root,colliders:()=>[],dispose:()=>{root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}};}
export function createRoadProvider(app,r){const recipe=roadRecipe(r.parameters,r.transform.position),ph=app.phys,R=ph.R;
 const world={id:'creator-road:'+r.id,size:SIZE,bounds:recipe.bounds,colliderFloor:true,ground:()=>GROUND,voidDepth:5,noFade:true,recipe,
  buildProxy(sx,sz){return {obj:sectorVisual(recipe,sx,sz,false)};},
  buildFull(sx,sz){const obj=sectorVisual(recipe,sx,sz,true),x=sx*SIZE,z=sz*SIZE,cols=[];try{cols.push(ph.addStatic(R.ColliderDesc.cuboid(SIZE/2,.5,SIZE/2).setTranslation(x+SIZE/2,GROUND-.5,z+SIZE/2).setFriction(.95)));}catch(e){obj.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});throw e;}return{obj,dispose(){for(const c of cols)try{ph.world.removeCollider(c,false);}catch{}}};},
  tick(s){for(const c of s.sectors.values())if(c.proxy?.obj)c.proxy.obj.visible=!c.fullReady;},
 };return world;
}
