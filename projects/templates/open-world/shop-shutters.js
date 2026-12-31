// Physically modeled metal curtain mounted over the actual Places glass/door
// assembly. Two instanced draws per tile, one for roller/guide case and one for
// profiled slats. No new collision mesh: the existing solid footprint remains
// authoritative when the walk-in interior is not activated.
import * as THREE from 'three';
import { shutterAmount, shopHours } from './shop-hours.js';
const palette=[0x8d9398,0x9e9e94,0x646c72,0x7a8279,0x817b71,0x60676c];
const unit=(n=26)=>{
  const p=[],idx=[],color=[],ncol=new THREE.Color();
  // Distinct folded steel cross-section per slat, with seam and rolled ridge.
  const profile=[[0,0],[.12,.012],[.30,.032],[.65,.032],[.84,.011],[1,0]];
  for(let j=0;j<n;j++)for(let k=0;k<profile.length-1;k++){
    const [v,z]=profile[k],[w,b]=profile[k+1],i=p.length/3,lo=-.5+(j+v)/n,hi=-.5+(j+w)/n;
    p.push(-.5,lo,z,.5,lo,z,.5,hi,b,-.5,hi,b);
    idx.push(i,i+1,i+2,i,i+2,i+3);ncol.setHex(k===0?0xbebfc0:k===4?0xc4c6c7:0xffffff);
    for(let a=0;a<4;a++)color.push(ncol.r,ncol.g,ncol.b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(idx);g.computeVertexNormals();return g;
};
export class ShopShutters {
  constructor(rows,h=12,visit=null){
    this.rows=rows.filter(r=>{const a=shopHours(r);return a&&!(a.from===0&&a.to===24);});this.group=new THREE.Group();this.group.name='Scheduled roller shutters';this.n=this.rows.length;this.last=null;
    if(!this.n)return;
    this.geometry=unit();this.box=new THREE.BoxGeometry(1,1,1);
    this.mat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.56,roughness:.48,side:THREE.DoubleSide});
    this.caseMat=new THREE.MeshStandardMaterial({metalness:.48,roughness:.56});
    this.panel=new THREE.InstancedMesh(this.geometry,this.mat,this.n);this.panel.name='Profiled rolling steel';this.panel.receiveShadow=true;this.panel.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.panel.frustumCulled=false;
    this.frames=new THREE.InstancedMesh(this.box,this.caseMat,this.n*4);this.frames.name='Roller housing and guides';this.frames.receiveShadow=true;this.frames.frustumCulled=false;
    this.group.add(this.frames,this.panel);this.M=new THREE.Matrix4();this.P=new THREE.Vector3();this.Q=new THREE.Quaternion();this.S=new THREE.Vector3();this.axis=new THREE.Vector3(0,1,0);this.C=new THREE.Color();
    this.rows.forEach((r,i)=>{
      const tint=palette[Math.abs(Number(r.id)||0)%palette.length],c=this.C.setHex(tint);
      this.panel.setColorAt(i,c);
      // Keep fascia above 3.0m, guides over the outer stiles, and threshold at existing ground.
      this.set(this.frames,i*4,r,0,3.09,.25,r.w-.16,.18,.22);
      this.set(this.frames,i*4+1,r,-r.w/2+.12,1.57,.30,.09,2.99,.13);
      this.set(this.frames,i*4+2,r,r.w/2-.12,1.57,.30,.09,2.99,.13);
      this.set(this.frames,i*4+3,r,0,3.18,.25,r.w-.08,.06,.27);
      for(let j=0;j<4;j++)this.frames.setColorAt(i*4+j,c);
    });this.frames.instanceMatrix.needsUpdate=true;this.frames.instanceColor.needsUpdate=true;this.panel.instanceColor.needsUpdate=true;this.update(h,visit);
  }
  set(mesh,i,r,x,y,z,w,h,d){
    const c=Math.cos(r.yaw),s=Math.sin(r.yaw);this.P.set(r.x+c*x+s*z,r.y+y,r.z-s*x+c*z);this.Q.setFromAxisAngle(this.axis,r.yaw);this.S.set(w,h,d);mesh.setMatrixAt(i,this.M.compose(this.P,this.Q,this.S));
  }
  update(h,visit=null){
    if(!this.n)return;
    // Only changed clock/active visit can affect a curtain. No per-frame allocation.
    const key=h+'|'+visit;if(this.last===key)return;this.last=key;
    let n=0;(this.slots ||= new Map()).clear();
    for(const r of this.rows){
      const t=shutterAmount(r,h,visit),H=2.99*t;if(t<=.0001)continue;
      this.slots.set(r.id,n);
      this.set(this.panel,n,r,0,3.05-H/2,.36,r.w-.24,H,1);
      this.panel.setColorAt(n,this.C.setHex(palette[Math.abs(Number(r.id)||0)%palette.length]));n++;
    }
    this.panel.count=n;this.panel.instanceColor.needsUpdate=true;this.panel.instanceMatrix.needsUpdate=true;
  }
  dispose(){if(!this.n)return;this.group.removeFromParent();this.frames.dispose();this.panel.dispose();this.geometry.dispose();this.box.dispose();this.mat.dispose();this.caseMat.dispose();}
}
