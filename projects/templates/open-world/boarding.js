import {posePlayerInCar,frontSeats} from './vehicle-occupants.js';
// Visual transition only. The existing drive command owns input and save state.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function board(world,enter){
  const {car,walker,bi}=world,model=car.mesh.userData.model;
  const cos=Math.cos(car.yaw),sin=Math.sin(car.yaw);
  const at=(x,z)=>({x:car.x+cos*x+sin*z,z:car.z-sin*x+cos*z});
  frontSeats(model);const {exitD,seat}=model.anchors;
  const width=exitD[0]*car.mesh.scale.x;
  const side=enter && (walker.x-car.x)*cos-(walker.z-car.z)*sin>0?1:0;
  for(const i of [side,1-side]){
    const outside=at(i?-width:width,exitD[2]*car.mesh.scale.z-.42);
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
