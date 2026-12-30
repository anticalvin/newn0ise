// A bounded native static-prop bridge. No flattening to vertex-painted Lambert,
// no duplicate lighting model or new texture allocation. Owned geometries/materials
// are disposable; caller-provided texture handles are borrowed.
export function staticSurfaceMesh(THREE, parts, {maxTriangles=16000,maxMaterials=32}={}) {
  const groups=new Map();let total=0;
  for(const {pos,nrm,uv,material,key=material} of parts){
    const n=pos?.length;
    if(!n||n%9||nrm?.length!==n||(uv&&uv.length!==n/3*2)||![pos,nrm,...(uv?[uv]:[])].every(a=>a.every(Number.isFinite))) throw Error('Static surface attributes');
    if(!material||['map','normalMap','roughnessMap','metalnessMap','emissiveMap'].some(k=>material[k]&&!uv))throw Error('Static surface needs authored UV');
    total+=n;if(total/9>maxTriangles)throw Error('Static surface triangle budget');
    let g=groups.get(key);if(!g){g={parts:[],material};groups.set(key,g);}
    else if(g.material!==material)throw Error('Static surface material identity conflict');
    g.parts.push({pos,nrm,uv});
    if(groups.size>maxMaterials)throw Error('Static surface material budget');
  }
  if(!total)throw Error('Empty static surface');
  const P=new Float32Array(total),N=new Float32Array(total),U=new Float32Array(total/3*2),geometry=new THREE.BufferGeometry(),materials=[];let at=0;
  for(const {parts,material} of groups.values()){
    const start=at;for(const p of parts){P.set(p.pos,at);N.set(p.nrm,at);if(p.uv)U.set(p.uv,at/3*2);at+=p.pos.length;}
    const m=new THREE.MeshStandardMaterial(material);geometry.addGroup(start/3,(at-start)/3,materials.length);materials.push(m);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(P,3));geometry.setAttribute('normal',new THREE.BufferAttribute(N,3));geometry.setAttribute('uv',new THREE.BufferAttribute(U,2));geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,materials);mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
