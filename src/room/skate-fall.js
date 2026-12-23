import * as THREE from 'three';
import {SomaRig,bodyDef} from '../core/soma/rig.js';

// Sample the local riding surface, including the transitions on either side of a bail.
export function skateFall(R,root,p,ground,ivory,graphite,signal){
  const world=new R.World({x:0,y:-24,z:0}), dt=1/90;
  world.timestep=dt;
  const vertices=[],indices=[],n=40;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=p.x+(i-n/2)*.45,z=p.z+(j-n/2)*.45;
    vertices.push(x,ground(x,z,p.y,3),z);
    const a=j*(n+1)+i;
    if(i<n&&j<n)indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);
  }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(indices)));
  const d=bodyDef({height:1.8,arms:true});
  const rig=new SomaRig(R,world,d,[p.x,p.y+.46,p.z],Math.PI/2-p.h,{damping:1.3});
  const skin=new THREE.Group();root.add(skin);
  const speed=Math.min(8,Math.abs(p.sp)*.72)*Math.sign(p.sp), heading=p.air?p.vh:p.travel??p.h;
  const links=[];
  for(const [name,b] of Object.entries(rig.parts)){
    b.setLinvel({x:Math.cos(heading)*speed,y:Math.min(0,p.vy),z:Math.sin(heading)*speed},true);
    const foot=name.startsWith('foot'),head=name==='head',core=name==='torso'||name==='pelvis';
    const length=name.startsWith('thigh')?d.thighL:name.startsWith('shin')?d.shinL:name.startsWith('upper')?d.upperArmL:d.forearmL;
    const r=length>.4?.09:.062;
    const geo=head?new THREE.SphereGeometry(.16,12,10):foot?new THREE.BoxGeometry(.14,.09,.31):
      core?new THREE.BoxGeometry(d[name].hx*2,d[name].hy*2,d[name].hz*2):new THREE.CapsuleGeometry(r,length-2*r,4,8);
    const part=new THREE.Mesh(geo,foot||name==='pelvis'?graphite:head?signal:ivory);
    skin.add(part);links.push([b,part]);
    if(!foot&&!core&&!head){
      const joint=new THREE.Mesh(new THREE.SphereGeometry(r*1.04,8,6),graphite);
      joint.position.y=length*.5;part.add(joint);
    }
  }
  rig.push([Math.cos(heading)*35,0,Math.sin(heading)*35]);
  let acc=0;
  // Save the initial skeleton offsets, independently of the physics world.
  const rest=links.map(([b])=>({p:new THREE.Vector3().copy(b.translation()).sub(new THREE.Vector3(p.x,p.y+.46,p.z)),q:new THREE.Quaternion().copy(b.rotation())}));
  let down;
  return {skin,center(){return rig.p('pelvis')},step(seconds){
    acc+=Math.min(.1,seconds);
    while(acc>=dt){world.step();acc-=dt;}
    for(const [b,m] of links){m.position.copy(b.translation());m.quaternion.copy(b.rotation());}
  },rise(x,y,z,t){
    // Recovery is assisted animation; the fall itself was physical. Blend
    // from the actual resting poses instead of resetting the skeleton.
    down ||= links.map(([,m])=>({p:m.position.clone(),q:m.quaternion.clone()}));
    const a=t*t*(3-2*t);
    links.forEach(([,m],i)=>{
      const r=rest[i],v=new THREE.Vector3(x+r.p.x,y+r.p.y*.82,z+r.p.z);
      m.position.copy(down[i].p).lerp(v,a);
      m.quaternion.copy(down[i].q).slerp(r.q,a);
    });
  },dispose(){skin.removeFromParent();skin.traverse(m=>m.geometry?.dispose());world.free();}};
}
