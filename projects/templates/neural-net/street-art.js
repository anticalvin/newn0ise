// Sulphur Street, revision 3: original authored matte city surfaces and a
// handful of existing physical AFTER/LINE assets. No new world or teleport.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Bake, cel, C, rand} from './paint.js';
import {loadAfterLine} from './afterline-film.js';
const PI=Math.PI, TAU=PI*2, cream='#d5c8a7', ink='#242b32';
const color=(c,k)=>'#'+C(c).multiplyScalar(k).getHexString();
function plane(P,w,h,map,xyz,rot,repeat,opts={}){
 if(repeat){map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(...repeat);}
 const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cel({map,brush:.035,...opts},P.sky));q.position.set(...xyz);q.rotation.set(...rot);q.receiveShadow=true;P.scene.add(q);return q;
}
function strokes(c,w,h,r,colors,n=180){for(let i=0;i<n;i++){const x=r()*w,y=r()*h;c.strokeStyle=colors[i%colors.length];c.globalAlpha=.10+r()*.14;c.lineWidth=.6+r()*3;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*32,y+(r()-.5)*35);c.stroke();}c.globalAlpha=1;}
export function streetGround(P,card){
 const d=card(512,512,(c,w,h,r)=>{
   c.fillStyle='#454a4d';c.fillRect(0,0,w,h);
   // Tarmac aggregate in two size bands; not a magnified photo or a blanket gloss.
   for(let i=0;i<24000;i++){const x=r()*w,y=r()*h,k=.55+r()*1.7;c.fillStyle=['#303639','#747572','#696963','#4f5354','#292e32'][i%5];c.globalAlpha=.25+r()*.6;c.fillRect(x,y,k,k*(.6+r()));}
   c.globalAlpha=1;strokes(c,w,h,r,['#76716a','#282f34','#333c41'],340);
   for(let i=0;i<12;i++){const x=r()*w,y=r()*h;c.fillStyle='#2e3437';c.globalAlpha=.15;c.beginPath();c.ellipse(x,y,16+r()*64,9+r()*28,r()*PI,0,TAU);c.fill();}c.globalAlpha=1;
 },141);
 plane(P,9.2,80,d,[0,.001,0],[-PI/2,0,0],[3,22]);
 const paving=()=>card(512,512,(c,w,h,r)=>{
   c.fillStyle='#383b3b';c.fillRect(0,0,w,h);const rows=5,cols=5,W=w/cols,H=h/rows;
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const X=x*W,Y=y*H,k=.79+r()*.27;c.fillStyle=color('#8c8778',k);c.fillRect(X+2,Y+2,W-4,H-4);c.fillStyle='rgba(215,207,184,.24)';c.fillRect(X+2,Y+2,W-4,2);c.fillRect(X+2,Y+2,2,H-4);c.fillStyle='rgba(41,38,36,.22)';c.fillRect(X+3,Y+H-5,W-6,2);}
   strokes(c,w,h,r,['#4c5150','#a59b85','#635f55'],320);
 },175);
 plane(P,4.6,80,paving(),[6.8,.161,0],[-PI/2,0,0],[1.5,26]);plane(P,13,80,paving(),[-11,.161,0],[-PI/2,0,0],[4.3,26]);
 // Discrete old paint, repaired seams and actual drain bars sit flush, below shoes.
 for(let z=-29;z<=34;z+=6.8)P.b.box(.14,.006,3.1,'#bcb39a',{at:[0,.004,z],edge:0});
 for(const s of [-1,1]){ P.b.box(.17,.008,79,'#3c4141',{at:[s*4.36,.002,0],edge:0});
   for(let z=-30;z<37;z+=4.1){P.b.box(.29,.006,.052,'#625d50',{at:[s*4.62,.164,z],edge:0});}
   for(const z of [-28,-5,16,31]){P.b.box(.38,.009,.95,'#24292b',{at:[s*4.18,.006,z],edge:0});for(let i=0;i<9;i++)P.b.box(.34,.012,.035,'#645f52',{at:[s*4.18,.012,z-.4+i*.1],edge:0});}
 }
 for(const [x,z,length,side] of [[-3.1,17,3.5,1],[1.9,7.5,2.6,-1],[-1.4,-15,4.1,1],[2.4,-25,3.2,-1]]){
   const seg=[];for(let i=0;i<6;i++)seg.push([x+side*Math.sin(i*1.6)*.15,.012,z+i*length/5]);
   P.b.tube(seg,.012,'#262b2d',{seg:16,n:3}); // narrow tar repair, not collision geometry
 }
}
const FACADES=['brick','tile','stucco','sheet','brick','stucco'];
export function streetFacade(P,card,{side,z0,z1,H,baseY,col,bend}){
 const w=z1-z0,h=H-baseY,k=Math.abs(Math.round(z0*7+side*19))%FACADES.length,kind=FACADES[k],t=card(384,768,(c,W,D,r)=>{
   c.fillStyle=color(col,.91);c.fillRect(0,0,W,D);
   if(kind==='brick'){const bw=W/(w/.48),bh=D/(h/.31);for(let y=0;y<D/bh;y++)for(let x=-1;x<W/bw;x++){const a=(x+(y%2)*.5)*bw,b=y*bh;c.fillStyle=color(col,.83+r()*.29);c.fillRect(a+1,b+1,bw-2,bh-2);c.fillStyle='rgba(225,202,169,.13)';c.fillRect(a+1,b+1,bw-2,.8);}}
   else if(kind==='tile'){const bw=W/(w/.47),bh=D/(h/.47);for(let y=0;y<D/bh;y++)for(let x=0;x<W/bw;x++){c.fillStyle=color(col,.8+r()*.28);c.fillRect(x*bw+1,y*bh+1,bw-2,bh-2);c.fillStyle='rgba(214,216,186,.14)';c.fillRect(x*bw+2,y*bh+2,bw-3,1);}}
   else if(kind==='sheet'){for(let x=0;x<W;x+=6){c.fillStyle=color(col,.76+r()*.18);c.fillRect(x,0,2,D);c.fillStyle='rgba(190,190,177,.12)';c.fillRect(x+2,0,1,D);}}
   // Every facade has gravity: eaves, narrow pilasters, run-off and bottom damp.
   for(let i=0;i<18;i++){const x=r()*W;c.fillStyle='rgba(37,39,38,.10)';c.fillRect(x,r()*D*.3,1+r()*4,D*.42+r()*D*.35);}
   strokes(c,W,D,r,[color(col,.6),color(col,1.38),'#6a6259'],310);
   const gradient=c.createLinearGradient(0,D*.66,0,D);gradient.addColorStop(0,'rgba(45,38,34,0)');gradient.addColorStop(1,'rgba(34,31,32,.55)');c.fillStyle=gradient;c.fillRect(0,D*.66,W,D*.34);
   c.fillStyle='rgba(38,35,31,.16)';c.fillRect(0,0,9,D);c.fillRect(W-9,0,9,D);
 },Math.round(z0*7+side*19)&65535);
 const geo=new THREE.PlaneGeometry(w,h,Math.max(4,Math.ceil(w)),Math.max(14,Math.ceil(h/1.1)));
 geo.rotateY(-side*PI/2);geo.translate(side*8.956,baseY+h/2,(z0+z1)/2);
 const pos=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);bend(v);pos.setXYZ(i,v.x,v.y,v.z);}geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,cel({map:t,brush:.025},P.sky));m.receiveShadow=true;P.scene.add(m);
 // Physical bands/edge posts follow the original lean curve, but no sidewalk obstruction.
 for(const z of [z0+.12,z1-.12])P.b.box(.12,h,.16,color(col,.68),{at:[side*8.94,baseY,z],seg:[1,14,1],bend,edge:0});
}
const type=(c,words,x,y,px,max,color)=>{c.fillStyle=color;c.font='700 '+px+'px "Century Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(words,x,y,max);};
const shopNames=['LATE / EDITION','PAPER & CLOCK','STATIC SUPPLY','NIGHT LETTERS','SUNDAY SIGNAL','HOUSE OF RELAYS','FAR SIDE','AFTER HOURS','SOFT SIGNAL','BLUE STAIR','TAPE & TONE'];
export function streetFalseShop(P,card,{side,z0,z1,col,index}){
 const w=z1-z0,zc=(z0+z1)/2,sg=card(512,96,(c,W,H)=>{c.fillStyle='#243233';c.fillRect(0,0,W,H);c.fillStyle=col;c.fillRect(6,6,W-12,H-12);c.strokeStyle=cream;c.lineWidth=3;c.strokeRect(10,10,W-20,H-20);type(c,shopNames[index%shopNames.length],W/2,H*.52,50,W*.91,cream);},23+index);
 plane(P,Math.min(w*.73,5.2),.51,sg,[side*8.84,3.48,zc],[0,-side*PI/2,0],null,{clean:true,glow:.16});
 // Shop-window print: set back in original window boundary; variable stock doesn't pretend to be an enterable room.
 const stock=card(512,256,(c,W,H,r)=>{c.fillStyle=['#635d50','#536164','#676354'][index%3];c.fillRect(0,0,W,H);const cols=['#7a413b','#93a099','#b9a574','#405758','#6b5652'];for(let y=1;y<4;y++){c.fillStyle='#363734';c.fillRect(0,y*H/4,W,6);for(let i=0;i<12;i++){const x=i*W/12,ht=15+r()*42;c.fillStyle=cols[Math.floor(r()*cols.length)];c.fillRect(x+7,y*H/4-ht,9+r()*17,ht);c.fillStyle='#b8aa8a';c.fillRect(x+8,y*H/4-ht+5,9,3);}}c.fillStyle='rgba(210,205,180,.08)';c.fillRect(0,0,W,H);},199+index);
 plane(P,w*.56,2.07,stock,[side*8.88,1.9,zc+w*.13],[0,-side*PI/2,0],null,{glow:.08});
}
export function streetShopFront(P,d,card){
 const s=d.side,center=(d.z0+d.z1)/2,w=d.z1-d.z0;
 // Canopy has shallow rolled sections, a hanging hem and mounting rails, entirely above the existing walk-through opening.
 const span=w-.7,begin=center-span/2;
 for(let i=0;i<12;i++){const z=begin+(i+.5)*span/12,c=i%2?color(d.sign,.81):'#b1a58a';
   P.b.shape([[0,0],[.35,-.08],[.8,-.25],[1.24,-.35],[1.28,-.45],[0,-.13]],span/12,c,{at:[s*8.93,3.94,s>0?z+span/24:z-span/24],rot:[0,s>0?PI:0,0],low:color(c,.62)});
 }
 for(const z of [begin,center,begin+span])P.b.tube([[s*8.88,3.92,z],[s*8.32,3.72,z],[s*7.67,3.47,z]],.035,'#515352',{seg:8,n:7});
 P.b.box(.11,.09,span+.12,'#756c56',{at:[s*7.65,3.46,center]});
 // Window panel headers and little address placards, never across a live doorway.
 for(const z of [d.z0+.45,d.z1-.45]){P.b.box(.15,.50,.33,'#524e40',{at:[s*8.84,2.15,z]});P.g.box(.08,.21,.19,'#dcc49b',{at:[s*8.72,2.30,z],low:'#a18862'});}
 const badge=card(256,96,(c,W,H)=>{c.fillStyle='#2a3434';c.fillRect(0,0,W,H);type(c,d.style==='tea'?'TEA & STEAM':d.style==='print'?'PRINT / READ':'PARTS / TUNING',W/2,H/2,34,W*.9,cream);},16);
 plane(P,1.2,.36,badge,[s*8.80,2.85,d.z1-.92],[0,-s*PI/2,0],null,{clean:true,glow:.1});
}
export const STREET_REPLACEMENTS=Object.freeze([
 {id:'AL09_market_display',at:[7.7,.16,-12.4],turn:-PI/2,scale:1,foot:[.75,1.25],name:'news-kiosk'},
 {id:'AL12_fan_planter',at:[7.2,.16,9.6],turn:PI/2,scale:.68,foot:[.42,.42],name:'repair-planter'},
]);
export function streetAssetArt(P,fallbacks,load=loadAfterLine){
 let cancelled=false;const root=new THREE.Group(),stats={loaded:0,triangles:0,failed:0};P.scene.add(root);
 const dispose=g=>g.traverse(o=>{o.geometry?.dispose?.();o.material?.dispose?.();});
 // Keep the old complete object visible until a single bounded asset is decoded.
 const ready=Promise.all(STREET_REPLACEMENTS.map(async q=>{try{
    const art=await load(q.id);if(cancelled)return;const b=new Bake(),writer={mat:null,pos:[],nrm:[],use(mat){this.flush();this.mat=mat;},tri(a,c,d,an,cn,dn){this.pos.push(...a,...c,...d);this.nrm.push(...an,...cn,...dn);},flush(){if(!this.pos.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nrm,3));const c=new THREE.Color().setRGB(...this.mat.color,THREE.SRGBColorSpace);b.add(g,c,{flat:false,low:c.clone().multiplyScalar(.78)});g.dispose();this.pos=[];this.nrm=[];}};
    art.draw(writer);writer.flush();if(b.tris!==art.tris)throw Error('authored triangle mismatch');
    const m=b.mesh(cel({vertex:true,brush:.045},P.sky));m.name=q.name;m.position.set(...q.at);m.rotation.y=q.turn;m.scale.setScalar(q.scale);m.updateMatrixWorld(true);
    // Whole plant leaf overhang is deliberately non-solid; its actual pot fits the old bin proxy.
    const bounds=new THREE.Box3().setFromObject(m);if(q.name==='news-kiosk'&&(bounds.min.x<q.at[0]-q.foot[0]-.01||bounds.max.x>q.at[0]+q.foot[0]+.01||bounds.min.z<q.at[2]-q.foot[1]-.01||bounds.max.z>q.at[2]+q.foot[1]+.01)){dispose(m);throw Error('kiosk outside existing collision');}
    root.add(m);fallbacks[q.name].visible=false;stats.loaded++;stats.triangles+=art.tris;
 }catch(e){if(!cancelled){stats.failed++;console.warn('Neural-Net street art:',String(e?.message||e).slice(0,100));}}}));
 return {ready,stats,dispose(){cancelled=true;root.removeFromParent();dispose(root);}};
}

// Art Deco lower facade around the existing Charlie's round windows and real portal.
export function streetCharlieFront(P,card){
 const zc=3.2,x=9,w=12.4;
 const panel=card(768,384,(c,W,H,r)=>{c.fillStyle='#503a40';c.fillRect(0,0,W,H);for(let y=0;y<8;y++)for(let x=0;x<24;x++){c.fillStyle=color('#69444a',.72+r()*.32);c.fillRect(x*32+1,y*45+1,30,43);}c.fillStyle='#3e3735';c.fillRect(0,H*.82,W,H*.18);c.fillStyle='#80735c';c.fillRect(0,H*.81,W,4);strokes(c,W,H,r,['#957468','#3b3837','#8f785f'],180);},912);
 plane(P,w,3.85,panel,[8.96,2.08,zc],[0,-PI/2,0],null,{brush:.025});
 // Round bronze window collars, dark recess and restrained glints around the original glass.
 for(const z of [zc-4.1,zc+4.1]){
   for(const [r,t,c] of [[1.49,.09,'#322c2d'],[1.40,.055,'#aa9470'],[1.34,.024,'#4a4440']]){
     P.b.add(new THREE.TorusGeometry(r,t,7,36),c,{at:[8.62,2.05,z],rot:[0,-PI/2,0],low:color(c,.58)});
   }
   P.b.box(.14,.09,2.28,'#715d48',{at:[8.68,.94,z]});
 }
 // Repeated slender flutes, but never across the portal or circular window.
 for(const z of [zc-6.0,zc-2.05,zc+2.05,zc+6.0]){
   P.b.box(.19,3.83,.37,'#3e3a37',{at:[8.83,.16,z],low:'#272b30'});
   for(let j=-2;j<=2;j++)P.b.cyl(.027,.027,3.28,'#8b7860',{at:[8.68,.38,z+j*.066],n:7});
   P.b.box(.28,.13,.46,'#8a7356',{at:[8.8,.23,z]});P.b.box(.25,.14,.46,'#8a7356',{at:[8.8,3.73,z]});
 }
 // Shallow rounded marquee: copper soffit, actual ribs and warm practical bulbs.
 const n=18,sp=7.05;
 for(let i=0;i<n;i++){const z=zc-sp/2+(i+.5)*sp/n,front=7.6+.20*((z-zc)/(sp/2))**2;
   P.b.box(8.85-front,.11,sp/n+.015,'#54473e',{at:[(8.85+front)/2,3.98,z],edge:.018});
   P.b.box(.12,.18,sp/n+.016,i%2?'#8f704a':'#a18a62',{at:[front,3.99,z],edge:.02});
   if(i%2===0)P.g.ball(.058,'#dbc295',{at:[front+.09,3.93,z],n:8,m:6});
 }
 // Existing full-height door leaves remain below their old 2.86m lintel.
 P.b.box(.15,.08,2.4,'#9b8058',{at:[8.45,2.95,3]});
 const sign=card(400,90,(c,W,H)=>{c.fillStyle='#353b37';c.fillRect(0,0,W,H);c.strokeStyle='#a89770';c.lineWidth=3;c.strokeRect(5,5,W-10,H-10);type(c,'LISTEN  /  CH 05',W/2,H*.53,39,W*.9,cream);},114);
 plane(P,1.63,.38,sign,[8.59,3.48,3],[0,-PI/2,0],null,{clean:true,glow:.07});
}
// Elevated public information structures: tactile steel and suspended lettering,
// with no posts or overhead structure below a moving avatar.
export function streetOverhead(P,card){
 const gantries=[{z:18.6,label:'S U L P H U R   /   0 1',sub:'CHARLIE’S  •  CITY  •  GLASS JAW',color:'#315158',y:5.75},{z:-8,label:'S U L P H U R   /   0 1',sub:'COIL & KETTLE  •  AFTERPRINT',color:'#543f3b',y:6.12}];
 for(const q of gantries){const {z,y}=q;
   P.b.tube([[-8.8,y+.9,z],[-4.1,y+.32,z],[0,y+.15,z],[4.1,y+.32,z],[8.8,y+.9,z]],.075,'#4d5556',{seg:25,n:7});
   P.b.tube([[-8.8,y+1.48,z],[-4.1,y+.72,z],[0,y+.57,z],[4.1,y+.72,z],[8.8,y+1.48,z]],.045,'#776c5b',{seg:25,n:7});
   for(let x=-7.8;x<8;x+=1.4)P.b.tube([[x,y+.18+.62*(Math.abs(x)/8.8)**1.7,z],[x+.66,y+.6+.9*(Math.abs(x)/8.8)**1.7,z]],.027,'#5a5e5d',{seg:3,n:5});
   for(const s of [-1,1]){P.b.box(.2,.45,.27,'#605d53',{at:[s*8.82,y+.82,z]});P.b.tube([[s*2.25,y+.24,z],[s*2.25,y-.18,z]],.026,'#766b54',{seg:3,n:5});}
   P.b.box(5.25,.78,.15,'#3e4541',{at:[0,y-.82,z],edge:.035});
   const t=card(1024,168,(c,W,H)=>{c.fillStyle=q.color;c.fillRect(0,0,W,H);c.strokeStyle='#a19b7d';c.lineWidth=6;c.strokeRect(8,8,W-16,H-16);type(c,q.label,W/2,H*.37,80,W*.92,'#ddd1ae');type(c,q.sub,W/2,H*.77,36,W*.9,'#bcaa82');},31);
   for(const s of [-1,1])plane(P,5.08,.64,s===1?t:t.clone(),[0,y-.43,z+s*.081],[0,s===1?0:PI,0],null,{clean:true,glow:.09});
 }
}

// Existing room wall dimensions, doors, glass and collision stay in the original plan.
// Directional UVs reflect metre-sized courses and grout rather than stretching one image.
export function streetRoomWalls(P,d,card){
 const colors=d.style==='tea'?['#815e48','#574436','#bd9a76']:d.style==='print'?['#62616a','#414b58','#a3a092']:['#5b7071','#384e53','#879b98'];
 const t=card(512,512,(c,W,H,r)=>{
   c.fillStyle=colors[1];c.fillRect(0,0,W,H);const rows=d.style==='repair'?7:10,cols=d.style==='repair'?7:6,bw=W/cols,bh=H/rows;
   for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){const x=(i+(d.style==='repair'?0:(j%2)*.5))*bw,y=j*bh;c.fillStyle=color(colors[0],.72+r()*.40);c.fillRect(x+2,y+2,bw-4,bh-4);c.fillStyle=color(colors[2],.9);c.globalAlpha=.21;c.fillRect(x+2,y+3,bw-4,2);c.fillRect(x+3,y+4,2,bh-7);c.globalAlpha=1;for(let n=0;n<12;n++){const a=x+4+r()*(bw-8),b=y+5+r()*(bh-10);c.globalAlpha=.10+r()*.13;c.fillStyle=n%2?colors[1]:colors[2];c.fillRect(a,b,.8+r()*2,.8+r()*3);}c.globalAlpha=1;}
   strokes(c,W,H,r,[colors[1],colors[2],color(colors[0],.65)],230);
 },375+(d.side+1)*20+Math.round(d.z0));
 t.wrapS=t.wrapT=THREE.RepeatWrapping;const mat=cel({map:t,brush:.035},P.sky),parts=[];
 const add=q=>{const geo=new THREE.BoxGeometry(...q.size),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
   for(let i=0;i<uv.count;i++){const X=p.getX(i)+q.at[0],Y=p.getY(i)+q.at[1]+q.size[1]/2,Z=p.getZ(i)+q.at[2],a=Math.abs(n.getX(i))>.5?Z:X;uv.setXY(i,a/2.2,Math.abs(n.getY(i))>.5?Z/2.2:Y/2.2);}
   geo.translate(q.at[0],q.at[1]+q.size[1]/2,q.at[2]);parts.push(geo);
 };
 add.finish=()=>{const g=mergeGeometries(parts,false);for(const p of parts)p.dispose();const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;P.scene.add(m);};return add;
}
