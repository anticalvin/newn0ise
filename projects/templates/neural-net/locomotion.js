// One locomotion law for ordinary Neural-Net streets and Film/Rapier realities.
// Units are metres/seconds. Gravity acts in body-relative up; reversed realms
// transform the resulting displacement once at the collision boundary.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const finite=(x,fallback)=>Number.isFinite(x)?x:fallback;
export const BASE_GRAVITY=13.5; // authored gameplay gravity, not scientific Earth gravity
export const TERMINAL_SPEED=35;
export function locomotionLaw(law={},global=1) {
  const g=clamp(clamp(finite(law.g,1),.05,3)*clamp(finite(global,1),.05,3),.08,5);
  const traction=Math.sqrt(g);
  return {g,gravity:BASE_GRAVITY*g,jump:clamp(finite(law.jump,1),.1,3),
    speed:clamp(finite(law.speed,1),.1,3)/Math.sqrt(Math.max(1,g)),
    accel:8.5*traction,brake:12.5*traction,airAccel:2.2*Math.sqrt(Math.sqrt(g)),airBrake:.28*traction};
}
export function horizontal(vel,wx,wz,run,law,air,swim,dt) {
  const t=clamp(finite(dt,0),0,.1);
  const vx=finite(vel.x,0),vz=finite(vel.z,0),tx=finite(wx,0)*run,tz=finite(wz,0)*run;
  const dx=tx-vx,dz=tz-vz,dist=Math.hypot(dx,dz);
  if(swim) {
    const factor=1-Math.exp(-4.5*t),x=vx+dx*factor,z=vz+dz*factor;
    vel.x=x;vel.z=z;return {x:tx*t-dx*factor/4.5,z:tz*t-dz*factor/4.5};
  }
  const input=Math.hypot(wx,wz)>.05;
  const a=air?(input?law.airAccel:law.airBrake):(input?law.accel:law.brake);
  const reach=dist>1e-9?Math.min(t,dist/a):0;
  const f=dist>1e-9?reach*a/dist:0;
  const x=vx+dx*f,z=vz+dz*f;
  vel.x=x;vel.z=z;
  return {x:(vx+x)*.5*reach+x*(t-reach),z:(vz+z)*.5*reach+z*(t-reach)};
}
/** Integrate exactly to the terminal threshold (including a mid-step crossing). */
export function vertical(vy,gravity,dt) {
  const t=clamp(finite(dt,0),0,.1),v=clamp(finite(vy,0),-TERMINAL_SPEED,100);
  const g=clamp(finite(gravity,BASE_GRAVITY),.01,100);
  const reach=Math.min(t,Math.max(0,(v+TERMINAL_SPEED)/g));
  const next=v-g*reach;
  return {v:next,dy:(v+next)*.5*reach+next*(t-reach)};
}
export function pressJump(body,held,blocked) {
  const edge=held&&!body.jumpHeld;body.jumpHeld=!!held;return edge&&!blocked;
}
export function landingImpact(speed) {
  const strength=clamp((Math.max(0,-finite(speed,0))-3)/14,0,1);
  return {volume:.4+strength*.55,shake:strength*strength*.10};
}
