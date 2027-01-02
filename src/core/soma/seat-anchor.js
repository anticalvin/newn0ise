// Stable authored seat/rest anchor: synchronize simulation, interpolation and
// kinematic capsule once, then let the seated animation move limbs, not roots.
export function holdSeatAnchor(ac,x,y,z,yaw,phys,ownsExisting=false){
 const first=!ac.seatAnchor;if(first)ac.seatAnchor={owns:ownsExisting||!ac.frozen};
 const moved=Math.hypot(ac.pos.x-x,ac.pos.y-y,ac.pos.z-z)>.002;
 ac.frozen=true;ac.pos.set(x,y,z);ac.prev.copy(ac.pos);ac.rpos?.copy(ac.pos);ac.yaw=ac.prevYaw=ac.ryaw=yaw;ac.vel.set(0,0,0);ac.speed=ac.vf=ac.vs=0;ac.onGround=true;
 if(first||moved)phys?.teleport?.(ac);
}
export function releaseSeatAnchor(ac){if(!ac.seatAnchor)return;if(ac.seatAnchor.owns)ac.frozen=false;ac.seatAnchor=null;}
