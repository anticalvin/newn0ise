// Native CRT modeling layer. Core Film supplies room architecture and physics;
// the 61 actual local channel screens use the original Screens compositor.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Bake, cel } from './paint.js';
import { BROADCAST_SCREENS, BROADCAST_SEATS } from './broadcast.js';
const PI=Math.PI,TAU=2*PI;
export function curvedCRT(w,h){
 const p=[],uv=[],ix=[],n=12;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/n,x=2*u-1,y=2*v-1;
   // Rounded soft corners, convex actual glass. UV maps stay intact.
   p.push(x*w*.5*Math.sqrt(1-.085*Math.pow(y,8)),y*h*.5*Math.sqrt(1-.085*Math.pow(x,8)),.025+.057*(1-x*x)*(1-y*y));uv.push(u,v);
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function cabinet(w,h,d,variant=0,style='rack'){
 const b=new Bake(),wood=style==='wood',body=wood?'#675342':['#353637','#494a4a','#59615d','#414c50'][variant%4],border='#252b2c',metal='#79776c';
 b.box(w+.32,h+.32,d,body,{at:[0,-(h+.32)/2,-d/2-.05],edge:.095,low:wood?'#3b332e':'#242a2e'});
 // Four rails physically delimit the aperture; black surround sits behind glass.
 const bezelW=w+.085,bezelH=h+.085;
 for(const k of [-1,1]){
   b.box(.095,bezelH,.056,border,{at:[k*(w/2+.035),-bezelH/2,-.022],edge:.022});
   b.box(bezelW,.070,.056,border,{at:[0,k*(h/2+.035)-.035,-.022],edge:.017});
 }
 // Real fitted lower fascia with tuner dial/status holes and molded speaker slots.
 b.box(w+.20,.095,.063,wood?'#3c3830':'#414747',{at:[0,-h/2-.14,-.030],edge:.014});
 for(let i=0;i<5;i++)b.box(.048,.018,.017,'#171d21',{at:[-w*.30+i*.063,-h/2-.103,.011]});
 for(const [x,r] of [[w*.29,.037],[w*.38,.052]]){
   b.cyl(r,r,.041,metal,{at:[x,-h/2-.088,.022],rot:[PI/2,0,0],mid:true,n:16});
   b.cyl(r*.67,r*.67,.046,'#343c3e',{at:[x,-h/2-.088,.025],rot:[PI/2,0,0],mid:true,n:12});
   b.box(.012,.042,.008,'#c7b992',{at:[x,-h/2-.09,.054]});
 }
 b.ball(.010,variant%4===0?'#ba6d4e':'#749b8c',{at:[w*.47,-h/2-.086,.035],n:7,m:5});
 // Vented side walls and rear ridges: real depth is visible between the racks.
 for(const s of [-1,1])for(let i=0;i<5;i++)b.box(.016,.038,d*.40,border,{at:[s*(w+.32)/2,-h*.16+i*.064,-d*.58]});
 for(const s of [-1,1])b.box(.085,.044,.22,'#24282b',{at:[s*w*.36,-(h+.32)/2-.042,-d*.46]});
 return b.mesh(new THREE.MeshBasicMaterial(),{cast:false,receive:false});
}
function addBaked(list,b){if(!b.parts.length)return;const q=b.mesh(new THREE.MeshBasicMaterial());list.push(q.geometry);q.material.dispose();}
function furniture(p,list){
 const b=new Bake(),wood='#5c4b3e',iron='#313a3b',brass='#a79a78',hide='#6d4646';
 // Full padded backs and curved thin frames over the existing physical pads.
 for(const q of BROADCAST_SEATS){
   const {x,z}=q;
   for(const s of [-1,1]){
     b.tube([[x+s*.30,.08,z-.30],[x+s*.30,.39,z-.25],[x+s*.29,.79,z+.30]],.032,wood,{seg:7,n:8});
     b.tube([[x+s*.34,.42,z-.27],[x+s*.34,.65,z-.10],[x+s*.34,.69,z+.26]],.035,wood,{seg:8,n:7});
   }
   b.box(.72,.09,.69,hide,{at:[x,.38,z],edge:.04,low:'#483433'});
   b.box(.64,.43,.13,hide,{at:[x,.53,z+.28],edge:.052,low:'#4b3235'});
   b.tube([[x-.29,.455,z-.307],[x,.458,z-.317],[x+.29,.455,z-.307]],.008,'#b47a68',{n:6,seg:10});
 }
 // The control surface is physically supported by the Film console base.
 for(let i=0;i<10;i++){
   const x=-1.07+i*.24;
   b.box(.12,.024,.26,'#363e3c',{at:[x,1.085,-4.98]});
   b.box(.026,.055,.055,brass,{at:[x,1.109,-5.01+(i%3)*.041]});
   b.cyl(.044,.044,.030,i%3?'#55615b':'#b6a476',{at:[x,1.085,-5.21],n:12});
 }
 for(const x of [-.89,.89]){
   b.cyl(.13,.13,.055,iron,{at:[x,1.084,-5.50],n:18});
   b.cyl(.102,.111,.045,brass,{at:[x,1.139,-5.50],n:18});
 }
 b.box(.48,.28,.43,'#4d5248',{at:[-6.47,.96,-4.08],edge:.04});
 // Cables bundled with real 3D curves overhead, away from head clearance.
 for(const s of [-1,1]){
   for(let i=0;i<6;i++){
     const x=s*(8.91-i*.075);
     b.tube([[x,6.20,9.5],[x,6.37,5.5],[x,6.27,.8],[x,6.38,-5.1],[x,6.07,-9.7]],.022,i%2?'#815445':'#363f43',{seg:22,n:5});
   }
   for(const z of [-8.6,-6.17,-3.74,-1.31,1.12,3.55,5.98]){
     b.tube([[s*9.12,6.20,z],[s*9.01,5.79,z+.11],[s*9.05,5.37,z+.22]],.027,'#665849',{n:6,seg:8});
   }
 }
 // The signal loom is suspended over the listening floor, never an
 // obstruction. Concentric aged copper hoops and ceramic junctions form a
 // distinctive cathedral-like silhouette against the surrounding screens.
 const ring=(r,y)=>Array.from({length:49},(_,i)=>{const a=i/48*TAU;return [Math.cos(a)*r,y,Math.sin(a)*r+1.1];});
 for(const [r,y,rr,col] of [[3.25,5.35,.095,'#51463a'],[3.13,5.23,.033,'#a2825c'],[2.57,5.42,.070,'#364346']])b.tube(ring(r,y),rr,col,{n:7,seg:64});
 for(let i=0;i<12;i++){
   const a=i/12*TAU,x=Math.cos(a)*3.17,z=1.1+Math.sin(a)*3.17;
   b.tube([[x,6.50,z],[x,5.40,z]],.029,'#373c3e',{n:6,seg:4});
   b.tube([[Math.cos(a)*2.55,5.42,1.1+Math.sin(a)*2.55],[x,5.35,z]],.035,'#78634e',{n:6,seg:4});
   b.cyl(.105,.13,.13,'#766955',{at:[x,5.11,z],n:12});
   b.ball(.022,i%3===0?'#b46b57':'#83a49a',{at:[x,5.10,z],n:8,m:6});
 }
 // A flush dark conductor inlay beneath the loom, physical mats can stay
 // matte while the tiny brass line catches the practical light.
 for(const s of [-1,1]){
   b.box(.027,.008,16.5,'#a28b65',{at:[s*1.20,.010,.7],edge:0});
   b.box(.18,.009,16.5,'#2b3436',{at:[s*1.34,.005,.7],edge:0});
 }
 // Principal Mainframe television uses the existing portal. A real deep case
 // surrounds it but no surface is put over its portal texture.
 for(const s of [-1,1])b.box(.22,2.60,.58,'#413a35',{at:[s*1.96,.90,-10.92],edge:.065});
 for(const y of [.78,3.50])b.box(4.11,.22,.58,'#413a35',{at:[0,y,-10.92],edge:.06});
 for(const s of [-1,1])b.cyl(.11,.11,.06,brass,{at:[s*1.86,.96,-10.59],rot:[PI/2,0,0],mid:true,n:18});
 addBaked(list,b);
}
export function decorateBroadcast(P){
 const list=[];if(P.portals.main)P.portals.main.u.c.value.set('#234b51');
 for(const [i,q] of BROADCAST_SCREENS.entries()){
   const e=P.glass.list[i];if(!e)continue;
   const g=curvedCRT(q.w,q.h),m=cel({map:e.s.t,clean:true,glow:q.style==='console'?.50:i%5===0?.14:.32,brush:0},P.sky);
   e.q.geometry=g;e.q.material=m;e.m=m;P.own.push(g,m);
   const depth=q.style==='console'?.36:.63,case_=cabinet(q.w,q.h,depth,i,q.style),a=q.yaw*PI/180;
   case_.geometry.rotateY(a);case_.geometry.translate(q.x,q.y,q.z);list.push(case_.geometry);case_.material.dispose();
 }
 furniture(P,list);
 const geometry=mergeGeometries(list,false);list.forEach(g=>g.dispose());if(geometry){
   const m=cel({vertex:true,brush:.025},P.sky),mesh=new THREE.Mesh(geometry,m);mesh.name='CH90 / sixty-one sculpted CRTs and control furniture';mesh.receiveShadow=true;P.scene.add(mesh);P.own.push(geometry,m);
 }
 // Actual broad cabinet enclosure collision; aligns with shared manifest while
 // leaving each portal/console approach and central path open.
 for(const s of [-1,1]){
   P.world.createCollider(P.R.ColliderDesc.cuboid(.62,3.18,10.38).setTranslation(s*9.22,3.18,0),P.fixed);
   P.world.createCollider(P.R.ColliderDesc.cuboid(4.04,3.12,.62).setTranslation(s*5.49,3.12,-10.10),P.fixed);
 }
}
