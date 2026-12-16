/* Contact props for poses that need something to sit on or lean against. A seated pose with no chair looks broken, so the support is drawn, and it is
   placed from the posed body itself (underside of the thighs, back of the torso), not from fixed numbers, so it follows height, weight and limb length. */
import * as THREE from 'three';
import {POSE_META} from './poses.js';

const MAT=()=>new THREE.MeshStandardMaterial({color:'#8f8c86',roughness:.85,metalness:0});
export function createPoseProps({H,scene}){
  let group=null,name='';
  const _v=new THREE.Vector3();
  function clear(){if(group){scene.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});group=null;}name='';}
  /* world-space extents of the posed body inside a box of the posed frame */
  function scan(pred){
    const b=H.body,P=b.geometry.attributes.position;b.updateWorldMatrix(true,false);
    const r={minX:1e9,maxX:-1e9,minY:1e9,maxY:-1e9,minZ:1e9,maxZ:-1e9,n:0};
    for(let i=0;i<P.count;i+=2){b.getVertexPosition(i,_v);_v.applyMatrix4(b.matrixWorld);if(!pred(_v))continue;r.n++;r.minX=Math.min(r.minX,_v.x);r.maxX=Math.max(r.maxX,_v.x);r.minY=Math.min(r.minY,_v.y);r.maxY=Math.max(r.maxY,_v.y);r.minZ=Math.min(r.minZ,_v.z);r.maxZ=Math.max(r.maxZ,_v.z);}
    return r;
  }
  const joint=n=>{const b=H.bones.find(x=>x.name===n);return b?b.getWorldPosition(new THREE.Vector3()):new THREE.Vector3();};
  function chair(){
    const hl=joint('upperleg01.L'),hr=joint('upperleg01.R'),kl=joint('lowerleg01.L'),hip=hl.clone().add(hr).multiplyScalar(.5);
    const back=scan(p=>p.y>hip.y-.22&&p.y<hip.y+.1&&p.z<kl.z-.12); /* buttocks and the back of the thighs */
    const seatY=back.n?back.minY:hip.y-.09,w=Math.max(.4,(hl.distanceTo(hr))+.26),zBack=back.n?back.minZ-.02:hip.z-.18,depth=Math.max(.38,(kl.z-zBack)+.04);
    const g=new THREE.Group(),m=MAT(),t=.035;
    const seat=new THREE.Mesh(new THREE.BoxGeometry(w,t,depth),m);seat.position.set(hip.x,seatY-t/2,zBack+depth/2);g.add(seat);
    for(const sx of [-1,1])for(const sz of [0,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.035,seatY-t,.035),m);l.position.set(hip.x+sx*(w/2-.03),(seatY-t)/2,zBack+.03+sz*(depth-.06));g.add(l);}
    const rest=new THREE.Mesh(new THREE.BoxGeometry(w,.3,.03),m);rest.position.set(hip.x,seatY+.2,zBack-.0);g.add(rest);
    return g;
  }
  function wall(){
    const hip=joint('upperleg01.L').add(joint('upperleg01.R')).multiplyScalar(.5),neck=joint('neck01');
    const back=scan(p=>p.y>hip.y&&p.y<neck.y);
    const z=(back.n?back.minZ:hip.z-.12)-.004,h=Math.max(2,neck.y+.7);
    const g=new THREE.Group(),m=MAT();m.side=THREE.DoubleSide;
    const w=new THREE.Mesh(new THREE.BoxGeometry(1.1,h,.04),m);w.position.set(hip.x,h/2,z-.02);g.add(w);
    return g;
  }
  function sync(pose){
    const meta=POSE_META[pose];
    if(!meta||!meta.prop){clear();return;}
    clear();H.root.updateMatrixWorld(true);
    group=meta.prop==='chair'?chair():wall();group.name='PoseProp';group.userData.prop=meta.prop;name=pose;scene.add(group);
  }
  return {sync,clear,get active(){return !!group;},get name(){return name;}};
}
