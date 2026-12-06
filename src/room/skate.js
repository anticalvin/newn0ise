// Miniature skate park: a kinematic skater with ollie, kickflip, shove-it, manuals, grinds on rails and ledges.
// Units are park units (skater ~1.8 tall); the group is scaled to a tabletop diorama.
import * as THREE from 'three';
const S=.045,G=26,MAXV=11,PI=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
// park features. boxes are solid (x0,z0,x1,z1,top). ramps rise along +x or -x (dir). rails are segments (x0,z0,x1,z1,h)
const BOXES=[{x0:-10,z0:-6.2,x1:-3,z1:-5,h:.7,grind:1},{x0:5,z0:3.8,x1:9.5,z1:6,h:.35,grind:0},{x0:-1.5,z0:-1,x1:1.5,z1:1,h:1.1,grind:1}];
const RAMPS=[{x0:-10.5,x1:-6,z0:2.5,z1:6.5,h:1,dir:1},{x0:9.5,x1:14,z0:-9,z1:-1,h:2.6,dir:-1,bank:1},{x0:-3,x1:1.5,z0:7,z1:9.5,h:.6,dir:1}];
const RAILS=[{x0:2.5,z0:-7,x1:9.5,z1:-7,h:1.05},{x0:-9,z0:-1.2,x1:-4.5,z1:-1.2,h:.75}];
export const PARK={w:28,d:20};
function rampH(r,x,z){if(x<r.x0||x>r.x1||z<r.z0||z>r.z1)return 0;const t=r.dir>0?(x-r.x0)/(r.x1-r.x0):(r.x1-x)/(r.x1-r.x0);return r.h*(r.bank?Math.pow(t,1.6):t)}
export function heightAt(x,z){let h=0;for(const b of BOXES)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)h=Math.max(h,b.h);for(const r of RAMPS)h=Math.max(h,rampH(r,x,z));return h}
function segDist(px,pz,r){const dx=r.x1-r.x0,dz=r.z1-r.z0,l2=dx*dx+dz*dz,t=clamp(((px-r.x0)*dx+(pz-r.z0)*dz)/l2,0,1);const cx=r.x0+dx*t,cz=r.z0+dz*t;return {d:Math.hypot(px-cx,pz-cz),t,len:Math.sqrt(l2)}}
export function createSkate(scene,{table,mobile,sfx,onTrick}){
  const root=new THREE.Group();root.scale.setScalar(S);root.position.set(0,.652,0);table.add(root);
  const M=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const conc=M(0x8d8a84,.95),conc2=M(0x6f6d68,.95),paint=M(0xc6ff00,.7),steel=M(0xb0b4ba,.35,.9),dark=M(0x202228,.9);
  const bx=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o};
  // ground with painted lines
  const gc=document.createElement('canvas');gc.width=gc.height=512;{const g=gc.getContext('2d');g.fillStyle='#5f5c57';g.fillRect(0,0,512,512);for(let i=0;i<6000;i++){g.fillStyle=`rgba(${60+Math.random()*80|0},${60+Math.random()*80|0},${60+Math.random()*80|0},.12)`;g.fillRect(Math.random()*512,Math.random()*512,2,2)}
   g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.setLineDash([16,12]);g.strokeRect(14,14,484,484);g.beginPath();g.moveTo(256,14);g.lineTo(256,498);g.stroke();
   g.setLineDash([]);g.fillStyle='rgba(198,255,0,.7)';g.font='900 60px Arial Black,Arial';g.fillText('n0ise',150,270);g.strokeStyle='rgba(0,0,0,.35)';for(let x=0;x<512;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,512);g.stroke();g.beginPath();g.moveTo(0,x);g.lineTo(512,x);g.stroke()}}
  const gt=new THREE.CanvasTexture(gc);gt.colorSpace=THREE.SRGBColorSpace;gt.anisotropy=8;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(PARK.w,PARK.d),new THREE.MeshStandardMaterial({map:gt,roughness:.95}));ground.rotation.x=-PI/2;ground.receiveShadow=true;root.add(ground);
  const base=bx(PARK.w+.8,.9,PARK.d+.8,dark,0,-.46,0);base.castShadow=false;
  for(const b of BOXES){const m=bx(b.x1-b.x0,b.h,b.z1-b.z0,conc,(b.x0+b.x1)/2,b.h/2,(b.z0+b.z1)/2);if(b.grind){bx(b.x1-b.x0+.04,.07,.1,steel,(b.x0+b.x1)/2,b.h,b.z0+.05);bx(b.x1-b.x0+.04,.07,.1,steel,(b.x0+b.x1)/2,b.h,b.z1-.05);m.material=conc2}}
  for(const r of RAMPS){const w=r.x1-r.x0,l=r.z1-r.z0,N=16,sh=new THREE.Shape();sh.moveTo(r.x0,0);
   for(let i=0;i<=N;i++){const x=r.x0+w*i/N;sh.lineTo(x,rampH(r,Math.min(r.x1-1e-4,Math.max(r.x0+1e-4,x)),r.z0+.1))}
   sh.lineTo(r.x1,0);sh.lineTo(r.x0,0);
   const g=new THREE.ExtrudeGeometry(sh,{depth:l,bevelEnabled:false,steps:1});g.translate(0,0,r.z0);
   const m=new THREE.Mesh(g,r.bank?conc2:paint);m.castShadow=m.receiveShadow=true;root.add(m)}
  for(const r of RAILS){const l=Math.hypot(r.x1-r.x0,r.z1-r.z0),a=Math.atan2(r.z1-r.z0,r.x1-r.x0);const t=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,l,10),steel);t.rotation.z=PI/2;t.rotation.y=-a;t.position.set((r.x0+r.x1)/2,r.h,(r.z0+r.z1)/2);t.castShadow=true;root.add(t);
   for(const k of [0,1]){const px=r.x0+(r.x1-r.x0)*(k?.96:.04),pz=r.z0+(r.z1-r.z0)*(k?.96:.04);bx(.14,r.h,.14,steel,px,r.h/2,pz)}}
  // low walls round the edge, a lamp post and a tree
  [[0,-PARK.d/2-.15,PARK.w,.3],[0,PARK.d/2+.15,PARK.w,.3],[-PARK.w/2-.15,0,.3,PARK.d],[PARK.w/2+.15,0,.3,PARK.d]].forEach(([x,z,w,d])=>bx(w,.5,d,conc2,x,.25,z));
  bx(.12,3.4,.12,steel,-12.5,1.7,8.5);const lampM=new THREE.Mesh(new THREE.SphereGeometry(.25,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd9a0).multiplyScalar(2.5)}));lampM.position.set(-12.5,3.5,8.5);root.add(lampM);
  const pl=new THREE.PointLight(0xffd9a0,.02,.8,2);pl.position.copy(lampM.position).multiplyScalar(S).add(new THREE.Vector3(0,0,0));
  bx(.3,1.6,.3,M(0x5a3a22),12.5,.8,8);const foli=new THREE.Mesh(new THREE.IcosahedronGeometry(1.6,1),M(0x2f6a3a,.9));foli.position.set(12.5,2.6,8);foli.castShadow=true;root.add(foli);
  // skater
  const sk=new THREE.Group();root.add(sk);const deck=new THREE.Group();sk.add(deck);
  const dk=bx(2.1,.12,.58,M(0xe8e0d0,.5),0,.38,0);root.remove(dk);deck.add(dk);
  const gripd=new THREE.Mesh(new THREE.BoxGeometry(2.1,.03,.58),M(0x111111,.9));gripd.position.set(0,.45,0);deck.add(gripd);
  for(const sx of[-.7,.7])for(const sz of[-.25,.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.12,10),M(0xff1f4b,.5));w.rotation.x=PI/2;w.position.set(sx,.2,sz);deck.add(w)}
  const body=new THREE.Group();sk.add(body);body.position.y=.5;const sk1=M(0xffcba4,.7);
  const part=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;return o};
  const legL=new THREE.Group(),legR=new THREE.Group();[legL,legR].forEach((l,i)=>{l.position.set(i?.35:-.45,.78,i?.1:-.1);l.add(part(new THREE.BoxGeometry(.24,.8,.26),M(0x2a3a6a,.8),0,-.4,0));l.add(part(new THREE.BoxGeometry(.5,.18,.28),M(0xf4f1ea,.6),.08,-.86,0));body.add(l)});
  const torso=new THREE.Group();torso.position.y=.78;body.add(torso);torso.add(part(new THREE.BoxGeometry(.55,.8,.34),M(0xc6ff00,.7),0,.4,0));
  torso.add(part(new THREE.SphereGeometry(.22,12,10),sk1,0,1.08,0));torso.add(part(new THREE.CylinderGeometry(.24,.25,.1,10),M(0x111111),0,1.22,0));
  const armL=new THREE.Group(),armR=new THREE.Group();[armL,armR].forEach((a,i)=>{a.position.set(0,.75,i?.3:-.3);a.add(part(new THREE.BoxGeometry(.14,.6,.14),sk1,0,-.3,0));torso.add(a)});
  body.rotation.y=PI/2*0; // stance: front foot toward +x
  // sparks
  const SP=40,spPos=new Float32Array(SP*3),spV=new Float32Array(SP*3),spL=new Float32Array(SP);
  const spG=new THREE.BufferGeometry();spG.setAttribute('position',new THREE.BufferAttribute(spPos,3));const sparks=new THREE.Points(spG,new THREE.PointsMaterial({color:0xffc060,size:.12,sizeAttenuation:true,transparent:true,depthWrite:false}));sparks.frustumCulled=false;root.add(sparks);let spN=0;
  const emit=(x,y,z)=>{const i=spN++%SP;spPos.set([x,y,z],i*3);spV.set([(Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3],i*3);spL[i]=.35};
  // state
  const P={x:-4,z:3,y:0,h:0,sp:0,vy:0,air:false,flip:0,flipT:0,shove:0,crouch:0,man:0,manOn:false,grind:null,gT:0,lean:0,push:0,combo:0,score:0,airT:0,pend:0,jumpBuf:0};
  P.h=0;const world=new THREE.Vector3(),fwd=new THREE.Vector3();
  const place=()=>{sk.position.set(P.x,P.y,P.z);sk.rotation.y=-P.h;deck.rotation.set(P.flip*2*PI*0+P.shove*2*PI*0,0,0);}
  const inBox=(x,z,m=0)=>BOXES.find(b=>x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m);
  const api={root,sk,P,active:false,input:{steer:0,push:0,ollie:false,flip:false,shove:false,manual:false},reset(){Object.assign(P,{x:-4,z:3,y:0,h:0,sp:0,vy:0,air:false,grind:null,combo:0});}};
  const say=(t,pts)=>{P.score+=pts||0;onTrick&&onTrick(t,pts||0,P.score)};
  function update(dt,inp){
    dt=Math.min(dt,.033);const i=inp;
    // steer / speed
    const steer=clamp(i.steer,-1,1);
    if(P.grind){grindStep(dt,i);}
    else{
      const turn=(P.air?1.5:2.4)*steer*clamp(.35+Math.abs(P.sp)/5,.35,1.1);
      P.h+=turn*dt*(P.manOn?.55:1);
      if(!P.air){
        if(i.push>0){P.sp+=(MAXV-P.sp)*Math.min(1,2.2*dt)*i.push;P.push+=dt*4}
        else if(i.push<0)P.sp=Math.max(0,P.sp-14*dt*-i.push);
        else P.sp-=P.sp*(.18*dt)+Math.sign(P.sp)*.5*dt;
        // gravity along the slope
        const e=.15,gx=(heightAt(P.x+e,P.z)-heightAt(P.x-e,P.z))/(2*e),gz=(heightAt(P.x,P.z+e)-heightAt(P.x,P.z-e))/(2*e);
        P.sp+=-G*.42*(gx*Math.cos(P.h)+gz*Math.sin(P.h))*dt;P.sp=clamp(P.sp,-2,MAXV*1.5);
      }
      // ollie: crouch then pop; buffered so a tap right before landing still counts
      P.jumpBuf=i.ollie?.12:Math.max(0,P.jumpBuf-dt);
      if(!P.air&&P.jumpBuf>0){P.pend=.07;P.jumpBuf=0;P.manOn=false}
      if(P.pend>0){P.pend-=dt;P.crouch=1;if(P.pend<=0){P.vy=8.4+Math.abs(P.sp)*.06+Math.max(0,P.vy);P.air=true;P.airT=0;P.flip=0;P.shove=0;sfx&&sfx.pop();
        if(i.flip){P.flipT=1;P.flip=.001;P.kind='kickflip'}else if(i.shove){P.flipT=1;P.shove=.001;P.kind='shove-it'}else P.kind='ollie'}}
      else P.crouch*=Math.pow(.0005,dt);
      if(P.air&&!P.flip&&!P.shove){if(i.flip){P.flip=.001;P.kind='kickflip'}else if(i.shove){P.shove=.001;P.kind='shove-it'}}
      // manual
      const wantMan=i.manual&&!P.air&&P.sp>2.2&&P.pend<=0;
      if(wantMan&&!P.manOn){P.manOn=true;P.man=0}
      if(P.manOn){P.man+=dt;if(!wantMan){P.manOn=false;if(P.man>.6)say('manual '+P.man.toFixed(1)+'s',Math.round(P.man*60))}else if(P.man>4.5){P.manOn=false;say('manual slip',0);P.sp*=.6}}
      // move
      const nx=P.x+Math.cos(P.h)*P.sp*dt,nz=P.z+Math.sin(P.h)*P.sp*dt;
      let mx=nx,mz=nz;
      // solid boxes: block from the side unless we are above them
      for(const b of BOXES){if(mx>b.x0-.35&&mx<b.x1+.35&&mz>b.z0-.35&&mz<b.z1+.35&&P.y<b.h-.2){const inX=P.x>b.x0-.35&&P.x<b.x1+.35,inZ=P.z>b.z0-.35&&P.z<b.z1+.35;if(!inX)mx=P.x;else if(!inZ)mz=P.z;else{mx=P.x;mz=P.z}P.sp*=.4;sfx&&sfx.bump&&sfx.bump()}}
      mx=clamp(mx,-PARK.w/2+.5,PARK.w/2-.5);mz=clamp(mz,-PARK.d/2+.5,PARK.d/2-.5);
      if(mx!==nx||mz!==nz)P.sp*=.97;
      const oy=P.y;P.x=mx;P.z=mz;const gh=heightAt(P.x,P.z);
      if(P.air){P.airT+=dt;P.vy-=G*dt;P.y+=P.vy*dt;
        if(P.flip>0){P.flip+=dt/.55*P.flipT;if(P.flip>=1){P.flip=1}}if(P.shove>0){P.shove+=dt/.5;if(P.shove>=1)P.shove=1}
        // rail / ledge grind catch
        if(P.vy<3.5&&P.airT>.08)tryGrind();
        if(!P.grind&&P.y<=gh&&P.vy<=0){land(gh)}
      }else{
        P.vy=(gh-oy)/Math.max(dt,1e-4);
        if(oy-gh>.16+Math.abs(P.sp)*dt*.6){P.air=true;P.airT=0;P.vy=clamp(P.vy,-4,Math.max(0,P.vy));if(P.vy>0)P.vy*=1;P.flip=0;P.shove=0;P.kind=P.kind||''}
        else{P.y=gh;if(P.vy<0)P.vy=0;}
        if(P.air&&!i.ollie){}
      }
    }
    // spark/fx decay
    for(let k=0;k<SP;k++){if(spL[k]>0){spL[k]-=dt;spV[k*3+1]-=9*dt;spPos[k*3]+=spV[k*3]*dt;spPos[k*3+1]+=spV[k*3+1]*dt;spPos[k*3+2]+=spV[k*3+2]*dt;if(spL[k]<=0)spPos[k*3+1]=-50}else spPos[k*3+1]=-50}
    spG.attributes.position.needsUpdate=true;
    pose(dt);sfx&&sfx.roll&&sfx.roll(P.air?0:Math.abs(P.sp)/MAXV,!!P.grind);
  }
  function land(gh){
    const bad=(P.flip>0&&P.flip<.85)||(P.shove>0&&P.shove<.85);
    const trick=P.kind||'ollie';
    P.y=gh;P.vy=0;P.air=false;
    if(bad){P.sp*=.35;say('bailed '+trick,0);sfx&&sfx.bail&&sfx.bail()}
    else{const pts=trick==='ollie'?(P.airT>.5?50:20):trick==='kickflip'?150:120;if(P.airT>.25||trick!=='ollie')say(trick+(P.airT>.9?' (big)':''),Math.round(pts*(1+P.airT)));sfx&&sfx.land&&sfx.land()}
    P.flip=0;P.shove=0;P.kind='';P.crouch=1;
  }
  function tryGrind(){
    const dx=Math.cos(P.h),dz=Math.sin(P.h);
    for(const r of RAILS){const s=segDist(P.x,P.z,r);const ang=Math.abs(wrap(Math.atan2(r.z1-r.z0,r.x1-r.x0)-P.h)),al=Math.min(ang,PI-ang);
      if(s.d<.55&&Math.abs(P.y-r.h)<.45&&al<.8&&s.t>.02&&s.t<.98){startGrind({x0:r.x0,z0:r.z0,x1:r.x1,z1:r.z1,h:r.h,name:'50-50 rail'},Math.cos(P.h)*(r.x1-r.x0)+Math.sin(P.h)*(r.z1-r.z0)>=0?1:-1);return}}
    for(const b of BOXES){if(!b.grind)continue;
      for(const e of [{x0:b.x0,z0:b.z0,x1:b.x1,z1:b.z0},{x0:b.x0,z0:b.z1,x1:b.x1,z1:b.z1}]){const s=segDist(P.x,P.z,e),ang=Math.abs(wrap(Math.atan2(0,1)-P.h)),al=Math.min(ang,PI-ang);
        if(s.d<.5&&Math.abs(P.y-b.h)<.5&&al<.8&&s.t>.02&&s.t<.98){startGrind({...e,h:b.h,name:'ledge grind'},Math.cos(P.h)>=0?1:-1);return}}}
  }
  function startGrind(seg,dir){const l=Math.hypot(seg.x1-seg.x0,seg.z1-seg.z0),ux=(seg.x1-seg.x0)/l,uz=(seg.z1-seg.z0)/l;const s=segDist(P.x,P.z,seg);
    P.grind={seg,dir,t:s.t,ux,uz,l,name:seg.name};P.gT=0;P.air=false;P.vy=0;P.sp=Math.max(P.sp,5);P.flip=0;P.shove=0;P.h=Math.atan2(uz*dir,ux*dir);sfx&&sfx.grind&&sfx.grind(true)}
  function grindStep(dt,i){const g=P.grind;g.t+=g.dir*Math.max(4,P.sp)/g.l*dt;P.gT+=dt;P.sp=Math.max(4,P.sp-1.2*dt);
    P.x=g.seg.x0+(g.seg.x1-g.seg.x0)*g.t;P.z=g.seg.z0+(g.seg.z1-g.seg.z0)*g.t;P.y=g.seg.h;
    for(let k=0;k<2;k++)emit(P.x,P.y+.1,P.z);
    const out=g.t<=0||g.t>=1,jump=i.ollie;
    if(out||jump){const t=P.gT;P.grind=null;P.air=true;P.airT=.1;P.vy=jump?7:1.5;P.kind='ollie';sfx&&sfx.grind&&sfx.grind(false);say(g.name+' '+t.toFixed(1)+'s',Math.round(60+t*140));P.jumpBuf=0}}
  function pose(dt){
    place();const c=P.crouch,air=P.air?1:0;
    body.position.y=.5-c*.12+(P.manOn?.05:0);
    legL.rotation.z=c*.5;legR.rotation.z=c*.5;torso.rotation.z=-c*.15+(P.manOn?-.1:0)+(P.grind?.1:0);
    const sw=Math.sin(P.push)*(P.sp<MAXV*.9?1:0)*(1-air)*(P.push>0?1:0);
    armL.rotation.x=.35+air*.5;armR.rotation.x=-.35-air*.5;armL.rotation.z=.15;armR.rotation.z=.15;
    legR.rotation.x=0;sw&&(legR.rotation.z=.4+Math.max(0,sw)*.6);
    P.lean+=((-clamp(P.sp*.04,0,.35)*Math.sign(0))-P.lean)*.1;
    sk.rotation.z=P.manOn?clamp(P.man*.12+.25,.25,.7):(P.air?clamp(P.vy*.015,-.2,.2):0);
    deck.rotation.set(0,0,0);
    if(P.flip>0)deck.rotation.x=P.flip*2*PI;if(P.shove>0)deck.rotation.y=P.shove*PI;
    deck.position.y=P.flip>0||P.shove>0?.1*Math.sin((P.flip||P.shove)*PI):0;
  }
  function tryGrindNow(){}
  api.update=update;api.heightAt=heightAt;
  api.cameraTarget=(out)=>{root.updateMatrixWorld(true);return sk.getWorldPosition(out)};
  api.worldHeading=()=>{fwd.set(Math.cos(P.h),0,Math.sin(P.h));return fwd};
  api.light=pl;scene.add(pl);
  place();
  return api;
}
export {S as DIORAMA_SCALE};
