import {authoredMovement} from './movement-profile.js';
// Unarmed local first-person observer. No new player controller, equip path,
// target/reticle or gameplay state. The native rig still owns the pose.
import * as THREE from 'three';
import {blankWalkRoute} from './locomotion.js';
import {TUNE} from './tune.js';
import {cameraFirst,cameraRoute,faceEye,cameraNear} from './perspective.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function walkViewActive(app) {
  const p=app?.player;
  return !!(((app?.shooter?.active&&!app.shooter.armed&&!app.shooter.pending)||(!app?.shooter?.active&&cameraRoute(app)==='blank:foot'&&cameraFirst(app)))&&p?.alive&&blankWalkRoute(p)&&['free','mantle','slide','roll'].includes(p.state));
}
// Eyes follow the interpolated body and actual capsule scale. A stair may
// move the feet immediately; the view may lag only a safe small distance.
export function walkEye(s,{base,scale=1,low=false,dt=0,impact=0,phase=0,speed=0,reduced=false,shake=1,bobScale=1}){
  scale=clamp(scale,.5,2.5);
  const target=base+(low?.83:1.57)*scale, k=1-Math.exp(-clamp(dt,0,.1)*(low?22:15));
  if(!Number.isFinite(s.y)||!Number.isFinite(s.base)||Math.abs(base-s.base)>1.2*scale||s.scale!==scale)s.y=target;
  else s.y=clamp(s.y+(target-s.y)*k,target-.10*scale,target+.085*scale);
  if(low)s.y=Math.min(s.y,target); // the lowered capsule must never carry a high camera into a beam
  s.base=base;s.scale=scale;
  const bob=reduced?0:Math.sin(phase*2)*.010*clamp(speed/3.6,0,1)*scale*clamp(bobScale,0,1);
  const land=reduced?0:Math.min(.055,Math.max(0,impact)*.045)*clamp(shake,0,1)*scale;
  return s.y+bob-land;
}
export class WalkView {
  constructor(app){this.a=app;this.state={};this.mask=new Map();this.o=new THREE.Vector3();this.offset=new THREE.Vector3();this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');this.active=false;this.visible=0;}
  restore(){for(const [m,k] of this.mask)m.layers.mask=k;this.mask.clear();this.visible=0;}
  leave(){if(!this.active)return;this.restore();this.a.player.root.visible=!this.a.shooter?.active;if(this.near!==undefined){cameraNear(this.a.camera,this.near);this.near=undefined;}this.state={};this.active=false;}
  lowerBody(p){
    // The Character Builder already binds exact garment names to the bottom
    // and shoes slots. Unknown one-piece rigs and full suits stay in their
    // safe hands-only view instead of showing the camera a face/neck interior.
    const look=p.modelAsset==='builder'&&p.builderT?.look,model=p.character.model?.group;
    const bottom=look?.bottom?.style,shoes=look?.shoes?.style;
    const allow=new Set(),seen=new Set();
    if(model&&bottom&&bottom!=='none'&&(!look.suit?.style||look.suit.style==='none'))model.traverse(m=>{
      if(m.isMesh&&m.visible&&m.userData.kind==='clothes'&&(m.name===bottom||m.name===shoes))allow.add(m);
    });
    if(![...allow].some(m=>m.name===bottom))allow.clear();
    if(!allow.size){this.restore();p.root.visible=false;return;}
    p.root.traverse(m=>{if(!m.isMesh)return;seen.add(m);if(!this.mask.has(m))this.mask.set(m,m.layers.mask);m.layers.mask=allow.has(m)?this.mask.get(m):0;});
    for(const [m,k] of this.mask)if(!seen.has(m)){m.layers.mask=k;this.mask.delete(m);}
    p.root.visible=true;this.visible=allow.size;
  }
  update(dt){
    if(!walkViewActive(this.a)){this.leave();return false;}
    const a=this.a,p=a.player,c=a.camera,r=p.rpos||p.pos,scale=p.scale||1;
    if(!this.active){this.state={};this.active=true;}
    const move=authoredMovement(p);
    let y=walkEye(this.state,{base:r.y,scale,low:!!p.isLow,dt,impact:p.landT,phase:p.character.ph||0,speed:p.speed,reduced:!!this.reduced?.matches,shake:move?.shake??TUNE.shake,bobScale:move?.shake??1});
    this.o.set(r.x,r.y+.42*scale,r.z);this.offset.set(0,Math.max(0,y-this.o.y),0);
    if(a.phys?.ready&&this.offset.y>.01){const clearance=a.phys.cameraClearance(this.o,this.offset);if(Number.isFinite(clearance))y=this.o.y+this.offset.y*clamp(clearance,0,1);}
    c.position.set(r.x,y,r.z); // native shooter keeps its own rotation
    if(!a.shooter?.active){this.near??=c.near;cameraNear(c,.045);faceEye(c,a.cam.yaw,a.cam.pitch,!!a.viewGesture?.back);}
    if(move&&Math.abs(c.fov-move.fov)>.02){c.fov=move.fov;c.updateProjectionMatrix();}
    a.post?.overlayCamera?.position.copy(c.position);if(p.state==='free')this.lowerBody(p);else{this.restore();p.root.visible=false;}return true;
  }
}
