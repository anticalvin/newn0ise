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
/* by: who did it, when it was not you */
export function respond(p,sp,yaw,time,brawl,by){
  p.hitT=time+1.5;p.panic=time+4;
  if(sp<6.5){p.stopT=time+.25;return;}
  const push=Math.min(3.4,sp*.21);
  if(p.rig)brawl?.rigHit(p,{dmg:Math.min(38,sp*2.2),push,fell:sp>=12?1:0,soft:sp<12,yaw,kind:'prop',by});
  else if(sp<9){p.stopT=time+.65;}
  else{
    brawl?.fall(p,yaw,Math.min(4,1.5+sp/9));
    p.vx=Math.sin(yaw)*push;p.vz=Math.cos(yaw)*push;
  }
}
