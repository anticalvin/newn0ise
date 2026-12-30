// A deliberately authored early-2000s room: floor pattern, wood/acoustic surfaces,
// curved furniture, lighting and glassware, all built from bounded native meshes.
// No external fetches and no global shader changes.
import * as THREE from 'three';
import { Bake, cel, rand } from './paint.js';
import { CHARLIES_SEATS, CHARLIES_SIDE_TABLES } from './charlies-layout.js';
const PI=Math.PI, TAU=2*PI, V=(x,y,z)=>new THREE.Vector3(x,y,z);
const MAT={wood:'#47342c',walnut:'#6e503e',dark:'#302b29',brass:'#a38a5f',edge:'#b59b6f',cloth:'#365455',burgundy:'#784e4c',black:'#24282a',cream:'#d5c6a4'};
function texture(card,w,h,base,draw,seed){return card(w,h,(c,W,H,r)=>{c.fillStyle=base;c.fillRect(0,0,W,H);draw(c,W,H,r);},seed);}
const line=(c,x,y,X,Y,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
const board=(b,w,h,d,c,at)=>b.box(w,h,d,c,{at});
function localChair(q){
 const b=new Bake(), lounge=q.kind==='lounge',w=lounge?.73:.62,d=lounge?.70:.60,h=q.h, col=lounge?MAT.cloth:MAT.burgundy;
 // Thick cushions with visible piping and sculpted rails. Exact support pad.
 b.box(w+.02,.12,d+.02,MAT.wood,{at:[0,h-.19,0]});
 b.box(w,.09,d,col,{at:[0,h-.09,0],edge:.043,low:lounge?'#24383b':'#513537'});
 for(const sx of [-1,1]) for(const sz of [-1,1]) b.tube([[sx*w*.47,0,sz*d*.45],[sx*w*.40,h-.20,sz*d*.39],[sx*w*.36,h-.09,sz*d*.36]],.033,MAT.wood,{seg:3,n:8});
 for(const sx of [-1,1]){
   b.tube([[sx*w*.42,h-.17,-d*.32],[sx*w*.42,h+.20,-d*.43],[sx*w*.36,h+.52,-d*.55]],.038,MAT.walnut,{seg:5,n:8});
   b.tube([[sx*w*.48,h-.04,d*.28],[sx*w*.48,h+.18,d*.21],[sx*w*.48,h+.20,-d*.42]],.033,MAT.walnut,{seg:6,n:8});
 }
 if(lounge){
   b.box(w*.94,.46,.18,col,{at:[0,h+.045,-d*.38],rot:[-.10,0,0],edge:.075,low:'#283a3c'});
   for(const sx of [-1,1])b.box(.115,.19,d*.82,col,{at:[sx*w*.415,h+.09,-d*.08],edge:.047,low:'#283a3c'});
   for(const s of [-1,1])b.tube([[s*w*.37,h+.10,-d*.48],[s*w*.39,h+.41,-d*.47],[s*w*.34,h+.50,-d*.38]],.008,'#78918a',{seg:5,n:6});
 } else b.box(w*.88,.37,.125,col,{at:[0,h+.06,-d*.41],rot:[-.11,0,0],edge:.05,low:MAT.dark});
 b.tube([[-w*.39,h+.47,-d*.45],[0,h+.53,-d*.46],[w*.39,h+.47,-d*.45]],.022,MAT.walnut,{seg:9,n:7});
 for(const s of [-1,1])b.tube([[s*w*.44,h-.026,d*.37],[0,h-.012,d*.40],[-s*w*.44,h-.026,d*.37]],.008,lounge?'#78918a':'#aa7772',{seg:8,n:5});
 return b;
}
function roundTable(b,x,z,r,h=.69){
 b.lathe([[r*.76,0],[r*.80,.032],[r*.70,.06],[.045,.10],[.042,h-.12],[.095,h-.065]],MAT.black,{at:[x,0,z],n:14});
 b.cyl(r,r,.055,MAT.walnut,{at:[x,h-.055,z],n:18,low:MAT.wood});
 b.add(new THREE.TorusGeometry(r-.008,.009,5,20),MAT.brass,{at:[x,h-.016,z],rot:[PI/2,0,0]});
}
function cup(b,x,y,z,r=.06,glass=false){const c=glass?'#91a8a1':'#c5bca5';b.lathe([[0,0],[r*.75,0],[r*.83,.015],[r,.12],[r*.93,.128],[r*.81,.125],[r*.68,.025],[0,.024]],c,{at:[x,y,z],n:14,low:glass?'#536a66':'#8a806d'});b.add(new THREE.TorusGeometry(r*.95,.004,5,16),c,{at:[x,y+.125,z],rot:[PI/2,0,0]});}
function bottle(b,x,y,z,i){
 const r=[.065,.085,.062,.092,.071][i%5],h=[.31,.27,.34,.23,.29,.25][i%6],c=['#586e62','#796544','#638080','#6c574e','#8b846e','#334f4c'][i%6],neck=h*.72;
 b.lathe([[0,0],[r*.78,0],[r,.022],[r,neck*.82],[r*.93,neck],[r*.42,neck+.026],[r*.38,h-.018],[r*.48,h],[r*.32,h],[0,h]],c,{at:[x,y,z],n:12,low:'#3b4640'});
 b.cyl(r*.46,r*.46,.024,i%3?MAT.brass:MAT.cream,{at:[x,y+h,z],n:10});
 // A real narrow wrap label. Keeps silhouettes different from the glass shoulder.
 b.add(new THREE.CylinderGeometry(r+.0015,r+.0015,h*.29,12,1,true),['#b4aa80','#9a8061','#8fa9a0','#c7b6a0'][i%4],{at:[x,y+h*.39,z],flat:false});
}
function speaker(b,x,y,z){
 b.box(.46,.85,.37,MAT.dark,{at:[x,y,z],edge:.052});b.box(.37,.72,.018,'#393d3b',{at:[x,y+.065,z-.198],edge:.03});
 for(const [yy,r] of [[y+.28,.143],[y+.67,.057]]){
   b.cyl(r,r,.018,MAT.black,{at:[x,yy,z-.213],rot:[PI/2,0,0],mid:true,n:18});
   b.cyl(r*.76,r*.80,.019,'#525652',{at:[x,yy,z-.224],rot:[PI/2,0,0],mid:true,n:16});
   b.add(new THREE.TorusGeometry(r,.012,6,20),MAT.brass,{at:[x,yy,z-.226]});
 }
 for(let i=0;i<6;i++)b.box(.36,.008,.01,'#1c1e20',{at:[x,y+.09+i*.018,z-.23]});
}
// UV-corrected arc mesh, only the vertical bar face. Existing collision stays fixed.
function curvedWood(scene,sky,card){
 const tex=texture(card,1024,160,'#72513b',(c,w,h,r)=>{
   const n=11;for(let i=0;i<n;i++){const x=i*w/n;c.fillStyle=['#75523c','#614737','#785841'][i%3];c.fillRect(x+1,0,w/n-2,h);c.strokeStyle='#40342b';c.lineWidth=3;c.strokeRect(x+7,8,w/n-14,h-16);c.strokeStyle='#957c55';c.lineWidth=1;c.strokeRect(x+11,12,w/n-22,h-24);}
   for(let i=0;i<200;i++){const x=r()*w,y=r()*h;line(c,x,y,x+(r()-.5)*3,Math.min(h,y+9+r()*44),r()>.5?'rgba(45,30,25,.14)':'rgba(195,156,100,.08)',1);}
 },74);
 const pos=[],uv=[],N=48,point=(a,y)=>[Math.sin(a)*5.738,y,-9.1+Math.cos(a)*5.738];
 for(let i=0;i<N;i++){const u=i/N,v=(i+1)/N,a=-.95+u*1.90,b=-.95+v*1.90,lo=.22,hi=.975;const A=point(a,lo),B=point(b,lo),C=point(b,hi),D=point(a,hi);pos.push(...A,...B,...C,...A,...C,...D);uv.push(u,0,v,0,v,1,u,0,v,1,u,1);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,cel({map:tex,side:THREE.DoubleSide,brush:.055},sky));mesh.name='charlies walnut panelling';mesh.receiveShadow=true;scene.add(mesh);
}
function rug(scene,sky,card,x,z,w,d,base,seed){
 const t=texture(card,512,384,base,(c,W,H,r)=>{
   for(let i=0;i<800;i++){const X=r()*W,Y=r()*H;line(c,X,Y,X+2,Y+3,r()>.5?'rgba(208,193,148,.12)':'rgba(18,23,25,.15)',1);}
   c.strokeStyle='#aa9470';c.lineWidth=5;c.strokeRect(9,9,W-18,H-18);c.strokeStyle='#514b44';c.lineWidth=2;c.strokeRect(18,18,W-36,H-36);
   for(let i=0;i<18;i++){const x=(i+.5)*W/18;for(const y of [25,H-25]){c.strokeStyle='#91836b';c.lineWidth=2;c.beginPath();c.moveTo(x-5,y);c.lineTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.closePath();c.stroke();}}
 },seed);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),cel({map:t,brush:.06},sky));m.name='Woven club carpet';m.rotation.x=-PI/2;m.position.set(x,.006,z);m.receiveShadow=true;scene.add(m);
}
export function charliesBackbar(P,card){
 const {b,scene,sky}=P;
 // Full joinery frame behind bottles, terminating below the aquarium's lower rim.
 b.box(10.25,1.32,.10,'#3e322a',{at:[0,1.39,-7.89]});
 for(const x of [-5.05,-3.36,-1.68,0,1.68,3.36,5.05]) b.box(.10,1.25,.53,MAT.walnut,{at:[x,1.42,-7.60]});
 for(const y of [1.48,2.11,2.69]){b.box(10.25,.095,.59,MAT.walnut,{at:[0,y,-7.48]});b.box(10.25,.024,.026,MAT.brass,{at:[0,y+.07,-7.157]});}
 for(let row=0;row<2;row++)for(let bay=0;bay<6;bay++){
   const x=-4.74+bay*1.68,y=row?2.205:1.575,z=-7.42;
   for(let i=0;i<5;i++)bottle(b,x+i*.245,y,z,(row*7+bay*3+i));
   if(row===0&&bay%2===1){cup(b,x+1.30,y,z,.06,true);cup(b,x+1.44,y,z,.055,true);}
 }
 // Little objects on the service counter, all within its existing solid footprint.
 for(const [x,z,k] of [[-2.35,-3.75,0],[-1.95,-3.61,1],[1.35,-3.50,2],[2.25,-3.80,3]]) {
   cup(b,x,1.12,z,.066+k*.006,k%2===1);
   b.cyl(.10,.10,.013,MAT.brass,{at:[x,1.12,z],n:16});
 }
 curvedWood(scene,sky,card);
}
export function charliesVenue(P,card,lamp){
 const {b,g,scene,sky}=P;
 // Ceiling coffers in a deliberately quieter fan; arch supports stay above headroom.
 // 28 short panels rather than a full set of exaggerated beams pointing off-screen.
 for(const z of [-5.35,-1.85,1.65,5.15]){
   b.box(20.9,.15,.20,MAT.wood,{at:[0,5.34,z]}); b.box(20.8,.038,.035,MAT.brass,{at:[0,5.31,z-.085]});
   for(const x of [-7.5,-3.75,0,3.75,7.5]){
     b.box(.15,.13,3.35,MAT.wood,{at:[x,5.35,z+1.68]});
   }
 }
 for(const sx of [-1,1]){
   b.box(.34,.28,15.5,MAT.wood,{at:[sx*10.62,5.11,0]});
   b.box(.09,.045,15.5,MAT.brass,{at:[sx*10.42,5.09,0]});
   // Wall-mounted lamps and ribs remain outside walkable space.
   for(const z of [-5.9,-2.7,2.7,6.7]){
     b.box(.10,.54,.25,MAT.brass,{at:[sx*10.80,2.65,z]});
     b.lathe([[.13,0],[.19,.06],[.13,.27],[.035,.30]],'#b3a594',{at:[sx*10.48,2.93,z],n:14});
     g.ball(.048,'#ffe0a1',{at:[sx*10.48,2.94,z],n:8,m:6});
   }
 }
 // Hero horseshoe canopy with welded curved crown and six bulbs above the counter.
 const curve=(R,y)=>Array.from({length:17},(_,i)=>{const a=-.91+i/16*1.82;return [Math.sin(a)*R,y,-9.1+Math.cos(a)*R];});
 b.tube(curve(6.01,4.73),.105,MAT.wood,{n:8,seg:32});b.tube(curve(6.03,4.58),.037,MAT.brass,{n:8,seg:32});
 for(let i=0;i<7;i++){
   const a=-.78+i*.26,x=Math.sin(a)*5.65,z=-9.1+Math.cos(a)*5.65;
   b.tube([[x,5.42,z],[x,4.74,z]],.023,MAT.black,{n:6,seg:3});
   b.lathe([[.04,.17],[.10,.11],[.24,-.07],[.22,-.10]],MAT.brass,{at:[x,4.60,z],n:18});
   g.ball(.07,'#ffe0ac',{at:[x,4.51,z],n:10,m:7});
 }
 lamp(scene,'#ffcf9e',2.2,[0,4.38,-3.7],7.0);
 // Two fully occupied conversation clusters and stage listening gallery.
 rug(scene,sky,card,-5.95,4.78,3.64,3.9,'#4d3435',31);
 rug(scene,sky,card,-1.25,4.78,3.64,3.9,'#414944',32);
 rug(scene,sky,card,3.45,1.95,4.14,2.1,'#39484c',48);
 for(const x of [-5.95,-1.25]) {
   for(let i=0;i<3;i++){
     const cx=x+(i-1)*1.01;
     b.box(.99,.115,.88,'#754c48',{at:[cx,.385,6.35],edge:.047,low:'#4f3433'});
     b.box(.99,.66,.14,'#784b49',{at:[cx,.54,6.80],edge:.06,low:'#4b3334'});
     b.tube([[cx-.44,.48,5.93],[cx,.49,5.91],[cx+.44,.48,5.93]],.009,'#a8786e',{seg:6,n:6});
     for(const xx of [-.31,.31])b.ball(.022,'#4b2c2f',{at:[cx+xx,.90,6.716],scale:[1,1,.42],n:8,m:6});
   }
 }
 for(const q of CHARLIES_SEATS){
   const B=localChair(q),m=B.mesh(P.solid);m.position.set(q.x,0,q.z);m.rotation.y=q.yaw;m.name=q.id;scene.add(m);
 }
 for(const q of CHARLIES_SIDE_TABLES){roundTable(b,q.x,q.z,q.r,.65);cup(b,q.x,.65,q.z,.048,true);}
 // An actual stage deck map: narrow oiled boards with seams and restrained
 // grain. The old teal cylinder becomes the stage apron, not a mint platform.
 const deck=texture(card,512,512,'#6e5340',(c,w,h,r)=>{
   for(let i=0;i<24;i++){const x=i*w/24;c.fillStyle=['#735842','#644b3b','#82634b','#5a453a'][i%4];c.fillRect(x+1,0,w/24-2,h);line(c,x,0,x,h,'#40362e',1);for(let j=0;j<3;j++){const y=(j+.38*(i%3))*h/3;line(c,x,y,x+w/24,y,'#4c3a30',1);}}
   for(let i=0;i<170;i++){const x=r()*w,y=r()*h;line(c,x,y,x+(r()-.5)*1.4,y+r()*72,'rgba(40,29,24,.10)',1);}
 },49);
 const platform=new THREE.Mesh(new THREE.CircleGeometry(2.13,48),cel({map:deck,brush:.06},sky));platform.rotation.x=-PI/2;platform.position.set(6,.362,5.5);platform.receiveShadow=true;platform.name='Charlie’s oiled stage deck';scene.add(platform);
 // Stage equipment sits wholly on supported stage floor. No new gameplay state.
 for(const q of [[5.0,7.0],[7.0,7.0]])speaker(b,q[0],.35,q[1]);
 lamp(scene,'#ffcf9e',2.0,[-5.95,2.90,4.75],4.5);
 lamp(scene,'#f3c99d',2.0,[-1.25,2.90,4.75],4.5);
 lamp(scene,'#b1c8c6',1.25,[3.45,3.4,2.5],5);
 // Each TV receives its own real bezel/dial/grille in the mounting face. The
 // original large television opening remains its exact size/position.
 const tv=(z,y,w,h)=>{
   const x=10.29,center=y+h*.49,screenW=w*.73,screenH=h*.70;
   // Actual inset aperture frame, not a full board covering the virtual screen.
   for(const sz of [-1,1])b.box(.052,screenH+.095,.055,MAT.wood,{at:[x-.035,center-screenH/2,z+sz*(screenW/2+.02)]});
   for(const yy of [center-screenH/2,center+screenH/2])b.box(.052,.045,screenW+.09,MAT.wood,{at:[x-.035,yy,z]});
   b.cyl(.05,.05,.038,MAT.brass,{at:[x-.055,y+.12,z+w*.43],rot:[0,0,PI/2],n:10,mid:true});
   for(let i=0;i<4;i++)b.box(.014,.012,.17,MAT.black,{at:[x-.055,y+.06+i*.023,z-w*.30]});
 };
 for(const a of [[-3.2,0,1.6,1.3],[-3.1,1.35,1.3,1.1],[-3.3,2.5,1.5,1.2],[-4.8,0,1.4,1.1],[-4.7,1.15,1.2,1.0],[3.2,0,1.6,1.2],[3.15,1.25,1.4,1.2],[3.3,2.5,1.2,1.0],[-1.2,3.95,1.3,1.0],[.9,3.95,1.5,1.1]])tv(...a);
}
