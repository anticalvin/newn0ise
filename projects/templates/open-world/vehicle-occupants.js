// Presentation only: one visual driver for the existing active traffic actor.
// No new pedestrians, collision bodies, inventory, vehicle records or input.
import { joinStill } from '../../../src/core/carjoin.js';
import * as THREE from 'three';
import {carMesh,GROUND,steeringTilt} from '../../../src/core/carmodel.js';
import {VEHICLE_CLASSES} from '../../../src/core/vehclasses.js';
import {finishOwnCar,CAR} from './carfinish.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const material=(color,roughness=.82)=>new THREE.MeshStandardMaterial({color,roughness});
const skin=[0x805039,0x9b6248,0xb47c5d,0x6d4536,0xc69572,0xdbad91],shirts=[0x59656c,0x9d826c,0x33444c,0x65705c,0x396181,0xb7b9ae];
function segment(g,a,b,r,mt){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),len=d.length();const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.01,len-2*r),3,8),mt);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,d.normalize());g.add(m);return m;}
// Some long cabins used the midpoint of the entire passenger space as
// the front seat. Put the real cushion close behind the actual wheel.
export function frontSeats(model){if(!model?.seats?.length)return;const wheel=model.dims.cabin[1]-.62;for(const seat of model.seats)if(wheel-seat.position.z>.78)seat.position.z=wheel-.56;if(model.anchors?.seat)model.anchors.seat[2]=model.seats[0].position.z+.07;}
export function seatedDriver(model,id){frontSeats(model);const p=model.dims,seat=model.seats?.[0];if(!seat)return null;const n=hash(id),g=new THREE.Group();g.name='near traffic driver';g.userData.occupant=id;
 const k=material(skin[n%skin.length]),top=material(shirts[(n>>>4)%shirts.length]),pants=material(0x2f343a),hair=material(0x231d1a),h=Math.min(.79,p.H+GROUND-seat.position.y-.12),s=Math.max(.65,Math.min(1,h/.79));
 const put=(geo,mt,x,y,z)=>{const o=new THREE.Mesh(geo,mt);o.position.set(x,y,z);g.add(o);return o;};
 g.position.copy(seat.position).add(new THREE.Vector3(0,.065,.06));g.scale.setScalar(s);
 put(new THREE.CapsuleGeometry(.145,.29,5,12).scale(1.15,1,.68),top,0,.28,-.015);put(new THREE.CapsuleGeometry(.055,.075,3,9),k,0,.49,.02);put(new THREE.SphereGeometry(.105,14,12).scale(.82,1.15,.93),k,0,.635,.025);put(new THREE.SphereGeometry(.108,14,9,0,Math.PI*2,0,Math.PI*.5).scale(.84,1.15,.94),hair,0,.645,.012);put(new THREE.SphereGeometry(.026,7,6).scale(.7,1,1),k,0,.623,.121);
 for(const d of [-1,1]){put(new THREE.SphereGeometry(.027,8,7).scale(.6,1.2,.8),k,d*.086,.635,.025);const wheelZ=(p.cabin[1]-.62-g.position.z)/s,wheelY=(p.belt+.02+GROUND-g.position.y)/s;const shoulder=[d*.17,.41,.01],elbow=[d*.21,.25,.17],hand=[d*.135,wheelY,wheelZ];segment(g,shoulder,elbow,.047,top);segment(g,elbow,hand,.036,k);put(new THREE.SphereGeometry(.042,8,7),k,...hand);segment(g,[d*.10,.02,.02],[d*.10,-.035,.32],.071,pants);segment(g,[d*.10,-.035,.32],[d*.10,-.33,.39],.055,pants);}
 model.body.add(g);joinStill(g);   /* twenty-one small shapes that sit still: one draw for each of the four materials */
 return g;
}
export function disposeTrafficVisual(root){const geo=new Set(),mat=new Set(),tex=new Set();root.traverse(o=>{if(o.geometry&&!o.geometry.userData.shared)geo.add(o.geometry);for(const m of [].concat(o.material||[])){mat.add(m);if(m.map)tex.add(m.map);}});root.removeFromParent();for(const g of geo)g.dispose();for(const m of mat)m.dispose();for(const t of tex)t.dispose();}
export class TrafficOccupants {
 constructor(group,max=4){this.group=group;this.max=max;this.live=new Map();this.built=0;this.allow=new Set();this.failed=new Set();}
 begin(ids){this.allow=new Set(ids.slice(0,this.max));this.built=0;for(const [id,e] of this.live){if(!this.allow.has(id)){disposeTrafficVisual(e.root);this.live.delete(id);}else e.root.visible=false;}}
 use(actor,p,q,color){if(!this.allow.has(actor.id)||actor.loose||actor.gone||typeof document==='undefined')return false;let e=this.live.get(actor.id);const C=VEHICLE_CLASSES[actor.vc];if(!C||this.failed.has(C.model))return false;
  if(e&&e.profile!==C.model){disposeTrafficVisual(e.root);this.live.delete(actor.id);e=null;}
  if(!e){if(this.built>=1||this.live.size>=this.max)return false;this.built++;try{const root=carMesh(color,C.model),model=root.userData.model;finishOwnCar(root);model.glass.opacity=.42;const driver=seatedDriver(model,actor.id);if(!driver){disposeTrafficVisual(root);return false;}root.traverse(o=>{if(o.isMesh)o.castShadow=false;});root.userData.trafficActor=actor.id;this.group.add(root);e={root,model,driver,profile:C.model};this.live.set(actor.id,e);}catch(err){this.failed.add(C.model);console.warn('near traffic cabin',err.message);return false;}}
  const {root,model}=e;root.position.copy(p).add(V().set(0,-GROUND,0).applyQuaternion(q));root.quaternion.copy(q);root.visible=true;model.paint.color.copy(color);model.setInstrumentSpeed?.(actor.v);model.setLamps(CAR.uCarNight.value>.35,!!actor.brake,false);return true;
 }
 // The collision owner takes the *same* displayed cabin instead of resetting it to a different mesh.
 take(id){const e=this.live.get(id);if(!e)return null;this.live.delete(id);this.allow.delete(id);return e;}
 end(){for(const [id,e] of this.live)if(!e.root.visible){disposeTrafficVisual(e.root);this.live.delete(id);}}
 dispose(){for(const e of this.live.values())disposeTrafficVisual(e.root);this.live.clear();}
}
/* where the two hands hold the steering wheel (carmodel.js: a ring of .17 m, tilted), at ten to two and turned with it. In the car's own metres; +x is the driver's left. */
export function wheelGrips(dims,turn=0){const at=a=>{const x=Math.sin(a)*.175,u=Math.cos(a)*.175;return new THREE.Vector3(-.4+x,dims.belt+.02+GROUND+u*Math.cos(steeringTilt(dims)),dims.cabin[1]-.62+u*Math.sin(steeringTilt(dims)));};const t=Math.max(-1.1,Math.min(1.1,turn));return {L:at(1.05+t),R:at(-1.05+t)};}
// Seat the actual local player, preserving their current character rig and
// world actor. The car mesh's physical cushion and suspension own the frame.
export function releasePlayerCar(world){const o=world.seatVisual;if(!o)return;o.glass.opacity=o.opacity;for(const [seat,y] of o.seatHeights||[])seat.position.y=y;if(o.driver)disposeTrafficVisual(o.driver);world.seatVisual=null;}
export function posePlayerInCar(world,dt){const ch=world.a.character,c=world.car,m=c.mesh?.userData.model,passenger=!!world.life?.rides?.on,seat=m?.seats?.[passenger?1:0];if(!seat||c.bike||!c.root.visible){releasePlayerCar(world);return false;}
 if(world.seatVisual?.model!==m){releasePlayerCar(world);world.seatVisual={model:m,glass:m.glass,opacity:m.glass.opacity,driver:null,seatHeights:m.seats.map(s=>[s,s.position.y])};frontSeats(m);m.glass.opacity=Math.min(m.glass.opacity,.42);}
 const o=world.seatVisual;if(passenger&&!o.driver)o.driver=seatedDriver(m,'paid taxi driver');else if(!passenger&&o.driver){disposeTrafficVisual(o.driver);o.driver=null;}

 c.root.updateWorldMatrix(true,true);const p=seat.localToWorld(V().set(0,.13,-.02)),q=c.mesh.getWorldQuaternion(Q());ch.root.visible=true;ch.root.quaternion.copy(q);
 // The hip joint rests on the cushion. Where it is from the root hardly changes while you sit, so last frame's offset puts the body in place before the hands reach for the rim.
 ch.root.position.copy(p).sub((o.hip?V().copy(o.hip):V().set(0,.49,0)).applyQuaternion(q));
 o.turn=(o.turn||0)+((c.steer||0)-(o.turn||0))*Math.min(1,dt*14);if(!passenger)m.setSteering?.(o.turn);const grip=passenger?null:wheelGrips(m.dims,o.turn*2.6),hands=grip&&{w:1,R:c.mesh.localToWorld(grip.R),L:c.mesh.localToWorld(grip.L)};
 const lean=Math.max(-.09,Math.min(.09,(c.steer||0)*Math.abs(c.speed||0)*.016));
 ch.update(dt,{act:'sit',actT:2,actHold:true,onGround:true,speed:0,drive:{w:1,lean,look:passenger?0:(c.steer||0)*.9},hands});ch.root.updateWorldMatrix(true,true);const hip=ch.model?.boneOf?.('hips')||ch.hips;const h=hip.getWorldPosition(V());
 o.hip=h.clone().sub(ch.root.position).applyQuaternion(q.clone().invert());ch.root.position.add(p.clone().sub(h));ch.root.updateWorldMatrix(true,true);
 // Seat height adjustment, not a resized player. The lowest roof clearance
 // is at the sides, so allow for real hair/head radius and trim. Never
 // move the seat all the way down through the cabin floor.
 const head=ch.model?.boneOf?.('head')||ch.headG,local=c.mesh.worldToLocal(head.getWorldPosition(V())),roof=m.dims.H+GROUND;
 const original=o.seatHeights.find(([s])=>s===seat)?.[1]??seat.position.y,room=Math.max(0,.19-(original-seat.position.y));
 const drop=Math.min(room,Math.max(0,local.y+.14-(roof-.075)));
 if(drop>.001){const from=seat.getWorldPosition(V());seat.position.y-=drop;seat.updateWorldMatrix(true,false);ch.root.position.add(seat.getWorldPosition(V()).sub(from));ch.root.updateWorldMatrix(true,true);}
 return true;
}
