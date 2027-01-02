// Original authored species-matched trees are a bounded very-near presentation
// tier. Placement, collision, broad LOD and regional species selection remain
// owned by Flora. Exact archived GLBs and provenance: assets/world/trees.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const TREE_DETAIL=Object.freeze({banana:1824});
export const TREE_DETAIL_RADIUS=32,TREE_DETAIL_LIMIT=10,TREE_DETAIL_TRIANGLES=20000;
const cache=new Map();
const leaf=name=>!/bark|stem|wood/i.test(name);
const count=g=>(g.index?.count??g.attributes.position.count)/3;
function rootCenter(g){
  const box=new THREE.Box3(),p=g.attributes.position,s=g.attributes.aSway,v=new THREE.Vector3(),y=g.boundingBox.min.y+.35;
  for(let i=0;i<p.count;i++)if(p.getY(i)<y&&s.getX(i)===0)box.expandByPoint(v.fromBufferAttribute(p,i));
  return box.isEmpty()?null:box.getCenter(v);
}
// Match both horizontal sides to the old extent, pivoting around the measured
// stem centre so a detail swap never walks the trunk across a pavement.
function alignRoot(g,legacy){
  const a=rootCenter(g),b=rootCenter(legacy),P=g.attributes.position,N=g.attributes.normal,bounds=g.boundingBox;
  if(!a||!b)throw Error('Tree stem contact unavailable');
  const map=(v,k)=>{const src=a[k],dst=b[k],side=v<src?'min':'max',edge=bounds[side][k],factor=(edge-dst)/(edge-src);if(!Number.isFinite(factor)||factor<.5||factor>2)throw Error('Incompatible tree stem pivot');return [dst+(v-src)*factor,factor];};
  const n=new THREE.Vector3();
  for(let i=0;i<P.count;i++){const [x,sx]=map(P.getX(i),'x'),[z,sz]=map(P.getZ(i),'z');P.setXYZ(i,x,P.getY(i),z);n.set(N.getX(i)/sx,N.getY(i),N.getZ(i)/sz).normalize();N.setXYZ(i,n.x,n.y,n.z);}
  g.computeBoundingBox();g.computeBoundingSphere();
}
// Authored models are opaque mesh geometry, with original material colours.
// Flatten their static node transforms and merge into the existing one-draw
// foliage contract. Preserve the old LOD bounds and ground pivot exactly.
export function fitTreeDetail(source,legacy){
  source.updateMatrixWorld(true);legacy.computeBoundingBox();const desired=legacy.boundingBox;
  const old=new THREE.Box3().setFromObject(source),a=old.getSize(new THREE.Vector3()),b=desired.getSize(new THREE.Vector3());if(!a.toArray().every(x=>Number.isFinite(x)&&x>.001)||!b.toArray().every(x=>Number.isFinite(x)&&x>.001))throw Error('Invalid tree dimensions');
  const scale=b.clone().divide(a),from=old.getCenter(new THREE.Vector3()),to=desired.getCenter(new THREE.Vector3());
  const fit=new THREE.Matrix4().makeTranslation(to.x,to.y,to.z).multiply(new THREE.Matrix4().makeScale(scale.x,scale.y,scale.z)).multiply(new THREE.Matrix4().makeTranslation(-from.x,-from.y,-from.z));
  const parts=[];
  try{
    source.traverse(m=>{
      if(!m.isMesh)return;if(m.isSkinnedMesh||Array.isArray(m.material)||m.material.map||m.material.transparent)throw Error('Tree detail requires a static opaque original mesh');
      let g=m.geometry.clone();if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fit,m.matrixWorld));if(!g.attributes.normal)g.computeVertexNormals();
      const n=g.attributes.position.count,col=new Float32Array(n*3),uv=new Float32Array(n*2).fill(.25),sway=new Float32Array(n),P=g.attributes.position,prior=g.attributes.color,paint=m.material.color||new THREE.Color(1,1,1);
      for(let i=0;i<n;i++){col[i*3]=paint.r*(prior?.getX(i)??1);col[i*3+1]=paint.g*(prior?.getY(i)??1);col[i*3+2]=paint.b*(prior?.getZ(i)??1);sway[i]=leaf(m.material.name)?Math.max(.16,Math.min(.95,.45+.5*(P.getY(i)-desired.min.y)/b.y)):0;}
      for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);
      for(const [id,arr,size] of [['color',col,3],['uv',uv,2],['aSway',sway,1]])g.setAttribute(id,new THREE.BufferAttribute(arr,size));
      parts.push(g);
    });
    const g=mergeGeometries(parts);if(!g)throw Error('Empty tree detail');try{g.computeBoundingBox();alignRoot(g,legacy);return g;}catch(error){g.dispose();throw error;}
  }finally{for(const g of parts)g.dispose();}
}
function release(source){source?.traverse(m=>{if(m.isMesh){m.geometry?.dispose();m.material?.dispose();}});}
export class TreeDetails{
  constructor(ready=()=>{}){this.ready=ready;this.geos={};this.pending=new Set();}
  ensure(sp,legacy){
    if(!(sp in TREE_DETAIL)||this.pending.has(sp)||this.geos[sp]||typeof window==='undefined')return;
    this.pending.add(sp);
    let promise=cache.get(sp);
    if(!promise){promise=new GLTFLoader().loadAsync('assets/world/trees/'+sp+'.glb').then(({scene})=>{try{const g=fitTreeDetail(scene,legacy);if(count(g)!==TREE_DETAIL[sp]){g.dispose();throw Error('Tree source triangle mismatch');}return g;}finally{release(scene);}});cache.set(sp,promise);}
    promise.then(g=>{this.geos[sp]=g;this.ready();}).catch(()=>{/* keep the original tree, with no landing gap */});
  }
  // Choose closest roots independent of tile load order; preserve every matrix,
  // and never exceed the shared geometry/instance budget. If no authored asset
  // arrived, the existing near model remains the sole owner.
  partition(by,x,z,legacy){
    const candidates=[];
    for(const [sp,list] of Object.entries(by)){if(!(sp in TREE_DETAIL))continue;for(let k=0;k<list.length;k+=2){const m=list[k],i=list[k+1],v=m.instanceMatrix.array,w=m.matrixWorld.elements,dx=v[i*16+12]+w[12]-x,dz=v[i*16+14]+w[14]-z,d2=dx*dx+dz*dz;if(d2>=TREE_DETAIL_RADIUS*TREE_DETAIL_RADIUS)continue;this.ensure(sp,legacy[sp].geo);if(this.geos[sp])candidates.push({sp,k,m,i,d2,px:dx+x,pz:dz+z});}}
    candidates.sort((a,b)=>a.d2-b.d2||a.px-b.px||a.pz-b.pz||a.sp.localeCompare(b.sp));
    const chosen={},detail={};let total=0,n=0;
    for(const q of candidates){const tris=count(this.geos[q.sp]);if(n>=TREE_DETAIL_LIMIT||total+tris>TREE_DETAIL_TRIANGLES)continue;(chosen[q.sp]||=new Set()).add(q.k);(detail[q.sp]||=[]).push(q.m,q.i);total+=tris;n++;}
    const regular={};for(const [sp,list] of Object.entries(by)){const taken=chosen[sp];if(!taken){regular[sp]=list;continue;}const lo=[];for(let k=0;k<list.length;k+=2)if(!taken.has(k))lo.push(list[k],list[k+1]);if(lo.length)regular[sp]=lo;}
    return {regular,detail,n,total};
  }
}
