// A metre-scale MZANZI host for the existing Room board sim. Room's amplified
// table coordinates and park geometry are deliberately not involved here.
import * as THREE from 'three';
import { createSim, len } from '../../../src/room/ride/sim.js';
import { createSkateStick } from '../../../src/room/skate-input.js';
import { solveBlock, setBlockPelvis,footAnkle } from '../../../src/core/soma/gait.js';
import { makeBoard, DECK } from '../../../src/room/ride/rider.js';
const clamp = (x,a,b) => Math.max(a,Math.min(b,x)), norm = (x,y,z) => { const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]; };
export const skateItem = w => w.life?.daily?.goods?.in('bag').find(i=>i.def==='board');
// Street trick response depends on actual energy and control at takeoff, not
// nondeterministic pose noise. The full named flip rotation and score remain
// owned by the existing fixed-step Room simulation.
export function streetTrickStyle(P){
  const speed=clamp(Math.hypot(P.v[0],P.v[2])/12,0,1),charge=clamp(P.charge||0,0,1),lean=clamp(P.lean||0,-1,1),load=clamp(P.crouch||0,0,1);
  return {speed,charge,lean,load,popScale:clamp(1+.045*(charge-.5)+.025*speed-.035*Math.abs(lean),.94,1.06),
    pitch:.53+.14*charge+.045*speed,peak:.115+.025*charge-.012*speed,release:.29+.045*charge,
    slide:.075+.038*charge+.015*speed,tuck:.16+.055*charge+.02*speed,
    flipScale:clamp(1.04-.085*charge-.075*speed+.055*Math.abs(lean),.88,1.10),curve:clamp(.20*(charge-.5)+.13*lean+.08*speed,-.20,.20)};
}
export const skateRails = rails => rails.map(r=>({...r,pts:r.pts.filter(p=>p.every(Number.isFinite)).map(([x,z,y])=>({x,y,z}))})).map(r=>({...r,pts:r.pts.filter((p,i,a)=>!i||Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y,p.z-a[i-1].z)>.002)})).filter(r=>r.pts.length>1);

// Height-field contacts use the actual pedestrian floor, incl. mapped shallow
// pavement, not guessed curb height. Unsupported/retiring ground is never a ray hit.
// A separate swept capsule check before accepting a board position guards walls,
// parked vehicles, deck barriers and stream boundaries even during an ollie.
export function createStreetHull(w, reference) {
  const cache=new Map();
  const support=(x,z,y=reference())=>{
    const key=[Math.round(x*100),Math.round(z*100),Math.round(y*4)].join(',');
    if(cache.has(key))return cache.get(key);
    let h=null;
    if(!w.tilePending(x,z)){
      const a=w.wheelGroundAt?.(x,z,y)??w.walkGroundAt(x,z,y),fresh=w.freshAt?.(x,z),water=fresh??(a<0?w.ocean?.heightAt?.(x,z):null);
      if(Number.isFinite(a)&&!(water!=null&&a<water-.2))h=a;
    }
    cache.set(key,h);return h;
  };
  const surfaceNormal=(x,z,y,h)=>{
    const authored=w.skateParkNormal?.(x,z);if(authored)return authored;
    const s=.24,l=support(x-s,z,y),r=support(x+s,z,y),b=support(x,z-s,y),f=support(x,z+s,y);
    // A shallow step is not a sloped rock face; do not pitch the board 40° when
    // its wheels straddle the actual vertical kerb edge.
    const gradient=(lo,hi)=>lo!=null&&hi!=null&&Math.abs(hi-lo)<.14?(hi-lo)/(2*s):0;
    return norm(-gradient(l,r),1,-gradient(b,f));
  };
  function cast(x,y,z,dx,dy,dz,d) {
    if(!(d>0)||dy>=-1e-6)return null; // street skating: no loop/wall/vert surfaces
    const ref=reference(),hit=(t,h)=>{ const X=x+dx*t,Z=z+dz*t,[nx,ny,nz]=surfaceNormal(X,Z,ref,h);return {t,x:X,y:h,z:Z,nx,ny,nz}; };
    if(Math.hypot(dx,dz)<1e-6){const h=support(x,z,ref);if(h==null)return null;const t=(h-y)/dy;return t>=0&&t<=d?hit(t,h):t<0&&h-y<.18?hit(0,h):null;}
    // The shared sim also uses short diagonal cast(s) for landing prediction.
    // Bound samples by horizontal distance, not frame rate or world size.
    const initial=support(x,z,ref);if(initial!=null&&initial>y&&initial-y<.18)return hit(0,initial);const n=Math.max(1,Math.ceil(d*Math.hypot(dx,dz)/.18));let last=0;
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
  // Four real wheel positions determine the street support plane. A sharp
  // curb is a step, not a smooth ramp; keep the axle above its highest wheel.
  function boardSupport(p,up,f,d){
    const h=support(p[0],p[2],reference());if(h==null||p[1]-h>d+.04||h-p[1]>.45)return null;
    const L=Math.hypot(f[0],f[2])||1,fx=f[0]/L,fz=f[2]/L,rx=-fz,rz=fx;
    const q=[];for(const a of [-DECK.truck,DECK.truck])for(const b of [-.112,.112]){const x=p[0]+fx*a+rx*b,z=p[2]+fz*a+rz*b,y=support(x,z,reference());q.push({a,b,y});}
    const yes=q.filter(q=>q.y!=null&&Math.abs(q.y-h)<.30);if(!yes.length)return null;
    const slope=(a,b,c)=>a!=null&&b!=null&&Math.abs(a-b)<.14?(b-a)/c:0,
      along=(slope(q[0].y,q[2].y,2*DECK.truck)+slope(q[1].y,q[3].y,2*DECK.truck))*.5,
      side=(slope(q[0].y,q[1].y,.224)+slope(q[2].y,q[3].y,.224))*.5;
    const n=norm(-fx*along-rx*side,1,-fz*along-rz*side),y=Math.max(h,...yes.map(q=>q.y-q.a*along-q.b*side));
    return {p:[p[0],y,p[2]],n,edge:yes.length<4};
  }
  // A push only imparts momentum while the free foot is pinned to actual
  // ground. Cadence adapts to speed; planted distance is limited by leg reach.
  function pushForce(P,dt,f,dir,speed,enabled){
    if(!enabled){P.kick=Math.max(0,(P.kick||0)-dt*10);P.push=0;P.pushFoot=null;P.streetStroke=null;return 0;}
    const cycle=P.streetStroke??(P.streetStroke={t:0,n:0}),L=Math.hypot(f[0],f[2])||1,fx=f[0]/L*dir,fz=f[2]/L*dir,rx=-f[2]/L,rz=f[0]/L;
    const reach=.44+.025*Math.sin(cycle.n*2.4),plant=clamp(.70/(speed+1),.085,.24),reachTime=.10,recover=.19+.03*Math.sin(cycle.n*1.8);
    cycle.t+=dt;const end=reachTime+plant;
    if(cycle.t>=end+recover){cycle.t=0;cycle.n++;P.pushFoot=null;}
    const t=cycle.t;
    if(t<reachTime){const x=P.p[0]+fx*reach+rx*.30,z=P.p[2]+fz*reach+rz*.30,y=support(x,z,reference());P.pushFoot=y==null?null:{x,y:y+.11*(1-t/reachTime),z,contact:false,reach:true};}
    if(t>=reachTime&&t<end&&(!P.pushFoot||P.pushFoot.reach)){const x=P.p[0]+fx*reach+rx*.30,z=P.p[2]+fz*reach+rz*.30,y=support(x,z,reference());if(y!=null&&Math.abs(y-P.p[1])<.22&&!w.resolve?.(x,z,.07,null,y)?.moved)P.pushFoot={x,y,z,contact:true};}
    if(P.pushFoot&&!P.pushFoot.reach){const dx=P.pushFoot.x-P.p[0],dz=P.pushFoot.z-P.p[2];if(t>=end||Math.hypot(dx,dz)>.78||Math.abs((support(P.pushFoot.x,P.pushFoot.z,reference())??Infinity)-P.pushFoot.y)>.025)P.pushFoot.contact=false;}
    P.push=t/(end+recover);P.kick=t<reachTime?clamp(t/reachTime,0,1):t<end?1:clamp(1-(t-end)/recover,0,1);
    return P.pushFoot?.contact?Math.sin(Math.PI*clamp((t-reachTime)/plant,0,1))*(18-.9*speed):0;
  }
  return {cast,support,boardSupport,pushForce,trickStyle:streetTrickStyle,clear:()=>cache.clear()};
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
    this.pitch=0;this.id=it.id;this.region=w.regionKey;this.stick.reset();this.keys={};this.buttons={};this.requireNeutral=true;this.active=true;this.last=[s.x,y,s.z];this.safe=[s.x,y,s.z];this.msg='Street skate';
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
    for(let i=1;i<=n;i++){const k=i/n,x=old[0]+dx*k,z=old[2]+dz*k,y=old[1]+(next[1]-old[1])*k,h=this.hull.support(x,z,old[1]);if(h==null||h>next[1]+.44||w.resolve(x,z,.34,null,y+.02).moved){blocked=true;break;}}
    if(blocked){P.p=old;P.v=[0,0,0];P.pushFoot=P.streetStroke=null;P.kick=P.push=0;this.msg='Wall, water or unready ground';if(P.air||P.grind){this.stop(true);w.say?.('Stepped off at an obstruction',2000);return false;}this.mirror();return true;}
    if(!P.air&&!P.grind&&!P.bail){const h=this.hull.support(next[0],next[2],next[1]);if(h!=null&&Math.abs(h-next[1])<.4)this.safe=[next[0],h,next[2]];}
    this.mirror();return true;
  }
  mirror(){const s=this.w.walker,P=this.sim.P;Object.assign(s,{x:P.p[0],y:P.p[1],z:P.p[2],yaw:Math.atan2(this.sim.heading()[0],this.sim.heading()[2]),vx:P.v[0],vy:P.v[1],vz:P.v[2],speed:Math.hypot(P.v[0],P.v[2]),onGround:!P.air&&!P.bail,face:null});this.last=[...P.p];}
  stop(force=false){if(!this.active)return {ok:false,msg:'Already on foot'};const P=this.sim.P,s=this.w.walker;if(!force&&(P.air||P.grind||P.bail))return {ok:false,msg:'Land before stepping off'};this.active=false;if(this.rider){this.rider.skateContact=null;this.rider.gait?.reset();this.rider=null;}if(this.board)this.board.g.visible=false;this.stick.reset();this.buttons={};this.keys={};
    const external=force&&(this.w.knocked||this.w.a?.player?.fall||Math.hypot(s.x-this.last[0],s.z-this.last[2])>.25||this.w.regionKey!==this.region);if(external)return {ok:true,msg:'Skateboard in your bag · on foot'};
    const h=this.hull.support(s.x,s.z,s.y);if(h!=null&&Math.abs(h-s.y)<1.5){s.y=h;s.onGround=true;}
    Object.assign(s,{vx:0,vy:0,vz:0,speed:0,face:null});return {ok:true,msg:'Skateboard in your bag · on foot'};
  }
  leave(){this.stop(true);if(this.board){const g=this.board.g,geo=new Set(),mat=new Set(),tex=new Set();g.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mat.add(m);});for(const m of mat){for(const v of Object.values(m))if(v?.isTexture)tex.add(v);m.dispose();}for(const q of geo)q.dispose();for(const q of tex)q.dispose();g.removeFromParent();this.board=null;}}
  draw(ch,dt){
    if(!this.active)return;const w=this.w,P=this.sim.P;if(!this.board){this.board=makeBoard();w.a.scene.add(this.board.g);}const g=this.board.g,F=new THREE.Vector3(...P.f),U=new THREE.Vector3(...P.up),R=new THREE.Vector3().crossVectors(F,U).normalize(),base=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F,U,R)),dir=P.fakie?-1:1;
    const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},pt=P.popT,f=P.flip&&!P.flip.done?P.flip:null,sp=this.sim.speed,style=P.takeoff?.style;
    // Same board pitch, pivot lift and truck/flip geometry as Room's rider.
    let pitch=0,roll=0,yaw=0,lift=0;if(P.air&&pt<.42){pitch=(style?.pitch??.62)*Math.sin(clamp(pt/(style?.peak??.13),0,1)*Math.PI/2)*(1-sm(.1,style?.release??.3,pt))*dir;lift=(.045+.03*(style?.charge??.5))*Math.sin(Math.PI*clamp(pt/.42,0,1));}
    if(P.manual)pitch=(P.manual.nose?-1:1)*dir*(.3+P.bal*.13);
    if(P.grind){pitch=({'5-0':.3,tailslide:.24,nosegrind:-.28,noseslide:-.22,'crooked grind':-.2,overcrook:-.2,'smith grind':-.16,'feeble grind':.12}[P.grind.type]||0)*dir;roll=P.bal*.12+({'smith grind':.12,'feeble grind':-.12,'crooked grind':.1}[P.grind.type]||0);lift=-.045;}
    if(f){const q=sm(.04,.93,f.t),e=clamp(q+(style?.curve||0)*q*(1-q),0,1);roll=-f.roll*f.n*Math.PI*2*e;yaw=f.yaw*f.n*Math.PI*2*e;lift+=.05*Math.sin(Math.PI*f.t);}
    this.pitch=(this.pitch||0)+(pitch-(this.pitch||0))*(1-Math.exp(-(pt<.4?45:18)*dt));roll+=P.air?0:P.lean*.13*clamp(sp/5,.4,1);
    g.visible=true;g.position.set(P.p[0]-w.origin.x,P.p[1],P.p[2]-w.origin.z).addScaledVector(U,lift+(P.manual||P.air&&pt<.42?Math.abs(Math.sin(this.pitch))*DECK.truck:0));g.quaternion.copy(base).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(roll,yaw,this.pitch,'YZX')));
    if(f){const c=new THREE.Vector3(0,DECK.top*.7,0);g.position.add(c.clone().applyQuaternion(base)).sub(c.applyQuaternion(g.quaternion));}
    // Actual four wheel bottoms (plus the deck edges) cannot sink into the
    // mapped ground when a truck straddles a shallow curb or the board leans.
    // A grind deliberately seats its trucks on the rail, not on the road.
    const wheelGap=()=>{const gaps=[-Infinity,-Infinity],axle=new THREE.Vector3(0,0,1).applyQuaternion(g.quaternion),down=new THREE.Vector3(0,-1,0).addScaledVector(axle,axle.y).normalize();for(const x of [-DECK.truck,DECK.truck])for(const z of [-.112,.112]){const q=new THREE.Vector3(x,DECK.wheel,z).applyQuaternion(g.quaternion).add(g.position).addScaledVector(down,DECK.wheel).addScaledVector(axle,-Math.sign(axle.y)*.016);const h=this.hull.support(q.x+w.origin.x,q.z+w.origin.z,P.p[1]);if(h!=null)gaps[z<0?0:1]=Math.max(gaps[z<0?0:1],h-q.y);}return gaps;};
    let gaps=wheelGap();if(P.grind&&Math.max(...gaps)>.012&&gaps.every(Number.isFinite)){// Bank the wheels over the curb's high side before adding minimal clearance.
      const tilt=clamp((gaps[0]-gaps[1])/.224,-.38,.38);g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),tilt));gaps=wheelGap();}
    g.position.y+=Math.min(.35,Math.max(0,...gaps));
    for(const wheel of this.board.wheels)wheel.rotation.z-=sp*dt/DECK.wheel*dir;
    // The SAME SOMA rig and fitted Human stay attached. Feet are constrained to
    // board-local bolts; a push foot actually leaves the deck, not a ski stride.
    if(this.rider&&this.rider!==ch)this.rider.skateContact=null;this.rider=ch;if(ch.poser&&ch.poser===w.wallPose)ch.poser=null;
    const push=P.air?0:clamp(P.kick||0,0,1),cr=clamp(P.crouch+(P.landT<.5?clamp(P.landF/25,0,.4)*(1-P.landT/.5):0),0,1),open=.32+push*.64;
    const face=R.clone().multiplyScalar(Math.cos(open)).addScaledVector(F,Math.sin(open)*dir);
    ch.root.position.copy(g.position);ch.root.rotation.set(0,Math.atan2(face.x,face.z),0);
    ch.skateContact=null;ch.update(dt,{riding:true,deferModelSync:true,speed:0,vf:0,vs:0,onGround:!P.air,vy:P.v[1],leanF:0,leanR:P.lean,crouch:cr>.52,landT:0});
    const mark=(x,z,h=0,q=g.quaternion)=>new THREE.Vector3(x,DECK.top+.004+h,z).applyQuaternion(q).add(g.position),footQ=(angle,q=g.quaternion)=>q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle));
    const slide=P.air&&pt<.3?(style?.slide??.10)*Math.sin(clamp(pt/.3,0,1)*Math.PI):0,fx=.27+slide*(dir>0?1:0),bx=-.31-(P.hold||P.air&&pt<.3?.05:0);
    const L={p:mark(fx,0),q:footQ(.32)},B={p:mark(bx,0),q:footQ(.05)};
    if(f){const t=f.t,o=sm(0,.18,t)*(1-sm(.78,.97,t));L.p.copy(mark(fx+.05*o,0,(style?.tuck??.20)*o,base));B.p.copy(mark(bx,0,((style?.tuck??.20)-.03)*o,base));L.q=footQ(.32,base);B.q=footQ(.05,base);}
    if(push>.02){const back=dir>0?B:L,u=clamp((P.push-.1)/.52,0,1),to=new THREE.Vector3(P.p[0]-w.origin.x,P.p[1],P.p[2]-w.origin.z).addScaledVector(R,.30).addScaledVector(F,dir*(.34-.94*u)),h=this.hull.support(to.x+w.origin.x,to.z+w.origin.z,P.p[1]);if(h!=null)to.y=h+.10*(1-sm(0,.15,u))+.12*sm(.78,1,u);if(P.pushFoot?.contact){to.set(P.pushFoot.x-w.origin.x,P.pushFoot.y,P.pushFoot.z-w.origin.z);back.p.copy(to);}else if(P.pushFoot){to.set(P.pushFoot.x-w.origin.x,P.pushFoot.y+.14*(1-push),P.pushFoot.z-w.origin.z);back.p.lerp(to,push);}else back.p.lerp(to,push);const forward=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(F.x*dir,F.z*dir));back.q.slerp(forward,push);}
    const G=ch.legGeom,rs=ch.root.scale.x,mid=L.p.clone().add(B.p).multiplyScalar(.5);if(push)mid.lerp(dir>0?L.p:B.p,push*.30);
    let hipY=mid.y+G.ankle*rs+(G.L1+G.L2)*rs*(.84-.29*cr);
    // A fitted short leg must still reach the actual planted sole. Sink the
    // pelvis/stance knee just enough during a push, without moving the target
    // or altering the praised two-foot stance and airborne poses.
    if(push>.02){const yaw=ch.root.rotation.y,reach=(G.L1+G.L2)*rs*.975;for(const [i,f] of [B,L].entries()){const a=footAnkle(f,G.ankle*rs,new THREE.Vector3()),off=(i?1:-1)*G.hipX*rs,dx=a.x-mid.x-off*Math.cos(yaw),dz=a.z-mid.z+off*Math.sin(yaw),cap=a.y+Math.sqrt(Math.max(.10,reach*reach-dx*dx-dz*dz))-.014;hipY=Math.min(hipY,cap);}}
    const pose={f:[B,L],hipY};
    // Do not retain the ski-like stock hips/chest rotation. The deck heading
    // and sideways body frame above determine the stance; arms retain balance.
    ch.hips.rotation.set(0,0,0);ch.chest.rotation.set(.12+cr*.24,0,P.lean*.18);ch.spine.rotation.set(.06+cr*.16,0,0);ch.headG.rotation.y=dir*.42;
    ch.root.updateMatrixWorld(true);const midLocal=ch.root.worldToLocal(mid.clone());ch.body.position.x=midLocal.x;ch.body.position.z=midLocal.z;
    setBlockPelvis(ch,hipY);solveBlock(ch,pose,G,1);ch.skateContact=pose;ch.root.updateMatrixWorld(true);ch.model?.sync();
  }
}
