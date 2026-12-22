// Skate: one toy-scale level that is the whole room. The floor, a plank up to the table, the table edge, and the park on
// the table (bowl with coping, quarter pipes, funbox, ledges, rails) are all one continuous world for one skater.
// Units are "park units" (skater ~1.8 tall); the level group is scaled by S so 1 unit = 4.5 cm.
// Real-feeling controls: hold to crouch, release to pop; flip and grab with a direction; spins; vert airs that bring you
// back down the ramp; grinds that snap and follow curves; manuals with balance; combos with a multiplier; bails.
import {skateFall} from './skate-fall.js';
import * as THREE from 'three';
const S=.045,G=30,MAXV=13,PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),U=m=>m/S;
const wrap=a=>{while(a>PI)a-=TAU;while(a<-PI)a+=TAU;return a};
const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
// the table park sits at the table top; everything in park-local units
export const PARK={w:28,d:20};
const T={x:U(2.15),y:U(.652),z:U(.1)};
const BOWL={x:7.4,z:2.6,R:4.2,F:1.4,H:2.7,half:5.4};
const QP=[{x0:8.6,x1:14,z0:8.02,z1:9.96,dir:-1,R:4.6,H:3.7},{x0:-14,x1:-9.8,z0:-9.6,z1:-.6,dir:1,R:3.6,H:3.2},{x0:10,x1:14,z0:-9.6,z1:-4,dir:-1,R:3.2,H:2.8}];
const BOXES=[{x0:-6,z0:5.7,x1:-2.4,z1:8.5,h:1.05,grind:1,name:'funbox'},{x0:-6.5,z0:-8.8,x1:1.5,z1:-7.9,h:.8,grind:1,name:'ledge'},{x0:2.2,z0:-6.8,x1:8,z1:-5,h:.35,grind:1,name:'manual pad'}];
const RAMPS=[{x0:-8.4,x1:-6,z0:5.7,z1:8.5,h:1.05,dir:1},{x0:-2.4,x1:0,z0:5.7,z1:8.5,h:1.05,dir:-1},{x0:BOWL.x-BOWL.half-3.2,x1:BOWL.x-BOWL.half,z0:BOWL.z-2.6,z1:BOWL.z+2.6,h:BOWL.H,dir:1},{x0:9.6,x1:12.6,z0:-3.2,z1:-.8,h:1.2,dir:-1,kick:1}];
const RAILS_P=[{pts:[[-8,-2.6,1],[-.5,-2.6,1]],name:'rail'},{pts:[[2.4,-9.2,.9],[8.4,-9.2,.9]],name:'rail'}];
const rampH=(r,x,z)=>{if(x<r.x0||x>r.x1||z<r.z0||z>r.z1)return null;const t=r.dir>0?(x-r.x0)/(r.x1-r.x0):(r.x1-x)/(r.x1-r.x0);return r.h*(r.kick?Math.pow(t,1.5):t)};
// quarter pipe profile: a quarter circle of radius R rising to the coping, then a flat deck behind it
const qpH=(q,x,z)=>{if(x<q.x0||x>q.x1||z<q.z0||z>q.z1)return null;const d=q.dir>0?x-q.x0:q.x1-x;const flat=(q.x1-q.x0)-q.R;if(d<=flat)return q.H;const v=1-Math.min(1,(d-flat)/q.R);return q.H*(1-Math.sqrt(Math.max(0,1-v*v)))};
function dishH(r){if(r<=BOWL.F)return .25;const u=Math.min(1,(r-BOWL.F)/(BOWL.R-BOWL.F));return .25+(BOWL.H-.25)*(1-Math.sqrt(Math.max(0,1-u*u)))}
function parkH(x,z){ // ground height inside the park (park-local), or 0
  let h=0;
  if(Math.abs(x-BOWL.x)<BOWL.half&&Math.abs(z-BOWL.z)<BOWL.half){const r=Math.hypot(x-BOWL.x,z-BOWL.z);h=r<BOWL.R?dishH(r):BOWL.H}
  for(const b of BOXES)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)h=Math.max(h,b.h);
  for(const r of RAMPS){const v=rampH(r,x,z);if(v!=null)h=Math.max(h,v)}
  for(const q of QP){const v=qpH(q,x,z);if(v!=null)h=Math.max(h,v)}
  return h}
// room floor features (room units, absolute)
const ROOM={x0:U(-2.96),x1:U(2.96),z0:U(-2.47),z1:U(1.96)};
// Contiguous transition strips sampled by both wheels and render meshes.
const MEGA=[
  [-1.87,-1.57,()=>11.8],
  [-1.57,-.36,t=>5.9*(1+Math.cos(t*PI))],
  [-.36,-.14,()=>0],
  [-.14,.27,t=>2.7*t*t],
  [.59,1.86,t=>2.35*(1-t)**2]
].map(([a,b,curve])=>({x0:U(a),x1:U(b),z0:U(1.17),z1:U(1.62),curve}));
const bankAt=(b,x)=>b.curve(clamp((x-b.x0)/(b.x1-b.x0),0,1));
const PLANK={x0:U(-.3),x1:U(1.43),z0:U(-.05),z1:U(.29)};
const FQP={x0:U(-.6),x1:U(.6),z0:U(1.7),z1:U(1.96),R:3.6,H:3.4};
const KICK={x0:U(.31),x1:U(.65),z0:U(-.98),z1:U(-.68),h:2.2};
const BOOKS={x0:U(-.25),x1:U(.2),z0:U(.95),z1:U(1.05),h:1.1};
const TABLE={x0:U(2.15-.725),x1:U(2.15+.725),z0:U(.1-.56),z1:U(.1+.56),h:T.y};
// solid obstacles in the room: [x0,z0,x1,z1,top] in metres
const SOLIDS=[[-2.92,-.115,-1.86,1.86,.56],[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],
  [.2,-1.25,.3,-1.15,.5],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.3,-2.4,.1,.45],[-2.85,-1.15,-2.5,-.75,.25],
  [1.4,.5,1.47,.57,.62],[2.83,.5,2.9,.57,.62],[1.4,-.4,1.47,-.33,.62],[2.83,-.4,2.9,-.33,.62],[1.66,-2.47,1.78,-2.33,.84]].map(([a,b,c,d,h])=>({x0:U(a),z0:U(b),x1:U(c),z1:U(d),h:U(h)}));
// surfaces: absolute height at (x,z) or null. over=true means you can roll underneath it
const SURF=[
  {f:(x,z)=>0},
  {over:1,f:(x,z)=>x>TABLE.x0&&x<TABLE.x1&&z>TABLE.z0&&z<TABLE.z1?T.y+(Math.abs(x-T.x)<PARK.w/2&&Math.abs(z-T.z)<PARK.d/2?parkH(x-T.x,z-T.z):0):null},
  {f:(x,z)=>x>PLANK.x0&&x<PLANK.x1&&z>PLANK.z0&&z<PLANK.z1?T.y*(x-PLANK.x0)/(PLANK.x1-PLANK.x0):null},
  {f:(x,z)=>{if(x<FQP.x0||x>FQP.x1||z<FQP.z0||z>FQP.z1)return null;const d=FQP.z1-z,flat=(FQP.z1-FQP.z0)-FQP.R;if(d<=flat)return FQP.H;const v=1-Math.min(1,(d-flat)/FQP.R);return FQP.H*(1-Math.sqrt(Math.max(0,1-v*v)))}},
  {f:(x,z)=>x>KICK.x0&&x<KICK.x1&&z>KICK.z0&&z<KICK.z1?KICK.h*Math.pow((x-KICK.x0)/(KICK.x1-KICK.x0),1.4):null},
  {f:(x,z)=>x>BOOKS.x0&&x<BOOKS.x1&&z>BOOKS.z0&&z<BOOKS.z1?BOOKS.h:null},
  ...MEGA.map(b=>({f:(x,z)=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1?bankAt(b,x):null})),
  ...SOLIDS.map(b=>({f:(x,z)=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1?b.h:null}))];
// grind lines: polylines of [x,z,h] in absolute units
function buildRails(){const R=[];const P=(pts,name,closed)=>R.push({pts,name,closed:!!closed});
  const pk=(x,z,h)=>[x+T.x,z+T.z,h+T.y];
  for(const r of RAILS_P)P(r.pts.map(p=>pk(...p)),r.name);
  for(const b of BOXES)if(b.grind){P([pk(b.x0,b.z0,b.h),pk(b.x1,b.z0,b.h)],b.name);P([pk(b.x0,b.z1,b.h),pk(b.x1,b.z1,b.h)],b.name);P([pk(b.x0,b.z0,b.h),pk(b.x0,b.z1,b.h)],b.name);P([pk(b.x1,b.z0,b.h),pk(b.x1,b.z1,b.h)],b.name)}
  {const n=36,pts=[];for(let i=0;i<n;i++){const a=i/n*TAU;pts.push(pk(BOWL.x+Math.cos(a)*BOWL.R,BOWL.z+Math.sin(a)*BOWL.R,BOWL.H))}P(pts,'bowl coping',true)}
  for(const q of QP){const x=q.dir>0?q.x0+(q.x1-q.x0-q.R)*0+ (q.x1-q.x0)-(q.x1-q.x0)+q.x0+(q.x1-q.x0)-(q.x1-q.x0):0;void x;const cx=q.dir>0?q.x0+((q.x1-q.x0)-q.R):q.x1-((q.x1-q.x0)-q.R);P([pk(cx,q.z0,q.H),pk(cx,q.z1,q.H)],'coping')}
  P([[FQP.x0,FQP.z0+FQP.R,FQP.H],[FQP.x1,FQP.z0+FQP.R,FQP.H]],'coping');
  P([[TABLE.x0,TABLE.z0,T.y],[TABLE.x1,TABLE.z0,T.y],[TABLE.x1,TABLE.z1,T.y],[TABLE.x0,TABLE.z1,T.y]],'table edge',true);
  P([[BOOKS.x0,BOOKS.z0,BOOKS.h],[BOOKS.x1,BOOKS.z0,BOOKS.h]],'book ledge');P([[BOOKS.x0,BOOKS.z1,BOOKS.h],[BOOKS.x1,BOOKS.z1,BOOKS.h]],'book ledge');
  P([[U(-1.5),U(-.35),1.05],[U(-.55),U(-.35),1.05]],'floor rail');
  P([[PLANK.x0+2,PLANK.z0,0],[PLANK.x1,PLANK.z0,T.y]],'plank edge');
  return R}
const RAILS=buildRails();
const LETTERS=[['N',U(.3),U(-.75),2.2],['0',U(0),U(-2.15),1.4],['I',T.x+BOWL.x,T.z+BOWL.z,T.y+BOWL.H+3.4],['S',U(0),U(1.72),FQP.H+3],['E',U(.92),U(.11),T.y*.5+3.2]];
const FLIPS={none:['kickflip',1,0,250,.36],left:['kickflip',1,0,250,.36],right:['heelflip',-1,0,260,.36],up:['tre flip',1,1,420,.46],down:['varial kickflip',1,.5,330,.42]};
const GRABS={none:['indy',90],left:['melon',100],right:['indy',90],up:['nosegrab',110],down:['tailgrab',110]};
export function createSkate(scene,{table,mobile,sfx,onTrick,onCombo,onLetter,onSecret}){
  const root=new THREE.Group();root.scale.setScalar(S);scene.add(root);
  const park=new THREE.Group();park.position.set(T.x,T.y,T.z);root.add(park);
  const M=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const conc=M(0x9aabae,.92),conc2=M(0x234255,.92),paint=M(0xf69c4a,.7),steel=M(0xc0c4ca,.3,.9),dark=M(0x202228,.9),ply=M(0xc9a26a,.7),ply2=M(0xa8824e,.75);
  const mesh=(g,m,p=park)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  const bx=(w,h,d,m,x,y,z,p=park)=>{const o=mesh(new THREE.BoxGeometry(w,h,d),m,p);o.position.set(x,y,z);return o};
  // heightfield mesh helper: samples f over a rect (local coords), so geometry and physics always agree
  const field=(x0,x1,z0,z1,nx,nz,f,m,p=park,ox=0,oy=0,oz=0)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0,nx,nz);g.rotateX(-PI/2);g.translate((x0+x1)/2,0,(z0+z1)/2);const a=g.attributes.position;
    for(let i=0;i<a.count;i++){const v=f(clamp(a.getX(i),x0,x1),clamp(a.getZ(i),z0,z1));a.setY(i,v==null?-.01:v)}g.computeVertexNormals();const o=mesh(g,m,p);o.position.set(ox,oy,oz);return o};
  /* ---------- the park on the table ---------- */
  const gc=document.createElement('canvas');gc.width=gc.height=1024;{const g=gc.getContext('2d');g.fillStyle='#b9b9b2';g.fillRect(0,0,1024,1024);for(let i=0;i<30000;i++){const v=90+Math.random()*90|0;g.fillStyle=`rgba(${v},${v},${v-6},.1)`;g.fillRect(Math.random()*1024,Math.random()*1024,2,2)}
   g.strokeStyle='rgba(40,40,40,.35)';g.lineWidth=2;for(let x=0;x<1024;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,1024);g.stroke();g.beginPath();g.moveTo(0,x);g.lineTo(1024,x);g.stroke()}
   // Painted run-ins, worn tyre arcs and loading-zone stripes baked into the slab.
   g.strokeStyle='#29273044';g.lineWidth=3;
   for(let i=0;i<20;i++){g.beginPath();g.arc(360,490,145+i*4,.3,3.6);g.stroke()}
   g.fillStyle='#ffb633cc';
   for(let x=12;x<1010;x+=32){g.beginPath();g.moveTo(x,995);g.lineTo(x+12,995);g.lineTo(x+28,1016);g.lineTo(x+16,1016);g.fill()}
   g.fillStyle='#fff4d6bb';g.font='900 26px Arial';
   for(let x=58;x<436;x+=52)g.fillRect(x,406,28,5);
   g.fillStyle='rgba(198,255,0,.55)';g.font='900 110px Arial Black,Arial';g.fillText('n0ise',90,960);for(let i=0;i<14;i++){g.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`;g.beginPath();g.ellipse(Math.random()*1024,Math.random()*1024,20+Math.random()*60,10+Math.random()*30,Math.random()*3,0,7);g.fill()}}
  const gt=new THREE.CanvasTexture(gc);gt.colorSpace=THREE.SRGBColorSpace;gt.anisotropy=8;const concT=M(0xffffff,.92);concT.map=gt;
  const gnd=new THREE.Mesh(new THREE.PlaneGeometry(PARK.w,PARK.d),concT);gnd.rotation.x=-PI/2;gnd.receiveShadow=true;park.add(gnd);
  bx(PARK.w+.8,.9,PARK.d+.8,dark,0,-.46,0).castShadow=false;
  // bowl: raised block with a round dish, steel coping ring
  field(BOWL.x-BOWL.half,BOWL.x+BOWL.half,BOWL.z-BOWL.half,BOWL.z+BOWL.half,72,72,(x,z)=>{const r=Math.hypot(x-BOWL.x,z-BOWL.z);return r<BOWL.R?dishH(r):BOWL.H},conc);
  [[0,-1],[0,1],[-1,0],[1,0]].forEach(([sx,sz])=>bx(sx?.06:BOWL.half*2,BOWL.H,sz?.06:BOWL.half*2,conc2,BOWL.x+sx*BOWL.half,BOWL.H/2,BOWL.z+sz*BOWL.half));
  {const c=new THREE.Mesh(new THREE.TorusGeometry(BOWL.R,.09,8,72),steel);c.rotation.x=PI/2;c.position.set(BOWL.x,BOWL.H,BOWL.z);c.castShadow=true;park.add(c)}
  // quarter pipes with coping
  for(const q of QP){field(q.x0,q.x1,q.z0,q.z1,40,8,(x,z)=>qpH(q,x,z),ply);const cx=q.dir>0?q.x0+((q.x1-q.x0)-q.R):q.x1-((q.x1-q.x0)-q.R);
    const c=mesh(new THREE.CylinderGeometry(.09,.09,q.z1-q.z0,10),steel);c.rotation.x=PI/2;c.position.set(cx,q.H,(q.z0+q.z1)/2);
    bx(.06,q.H,q.z1-q.z0,ply2,q.dir>0?q.x0:q.x1,q.H/2,(q.z0+q.z1)/2);[q.z0,q.z1].forEach(z=>{const sg=new THREE.Shape();sg.moveTo(0,0);for(let i=0;i<=24;i++){const x=q.x0+(q.x1-q.x0)*i/24;sg.lineTo(x,qpH(q,x,(q.z0+q.z1)/2)||0)}sg.lineTo(q.x1,0);const g=new THREE.ShapeGeometry(sg);const o=mesh(g,ply2);o.position.z=z;o.material=ply2;o.material.side=THREE.DoubleSide})}
  for(const b of BOXES){bx(b.x1-b.x0,b.h,b.z1-b.z0,b.name==='funbox'?ply:conc2,(b.x0+b.x1)/2,b.h/2,(b.z0+b.z1)/2);
    [[b.x0,b.z0,b.x1,b.z0],[b.x0,b.z1,b.x1,b.z1]].forEach(([a,c,d])=>{const o=mesh(new THREE.BoxGeometry(d-a+.05,.06,.08),steel);o.position.set((a+d)/2,b.h,c)})}
  for(const r of RAMPS)field(r.x0,r.x1,r.z0,r.z1,16,4,(x,z)=>rampH(r,Math.min(r.x1-1e-3,Math.max(r.x0+1e-3,x)),Math.min(r.z1-1e-3,Math.max(r.z0+1e-3,z))),r.kick?ply:paint);
  for(const r of RAILS_P){const [a,b]=r.pts,l=Math.hypot(b[0]-a[0],b[1]-a[1]);const t=mesh(new THREE.CylinderGeometry(.07,.07,l,10),steel);t.rotation.z=PI/2;t.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);t.position.set((a[0]+b[0])/2,a[2],(a[1]+b[1])/2);
    for(const k of[.05,.95])bx(.12,a[2],.12,steel,a[0]+(b[0]-a[0])*k,a[2]/2,a[1]+(b[1]-a[1])*k)}
  [[0,-PARK.d/2-.15,PARK.w,.3],[0,PARK.d/2+.15,PARK.w,.3],[-PARK.w/2-.15,0,.3,PARK.d],[PARK.w/2+.15,0,.3,PARK.d]].forEach(([x,z,w,d])=>bx(w,.4,d,conc2,x,.2,z));
  bx(.12,3.4,.12,steel,-12.5,1.7,8.5);const lampM=new THREE.Mesh(new THREE.SphereGeometry(.25,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd9a0).multiplyScalar(2.5)}));lampM.position.set(-12.5,3.5,8.5);park.add(lampM);
  // Rear fence, sponsor panels and a strip of work lights at miniature scale.
  const ink=M(0x152631),enamel=M(0xff5425);
  for(let i=-14;i<=14;i+=4)bx(.08,2.65,.08,ink,i,1.31,-10.1);
  for(const h of [.55,1.65,2.56])bx(28,.07,.08,steel,0,h,-10.1);
  for(let i=-12;i<14;i+=4){
    const cv=document.createElement('canvas');cv.width=512;cv.height=128;
    const ctx=cv.getContext('2d');ctx.fillStyle=i%8?'#ed501c':'#17212d';ctx.fillRect(0,0,512,128);
    ctx.fillStyle='#ffedc6';ctx.fillRect(40,56,432,16);   // a plain stripe: the stalls carry no names
    const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;
    bx(3.96,1,.06,new THREE.MeshBasicMaterial({map}),i,1.94,-10);
  }
  for(const z of [5.76,8.44])bx(3.63,.11,.1,enamel,-4.2,1.06,z);
  /* ---------- room features (absolute units in root) ---------- */
  {const pl=bx(PLANK.x1-PLANK.x0+.6,.35,PLANK.z1-PLANK.z0,ply,0,0,0,root);const L=Math.hypot(PLANK.x1-PLANK.x0,T.y),a=Math.atan2(T.y,PLANK.x1-PLANK.x0);pl.geometry=new THREE.BoxGeometry(L+.4,.35,PLANK.z1-PLANK.z0);pl.rotation.z=a;pl.position.set((PLANK.x0+PLANK.x1)/2,T.y/2-.18,(PLANK.z0+PLANK.z1)/2)}
  field(FQP.x0,FQP.x1,FQP.z0,FQP.z1,10,30,(x,z)=>SURF[3].f(x,z),ply,root);
  {const c=mesh(new THREE.CylinderGeometry(.09,.09,FQP.x1-FQP.x0,10),steel,root);c.rotation.z=PI/2;c.position.set((FQP.x0+FQP.x1)/2,FQP.H,FQP.z0+FQP.R)}
  [FQP.x0,FQP.x1].forEach(x=>{const sg=new THREE.Shape();sg.moveTo(FQP.z0,0);for(let i=0;i<=24;i++){const z=FQP.z0+(FQP.z1-FQP.z0)*i/24;sg.lineTo(z,SURF[3].f((FQP.x0+FQP.x1)/2,Math.min(FQP.z1-1e-3,z))||0)}sg.lineTo(FQP.z1,0);const o=mesh(new THREE.ShapeGeometry(sg),ply2,root);o.material.side=THREE.DoubleSide;o.rotation.y=-PI/2;o.position.x=x});
  field(KICK.x0,KICK.x1,KICK.z0,KICK.z1,10,2,(x,z)=>SURF[4].f(Math.min(KICK.x1-1e-3,Math.max(KICK.x0+1e-3,x)),Math.min(KICK.z1-1e-3,Math.max(KICK.z0+1e-3,z))),ply,root);
  // books stacked into a ledge
  {const cols=[0x7a1f24,0x1f3a5a,0xd8cfb8,0x2a2a2a];for(let i=0;i<3;i++){const b=bx(BOOKS.x1-BOOKS.x0-i*.6,BOOKS.h/3,BOOKS.z1-BOOKS.z0-i*.2,M(cols[i],.7),(BOOKS.x0+BOOKS.x1)/2+i*.2,BOOKS.h/6+i*BOOKS.h/3,(BOOKS.z0+BOOKS.z1)/2,root);b.rotation.y=(i-1)*.01}}
  {const r=RAILS.find(r=>r.name==='floor rail'),[a,b]=r.pts;const t=mesh(new THREE.CylinderGeometry(.08,.08,b[0]-a[0],10),steel,root);t.rotation.z=PI/2;t.position.set((a[0]+b[0])/2,a[2],a[1]);for(const k of[.06,.94])bx(.12,a[2],.12,steel,a[0]+(b[0]-a[0])*k,a[2]/2,a[1],root)}
  const orange=M(0xff6025),blue=M(0x173550),birch=M(0xd9ac75);
  for(const b of MEGA){
    const height=x=>bankAt(b,x);
    field(b.x0,b.x1,b.z0,b.z1,48,2,height,birch,root);
    for(const z of [b.z0,b.z1]){
      const shape=new THREE.Shape();shape.moveTo(b.x0,0);
      for(let j=0;j<=48;j++){const x=b.x0+(b.x1-b.x0)*j/48;shape.lineTo(x,height(x))}
      shape.lineTo(b.x1,0);blue.side=THREE.DoubleSide;
      mesh(new THREE.ShapeGeometry(shape),blue,root).position.z=z;
      field(b.x0,b.x1,z-.13,z+.13,48,1,x=>height(x)+.035,orange,root);
    }
    for(let j=1;j<=3;j++){
      const x=b.x0+(b.x1-b.x0)*j/4;
      bx(.06,.025,b.z1-b.z0,steel,x,height(x)+.022,(b.z0+b.z1)/2,root);
    }
  }
  // Gable faces close the hollow ramps. Avoid overlapping two ramps on the bowl run-in.
  for(const r of RAMPS){
    const shape=new THREE.Shape();shape.moveTo(r.x0,0);
    for(let j=0;j<=24;j++){const x=r.x0+(r.x1-r.x0)*j/24;shape.lineTo(x,rampH(r,clamp(x,r.x0,r.x1),r.z0))}
    shape.lineTo(r.x1,0);blue.side=THREE.DoubleSide;
    for(const z of [r.z0,r.z1])mesh(new THREE.ShapeGeometry(shape),blue).position.z=z;
  }
  const roomBits=root.children.filter(o=>o!==park);
  // collectable letters
  const letters=LETTERS.map(([ch,x,z,y])=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#c6ff00';g.font='900 110px Arial Black,Arial';g.textAlign='center';g.fillText(ch,64,104);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));m.scale.setScalar(2.2);m.position.set(x,y,z);m.visible=false;root.add(m);return {ch,m,got:false}});
  /* ---------- skater ---------- */
  const sk=new THREE.Group();root.add(sk);const lean=new THREE.Group();sk.add(lean);const deck=new THREE.Group();lean.add(deck);
  {const sh=new THREE.Shape(),L=1.05,Wd=.3;sh.moveTo(-L+Wd,-Wd);sh.lineTo(L-Wd,-Wd);sh.absarc(L-Wd,0,Wd,-PI/2,PI/2);sh.lineTo(-L+Wd,Wd);sh.absarc(-L+Wd,0,Wd,PI/2,PI*1.5);
   const g=new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false,curveSegments:10});g.rotateX(PI/2);g.translate(0,.42,0);
   const d=mesh(g,[M(0x141414,.95),M(0xe8e0d0,.55)],deck);d.position.y=0;
   const tm=M(0xb8bcc4,.35,.9);for(const sx of[-.62,.62]){bx(.14,.12,.5,tm,sx,.3,0,deck);for(const sz of[-.27,.27]){const w=mesh(new THREE.CylinderGeometry(.15,.15,.13,14),M(0xf2ecd8,.5),deck);w.rotation.x=PI/2;w.position.set(sx,.17,sz)}}}
  const body=new THREE.Group();lean.add(body);body.position.y=.5;
  const skin=M(0xe3e7de,.38,.2),hood=skin,pants=skin,shoe=M(0x222830,.4,.45),cap=M(0xff6126,.33,.2);
  const joint=(parent,r,y=0)=>{const o=mesh(new THREE.SphereGeometry(r,10,8),shoe,parent);o.position.y=y};
  const limb=(len,th,m)=>{const g=new THREE.Group();const o=mesh(new THREE.CapsuleGeometry(th*.45,len-th*.96,4,9),m,g);o.position.y=-len/2;joint(g,th*.48);return g};
  const hips=new THREE.Group();hips.position.y=.82;body.add(hips);
  const legs=[0,1].map(i=>{const th=limb(.42,.235,pants),sh_=limb(.42,.22,pants);th.position.set(i?.38:-.38,0,0);sh_.position.y=-.42;th.add(sh_);const ft=bx(.34,.12,.2,shoe,.05,-.43,0,sh_);ft.rotation.y=i?.68:1.4;hips.add(th);return {th,sh:sh_}});
  const torso=new THREE.Group();hips.add(torso);const jacket=mesh(new THREE.CapsuleGeometry(.266,.29,6,14),hood,torso);
  jacket.position.y=.33;jacket.scale.z=.82;
  const collar=mesh(new THREE.TorusGeometry(.2,.08,7,16),hood,torso);collar.rotation.x=PI/2;collar.position.y=.61;
  bx(.035,.12,.23,cap,-.254,.38,0,torso);
  const head=new THREE.Group();head.position.y=.78;torso.add(head);mesh(new THREE.SphereGeometry(.17,14,12),cap,head);
  bx(.048,.062,.23,shoe,.135,.018,0,head);
  joint(torso,.16,.04);joint(head,.097,-.15);
  const arms=[0,1].map(i=>{const u=limb(.32,.13,hood),f=limb(.3,.11,skin);u.position.set(0,.55,i?.24:-.24);f.position.y=-.32;u.add(f);torso.add(u);return {u,f}});
  for(const arm of arms){const palm=mesh(new THREE.SphereGeometry(.071,8,6),skin,arm.f);palm.position.y=-.31}
  const hem=mesh(new THREE.CylinderGeometry(.264,.25,.085,16),shoe,torso);hem.position.y=.079;hem.scale.z=.85;
  // sparks + dust
  const SP=80,spPos=new Float32Array(SP*3),spV=new Float32Array(SP*3),spL=new Float32Array(SP);
  const spG=new THREE.BufferGeometry();spG.setAttribute('position',new THREE.BufferAttribute(spPos,3));const sparks=new THREE.Points(spG,new THREE.PointsMaterial({color:0xffc060,size:.1,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.frustumCulled=false;root.add(sparks);let spN=0;
  const emit=(x,y,z,k=1)=>{const i=spN++%SP;spPos.set([x,y,z],i*3);spV.set([(Math.random()-.5)*4*k,Math.random()*3.5*k,(Math.random()-.5)*4*k],i*3);spL[i]=.3+Math.random()*.2};
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));shadow.rotation.x=-PI/2;shadow.scale.set(1.3,.5,1);root.add(shadow);
  /* ---------- state ---------- */
  const P={x:0,y:0,z:0,h:0,vh:0,carve:0,push:0,kick:0,sp:0,vy:0,air:false,crouch:0,charge:0,jumpHeld:false,airT:0,flip:null,flipT:0,grab:null,grabT:0,spin:0,spinV:0,manual:null,grind:null,bail:0,fakie:false,pitch:0,roll:0,vert:false,slopeVy:0,landT:0,snap:0,bal:0,ground:0,mode:'park',coasting:0};
  const combo={list:[],base:0,mult:0,open:false,end:0};let score=0,best=0,queued=null;
  const record='n0ise.skate.line';
  try{best=Number(localStorage.getItem(record))||0}catch{}

  const say=(text,big)=>onTrick&&onTrick(text,big);
  function add(name,pts){combo.open=true;const last=combo.list[combo.list.length-1];if(last&&last.n===name)last.k++;else combo.list.push({n:name,k:1});combo.base+=pts;combo.mult++;combo.end=0;pushCombo()}
  const comboText=()=>combo.list.map(t=>t.n+(t.k>1?' ×'+t.k:'')).join(' + ');
  function pushCombo(){onCombo&&onCombo({text:comboText(),base:Math.round(combo.base),mult:combo.mult,score,bal:P.grind||P.manual?P.bal:null})}
  function bank(){if(!combo.open)return;const pts=Math.round(combo.base*Math.max(1,combo.mult));score+=pts;if(pts>best){best=pts;try{localStorage.setItem(record,String(best))}catch{}}say(`${comboText()}`,`+${pts.toLocaleString()}`);combo.list=[];combo.base=0;combo.mult=0;combo.open=false;onCombo&&onCombo({text:'',base:0,mult:0,score,bal:null})}
  let physics,loading,fall;
  function prepare(){
    const url='./skate-rapier.js';
    return loading ||= import(url).then(mod=>mod.ready).then(r=>physics=r).catch(()=>{loading=null;});
  }
  function bail(why){if(P.bail>0)return;
    if(physics)fall=skateFall(physics,root,P,groundAt,skin,shoe,cap);
    P.bail=1.4;queued=null;P.jumpHeld=false;P.slide=0;combo.list=[];combo.base=0;combo.mult=0;combo.open=false;P.grind=null;P.manual=null;P.flip=null;P.grab=null;P.sp*=.25;sfx&&sfx.bail&&sfx.bail();sfx&&sfx.grind&&sfx.grind(false);say(why||'bail','');onCombo&&onCombo({text:'',base:0,mult:0,score,bal:null});api.rumble&&api.rumble(.9,.35)}
  /* ---------- level queries ---------- */
  const STEP=.55;
  function groundAt(x,z,y,step=STEP){let best=0;for(const s of SURF){const h=s.f(x,z);if(h!=null&&h<=y+step&&h>best)best=h}return best}
  function wallAt(x,z,y,ox,oz){for(const s of SURF){if(s.over){const h=s.f(x,z),h0=s.f(ox,oz);if(h!=null&&h0==null&&y<h-.25&&y>h-3)return true;continue}const h=s.f(x,z);if(h!=null&&h>y+STEP+.15&&!(s.f(ox,oz)!=null&&s.f(ox,oz)>y-STEP))return true}
    // In table mode only the coping and airborne exits can clear the perimeter.
    if(P.mode==='park'&&!P.air&&Math.abs(ox-T.x)<=14&&Math.abs(oz-T.z)<=10&&(Math.abs(x-T.x)>14||Math.abs(z-T.z)>10))return true;
    for(const b of SOLIDS)if(x>b.x0-.4&&x<b.x1+.4&&z>b.z0-.4&&z<b.z1+.4&&y<b.h-.2&&y+1.8>0)return true;
    if(y>=T.y-.25&&SURF[1].f(ox,oz)!=null){
      const h=SURF[1].f(x,z);
      if(h!=null&&h-y>STEP+.18)return true;
    }
    // park blocks entered from the side
    if(Math.abs(x-T.x)<PARK.w/2&&Math.abs(z-T.z)<PARK.d/2&&y>T.y-1){const lx=x-T.x,lz=z-T.z,ox_=ox-T.x,oz_=oz-T.z;
      for(const b of BOXES)if(lx>b.x0&&lx<b.x1&&lz>b.z0&&lz<b.z1&&!(ox_>b.x0&&ox_<b.x1&&oz_>b.z0&&oz_<b.z1)&&y<T.y+b.h-.25&&!RAMPS.some(r=>rampH(r,ox_,oz_)!=null))return true;
      const inB=(a,c)=>Math.abs(a-BOWL.x)<BOWL.half&&Math.abs(c-BOWL.z)<BOWL.half;if(inB(lx,lz)&&!inB(ox_,oz_)&&y<T.y+BOWL.H-.25&&!RAMPS.some(r=>rampH(r,ox_,oz_)!=null))return true}
    return x<ROOM.x0||x>ROOM.x1||z<ROOM.z0||z>ROOM.z1}
  const grad=(x,z,y)=>{const e=.12;const g0=groundAt(x,z,y,.28);const f=(a,b)=>{const v=groundAt(a,b,g0,1.2);return Math.abs(v-g0)>.85?g0:v};return [(f(x+e,z)-f(x-e,z))/(2*e),(f(x,z+e)-f(x,z-e))/(2*e)]};
  /* ---------- update ---------- */
  let prevJump=false;
  function update(dt,i){
    // Resolve narrow lips and rail contacts at the same cadence on slow phones.
    const steps=Math.max(1,Math.ceil(dt*90));
    if(i.flip&&!P.bail)queued={dir:i.dir,ttl:.19};
    for(let n=0;n<steps;n++){
      if(queued&&(queued.ttl-=dt/steps)<=0)queued=null;
      step(dt/steps,i);
    }
    pose(dt);fx(dt);
  }
  function step(dt,i){
    if(P.bail>0){P.bail-=dt;P.sp*=Math.pow(.2,dt);const x=P.x+Math.cos(P.h)*P.sp*dt,z=P.z+Math.sin(P.h)*P.sp*dt;
      if(!wallAt(x,z,P.y,P.x,P.z)){P.x=x;P.z=z}if(P.air){P.vy-=G*dt;P.y+=P.vy*dt;const g=groundAt(P.x,P.z,P.y);if(P.y<=g){P.y=g;P.air=false;P.vy=0}}
      if(P.bail<=0){P.air=false;P.crouch=0;P.flip=null;P.spin=0;P.y=groundAt(P.x,P.z,P.y+.5);P.travel=P.h}return}
    const steer=clamp(i.steer||0,-1,1),jump=!!i.jump;
    // jump: hold to crouch and charge, release to pop (a quick tap still pops)
    if(jump&&!prevJump){P.jumpHeld=true;P.charge=0}
    if(P.jumpHeld){P.charge=Math.min(.35,P.charge+dt);P.crouch=smooth(P.crouch,1,14,dt)}
    let popNow=prevJump&&!jump&&P.jumpHeld;prevJump=jump;if(popNow)P.jumpHeld=false;
    // forgiving timing: a pop slightly before landing fires on touchdown; one slightly after rolling off an edge still pops
    P.popBuf=Math.max(0,(P.popBuf||0)-dt);P.coyote=Math.max(0,(P.coyote||0)-dt);
    if(popNow&&P.air&&!P.grind){if(P.coyote>0&&!P.flip){P.air=false;P.vy=0;P.y=P.coyoteY??P.y}else{P.popBuf=.14;popNow=false}}
    if(P.grind){grindStep(dt,i,popNow,steer);return}
    if(!P.air){groundStep(dt,i,steer,popNow)}else airStep(dt,i,steer);
    // letters
    if(P.mode==='free')for(const L of letters){if(!L.got&&L.m.visible&&Math.hypot(P.x-L.m.position.x,P.y+1-L.m.position.y,P.z-L.m.position.z)<1.8){L.got=true;L.m.visible=false;sfx&&sfx.secret&&sfx.secret();const n=letters.filter(l=>l.got).length;onLetter&&onLetter(L.ch,n,letters.length);if(n===letters.length)onSecret&&onSecret('letters')}}
    // floor to table in one go
    if(P.mode==='free'&&P.y>T.y-.5&&P.fromFloor&&!P.air){P.fromFloor=false;onSecret&&onSecret('tabletop')}
    if(P.y<1&&!P.air)P.fromFloor=true;
    // combo ends a beat after landing unless you manual or keep going
    if(combo.open&&!P.air&&!P.grind&&!P.manual){combo.end+=dt;if(combo.end>.5)bank()}
  }
  function groundStep(dt,i,steer,popNow){
    const [gx,gz]=grad(P.x,P.z,P.y),ch=Math.cos(P.h),shh=Math.sin(P.h),along=gx*ch+gz*shh,side=-gx*shh+gz*ch;
    // carving: turn rate falls off with speed, slight auto-straighten
    P.carve=smooth(P.carve,steer,steer?10:15,dt);
    const speed=clamp(P.sp/MAXV,0,1);
    const sliding=i.push<0&&Math.abs(steer)>.38&&P.sp>3&&!P.manual;
    P.slide=smooth(P.slide,sliding?steer:0,12,dt);
    if(sliding&&!P.sliding)sfx?.bump?.();
    P.sliding=sliding;
    // Trucks steer with lean. The velocity vector follows the deck through friction.
    const leanTarget=P.carve*(.6+.4*speed);
    P.lean=smooth(P.lean,leanTarget,7.8,dt);
    const turn=P.lean*(3.5-1.55*speed+Math.abs(P.slide)*2.3)*(P.manual?.64:1);
    P.h=wrap(P.h+turn*dt);
    const grip=sliding?3.3:13;
    P.travel=wrap(P.travel+wrap(P.h-P.travel)*(1-Math.exp(-grip*dt)));
    const cross=-G*Math.sin(Math.atan(side));
    P.drift=smooth(P.drift,cross*.21,5,dt);
    P.travel=wrap(P.travel+clamp(P.drift/Math.max(P.sp,4),-.55,.55)*dt);

    // Drive only during the contact stroke. Let the foot recover between pushes.
    if(i.push>0&&!P.manual&&!P.jumpHeld&&P.sp<MAXV){
      P.push=(P.push+dt*(1.55+.55*speed))%1;
      const drive=Math.sin(PI*Math.min(1,P.push/.58));
      P.sp+=((1-speed)*29+2+Math.max(0,along)*12)*drive*dt*i.push;
    }else{
      P.push=0;
      if(i.push<0)P.sp=Math.max(0,P.sp-(sliding?8:16)*dt*-i.push);
      else P.sp-=Math.sign(P.sp)*Math.min(Math.abs(P.sp),(.045*Math.abs(P.sp)+.27)*dt);
    }
    P.sp*=Math.exp(-.08*P.carve*P.carve*dt);
    const th=Math.atan(along);P.sp+=-G*.88*Math.sin(th)*dt;P.sp=clamp(P.sp,-MAXV*.7,MAXV*1.6);
    // rolling back down a ramp: switch to fakie
    if(P.sp<-.4){P.h=wrap(P.h+PI);P.sp=-P.sp;P.travel=P.h;P.fakie=!P.fakie}
    P.pitch=smooth(P.pitch,th,20,dt);P.roll=smooth(P.roll,Math.atan(side),20,dt);
    // vert: going up something close to vertical turns into an air that brings you back down
    if(along>3.2&&P.sp>1){P.vSpeed=P.sp;launch(P.sp*Math.sin(th)*1.02,1.1,true);return}
    if(popNow){
      if(P.manual?.t>.3)add(P.manual.nose?'nose manual':'manual',Math.round(P.manual.t*80));
      const pw=8.2+P.charge*10;launch(pw+Math.max(0,P.sp*Math.sin(th))*.9,P.sp*Math.cos(th),false);P.charge=0;sfx&&sfx.pop&&sfx.pop();if(!P.vert)add(P.fakie?'nollie':'ollie',40);return}
    P.crouch=P.jumpHeld?P.crouch:smooth(P.crouch,Math.max(0,.25-P.sp*.01),6,dt);
    // manual: hold the manual input; keep balance by leaning back and forth
    if(i.manual&&!P.manual&&P.sp>2){P.manual={t:0,nose:i.dir==='up'};P.bal=(Math.random()-.5)*.2;sfx&&sfx.click&&sfx.click()}
    if(P.manual){if(!i.manual||P.sp<1){if(P.manual.t>.3)add(P.manual.nose?'nose manual':'manual',Math.round(P.manual.t*80));P.manual=null}
      else{P.manual.t+=dt;P.bal+=(P.bal*1.8+(Math.random()-.5)*1.2)*dt+(i.balance||0)*2.6*dt;combo.end=0;pushCombo();if(Math.abs(P.bal)>1){P.manual=null;bail('lost the manual')}}}
    const hs=P.sp*Math.cos(th),dx=Math.cos(P.travel)*hs*dt,dz=Math.sin(P.travel)*hs*dt;
    const nx=P.x+dx,nz=P.z+dz;
    if(wallAt(nx,nz,P.y,P.x,P.z)){
      const freeX=!wallAt(nx,P.z,P.y,P.x,P.z),freeZ=!wallAt(P.x,nz,P.y,P.x,P.z);
      const vx=freeX?dx:-dx*.22,vz=freeZ?dz:-dz*.22;
      if(P.sp>6){sfx?.bump?.();api.rumble?.(.4,.1)}
      if(freeX&&(!freeZ||Math.abs(dx)>Math.abs(dz)))P.x=nx;
      else if(freeZ)P.z=nz;
      P.sp=Math.hypot(vx,vz)/dt;
      P.h=P.travel=Math.atan2(vz,vx);
      if(P.mode==='park'&&P.sp<3)P.fakie=!P.fakie;
    }else{P.x=nx;P.z=nz}
    const oy=P.y,g=groundAt(P.x,P.z,P.y,STEP+Math.abs(along)*hs*dt*1.6);
    P.slopeVy=(g-oy)/Math.max(dt,1e-4);
    if(oy-g>.12+Math.abs(hs)*dt*.5){ // rolled off an edge or a lip
      P.coyote=.11;P.coyoteY=oy;P.startX=P.x;P.air=true;P.airT=0;P.railLock=0;P.vy=clamp(P.lastSlopeVy||0,-2,14);P.vh=P.travel;
      P.sp=Math.sqrt(Math.max(0,P.sp*P.sp-P.vy*P.vy));P.flip=null;P.grab=null;P.spin=0;P.vert=false;P.manual=null;P.y=oy;P.startY=oy;if(P.vy>2&&!P.fakie)add('air',30);return}
    P.y=g;P.lastSlopeVy=P.slopeVy;P.vh=P.travel}
  function launch(vy,hs,vert){P.startX=P.x;P.air=true;P.airT=0;P.railLock=0;P.vy=vy;P.vh=P.travel;P.vert=vert;P.flip=null;P.grab=null;P.spin=0;P.spinV=0;P.manual=null;P.startY=P.y;P.crouch=.2;
    if(vert){P.launchH=P.h;P.vh=wrap(P.h+PI);P.sp=hs}else P.sp=hs}
  function airStep(dt,i,steer){
    P.airT+=dt;
    // tricks: a flip with a direction, or a held grab with a direction
    if(queued&&!P.flip&&!P.grab&&P.airT<1.5){const f=FLIPS[queued.dir||'none'];queued=null;P.flip={name:f[0],sx:f[1],sy:f[2],pts:f[3],dur:f[4],t:0};sfx&&sfx.pop&&sfx.pop()}
    if(P.flip&&P.flip.t<1){P.flip.t+=dt/P.flip.dur;if(P.flip.t>=1){P.flip.t=1;add(P.fakie?'fakie '+P.flip.name:P.flip.name,P.flip.pts);P.flip.done=1}}
    if(i.grab&&!P.flip&&!P.grab){const g=GRABS[i.dir||'none'];P.grab={name:g[0],pts:g[1],t:0}}
    if(P.grab){P.grab.t+=dt;if(!i.grab){if(P.grab.t>.2)add(P.grab.name,Math.round(P.grab.pts*(1+P.grab.t*2)));P.grab=null}}
    // spin with steer (and the spin buttons)
    const sv=(steer+(i.spin||0))*7.5;P.spinV=smooth(P.spinV,sv,10,dt);P.h=wrap(P.h+P.spinV*dt);P.spin+=P.spinV*dt;
    // vert air: if you don't spin yourself, the board turns around to come back down the ramp
    if(P.vert&&Math.abs(steer)+Math.abs(i.spin||0)<.1){P.h=wrap(P.h+wrap(P.vh-P.h)*Math.min(1,dt*3.2))}
    P.pitch=smooth(P.pitch,0,6,dt);P.roll=smooth(P.roll,0,6,dt);
    P.vy-=G*dt;const ny=P.y+P.vy*dt;
    const hx=Math.cos(P.vh)*P.sp*dt,hz=Math.sin(P.vh)*P.sp*dt;let nx=P.x+(P.vert?-Math.cos(P.vh)*0:0)+hx,nz=P.z+hz;
    if(P.vert){nx=P.x+Math.cos(P.vh)*P.sp*dt;nz=P.z+Math.sin(P.vh)*P.sp*dt}
    if(wallAt(nx,nz,ny,P.x,P.z)&&!P.vert){P.sp*=.3;nx=P.x;nz=P.z}
    P.x=nx;P.z=nz;
    if(P.vy<=0&&P.sp>1.7&&P.airT>P.railLock&&P.airT>.12&&(!P.flip||P.flip.done)&&tryGrind(i))return;
    const g=groundAt(P.x,P.z,P.y,STEP+.18);
    if(ny<=g&&P.vy<=0){P.y=g;land(i)}else P.y=ny}
  function land(i){
    const fall=-P.vy,dh=wrap(P.h-P.vh),ad=Math.abs(dh);
    if(P.flip&&!P.flip.done&&P.flip.t>=.7){P.flip.t=1;add(P.fakie?'fakie '+P.flip.name:P.flip.name,Math.round(P.flip.pts*.8))}
    const flipping=P.flip&&P.flip.t<.7,grabbing=!!P.grab;
    if(flipping){bail('landed on the board');P.air=false;P.vy=0;return}
    if(ad>.85&&ad<PI-.85){bail('sideways');P.air=false;P.vy=0;return}
    const sw=ad>=PI-.85;
    // count spins in 180s
    const turns=Math.round(Math.abs(P.spin)/PI);if(turns>=1&&!P.vert)add((sw?(P.fakie?'':'fakie '):'')+(turns*180)+(P.spin>0?' fs':' bs'),turns*120);
    if(P.vert){const t=Math.round(Math.abs(wrap(P.h-P.launchH))/PI)*180;add(t>=360?`${t} on vert`:'vert air',Math.round(60+P.airT*140))}
    if(grabbing){add(P.grab.name,Math.round(P.grab.pts*(1+P.grab.t*2)));P.grab=null}
    if(sw&&!P.vert)P.fakie=!P.fakie;
    const error=Math.min(ad,PI-ad);
    if(!P.vert){
      P.h=P.vh;
      if(error<.16&&fall>5&&(P.flip?.done||turns))add('bolts',75);
      else if(error>.5){P.sp*=.82;sfx?.bump?.()}
    }
    // convert the fall into speed down the slope you landed on
    const [gx,gz]=grad(P.x,P.z,P.y),gm=Math.hypot(gx,gz);
    if(P.vert){P.h=wrap(P.launchH+PI);P.sp=Math.min(MAXV*1.5,Math.max(P.vSpeed*.92,fall))}else if(gm>.4){const dx=-gx/gm,dz=-gz/gm;P.h=Math.atan2(dz,dx);P.sp=Math.max(P.sp,Math.min(MAXV*1.5,fall*.95))}
    P.travel=P.h;P.drift=0;P.air=false;P.vy=0;P.vert=false;P.flip=null;P.spin=0;P.spinV=0;P.crouch=Math.min(1,.4+fall*.04);P.landT=.25;
    if(P.startX<=MEGA[3].x1+.4&&P.startX>MEGA[3].x0&&P.x>=MEGA[4].x0&&P.x<MEGA[4].x1&&P.z>MEGA[4].z0&&P.z<MEGA[4].z1)
      add('mega gap · '+((P.x-P.startX)*.045).toFixed(2)+' m',550);
    if(fall>20)add('big drop',Math.round(fall*8));
    combo.end=0;sfx&&sfx.land&&sfx.land();api.rumble&&api.rumble(Math.min(1,.2+fall*.03),.12);
    if(i.manual&&P.sp>2){P.manual={t:0,nose:i.dir==='up'};P.bal=0}
    if(P.popBuf>0){P.popBuf=0;P.crouch=0;launch(8.2+Math.max(0,P.sp*.0),P.sp,false);sfx&&sfx.pop&&sfx.pop();add(P.fakie?'nollie':'ollie',40)}}
  /* ---------- grinds ---------- */
  function tryGrind(i){
    for(const r of RAILS){const n=r.pts.length,m=r.closed?n:n-1;
      for(let k=0;k<m;k++){const a=r.pts[k],b=r.pts[(k+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;if(!l2)continue;
        const t=clamp(((P.x-a[0])*dx+(P.z-a[1])*dz)/l2,0,1),cx=a[0]+dx*t,cz=a[1]+dz*t,hy=a[2]+(b[2]-a[2])*t;
        const d=Math.hypot(P.x-cx,P.z-cz);if(d>.39||P.y<hy-.18||P.y>hy+.32)continue;
        if(!r.closed&&(t<=0&&k===0||t>=1&&k===m-1))continue;
        const ang=Math.atan2(dz,dx),diff=Math.abs(wrap(ang-P.vh)),al=Math.min(diff,PI-diff);
        let type;if(al<.75)type=i.dir==='up'?'nosegrind':i.dir==='down'?'5-0':i.dir==='left'?'crooked':i.dir==='right'?'smith':'50-50';else if(al>1.05)type=i.dir==='up'?'noseslide':i.dir==='down'?'tailslide':'boardslide';else continue;
        const dir=diff<PI/2?1:-1;const slide=al>1.05;
        P.grind={r,k,t,dir,type,slide,time:0,name:r.name};P.air=false;P.vy=0;P.snap=1;P.sx=P.x;P.sy=P.y;P.sz=P.z;P.flip=null;P.grab=null;P.spin=0;P.spinV=0;P.vert=false;
        P.sp*=slide?.83:.97;P.bal=(Math.random()-.5)*.3;sfx&&sfx.land&&sfx.land();sfx&&sfx.grind&&sfx.grind(true);api.rumble&&api.rumble(.5,.08);
        for(let q=0;q<10;q++)emit(cx,hy+.1,cz,1.4);return true}}
    return false}
  function grindStep(dt,i,popNow,steer){const g=P.grind,r=g.r,n=r.pts.length,m=r.closed?n:n-1;
    let a=r.pts[g.k],b=r.pts[(g.k+1)%n];let l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    g.t+=g.dir*P.sp*dt/l;g.time+=dt;P.sp=Math.max(0,P.sp-(g.slide?1.6:.8)*dt);if(P.sp<1.1){exitGrind(false);return}
    while(g.t>1||g.t<0){if(g.t>1){if(g.k<m-1||r.closed){g.k=(g.k+1)%m;g.t=(g.t-1)*l;a=r.pts[g.k];b=r.pts[(g.k+1)%n];l=Math.hypot(b[0]-a[0],b[1]-a[1]);g.t/=l}else{exitGrind(false);return}}
      else{if(g.k>0||r.closed){g.k=(g.k-1+m)%m;a=r.pts[g.k];b=r.pts[(g.k+1)%n];const pl=l;l=Math.hypot(b[0]-a[0],b[1]-a[1]);g.t=1+g.t*pl/l}else{exitGrind(false);return}}}
    const x=a[0]+(b[0]-a[0])*g.t,z=a[1]+(b[1]-a[1])*g.t,y=a[2]+(b[2]-a[2])*g.t;
    const ang=Math.atan2(b[1]-a[1],b[0]-a[0])+(g.dir<0?PI:0);P.vh=ang;P.h=g.slide?wrap(ang+PI/2):ang;
    P.snap=Math.max(0,P.snap-dt*9);const k=1-P.snap*P.snap;P.x=P.sx+(x-P.sx)*k;P.z=P.sz+(z-P.sz)*k;P.y=P.sy+(y-P.sy)*k;if(P.snap<=0){P.x=x;P.z=z;P.y=y}
    // balance: drift away from centre, steer to correct
    P.bal+=(P.bal*1.5+(Math.random()-.5)*1.1)*dt+steer*2.4*dt;pushCombo();
    if(Math.random()<dt*12)emit(x+(Math.random()-.5)*.3,y+.08,z+(Math.random()-.5)*.3);
    P.pitch=smooth(P.pitch,Math.atan2(b[2]-a[2],l)*g.dir,10,dt);P.roll=0;P.crouch=smooth(P.crouch,.55,8,dt);
    if(Math.abs(P.bal)>1){exitGrind(false,true);return}
    if(popNow){exitGrind(true)}}
  function exitGrind(jump,fell){const g=P.grind;P.grind=null;sfx&&sfx.grind&&sfx.grind(false);
    const name=(g.name==='bowl coping'||g.name==='coping'?'coping ':g.name==='table edge'?'table ':'')+g.type;
    add(name,Math.round(80+g.time*220));if(g.name==='bowl coping'&&g.time>2.5)onSecret&&onSecret('bowl');
    P.air=true;P.airT=.05;P.railLock=.36;P.vy=jump?8.2:fell?.5:2.2;P.startY=P.y;P.vert=false;P.spin=0;P.spinV=0;P.flip=null;P.grab=null;
    if(fell){bail("lost balance");return}P.h=P.vh;if(jump){sfx&&sfx.pop&&sfx.pop()}}
  /* ---------- look ---------- */

  function pose(dt){
    if(fall && P.bail<=0){fall.dispose();fall=null;}
    body.visible=!fall;
    fall?.step(dt);
    if(P.ry==null||P.air||P.grind||P.bail>0||Math.abs(P.ry-P.y)>.9)P.ry=P.y;else P.ry+=(P.y-P.ry)*(1-Math.exp(-38*dt));
    sk.position.set(P.x,P.ry,P.z);sk.rotation.set(0,-P.h-(P.air||P.grind?0:P.slide*.95),0);
    lean.rotation.set(P.roll*.9,0,P.pitch*.95,'YXZ');
    const c=P.crouch,air=P.air?1:0,t=performance.now()/1000;
    // legs bend with crouch, push kicks with the back foot
    const rolling=!air&&!P.grind&&!P.manual&&!P.bail;
    const bank=rolling?P.lean*clamp(P.sp/MAXV,0,1):0;
    P.kick=smooth(P.kick,rolling?Math.sin(P.push*PI):0,24,dt);
    lean.rotation.x+=bank*.13;
    legs.forEach((L,k)=>{const bend=.15+c*1.1;L.th.rotation.z=bend*(k?1:-1)*.5;L.sh.rotation.z=-bend*(k?1:-1)*.9;L.th.rotation.x=0});
    legs[0].th.rotation.x=-P.kick*.58;
    legs[0].th.rotation.z-=P.kick*.86;
    legs[0].sh.rotation.z-=P.kick*.26;
    hips.position.y=.82-c*.28-P.kick*.08;
    body.rotation.y=-bank*.17-P.slide*.22;
    torso.rotation.y=.98-bank*.24-P.kick*.42;
    head.rotation.y=-torso.rotation.y+bank*.32;
    head.rotation.z=-.13+c*.18;
    legs[0].th.rotation.x-=.09;legs[1].th.rotation.x=.09;
    torso.rotation.z=-c*.25-P.kick*.26+(P.manual?(P.manual.nose?.35:-.25)+P.bal*.3:0)+(P.grind?P.bal*.35:0);torso.rotation.x=P.grind?P.bal*.12:bank*.47;
    arms.forEach((A,k)=>{const s=k?1:-1;A.u.rotation.x=s*(.35+air*.7+(P.grind||P.manual?.52:0)+Math.abs(P.bal)*.23);A.u.rotation.z=.2+s*P.kick*.68;A.f.rotation.z=-.3});
    if(P.grab){const s=P.grab.name==='melon'||P.grab.name==='tailgrab'?-1:1;arms[1].u.rotation.z=-1.2*s;arms[1].u.rotation.x=.2;hips.position.y=.62;legs.forEach(L=>{L.th.rotation.z*=1.6;L.sh.rotation.z*=1.4})}
    body.position.y=.5+(P.air?.15:0);
    deck.rotation.set(0,0,0);deck.position.y=0;
    if(P.flip){const f=P.flip.t,ease=f*f*(3-2*f);deck.rotation.x=P.flip.sx*ease*TAU;deck.rotation.y=P.flip.sy*ease*TAU;deck.position.y=Math.sin(f*PI)*.12;body.position.y+=Math.sin(f*PI)*.25}
    if(P.grind){
      // The rider heading already turns across the rail for slides.
      const type=P.grind.type;
      if(type==='nosegrind'||type==='noseslide')lean.rotation.z-=.16;
      if(type==='5-0'||type==='tailslide')lean.rotation.z+=.16;
      if(type==='crooked'||type==='smith')deck.rotation.y=.32;
    }
    if(P.manual)lean.rotation.z+=P.manual.nose?-.22:.22;
    if(P.bail>0){const k=1-P.bail/1.4;body.rotation.z=-Math.min(1.3,k*5);body.position.y=.5-Math.min(.6,k*2);deck.position.x=Math.min(2.5,k*6);deck.rotation.z=k*3}else{body.rotation.z=0;deck.position.x=0;if(P.air&&!P.flip&&!P.vert)deck.rotation.z=.28*Math.sin(PI*Math.min(1,P.airT/.32))}
    const g=groundAt(P.x,P.z,P.y+.1,.2);shadow.position.set(P.x,(g>-1e8?g:P.y)+.03,P.z);shadow.rotation.z=-P.h;const hgt=Math.max(0,P.y-g);shadow.material.opacity=.35/(1+hgt*.3);
    if(P.landT>0)P.landT-=dt}
  function fx(dt){for(let k=0;k<SP;k++){if(spL[k]>0){spL[k]-=dt;spV[k*3+1]-=12*dt;spPos[k*3]+=spV[k*3]*dt;spPos[k*3+1]+=spV[k*3+1]*dt;spPos[k*3+2]+=spV[k*3+2]*dt;if(spL[k]<=0)spPos[k*3+1]=-500}else spPos[k*3+1]=-500}spG.attributes.position.needsUpdate=true;
    sfx&&sfx.roll&&sfx.roll(P.air||P.bail>0?0:Math.min(1,Math.abs(P.sp)/MAXV),!!P.grind);
    const t=performance.now()/1000;letters.forEach((L,i)=>{if(L.m.visible){L.m.position.y+=Math.sin(t*2+i)*.004;L.m.material.rotation=Math.sin(t+i)*.2}})}
  /* ---------- api ---------- */
  const api={root,sk,P,park,prepare,
    surface(x,z,y){return groundAt(U(x),U(z),U(y),.2)*S},
    get score(){return score},get best(){return best},
    reset(mode){mode=mode||P.mode;P.mode=mode;queued=null;combo.end=0;onCombo?.({text:'',bal:null});Object.assign(P,{travel:0,lean:0,drift:0,bal:0,slide:0,sliding:false,lastSlopeVy:0,spinV:0,landT:0,h:mode==='free'?-PI/2:0,vh:0,carve:0,push:0,kick:0,sp:0,vy:0,air:false,flip:null,grab:null,grind:null,manual:null,bail:0,spin:0,fakie:false,crouch:0,charge:0,jumpHeld:false,vert:false,pitch:0,roll:0});
      if(mode==='mega'){P.x=U(-1.68);P.z=U(1.395);P.y=11.8;P.sp=4}
      else if(mode==='free'){P.x=U(-1.55);P.z=U(.12);P.y=0;P.h=0}
      else{P.x=T.x-10;P.z=T.z+8.2;P.y=T.y}prevJump=false;
      letters.forEach(L=>L.m.visible=mode==='free'&&!L.got);roomBits.forEach(o=>o.visible=true);combo.list=[];combo.base=0;combo.mult=0;combo.open=false;sfx&&sfx.grind&&sfx.grind(false);pose(0)},
    update,
    cameraTarget(out){root.updateMatrixWorld(true);return sk.getWorldPosition(out)},
    // the camera follows the direction of travel; on vert it stays outside the ramp
    camHeading(){return P.air&&P.vert?P.launchH+PI:P.grind?P.vh:P.air?P.vh:P.travel},
    get speed(){return P.sp},get inAir(){return P.air},get grinding(){return !!P.grind},
    letters:()=>letters.filter(l=>l.got).map(l=>l.ch),
    light:null};
  const pl=new THREE.PointLight(0xffd9a0,.03,.9,2);pl.position.set(U(2.15)*S-.56,.652+.16,.1+.38);api.light=pl;scene.add(pl);
  api.reset('park');
  return api;
}
export {S as DIORAMA_SCALE};
