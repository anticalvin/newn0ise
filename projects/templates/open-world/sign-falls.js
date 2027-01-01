// Visual damage is local to streamed props. Road graph, stop rules and paint never change.
import * as THREE from 'three';

export class SignFalls {
  constructor() { this.entries = []; this.fallen = new Map(); this.q = new THREE.Quaternion(); this.axis = new THREE.Vector3(); }
  replace(entries) {
    this.entries = entries;
    const ids = new Set(entries.map(p => p.id));
    for (const id of this.fallen.keys()) if (!ids.has(id)) this.fallen.delete(id);
  }
  // Point against a translating, oriented car footprint, including both bumper ends.
  hit({x,z,nx,nz,y,yaw,width,length,dt}, T) {
    const dx=nx-x,dz=nz-z,d=Math.hypot(dx,dz), speed=d/dt;
    if (!(dt>0 && speed>=2 && d>.02 && Number.isFinite(y))) return 0;
    const hx=Math.sin(yaw),hz=Math.cos(yaw), a=dx*hz-dz*hx,b=dx*hx+dz*hz;
    let hits=0;
    for (const p of this.entries) {
      if (hits>=4 || this.fallen.has(p.id) || Math.abs(p.y-y)>.85) continue;
      const sx=p.x-x,sz=p.z-z, q=sx*hz-sz*hx,r=sx*hx+sz*hz;
      let lo=0,hi=1;
      for (const [v,w,h] of [[q,a,width/2+.04],[r,b,length/2+.04]]) {
        if (Math.abs(w)<1e-8) { if (Math.abs(v)>h) { lo=1;hi=0;break; } continue; }
        const u=(v-h)/w,t=(v+h)/w;
        lo=Math.max(lo,Math.min(u,t));hi=Math.min(hi,Math.max(u,t));
      }
      if (lo>hi) continue;
      this.fallen.set(p.id,{T,dx:dx/d,dz:dz/d});hits++;
    }
    return hits;
  }
  draw(T,height,apply) {
    for (const p of this.entries) {
      const f=this.fallen.get(p.id); if (!f) continue;
      // Anchor the post at its base; limit lean on uphill terrain rather than sink the plate.
      const rise=height(p.x+f.dx*2.7,p.z+f.dz*2.7)-p.y;
      const max=Number.isFinite(rise)?Math.min(1.52,Math.acos(Math.max(0,Math.min(.95,(rise+.12)/2.7)))):1.52;
      const t=Math.max(0,Math.min(1,(T-f.T)/.5)),angle=max*(1-(1-t)**3);
      if (angle===p.angle) continue;
      p.angle=angle;this.axis.set(f.dz,0,-f.dx);this.q.setFromAxisAngle(this.axis,angle);
      apply(p,this.q);
    }
  }
}
