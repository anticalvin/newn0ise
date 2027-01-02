// Presentation state only. Movement, inventory, project and save data remain
// owned by the existing runtime. Tap/hold uses wall time, never frame count.
import * as THREE from 'three';
import {blankWalkRoute} from './locomotion.js';
import {owner as geoOwner} from './geo-pad.mjs';
import {GROUND} from './carmodel.js';

export const CAMERA_KEY='Backquote', HOLD_MS=300;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class CameraGesture {
  constructor(){this.choice=null;this.held=null;this.back=false;this.suppressed=new Set();}
  select(defaultFirst=false){return this.choice??(defaultFirst?'first':'third');}
  // A press belongs to its original route. Dropping ownership is a cancel,
  // not a tap. A key/button still down must be lifted before reuse.
  sync(source,down,route,now,defaultFirst=false){
    if(!down&&this.suppressed.has(source)){this.suppressed.delete(source);return false;}
    if(this.suppressed.has(source))return false;
    if(!route){if(down)this.suppressed.add(source);if(this.held?.source===source)this.cancel();return false;}
    if(this.held&&this.held.route!==route){this.cancel();if(down)this.suppressed.add(source);return false;}
    if(down){
      if(this.held&&this.held.source!==source){this.suppressed.add(source);return false;}
      this.held??={source,route,at:now};
      this.back=now-this.held.at>=HOLD_MS;
    }else if(this.held?.source===source){
      const tap=now-this.held.at<HOLD_MS&&!this.back;
      this.held=null;this.back=false;
      if(tap){this.choice=this.select(defaultFirst)==='first'?'third':'first';return true;}
    }
    return false;
  }
  cancel(){if(this.held)this.suppressed.add(this.held.source);this.held=null;this.back=false;}
  tick(route,now){if(!this.held)return;if(!route||this.held.route!==route){this.cancel();return;}this.back=now-this.held.at>=HOLD_MS;}
}
export function cameraRoute(a) {
  if(a?.geo?.active){
    const w=a.geo;
    if(!w.ready||w.mode!=='play'||w.god||w.knocked||w.tour?.mode||w.launch?.root?.visible||w.walker?.swimming||w.shell?.tv?.seated||w.sitting?.on||w.ko?.scene||w.indoors?.stations?.on)return null;
    // Boarding is a presentation route, never an input route. An explicit
    // first-person choice must not flash to chase view every time the door
    // animation takes ownership.
    if(w.boarding)return 'geo:board';
    if(w.walker?.c||w.walker?.m)return 'geo:climb';
    return w.driving?'geo:car':'geo:foot';
  }
  if(a?.mode!=='explore'||!a.level||a.terrain?.preset!=='blank'||a.worldGen||a.shooter?.active||a.lv?.rt?.soma)return null;
  if(a.seats?.busy?.())return a.seats.s?.p?'blank:board':null;
  return a.driving?'blank:car':!a.player?.frozen&&blankWalkRoute(a.player)&&a.player?.alive?'blank:foot':null;
}
export function cameraInputRoute(a){
  if(globalThis.document?.hidden||globalThis.document?.hasFocus?.()===false||a?.ui?.modalOpen?.()||a?.play?.paused||a?.phone?.open||a?.gamemode?.wheelOn||a?.engine?.capturing?.()||a?.intro?.active||a?.sequence?.active||a?.sequence?.preview||a?.film?.spec||a?.fly?.on)return null;
  const r=cameraRoute(a);
  if(r?.endsWith(':board'))return null;
  if(r?.startsWith('geo:')){
    const owner=geoOwner(a.geo);
    if(!['street','skate'].includes(owner)||a.geo.indoors?.deeds?.arrange?.on||a.geo.talkcam?.live)return null;
    // Presentation is still geo:foot, but crossing a mount/dismount must
    // cancel an unfinished camera gesture rather than treating it as a tap.
    if(owner==='skate')return 'geo:skate';
  }
  if(r?.startsWith('blank:')&&a.session?.owner?.()!=='play')return null;
  return r;
}
export function cameraDefaultFirst(a){const w=a?.geo;return !!(w?.active&&!w.driving&&(w.home||w.inShop)&&!w.aim?.armed);}
export function cameraFirst(a){
  const route=cameraRoute(a);if(!route)return false;
  return route.endsWith(':board')?a.viewGesture?.choice==='first':a.viewGesture?.select(cameraDefaultFirst(a))==='first';
}
export function cameraNear(cam,near){if(Math.abs(cam.near-near)>1e-5){cam.near=near;cam.updateProjectionMatrix();}}
const D=new THREE.Vector3(), P=new THREE.Vector3(), Q=new THREE.Quaternion(), T=new THREE.Vector3(), C=new THREE.Vector3(), S=new THREE.Vector3(), U=new THREE.Vector3();
export function faceEye(cam, yaw, pitch, back=false){
  const cp=Math.cos(pitch);D.set(-Math.sin(yaw)*cp,-Math.sin(pitch),-Math.cos(yaw)*cp);if(back){D.x=-D.x;D.z=-D.z;}
  cam.lookAt(T.copy(cam.position).add(D));
}
// Follow the existing board animation, not a distant chase boom or the
// stale walking position. Head origin works for both native Basic and Human,
// and orientation stays with the player's requested look.
export function boardingView(cam,ch,yaw,pitch){
  const head=ch?.model?.boneOf?.('head')||ch?.headG;
  if(!head)return false;
  head.getWorldPosition(P);
  if(![P.x,P.y,P.z].every(Number.isFinite))return false;
  cam.position.copy(P).addScaledVector(D.set(-Math.sin(yaw),0,-Math.cos(yaw)),.05);
  faceEye(cam,yaw,pitch);cameraNear(cam,.045);return true;
}
// Follow the traversal head within the collision-tested walker eye envelope.
// A big animation tilt cannot drive the camera into the obstacle or turn
// the camera away from input. Caller clears the short eye offset.
export function traversalView(cam,ch,base,yaw,pitch,clear){
  const x=base.x,y=base.y,z=base.z;
  if(!boardingView(cam,ch,yaw,pitch))return false;
  cam.position.set(clamp(cam.position.x,x-.12,x+.12),clamp(cam.position.y,y-.25,y+.25),clamp(cam.position.z,z-.12,z+.12));
  clear?.(base,cam.position);faceEye(cam,yaw,pitch);return true;
}
// Actual driver's (or passenger's) cushion follows the interpolated mesh,
// including suspension, floating origin and vehicle scale. Limit the eye to
// the interior roof instead of assuming all cars have the same dimensions.
export function cockpitView(cam, mesh, model, yaw, pitch, back=false, passenger=false) {
  const seat=model?.seats?.[passenger?1:0], dims=model?.dims;
  if(!seat||!dims||!mesh)return false;
  mesh.updateWorldMatrix(true,false);
  P.copy(seat.getWorldPosition(T));mesh.worldToLocal(P);
  // The roof and seat share mesh-local space. A malformed custom model
  // with no headroom retains the existing chase view instead of clipping.
  const room=dims.H+GROUND-.09-P.y;if(room<.12||!Number.isFinite(room))return false;
  const wheel=!passenger&&model.steeringWheel;
  const seatZ=P.z;
  P.z+=wheel?.isObject3D ? .03 : .10;
  // Flat-front vans and trucks can have a much shorter column-to-seat
  // gap than a saloon. Keep the eye within the seat envelope instead of
  // putting the lens against the hub. The original seat/rig stay untouched.
  if(wheel?.isObject3D&&wheel.position.z-P.z<.32)P.z=Math.max(seatZ-.14,wheel.position.z-.32);
  const compactGap=wheel?.isObject3D?clamp((.27-(wheel.position.z-P.z))*.5,0,.035):0;
  P.y+=Math.min(wheel?.isObject3D ? .66-compactGap : .65,room);
  // First-person road view needs its own lens, with the real rim below the
  // horizon. The chase camera recomputes its own FOV on each frame.
  let bias=-.15;
  if(wheel?.isObject3D&&!back){
    const aimed=Math.max(cam.fov,72);if(cam.fov!==aimed){cam.fov=aimed;cam.updateProjectionMatrix();}
    // Do not point the camera downward just to frame the steering wheel.
    // The driver's eye is slightly higher above the actual cushion; the user's
    // normal look pitch preserves the road and windscreen above it.
    // Low-slung or unusually short columns may put the hub just offscreen;
    // a small bounded correction keeps that landmark visible without
    // bringing the top rim up into the forward road view.
    const angle=Math.atan2(P.y-wheel.position.y,Math.max(.12,wheel.position.z-P.z));
    const lower=Math.atan(Math.tan(THREE.MathUtils.degToRad(aimed)*.5)*.94);
    bias+=clamp(angle-lower,0,.085);
  }
  mesh.localToWorld(cam.position.copy(P));
  const base=mesh.getWorldQuaternion(Q);
  D.set(0,0,1).applyQuaternion(base);
  const forward=Math.atan2(D.x,D.z);
  // Keep the horizon world-up, and attenuate small local roll/pitch
  // translations of the eye while steering on its springs. Cap the offset
  // so the viewpoint stays inside the actual moving cabin; a tipped or
  // overturned car must still retain its real seat position.
  U.set(0,1,0).applyQuaternion(base);
  if(U.y>.94){
    mesh.getWorldPosition(C);mesh.getWorldScale(S);
    T.copy(P).multiply(S).applyAxisAngle(U.set(0,1,0),forward).add(C).sub(cam.position);
    // vertical suspension movement remains physical; only eye sway from
    // angular chassis/body motion is reduced.
    T.y=0;const correction=Math.min(.06,T.length()*.8);
    if(correction>1e-6)cam.position.add(T.setLength(correction));
  }
  const off=Math.atan2(Math.sin(yaw+Math.PI-forward),Math.cos(yaw+Math.PI-forward));
  faceEye(cam,forward+Math.PI+clamp(off,-1.20,1.20),clamp(pitch+bias,-.75,.75),back);
  cameraNear(cam,.045);cam.updateMatrixWorld(true);return true;
}
// Orbit to the front temporarily, without changing the input/movement yaw.
// The caller provides the same collision path as its normal third-person boom.
export function rearBoom(cam, target, clear){
  P.copy(cam.position).sub(target);P.x=-P.x;P.z=-P.z;
  cam.position.copy(target).add(P);clear?.(target,cam.position);cam.lookAt(target);
}
