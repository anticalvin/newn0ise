import {posePlayerInCar,frontSeats,releasePlayerCar} from './vehicle-occupants.js';
import {startPhysicalFall} from '../../../src/core/soma/fall.js';
import {boxPush} from './solid.js';
// Visual transition only. The existing drive command owns input and save state.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Speed is not a permission gate. An unobstructed nearby door is: no exit
// through a wall, another vehicle, missing road tile or a different deck.
// A moving exit is tied to the current vehicle transform and is checked
// throughout the short exit, rather than planting a destination in advance.
export const MOVING_EXIT_SPEED=.5, TUMBLE_SPEED=3.5, EXIT_TIME=.30;
export function exitPlace(w,i){
  const c=w.car,m=c.mesh?.userData.model,s=c.mesh?.scale;
  const anchor=m?.anchors?.[i===0?'exitD':'exitP'];if(!anchor||!s)return null;
  const ux=Math.cos(c.yaw),uz=-Math.sin(c.yaw),fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),side=i===0?-1:1;
  const lx=anchor[0]*s.x,lz=anchor[2]*s.z-.3,at=x=>({x:c.x+ux*x+fx*lz,z:c.z+uz*x+fz*lz});
  const o=at(lx),ground=(x,z)=>w.walkGroundAt?.(x,z,c.y)??w.groundAt(x,z,c.y);
  o.y=ground(o.x,o.z);if(!Number.isFinite(o.y)||o.y-c.y>.75||(!c.air&&c.y-o.y>1.1))return null;
  // Swept corridor from beyond the body flank to the outside point. Own
  // cabin is the deliberate opening; solid street geometry is not.
  const flank=side*((m.dims.W||1.8)*s.x*.5+.12),n=Math.max(2,Math.ceil(Math.abs(lx-flank)/.23));
  for(let t=0;t<=n;t++){
    const p=at(flank+(lx-flank)*t/n);if(w.tilePending?.(p.x,p.z)||w.resolve(p.x,p.z,.34).moved)return null;
    for(const b of w.life?.cars?.(p.x,p.z)||[])if(!b.playerVehicle&&boxPush(p.x,p.z,.34,b,c.y))return null;
    for(const v of w.sim?.actors?.values()||[]){if(v.kind!=='car'||v.gone||Math.abs(v.x-p.x)>4||Math.abs(v.z-p.z)>4)continue;const y=w.actorFloor?.(v.x,v.z,v)??c.y;if(Math.abs(y-c.y)>1.5)continue;const l=w.sim.long?.(v)||4.3,b={c:[v.x,y+.72,v.z],h:[.98,.72,l*.5],q:[0,Math.sin(v.yaw*.5),0,Math.cos(v.yaw*.5)]};if(boxPush(p.x,p.z,.34,b,c.y))return null;}
    const g=ground(p.x,p.z);if(!Number.isFinite(g)||g-c.y>.75||(!c.air&&c.y-g>1.1))return null;
  }
  return {...o,side,ux,uz,fx,fz};
}
export function beginMovingExit(w){
  const c=w.car,passenger=!!w.life?.rides?.on;let i=passenger?1:0;
  if(!exitPlace(w,i)){i=1-i;if(!exitPlace(w,i))return false;}
  const m=c.mesh.userData.model;m.setDoor(i,true);w.boarding={moving:true,enter:false,i,time:0,passenger};return true;
}
function leaveMovingCar(w,s,place){
  const {car:c,walker:p,a,origin}=w,P=a.player,ch=a.character;
  const speed=c.speed,lat=c.lat||0,air=!!c.air,vy=c.vy||0,y=Math.max(place.y+.025,ch.root.position.y),vx=place.fx*speed+place.ux*(lat+place.side*1.2),vz=place.fz*speed+place.uz*(lat+place.side*1.2),mag=Math.hypot(vx,vz),tumble=Math.abs(speed)>TUMBLE_SPEED||air||y-place.y>.45;
  const v=Math.min(10,mag),dx=mag>1e-6?vx/mag:place.side*place.ux,dz=mag>1e-6?vz/mag:place.side*place.uz,yaw=Math.atan2(dx,dz);
  finishDoor(w);releasePlayerCar(w);w.driving=false;
  if(s.passenger){w.life.rides.end(false,{...place,y,yaw,vx:dx*v,vz:dz*v,vy});}else{w.abandonedCar=true;w.abandonedCarAge=0;}
  Object.assign(p,{x:place.x,z:place.z,y,yaw,speed:v,vx:dx*v,vz:dz*v,vy,onGround:!tumble&&y-place.y<.08,slide:null,c:null,m:null,duck:false,low:0,ask:0,late:9});
  ch.root.visible=true;ch.root.position.set(p.x-origin.x,p.y,p.z-origin.z);ch.root.rotation.set(0,yaw,0);
  // Hand ownership, pose and collider are now the existing world actor's.
  ch.poser=null;ch.update(1/60,{speed:0,onGround:p.onGround});
  if(!P)return;
  P.pos.set(p.x-origin.x,p.y,p.z-origin.z);P.prev?.copy(P.pos);P.yaw=P.prevYaw=yaw;P.vel.set(0,0,0);P.onGround=p.onGround;
  if(tumble){
    P.poseOverride=null;P.carryPose=null;P.downFor=.85+Math.min(1.2,Math.abs(speed)*.045);a.phys?.teleport?.(P);
    if(!a.phys?.ready||!startPhysicalFall(P,{x:dx,z:dz},v,{dead:false}))P.startDown({x:dx,z:dz},Math.min(v,2.5),false);
    w.knocked=true;
  }else{P.vel.set(p.vx,p.vy,p.vz);a.phys?.teleport?.(P);}
}
export function poseMovingExit(w,dt){
  const s=w.boarding,c=w.car;if(!s?.moving)return;
  if(!w.driving||w.god||w.tour.mode||w.knocked||!c.root.visible){finishDoor(w);return;}
  const p=exitPlace(w,s.i);if(!p){finishDoor(w);posePlayerInCar(w,dt);w.say('Door blocked · try again when clear',1600);return;}
  s.time+=Math.min(dt,.075);
  // Seat anchor is recalculated each frame, so a turning or pitching car
  // carries the same body until it actually crosses the doorway.
  const ch=w.a.character,root=ch.root;if(!posePlayerInCar(w,dt)){finishDoor(w);return;}
  const k=smooth(s.time/EXIT_TIME),x=p.x-w.origin.x,z=p.z-w.origin.z,y=Math.max(p.y+.025,c.y+.20);
  root.position.x+=(x-root.position.x)*k;root.position.z+=(z-root.position.z)*k;root.position.y+=(y-root.position.y)*k;
  root.rotation.y=c.yaw+p.side*k*.65;root.rotation.x=.12*Math.sin(k*Math.PI);
  if(k>.55)ch.update(dt,{speed:0,onGround:false});
  if(s.time>=EXIT_TIME)leaveMovingCar(w,s,p);
}
// The departed car uses its own existing solver while the player's fall
// owns locomotion; never advance it a second time from the walking branch.
export function coastAbandoned(w,dt){
  const c=w.car;if(!w.abandonedCar||w.driving||!c.root.visible){w.abandonedCar=false;return false;}
  if(w.tilePending?.(c.x,c.z)||w.tilePending?.(c.x+Math.sin(c.yaw)*c.speed*.15,c.z+Math.cos(c.yaw)*c.speed*.15)){c.speed=c.lat=c.vy=0;w.abandonedCar=false;return true;}
  w.carCoasting=true;w.abandonedCarAge=(w.abandonedCarAge||0)+dt;
  try{w.crash?.before(dt);if(w.crash)w.crash.told=0;c.update(dt,0,0,w.abandonedCarAge>.65,w);}finally{w.carCoasting=false;}
  if(Math.abs(c.speed)<.15&&!c.air){c.speed=c.lat=0;w.abandonedCar=false;}return true;
}

export function board(world,enter){
  const {car,walker,bi}=world,model=car.mesh.userData.model;
  const cos=Math.cos(car.yaw),sin=Math.sin(car.yaw);
  const at=(x,z)=>({x:car.x+cos*x+sin*z,z:car.z-sin*x+cos*z});
  frontSeats(model);const {exitD,seat}=model.anchors;
  const width=exitD[0]*car.mesh.scale.x;
  const side=enter && (walker.x-car.x)*cos-(walker.z-car.z)*sin>0?1:0;
  for(const i of [side,1-side]){
    const outside=at(i?-width:width,exitD[2]*car.mesh.scale.z-.66);
    outside.y=world.groundAt(outside.x,outside.z);
    if(bi.resolve(outside.x,outside.z,.34).moved||Math.abs(outside.y-car.y)>1)continue;
    if(!enter)Object.assign(walker,outside,{yaw:car.yaw,speed:0,vx:0,vz:0,vy:0});
    const root=world.a?.character?.root, inside=!enter&&world.seatVisual&&root?{x:root.position.x+world.origin.x,y:root.position.y,z:root.position.z+world.origin.z}:{...at(seat[0]*car.mesh.scale.x,seat[2]*car.mesh.scale.z),y:car.y+(car.rideY??.86)+seat[1]*car.mesh.scale.y};
    world.boarding={enter,i,outside,from:{x:walker.x,y:walker.y,z:walker.z},time:0,inside};
    car.speed=car.lat=0;
    model.setDoor(i,true);
    return true;
  }
  return false;
}
export function finishDoor(w){
  if(w.boarding)w.car.mesh.userData.model.setDoor(w.boarding.i,false);
  w.boarding=null;
}
export function poseDoor(w,dt){
  const s=w.boarding;
  if(!s)return;
  if(s.moving){poseMovingExit(w,dt);return;}
  const {car,a,origin}=w;
  if(s.enter!==w.driving||w.god||w.tour.mode||w.knocked){finishDoor(w);return;}
  s.time+=Math.min(dt,.075);
  const t=s.time;
  if(t>.97)car.mesh.userData.model.setDoor(s.i,false);
  if(t>=1.32){finishDoor(w);if(w.driving)posePlayerInCar(w,dt);return;}
  const k=s.enter?smooth((t-.42)/.53):1-smooth((t-.22)/.64);
  const walk=s.enter?smooth(t/.45):1;
  const coord=axis=>(s.from[axis]*(1-walk)+s.outside[axis]*walk)*(1-k)+s.inside[axis]*k;
  const root=a.character.root;
  root.visible=true;
  root.position.set(coord('x')-origin.x,coord('y'),coord('z')-origin.z);
  const yaw=Math.atan2(s.outside.x-s.from.x,s.outside.z-s.from.z);
  root.rotation.y=walk<1?yaw:car.yaw+(s.i?-1:1)*Math.sin(k*Math.PI)*.87;
  root.rotation.x=.28*Math.sin(k*Math.PI);
  if(k>=.93&&s.enter)posePlayerInCar(w,dt);else if(k>.33)a.character.update(dt,{act:'sit',actT:2,actHold:true,onGround:true,speed:0});
  else if(walk<1)a.character.update(dt,2,true,0,0);
}
