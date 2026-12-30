// Green Distance's reusable vegetation library. Existing n0ise prop meshes are
// already flattened, grounded and vertex-painted by shapeOf (CC0 provenance in
// assets/neural/library.json). Native Film kit adds the articulated understory.
import * as THREE from 'three';
import {shapeOf} from './avatars.js';
import {Mesh,rng,hash} from '../../../src/film/mesh.js';
import {NATURE} from '../../../src/film/kit/nature.js';
import {material} from '../../../src/film/materials.js';
import {forestCentre,forestGround,ROAD_HALF} from './forest-region.js';

const PINE=['pinetree_1','pinetree_3','pinetree_5'];
const BROAD=['birchtree_1','birchtree_3','commontree_1','commontree_3','commontree_5'];
const PLANTS=['plant_1','plant_3','plant_5','bush_1','bushberries_1','grass','flowers','film-fern','film-grass','film-leaves'];
const STONES=['rock_1','rock_3','rock_5','rock_moss_2','rock_moss_5'];
const DEAD=['treestump','woodlog','tree_dead_medium','tree_dead_large','bench','sign_1'];
export const FOREST_PROPS=Object.freeze([...PINE,...BROAD,...PLANTS.filter(x=>!x.startsWith('film-')),...STONES,...DEAD]);
const pick=(a,r)=>a[Math.floor(r*a.length)]||a[0];
const season=z=>.5+.5*Math.sin(z*.0027+1), chance=(t,k)=>hash(t.x.toFixed(3),t.z.toFixed(3),k)/4294967296;
const sizeOf=g=>g.boundingBox.getSize(new THREE.Vector3());
const color=(t,k=.86)=>new THREE.Color().setRGB(k+.12*t,k+.11*t,k+.10*t);
function native(name,params,seed){
 const m=new Mesh();NATURE[name].make(m,params,rng(seed));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(m.nrm,3));
 const cols=[],pal=m.names.map(n=>{const d=material(n.startsWith('{')?JSON.parse(n):n);return new THREE.Color(d.color||'#6f8155');});
 for(let i=0;i<m.mat.length;i++){const c=pal[m.mat[i]].clone().multiplyScalar(.84+.16*(hash(i,seed)/4294967296));for(let j=0;j<3;j++)cols.push(c.r,c.g,c.b);}
 g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const dummy=new THREE.Object3D();
// Output only actual visual models; old cheap tree/trunk/stone geometry remains
// our far silhouette and graceful asset-load fallback. LOD is by depth chunk,
// distinct from the physics chunks (no positions/colliders are changed).
export class ForestKit {
 constructor(){
  this.shapes=new Map();this.own=new Set();this.mat=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.92,side:THREE.DoubleSide});
  for(const [id,name,p,seed] of [['film-fern','fern',{size:.8},774],['film-grass','grass',{height:.42,spread:.45,blades:14,dry:0},812],['film-dry-grass','grass',{height:.32,spread:.37,blades:10,dry:1},816],['film-leaves','leaflitter',{size:2,count:28,leaves:'autumnleaf'},714]]){
   const g=native(name,p,seed);this.shapes.set(id,g);this.own.add(g);
  }
  this.ready=Promise.allSettled(FOREST_PROPS.map(async id=>{const shape=await shapeOf(id);if(!this.dead)this.shapes.set(id,shape);return id;}));
 }
 assetT(t){const mix=season(t.z),r=chance(t,'tree');if(t.species===3)return r>.5?'tree_dead_large':'tree_dead_medium';return t.species===2 || (t.species===1&&r<mix*.46)?pick(BROAD,chance(t,'broad')):pick(PINE,r);}
 tree(t){return this.shapes.has(this.assetT(t))&&Math.abs(t.x-forestCentre(t.z))<20;}
 plant(t){if(t.dry>.68)return 'film-dry-grass';if(t.verge)return 'film-grass';const a=season(t.z),list=a>.55?PLANTS:PLANTS.filter(x=>x!=='flowers'&&x!=='bushberries_1');return pick(list,chance(t,'plant'));}
 stone(t){return pick(t.dry>.6?STONES.slice(0,3):STONES,chance(t,'stone'));}
 // Add only existing geometry and native plant meshes; no generated physics in
 // this renderer. Roadside props are emitted by forestChunk and use its bins.
 batch(group,start,entries,select,transform){
  const map=new Map();for(const e of entries){const id=select(e);if(!this.shapes.has(id))continue;if(!map.has(id))map.set(id,[]);map.get(id).push(e);}
  for(const [id,rows] of map){const geo=this.shapes.get(id),sz=sizeOf(geo),q=new THREE.InstancedMesh(geo,this.mat,rows.length);q.name='forest:'+id;q.userData.forestAsset=id;q.receiveShadow=true;q.castShadow=false;
   for(let i=0;i<rows.length;i++){const t=rows[i];dummy.position.set(t.x,t.y,t.z-start);dummy.rotation.set(0,t.yaw||0,0);dummy.scale.setScalar(1);transform(dummy,t,sz,id);dummy.updateMatrix();q.setMatrixAt(i,dummy.matrix);const c=color(t.tint??chance(t,'tone'));if(t.dry)c.lerp(new THREE.Color('#c6a17c'),t.dry*.26);q.setColorAt(i,c);}
   q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true;q.computeBoundingSphere();group.add(q);
  }
 }
 trees(g,data){this.batch(g,data.start,data.trees.filter(t=>this.tree(t)),t=>this.assetT(t),(o,t,s)=>{
  const w=Math.min(t.crown*1.62,2*(Math.abs(t.x-forestCentre(t.z))-ROAD_HALF-.65));o.scale.set(w/Math.max(s.x,s.z),t.h/s.y,w/Math.max(s.x,s.z));
 });}
 plants(g,data){this.batch(g,data.start,data.plants,t=>this.plant(t),(o,t,s,id)=>{
  const a=id==='film-leaves'?1.35:t.scale*1.18,cap=Math.max(.3,2*(Math.abs(t.x-forestCentre(t.z))-ROAD_HALF-.30));const k=Math.min(a/Math.max(s.x,s.z,.1),cap/Math.max(s.x,s.z,.1),(t.verge?.48:Math.min(1.5,t.scale*.92))/Math.max(s.y,.1));o.scale.setScalar(k);
 });}
 stones(g,data){this.batch(g,data.start,data.stones,t=>this.stone(t),(o,t,s)=>o.scale.setScalar(2*t.r/Math.max(s.x,s.z,.1)));}
 props(g,data){this.batch(g,data.start,data.props||[],t=>t.id,(o,t,s)=>o.scale.setScalar(2*t.r/Math.max(s.x,s.z,.1)));}
 dispose(){this.dead=true;this.mat.dispose();for(const g of this.own)g.dispose();this.own.clear();this.shapes.clear();}
}
