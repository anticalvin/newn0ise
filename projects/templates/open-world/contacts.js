import {bodies} from './traffic-models.js';

// Separating axes of both body rectangles. Use closing velocity along the
// shallowest penetration so a parallel scrape cannot total a moving car.
export function impact(car,a,origin){
  // A rig follows its path target with a delay. Test the visible body.
  const pos=origin&&a.rig?.pos;
  const dx=(pos?pos.x+origin.x:a.x)-car.x,dz=(pos?pos.z+origin.z:a.z)-car.z;
  if(Math.abs(dx)>9||Math.abs(dz)>9)return 0;
  const traffic=car.kind==='car',dims=car.mesh?.userData.model.dims;
  const [,w,,l]=bodies[car.vc]||bodies.sedan;
  const width=traffic?w: dims?dims.W*car.mesh.scale.x:1.75;
  const length=traffic?l:dims?dims.L*car.mesh.scale.z:4.2;
  const speed=traffic?car.v:car.speed;
  const x=Math.sin(car.yaw),z=Math.cos(car.yaw);
  const f=dx*x+dz*z,r=dx*z-dz*x;
  if(a.kind!=='car'){
    const side=Math.max(0,Math.abs(r)-width/2),end=Math.max(0,Math.abs(f)-length/2);
    if(f*Math.sign(speed)<0 || side*side+end*end>(a.kind==="ped"?.22:.32)**2)return 0;
    return Math.abs(speed)*Math.max(0,Math.min(1,(width/2+.14-Math.abs(r))/.39));
  }
  const [,aw,,al]=bodies[a.vc]||bodies.sedan;
  const u=Math.sin(a.yaw||0),v=Math.cos(a.yaw||0);
  const vx=x*speed-u*(a.v||0),vz=z*speed-v*(a.v||0);
  let depth=Infinity,closing=0;
  for(const [i,j] of [[x,z],[z,-x],[u,v],[v,-u]]){
    const d=i*dx+j*dz;
    const overlap=(length*Math.abs(i*x+j*z)+width*Math.abs(i*z-j*x)
      +al*Math.abs(i*u+j*v)+aw*Math.abs(i*v-j*u))/2-Math.abs(d);
    if(overlap<=0)return 0;
    if(overlap<depth){depth=overlap;closing=(i*vx+j*vz)*Math.sign(d);}
  }
  return Math.max(0,closing);
}
/* A car may pass the visible person completely between simulation frames. Use
   its actual resolved motion, not an extrapolated velocity or path waypoint. */
export function sweptPedImpact(car,a,origin,sweep) {
  const force=impact(car,a,origin); if(!sweep || a.kind==='car') return force;
  const dx=sweep.nx-sweep.x,dz=sweep.nz-sweep.z,d=Math.hypot(dx,dz);
  if(d<.02 || Math.abs(sweep.speed)<2.5 || d>12) return force;
  const p=origin&&a.rig?.pos, x=p?p.x+origin.x:a.x,z=p?p.z+origin.z:a.z;
  if(Math.abs(x-sweep.x)>d+7 || Math.abs(z-sweep.z)>d+7) return force;
  const n=Math.ceil(d/.4), probe={...car,yaw:sweep.yaw,speed:sweep.speed};
  let hit=force;
  for(let i=0;i<=n;i++) {probe.x=sweep.x+dx*i/n;probe.z=sweep.z+dz*i/n;hit=Math.max(hit,impact(probe,a,origin));}
  return hit;
}
/* The way out for somebody standing where a car is: the shortest step that leaves them beside it, a little further out in front of a moving one. null when they are clear. */
export function aside(car,a,origin,r=.27){
  const pos=origin&&a.rig?.pos,dx=(pos?pos.x+origin.x:a.x)-car.x,dz=(pos?pos.z+origin.z:a.z)-car.z;
  if(Math.abs(dx)>7||Math.abs(dz)>7)return null;
  const dims=car.mesh?.userData.model.dims,W=(dims?dims.W*car.mesh.scale.x:1.75)/2+r,L=(dims?dims.L*car.mesh.scale.z:4.2)/2+r;
  const s=Math.sin(car.yaw),c=Math.cos(car.yaw),f=dx*s+dz*c,l=dx*c-dz*s;
  if(Math.abs(f)>=L||Math.abs(l)>=W)return null;
  const end=L-Math.abs(f),side=W-Math.abs(l),ahead=f*Math.sign(car.speed||0)>L*.45;
  const slow=Math.abs(car.speed||0)<2.5;
  if(slow&&end<side){const k=end*(f<0?-1:1);return {x:s*k,z:c*k,ahead};}
  const k=side*(l<0?-1:1);return {x:c*k,z:-s*k,ahead};
}
/* Anticipation is a walking target, never a positional collision correction. */
export function yieldToCar(car,a,origin){
  const sp=car.speed||0;if(Math.abs(sp)<.5||Math.abs(sp)>3.6||aside(car,a,origin))return null;
  const dx=Math.sin(car.yaw)*sp*.65,dz=Math.cos(car.yaw)*sp*.65;
  return aside({...car,x:car.x+dx,z:car.z+dz},a,origin,.42);
}
/* by: who did it, when it was not you */
export function respond(p,sp,yaw,time,brawl,by){
  p.hitT=time+1.5;p.panic=time+4;
  /* Walking-pace shove and active rig response from heavy-world; cheaper-frames
     keeps its independently added positional clearance and faster lightweight
     body travel on high-speed contacts. The two cases have distinct owners. */
  const side=Math.sign((p.x-(by?.x??p.x))*Math.cos(yaw)-(p.z-(by?.z??p.z))*Math.sin(yaw))||1;
  if(sp<3.6){p.stopT=time+.5;p.contactWalk=time+.55;p.vx=(p.vx||0)+Math.sin(yaw)*sp*.5+Math.cos(yaw)*side*1.1;p.vz=(p.vz||0)+Math.cos(yaw)*sp*.5-Math.sin(yaw)*side*1.1;return;}
  const push=Math.min(5.4,1.5+sp*.24);
  if(p.rig)brawl?.rigHit(p,{dmg:sp<6.5?sp*1.6:Math.min(70,sp*3),push,fell:1,down:sp<8?1.6:3+sp*.22,yaw,kind:'prop',by});
  else{
    brawl?.fall(p,yaw,Math.min(7,2+sp/5));
    const travel=sp>=9?Math.min(13,1.5+sp*.62):push;
    p.vx=Math.sin(yaw)*travel;p.vz=Math.cos(yaw)*travel;
  }
}
