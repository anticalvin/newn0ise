// A metre-scale MZANZI host for the existing Room board sim. Room's amplified
// table coordinates and park geometry are deliberately not involved here.
import * as THREE from 'three';
import { createSim, len } from '../../../src/room/ride/sim.js';
import { createSkateStick } from '../../../src/room/skate-input.js';
import { makeBoard, DECK } from '../../../src/room/ride/rider.js';
const clamp = (x,a,b) => Math.max(a,Math.min(b,x)), norm = (x,y,z) => { const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]; };
export const skateItem = w => w.life?.daily?.goods?.in('bag').find(i=>i.def==='board');
export const skateRails = rails => rails.map(r=>({...r,pts:r.pts.filter(p=>p.every(Number.isFinite)).map(([x,z,y])=>({x,y,z}))})).map(r=>({...r,pts:r.pts.filter((p,i,a)=>!i||Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y,p.z-a[i-1].z)>.002)})).filter(r=>r.pts.length>1);

// Height-field contacts use the actual pedestrian floor, incl. mapped shallow
// pavement, not guessed curb height. Unsupported/retiring ground is never a ray hit.
// A separate swept capsule check before accepting a board position guards walls,
// parked vehicles, deck barriers and stream boundaries even during an ollie.
export function createStreetHull(w, reference) {
  const cache=new Map();
  const support=(x,z,y=reference())=>{
    const key=[Math.round(x*20),Math.round(z*20),Math.round(y*4)].join(',');
    if(cache.has(key))return cache.get(key);
    let h=null;
    if(!w.tilePending(x,z)){
      const a=w.walkGroundAt(x,z,y),fresh=w.freshAt?.(x,z),water=fresh??(a<0?w.ocean?.heightAt?.(x,z):null);
      if(Number.isFinite(a)&&!(water!=null&&a<water-.2))h=a;
    }
    cache.set(key,h);return h;
  };
  const surfaceNormal=(x,z,y,h)=>{
    const s=.24,l=support(x-s,z,y),r=support(x+s,z,y),b=support(x,z-s,y),f=support(x,z+s,y);
    // A shallow step is not a sloped rock face; do not pitch the board 40° when
    // its wheels straddle the actual vertical kerb edge.
    const gradient=(lo,hi)=>lo!=null&&hi!=null&&Math.abs(hi-lo)<.14?(hi-lo)/(2*s):0;
    return norm(-gradient(l,r),1,-gradient(b,f));
  };
  function cast(x,y,z,dx,dy,dz,d) {
    if(!(d>0)||dy>=-1e-6)return null; // street skating: no loop/wall/vert surfaces
    const ref=reference(),hit=(t,h)=>{ const X=x+dx*t,Z=z+dz*t,[nx,ny,nz]=surfaceNormal(X,Z,ref,h);return {t,x:X,y:h,z:Z,nx,ny,nz}; };
    if(Math.hypot(dx,dz)<1e-6){const h=support(x,z,ref);if(h==null)return null;const t=(h-y)/dy;return t>=0&&t<=d?hit(t,h):null;}
    // The shared sim also uses short diagonal cast(s) for landing prediction.
    // Bound samples by horizontal distance, not frame rate or world size.
    const n=Math.max(1,Math.ceil(d*Math.hypot(dx,dz)/.18));let last=0;
    for(let i=1;i<=n;i++){
      const t=d*i/n,h=support(x+dx*t,z+dz*t,ref);
      if(h==null)return null;
      if(y+dy*t<=h){
        let lo=last,hi=t;
        for(let j=0;j<5;j++){const m=(lo+hi)/2,k=support(x+dx*m,z+dz*m,ref);if(k==null)return null;if(y+dy*m<=k)hi=m;else lo=m;}
        const k=support(x+dx*hi,z+dz*hi,ref);return k==null?null:hit(hi,k);
      }
      last=t;
    }
    return null;
  }
  return {cast,support,clear:()=>cache.clear()};
}

export class StreetSkate {
  constructor(w){this.w=w;this.active=false;this.stick=createSkateStick();this.keys={};this.buttons={};this.best=0;this.msg='';if(typeof addEventListener==='function')addEventListener('blur',()=>{if(this.active)this.clearInput();});}
  // Deliberately require a real owned deck, without adding a duplicate or changing
  // the boot/bag ledger. The existing sports shop stock supplies the item.
  why(it=skateItem(this.w)){
    const w=this.w,s=w.walker;
    if(!it||it.def!=='board'||it.at!=='bag')return 'Keep a skate deck in your shoulder bag (sports shops sell them).';
    if(!w.active||!w.ready||w.waking>0||w.mode!=='play'||w.god||w.home||w.storeActive||w.driving||w.boarding||w.tour?.mode||w.launch?.root?.visible||w.knocked||w.ko?.down||s.swimming||s.c||s.m||s.duck||!s.onGround||w.sitting?.on||w.shell?.tv?.seated||w.life?.haul?.on||w.life?.daily?.held||w.life?.daily?.law?.struggle||w.life?.daily?.law?.led||w.life?.gyms?.holds?.()||w.law?.theft?.holds?.())return 'Start skating while standing on a clear outdoor street.';
    if(w.tilePending(s.x,s.z)||w.resolve(s.x,s.z,.34,null).moved)return 'Wait for a clear, loaded street.';
    return '';
  }
  startFromItems(){
    if(this.active)return this.stop();
    const g=this.w.life?.daily?.goods;let it=skateItem(this.w);
    // One starter per save, only if no deck exists elsewhere.
    if(!it&&g&&!g.d.starterSkate&&!g.items.some(i=>i.def==='board')){
      const why=this.why({at:'bag',def:'board'});if(why)return {ok:false,msg:why};
      it=g.add('board',{cond:0,by:'starter'});
      if(!it)return {ok:false,msg:'Free a bag slot for your starter deck.'};
      g.d.starterSkate=true;this.w.life.save?.();
    }
    return this.start(it);
  }
  start(it=skateItem(this.w)){
    if(this.active)return this.stop();
    const why=this.why(it);if(why)return {ok:false,msg:why};
    const w=this.w,s=w.walker,ref=()=>this.sim?.P.air?(this.sim.P.takeoff?.y??s.y):this.sim?.P.p[1]??s.y;
    const hull=this.hull=createStreetHull(w,ref),y=hull.support(s.x,s.z,s.y);
    if(y==null||Math.abs(s.y-y)>.35)return {ok:false,msg:'Find level, dry pavement.'};
    this.park={spawn:{park:{p:[s.x,y,s.z],f:[Math.sin(s.yaw),0,Math.cos(s.yaw)],v:0}},rails:[],gaps:[],letters:[]};
    this.sim=createSim(this.park,hull,{on:{trick:n=>this.msg=n,bank:(n,p)=>{this.best=Math.max(this.best,p);this.msg=n+' · '+p;},grind:(n)=>this.msg=n,bail:n=>this.msg=n}});
    this.id=it.id;this.region=w.regionKey;this.stick.reset();this.keys={};this.buttons={};this.requireNeutral=true;this.active=true;this.last=[s.x,y,s.z];this.safe=[s.x,y,s.z];this.msg='Street skate';
    w.brawl?.holster?.();w.aim?.give?.();w.stride?.rest?.();w.sitting?.stand?.(); // no alternative movement owner
    Object.assign(s,{vx:0,vy:0,vz:0,speed:0,leanF:0,leanR:0,face:null});
    this.mirror();
    return {ok:true,msg:'Skateboard · W push, S brake, A/D steer · hold/release Space to ollie, J flip · F to step off'};
  }
  // Controller input is routed here only while skate owns play. Right stick
  // is consumed by the Room gesture interpreter, never also by camera-look.
  clearInput(){this.stick.reset();this.buttons={};this.keys={};this.requireNeutral=true;if(this.sim)this.sim.P.hold=false;}
  pad(cur,edge,pad){this.buttons={a:!!cur[0],b:!!cur[1],x:!!cur[2],y:!!cur[3],lb:!!cur[4],rb:!!cur[5],lt:pad.lt||0,rt:pad.rt||0,dx:(cur[15]?1:0)-(cur[14]?1:0),lx:pad.lx||0,ly:pad.ly||0,rx:pad.rx||0,ry:pad.ry||0};}
  input(dt,inp={}){
    const a=this.w.a?.input,k=a?.keys,b=a?.pad?.active?this.buttons:{},P=this.sim.P;
    // Key controls supplement the controller, but don't use gameplay weapon
    // or mission actions. Jump requires release, as in the shared Room sim.
    const down=!!(k?.has(' ')||a?.touchJump),j=!!k?.has('j');if(this.requireNeutral&&!down&&!j)this.requireNeutral=false;const jump=down&&!this.requireNeutral,flip=j&&!this.keys.flip&&!this.requireNeutral;this.keys.flip=j;
    let dir=k?.has('a')?'left':k?.has('d')?'right':k?.has('s')?'down':k?.has('w')?'up':'none';
    let steer=clamp((k?.has('d')?1:0)-(k?.has('a')?1:0)+(b.dx||b.lx||(!a?.pad?.active?inp.mx||0:0)),-1,1);
    let push=k?.has('s')||b.b||b.ly>.65?-1:k?.has('w')||b.a||b.x||!a?.pad?.active&&inp.mz>.5?1:0;
    const g=this.stick.update(b.rx,b.ry,dt,(!P.air||!!P.grind)&&!P.bail);
    if(g.cancel&&!jump)P.hold=false;
    if(g.flip)dir=g.dir;else if(g.manual)dir=b.ry<0?'up':'down';
    return {steer,push,jump:jump||g.jump,flip:flip||g.flip,manual:g.manual||b.y,dir,grab:P.air&&Math.max(b.lt||0,b.rt||0)>.22,pump:!P.air&&Math.max(b.lt||0,b.rt||0)>.22,spin:(b.rb?1:0)-(b.lb?1:0),balance:steer};
  }
  invalid(){const w=this.w,s=w.walker;return !w.ready||w.waking>0||w.mode!=='play'||w.god||w.home||w.storeActive||w.driving||w.boarding||w.tour?.mode||w.launch?.root?.visible||w.knocked||w.ko?.down||w.a?.player?.fall||w.a?.player?.state==='dead'||w.life?.daily?.law?.struggle||w.life?.daily?.law?.led||s.swimming||w.regionKey!==this.region||!w.life?.daily?.goods?.in('bag').some(i=>i.id===this.id)||Math.hypot(s.x-this.last[0],s.z-this.last[2])>.25;}
  step(dt,inp={}){
    if(!this.active)return false;if(this.invalid()){this.stop(true);return false;}
    const w=this.w,S=this.sim,P=S.P;this.hull.clear();
    const old=[...P.p],speed=S.speed,reach=2+speed*.35,dir=S.heading();
    if(w.tilePending(old[0],old[2])||w.tilePending(old[0]+dir[0]*reach,old[2]+dir[2]*reach)){
      P.v[0]=P.v[2]=0;this.msg='Waiting for the street to load';this.stick.reset();P.hold=false;this.mirror();return true;
    }
    this.park.rails=skateRails(w.curbGrinds?.(old[0],old[2],old[1],8)||[]);
    if(P.grind&&!this.park.rails.some(r=>r.id===P.grind.r.id)){S.bail('kerb moved out of reach');this.stop(true);return false;}
    const controls=this.input(dt,inp);S.update(dt,controls);
    const next=P.p,dx=next[0]-old[0],dz=next[2]-old[2],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
    let blocked=false;
    for(let i=1;i<=n;i++){const k=i/n,x=old[0]+dx*k,z=old[2]+dz*k,h=this.hull.support(x,z,old[1]);if(h==null||h>next[1]+.44||w.resolve(x,z,.34,null).moved){blocked=true;break;}}
    if(blocked){P.p=old;P.v=[0,0,0];this.msg='Wall, water or unready ground';if(P.air||P.grind){this.stop(true);w.say?.('Stepped off at an obstruction',2000);return false;}this.mirror();return true;}
    if(!P.air&&!P.grind&&!P.bail){const h=this.hull.support(next[0],next[2],next[1]);if(h!=null&&Math.abs(h-next[1])<.4)this.safe=[next[0],h,next[2]];}
    this.mirror();return true;
  }
  mirror(){const s=this.w.walker,P=this.sim.P;Object.assign(s,{x:P.p[0],y:P.p[1],z:P.p[2],yaw:Math.atan2(this.sim.heading()[0],this.sim.heading()[2]),vx:P.v[0],vy:P.v[1],vz:P.v[2],speed:Math.hypot(P.v[0],P.v[2]),onGround:!P.air&&!P.bail,face:null});this.last=[...P.p];}
  stop(force=false){if(!this.active)return {ok:false,msg:'Already on foot'};const P=this.sim.P,s=this.w.walker;if(!force&&(P.air||P.grind||P.bail))return {ok:false,msg:'Land before stepping off'};this.active=false;if(this.board)this.board.g.visible=false;this.stick.reset();this.buttons={};this.keys={};
    const external=force&&(this.w.knocked||this.w.a?.player?.fall||Math.hypot(s.x-this.last[0],s.z-this.last[2])>.25||this.w.regionKey!==this.region);if(external)return {ok:true,msg:'Skateboard in your bag · on foot'};
    const h=this.hull.support(s.x,s.z,s.y);if(h!=null&&Math.abs(h-s.y)<1.5){s.y=h;s.onGround=true;}
    Object.assign(s,{vx:0,vy:0,vz:0,speed:0,face:null});return {ok:true,msg:'Skateboard in your bag · on foot'};
  }
  leave(){this.stop(true);if(this.board){const g=this.board.g,geo=new Set(),mat=new Set(),tex=new Set();g.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mat.add(m);});for(const m of mat){for(const v of Object.values(m))if(v?.isTexture)tex.add(v);m.dispose();}for(const q of geo)q.dispose();for(const q of tex)q.dispose();g.removeFromParent();this.board=null;}}
  draw(ch,dt){if(!this.active)return;const w=this.w,P=this.sim.P;if(!this.board){this.board=makeBoard();w.a.scene.add(this.board.g);}const g=this.board.g,F=new THREE.Vector3(...P.f),U=new THREE.Vector3(...P.up),R=new THREE.Vector3().crossVectors(F,U).normalize();
    g.visible=true;g.position.set(P.p[0]-w.origin.x,P.p[1],P.p[2]-w.origin.z);g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F,U,R));
    const f=P.flip&&!P.flip.done?P.flip:null,t=f?clamp(f.t,0,1):0,pitch=P.manual?(P.manual.nose?-.3:.3):P.air&&P.popT<.28?.4*Math.sin(Math.PI*P.popT/.28):0;
    g.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(f?-f.roll*f.n*Math.PI*2*t:0,f?f.yaw*f.n*Math.PI*2*t:0,pitch,'YZX')));
    if(P.grind)g.position.y-=.045;
    for(const wheel of this.board.wheels)wheel.rotation.z-=this.sim.speed*dt/DECK.wheel*.25;
    // Keep the player's actual Character/SOMA rig, clothes and body. The
    // shared board pose is a first street riding stance, not Room's exact IK.
    if(ch.poser&&ch.poser===w.wallPose)ch.poser=null;ch.root.position.set(g.position.x,P.p[1]+DECK.top,g.position.z);ch.root.rotation.set(0,Math.atan2(P.f[0],P.f[2])+Math.PI/2,0);
    ch.update(dt,{riding:true,speed:0,vf:0,vs:0,onGround:!P.air,vy:P.v[1],leanF:0,leanR:P.lean,crouch:P.crouch>.52,landT:P.landT<.5?clamp(P.landF/18,0,1)*(1-P.landT/.5):0});
  }
}
