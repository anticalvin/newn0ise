import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectGLB } from './workshop.js';
const V = THREE.Vector3;
export function disposeModel(root) {
  const all = new Set();
  root.traverse(o=>{if (o.geometry) all.add(o.geometry);for(const m of [].concat(o.material||[])){if(!m)continue;for(const v of Object.values(m))if(v?.isTexture){all.add(v);if(v.source?.data?.close)all.add(v.source.data);}all.add(m);}});
  for(const x of all) { try { x.dispose?.(); x.close?.(); } catch {} }
  root.removeFromParent();
}
// Load the real mesh/materials through Three, then build a floor-pivoted instance. No network resolution.
export async function localModel(m) {
  inspectGLB(m.bytes);
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('External model resources are not allowed.');return url;});
  const gltf = await new GLTFLoader(manager).parseAsync(m.bytes.slice(0),'');
  const root = gltf.scene, group = new THREE.Group();group.name='Workshop model · '+m.name;group.userData.workshopModel=m.id;
  try {
    root.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(root,true), size=box.getSize(new V());
    if(![...size.toArray(),...box.min.toArray(),...box.max.toArray()].every(Number.isFinite)||Math.min(...size.toArray())<0||Math.max(...size.toArray())<.0001||Math.max(...size.toArray())*m.scale>100)throw Error('Model scale or bounds are outside the Workshop limits.');
    const center=box.getCenter(new V());center.y=box.min.y;
    root.position.sub(center); group.add(root);group.position.set(...m.at);group.rotation.y=m.turn*Math.PI/180;group.scale.setScalar(m.scale);group.updateMatrixWorld(true);
    const pos=[], a=new V(), b=new V(), c=new V(), ab=new V(), ac=new V();
    group.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry, p=g.getAttribute('position'), ix=g.index;
      o.castShadow=o.receiveShadow=true;
      for (const mat of [].concat(o.material||[])) if(mat?.map)mat.map.anisotropy=4;
      const n=ix?ix.count:p.count;
      for(let k=0;k<n;k+=3){
        const get=(v,i)=>v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);
        get(a,k);get(b,k+1);get(c,k+2);ab.subVectors(b,a);ac.subVectors(c,a);
        if(![...a.toArray(),...b.toArray(),...c.toArray()].every(Number.isFinite))throw Error('The model has invalid transformed geometry.');
        if(ab.cross(ac).lengthSq()>1e-12)pos.push(...a.toArray(),...b.toArray(),...c.toArray());
      }
    });
    if(!pos.length)throw Error('No solid triangles in this model.');
    return {group, triangles:new Float32Array(pos), bounds:new THREE.Box3().setFromObject(group,true)};
  }catch(e){disposeModel(root);throw e;}
}
