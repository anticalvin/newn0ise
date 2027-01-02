// Distinctive fictional rooftop crown, inspired by the Foreshore landmark's red
// illuminated ride tower. Preserve real mapped base, doors, and all indoor
// floors. A single regional attachment persists over detailed/proxy handoffs.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {built} from './builtsurface.js';

// Packed Cape record 423634832, actual mapped roof part 423634799, t_-1_3.
// Anchor horizontally within that roof; 99.78 m actual top in mapped terrain.
// Decorative structure and proportions are original approximations, not survey.
export const FORESHORE_CROWN = Object.freeze({id:423634832, part:423634799, x:-965.325,z:3863.7,y:99.25,height:40});
export function makeForeshoreCrown() {
  const root=new THREE.Group(), solid=[], rings=[];
  root.name='Foreshore red crown';root.position.set(FORESHORE_CROWN.x,FORESHORE_CROWN.y,FORESHORE_CROWN.z);
  const R=(x,y,z)=>new THREE.Vector3(x,y,z),up=R(0,1,0);
  const rod=(a,b,r)=>{
    const d=b.clone().sub(a);
    return new THREE.CylinderGeometry(r,r,d.length(),6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...a.clone().lerp(b,.5).toArray());
  };
  solid.push(new THREE.CylinderGeometry(1.8,1.95,1.2,16).translate(0,.6,0));
  solid.push(new THREE.CylinderGeometry(.54,.78,38,10).translate(0,19.5,0));
  const N=8, radius=y=>1.65-y/40*1.12, at=(i,y)=>R(Math.cos(i/N*Math.PI*2)*radius(y),y,Math.sin(i/N*Math.PI*2)*radius(y));
  for(let i=0;i<N;i+=2){
    solid.push(rod(at(i,1),at(i,36),.095));
    for(let y=4;y<33;y+=6)solid.push(rod(at(i,y),at(i+2,y+6),.06));
  }
  for(let y=4;y<=34;y+=3.75){
    solid.push(new THREE.TorusGeometry(radius(y),.15,5,20).rotateX(Math.PI/2).translate(0,y,0));
    rings.push(new THREE.TorusGeometry(radius(y)+.10,.20,5,20).rotateX(Math.PI/2).translate(0,y+.09,0));
  }
  solid.push(new THREE.CylinderGeometry(.025,.3,4,8).translate(0,38,0));
  const combine=(L,mat)=>{const g=mergeGeometries(L);L.forEach(p=>p.dispose());const m=new THREE.Mesh(g,mat);m.receiveShadow=true;root.add(m);return m;};
  combine(solid,built(new THREE.MeshStandardMaterial({color:0x596169,metalness:.42,roughness:.54})));
  const luminous=combine(rings,new THREE.MeshStandardMaterial({color:0x632c2d,emissive:0xee131e,emissiveIntensity:0,roughness:.42,metalness:.1}));
  // Area-scale emission only: no enormous local point light, no screen overlay.
  root.userData.setNight=night=>{luminous.material.emissiveIntensity=2.1*Math.max(0,Math.min(1,(night-.32)/.53));};
  return root;
}
// Guard against stale or missing map data, and never create an icon in another
// region. 16-byte proxy's exact dimensions/height and centroid identify the
// original mapped parent, not a guessed place name.
export function hasForeshoreRecord(I,B) {
  for(let i=0;i<I.length;i+=8)if(I[i]===-945&&I[i+1]===3880&&I[i+2]===108&&I[i+3]===906&&B[i*2+8]===113&&B[i*2+9]===41)return true;
  return false;
}
