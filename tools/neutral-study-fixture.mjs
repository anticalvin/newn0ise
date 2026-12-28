// CPU snapshot adapter for the browser-shared neutral fixtures.
import * as THREE from 'three';
import { bbox } from '../src/model/geom.js';
export { neutralPhoneFixture, neutralFixture } from '../src/neutral-study-fixtures.js';
const V=(...a)=>new THREE.Vector3(...a);
// Actual posed mesh snapshot for the existing CPU photo renderer. This is a
// neutral fixture adapter only: no texture/image loading or generic GLB import.
export function fixtureSnapshot(root){
  root.updateMatrixWorld(true);const parts=[],materials=[],matMap=new Map();
  const mi=m=>{
    if(!matMap.has(m)){const h=m.color.getHexString(THREE.SRGBColorSpace),col=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);matMap.set(m,materials.length);materials.push({name:m.name||'neutral',color:col,metallic:m.metalness||0,roughness:m.roughness??.6,opacity:1,glass:0,coat:0});}
    return matMap.get(m);
  };
  root.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry?.attributes.position)return;
    const g=o.geometry,n=g.attributes.position.count,positions=new Float64Array(n*3),v=V();
    for(let i=0;i<n;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);positions.set(v.toArray(),i*3);}
    const idx=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:n},(_,i)=>i),m=Array.isArray(o.material)?o.material:[o.material],mat=new Uint32Array(idx.length/3);
    if(m.length===1)mat.fill(mi(m[0]));
    else {
      const seen=new Uint8Array(mat.length);
      for(const group of g.groups){const j=mi(m[group.materialIndex]);for(let t=group.start/3;t<(group.start+group.count)/3;t++){mat[t]=j;seen[t]++;}}
      if(seen.some(x=>x!==1))throw new Error('Fixture material group coverage invalid.');
    }
    const mesh={pos:positions,idx,mat};parts.push({name:o.name,mesh,bbox:bbox(mesh)});
  });
  return {unit:'m',parts,materials};
}

// Independent fixture-only screen front-plane vertex diagnostic. The actual
// rendered sheet is still required: this is not a full triangle collision test.
export function fixtureScreenCrossings(preview){
  const mesh=preview.rig.getObjectByName('articulated-sleeve-and-palm'),toPhone=preview.placement.matrixWorld.clone().invert().multiply(mesh.matrixWorld),v=V();let crossings=0;
  const tested=mesh.geometry.attributes.position.count;
  for(let i=0;i<tested;i++){mesh.getVertexPosition(i,v);v.applyMatrix4(toPhone);if(Math.abs(v.x)<.0315&&Math.abs(v.y)<.0655&&v.z>.0072)crossings++;}
  return {crossings,tested};
}
