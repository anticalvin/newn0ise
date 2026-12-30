// Sulphur Street, revision 3: original authored matte city surfaces and a
// handful of existing physical AFTER/LINE assets. No new world or teleport.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Bake, cel, C, rand} from './paint.js';
import {staticSurfaceMesh} from '../../../src/film/static-surface.js';
import {loadAfterLine} from './afterline-film.js';
import {windowPersonGeometry,shapeOf} from './avatars.js';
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

function decoration(P){
 if(!P.decor)P.decor={jobs:[],dead:false,loaded:0,failed:0,root:new THREE.Group()};
 if(!P.decor.root.parent)P.scene.add(P.decor.root);
 return P.decor;
}
function addDecor(P,source,at,{yaw=0,fit,scale=1,silhouette=false}={}){
 const D=decoration(P),job=source.then(geo=>{
   if(D.dead)return;const g=geo.clone();g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3());
   if(!s.toArray().every(Number.isFinite)||Math.max(s.x,s.y,s.z)<=0){g.dispose();throw Error('Empty decorative model');}
   const m=new THREE.Mesh(g,silhouette?cel({color:'#22242d',brush:0,rim:.12},P.sky):cel({vertex:!!g.attributes.color,brush:.03},P.sky));
   m.scale.setScalar(fit?fit/Math.max(s.x,s.y,s.z):scale);m.position.set(...at);m.rotation.y=yaw;m.castShadow=false;m.receiveShadow=true;
   m.name=silhouette?'charlies-seat-'+(g.userData.windowAvatar||'person'):'shop-stock-model';D.root.add(m);D.loaded++;
 }).catch(e=>{if(!D.dead){D.failed++;console.warn('Sulphur display:',String(e?.message||e).slice(0,100));}});
 D.jobs.push(job);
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
 const w=z1-z0,zc=(z0+z1)/2,zWin=zc+w*.13,ww=w*.56,wallColor=color(C(col).lerp(C('#524a46'),.55),.79);
 const at=(x,y,z)=>[side*x,y,z];
 const sg=card(640,128,(c,W,H)=>{c.fillStyle='#273737';c.fillRect(0,0,W,H);c.fillStyle=col;c.fillRect(7,7,W-14,H-14);c.strokeStyle=cream;c.lineWidth=4;c.strokeRect(12,12,W-24,H-24);type(c,shopNames[index%shopNames.length],W/2,H*.47,61,W*.91,cream);type(c,'SULPHUR / CH 01',W/2,H*.81,17,W*.82,cream);},23+index);
 const signW=Math.min(w*.73,5.2);P.b.box(.17,.65,signW+.1,'#3c4240',{at:at(8.84,3.16,zc)});plane(P,signW,.51,sg,at(8.72,3.48,zc),[0,-side*PI/2,0],null,{clean:true,glow:.16});
 // Shallow physical shop display cavity is inside the original opaque building
 // collision. Trim projects only 10cm, and its glass is not a realm portal.
 const left=zWin-ww/2,right=zWin+ww/2;
 for(const [l,r] of [[z0,left],[right,z1]])if(r-l>.03)P.b.box(.20,3.9,r-l,wallColor,{at:at(9.1,.16,(l+r)/2),edge:.012});
 P.b.box(.20,.56,ww,wallColor,{at:at(9.1,.16,zWin)});P.b.box(.20,1.45,ww,wallColor,{at:at(9.1,2.61,zWin)});P.b.box(.12,1.9,ww,'#574f44',{at:at(9.58,.72,zWin),low:'#332f2d'});
 for(const z of [left,right]){P.b.box(.58,1.99,.13,'#564e41',{at:at(9.22,.66,z)});P.b.box(.18,2.06,.10,'#96856a',{at:at(8.93,.61,z)});}
 for(const y of [.67,2.62]){P.b.box(.62,.10,ww+.14,'#6c614e',{at:at(9.28,y,zWin)});P.b.box(.22,.09,ww+.24,'#a28f70',{at:at(8.92,y+.045,zWin)});}
 // Real shelf depth, named shapes, not painted stock rectangles.
 const num=Math.max(3,Math.floor(ww/.66)),pitch=ww/num;
 for(let j=0;j<3;j++){const y=.82+j*.56;P.b.box(.49,.055,ww-.16,'#766c57',{at:at(9.31,y,zWin)});
   for(let i=0;i<num;i++){const z=left+(i+.5)*pitch,kind=(index+j+i)%5,co=['#b49365','#7c504a','#7b9387','#ad9e81','#536971'][kind];
     // Each shelf has original clay jars, bound volumes, rolled paper or molded tin stock.
     if(kind===0||kind===2){const radius=.075+(i%2)*.018,h=.17+(j%2)*.055;
       P.b.lathe([[0,0],[radius*.82,0],[radius,.021],[radius,h*.77],[radius*.76,h*.93],[radius*.62,h],[0,h]],co,{at:at(9.28,y+.055,z),n:12,low:color(co,.65)});
       P.b.cyl(radius*.7,radius*.75,.035,'#514b3c',{at:at(9.28,y+h+.052,z),n:12});
     }else if(kind===1){for(let k=0;k<3;k++){const h=.20+k*.023;P.b.box(.16,h,.07,co,{at:at(9.31,y+.056,z+(k-1)*.077),edge:.013});P.b.box(.017,h-.035,.063,'#cab891',{at:at(9.22,y+.074,z+(k-1)*.077),edge:0});}}
     else if(kind===3){for(let k=0;k<2;k++){const a=z+(k-.5)*.13;P.b.cyl(.059,.059,.19,co,{at:at(9.27,y+.055,a),n:12});P.b.cyl(.061,.061,.012,'#c2b89c',{at:at(9.27,y+.242,a),n:12});}}
     else{P.b.lathe([[.07,0],[.085,.024],[.079,.18],[.043,.21],[.047,.23],[.034,.23],[.033,.07],[.025,.01]],co,{at:at(9.25,y+.055,z),n:14});P.b.tube([at(9.25,y+.11,z+.07),at(9.25,y+.18,z+.14),at(9.25,y+.23,z+.07)],.016,co,{seg:8,n:6});}
   }
 }
 for(let i=1;i<num;i+=2)P.b.box(.10,1.92,.037,'#6e6656',{at:at(8.89,.71,left+i*pitch),edge:0});
 const glass=new THREE.Mesh(new THREE.PlaneGeometry(ww-.10,1.90),new THREE.MeshBasicMaterial({color:'#d3c6a8',transparent:true,opacity:.07,depthWrite:false}));glass.position.set(...at(8.86,1.66,zWin));glass.rotation.y=-side*PI/2;P.scene.add(glass);
 // The already licensed object library is used for one special display per shop.
 // Keep this finite and behind the glass; no live player or fake item prompt.
 const ids=['radio','vase','book2_closed','jar_b_medium'];const id=ids[index%ids.length];
 addDecor(P,shapeOf(id),at(9.28,1.44,zWin+ww*.27),{fit:.23,yaw:-side*PI/2});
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
 const dispose=g=>g.traverse(o=>{o.geometry?.dispose?.();for(const m of [].concat(o.material||[]))m.dispose?.();});
 // Keep the old complete object visible until a single bounded asset is decoded.
 const ready=Promise.all(STREET_REPLACEMENTS.map(async q=>{try{
    const art=await load(q.id);if(cancelled)return;
    const parts=[],materials=new Map(),writer={mat:null,pos:[],nrm:[],use(mat){this.flush();const key=JSON.stringify(mat);if(!materials.has(key)){const c=new THREE.Color().setRGB(...mat.color,THREE.SRGBColorSpace),m={color:c,roughness:mat.rough,metalness:mat.metal};if(mat.glow){m.emissive=new THREE.Color().setRGB(...mat.glow,THREE.SRGBColorSpace);m.emissiveIntensity=mat.power;}materials.set(key,m);}this.mat=materials.get(key);},tri(a,c,d,an,cn,dn){this.pos.push(...a,...c,...d);this.nrm.push(...an,...cn,...dn);},flush(){if(!this.pos.length)return;parts.push({pos:Float32Array.from(this.pos),nrm:Float32Array.from(this.nrm),material:this.mat});this.pos=[];this.nrm=[];}};
    art.draw(writer);writer.flush();if(parts.reduce((n,p)=>n+p.pos.length/9,0)!==art.tris)throw Error('authored triangle mismatch');
    const m=staticSurfaceMesh(THREE,parts);m.position.set(...q.at);m.rotation.y=q.turn;m.scale.setScalar(q.scale);m.updateMatrixWorld(true);
    // Whole plant leaf overhang is deliberately non-solid; its actual pot fits the old bin proxy.
    const bounds=new THREE.Box3().setFromObject(m);if(q.name==='news-kiosk'&&(bounds.min.x<q.at[0]-q.foot[0]-.01||bounds.max.x>q.at[0]+q.foot[0]+.01||bounds.min.z<q.at[2]-q.foot[1]-.01||bounds.max.z>q.at[2]+q.foot[1]+.01)){dispose(m);throw Error('kiosk outside existing collision');}
    m.name=q.name;root.add(m);fallbacks[q.name].visible=false;stats.loaded++;stats.triangles+=art.tris;
 }catch(e){if(!cancelled){stats.failed++;console.warn('Neural-Net street art:',String(e?.message||e).slice(0,100));}}}));
 const decor=P.decor;return {ready:Promise.all([ready,...(decor?.jobs||[])]),stats,dispose(){cancelled=true;root.removeFromParent();dispose(root);if(decor){decor.dead=true;decor.root.removeFromParent();dispose(decor.root);}}};
}

// Art Deco lower facade around the existing Charlie's round windows and real portal.
export function streetCharlieFront(P,card){
 const zc=3.2,x=9,w=12.4;
 const panel=card(768,384,(c,W,H,r)=>{c.fillStyle='#503a40';c.fillRect(0,0,W,H);for(let y=0;y<8;y++)for(let x=0;x<24;x++){c.fillStyle=color('#69444a',.72+r()*.32);c.fillRect(x*32+1,y*45+1,30,43);}c.fillStyle='#3e3735';c.fillRect(0,H*.82,W,H*.18);c.fillStyle='#80735c';c.fillRect(0,H*.81,W,4);strokes(c,W,H,r,['#957468','#3b3837','#8f785f'],180);},912);
 // Apertures are real cut-outs in the front wall. The facade itself
 // clips any object beyond the circle, including off-axis camera views.
 const wall=new THREE.Shape();wall.moveTo(-w/2,0);wall.lineTo(-1.25,0);wall.lineTo(-1.25,2.75);wall.lineTo(.85,2.75);wall.lineTo(.85,0);wall.lineTo(w/2,0);wall.lineTo(w/2,3.88);wall.lineTo(-w/2,3.88);wall.closePath();
 for(const pos of [-4.1,4.1]){const hole=new THREE.Path();hole.absarc(pos,1.89,1.34,0,TAU,true);wall.holes.push(hole);}
 const geo=new THREE.ExtrudeGeometry(wall,{depth:.23,bevelEnabled:false,curveSegments:30});geo.rotateY(-PI/2);geo.translate(9.17,.16,zc);const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)-zc)/w+.5,(p.getY(i)-.16)/3.88);const M=new THREE.Mesh(geo,cel({map:panel,brush:.025},P.sky));M.name='charlies-circular-reveal';M.castShadow=M.receiveShadow=true;P.scene.add(M);
 // Two shallow, enclosed light boxes, with real existing seated avatars in profile,
 // shaped side tables and glasses behind the round glass. No player/NPC identity.
 const glowMap=card(256,256,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#d4b783');g.addColorStop(.55,'#c7967c');g.addColorStop(1,'#776680');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='rgba(232,212,175,.15)';c.fillRect(0,0,W*.09,H);},214);
 for(const [i,z] of [zc-4.1,zc+4.1].entries()){
   // A continuous dark, double-sided sleeve physically connects the outer
   // bronze surround to the thick wall aperture. At oblique angles light
   // cannot leak through the old floating ring-to-wall gap.
   const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(1.34,1.34,.67,48,1,true),cel({color:'#5d5449',side:THREE.DoubleSide,brush:.02},P.sky));sleeve.position.set(8.86,2.05,z);sleeve.rotation.z=PI/2;sleeve.name='charlies-window-sleeve';sleeve.castShadow=sleeve.receiveShadow=true;P.scene.add(sleeve);
   const annulus=new THREE.Mesh(new THREE.RingGeometry(1.28,1.45,48),cel({color:'#51463d',side:THREE.DoubleSide,brush:.02},P.sky));annulus.position.set(8.53,2.05,z);annulus.rotation.y=-PI/2;annulus.castShadow=annulus.receiveShadow=true;P.scene.add(annulus);
   const back=new THREE.Mesh(new THREE.CircleGeometry(1.47,48),cel({map:glowMap,brush:0,glow:.53},P.sky));back.position.set(10.42,2.05,z);back.rotation.y=-PI/2;P.scene.add(back);
   // Opaque enclosure behind the opening; the original large building back wall is retained.
   P.b.box(1.36,.08,2.85,'#4c443e',{at:[9.70,.65,z]});
   for(const k of [-1,1])P.b.box(1.38,2.82,.10,'#53483f',{at:[9.71,.69,z+k*1.42]});
   const personY=.76,face=i?PI+PI/7:-PI/6,personZ=z+(i?.38:-.37);
   // Seat and furniture are all physically behind x=8.94; no front primitives.
   const chair=new Bake();
   chair.lathe([[0,0],[.20,0],[.225,.025],[.225,.067],[.203,.082],[0,.082]],'#6e5945',{at:[0,.43,0],n:20,low:'#403332'});
   for(const a of [-1,1])for(const b of [-1,1])chair.tube([[a*.19,0,b*.18],[a*.16,.22,b*.14],[a*.15,.46,b*.13]],.024,'#51443c',{seg:5,n:6});
   for(const a of [-1,1])chair.tube([[a*.16,.44,-.15],[a*.20,.61,-.19],[a*.18,.85,-.19]],.025,'#675744',{seg:9,n:7});
   chair.tube([[-.18,.85,-.19],[0,.89,-.22],[.18,.85,-.19]],.052,'#78634b',{seg:12,n:7,low:'#4a3c35'});
   chair.tube([[-.18,.68,-.19],[0,.71,-.22],[.18,.68,-.19]],.036,'#78634b',{seg:10,n:7});
   const seat=chair.mesh(cel({vertex:true,brush:.03},P.sky));seat.position.set(9.54,personY,personZ);seat.rotation.y=face;P.scene.add(seat);
   const tableZ=z+(i?-.43:.43);
   P.b.lathe([[.21,0],[.22,.025],[.07,.10],[.045,.53],[.20,.57],[.23,.59],[.23,.63]],'#4b4140',{at:[9.55,personY,tableZ],n:20});
   P.b.lathe([[.055,0],[.056,.018],[.020,.035],[.020,.16],[.075,.24],[.085,.26],[.080,.265],[.065,.255],[.016,.175]],'#85776d',{at:[9.56,personY+.63,tableZ],n:14});
   addDecor(P,windowPersonGeometry(i?'suit':'casual'),[9.55,personY,personZ],{yaw:face,silhouette:true});
   const glass=new THREE.Mesh(new THREE.CircleGeometry(1.30,48),new THREE.MeshBasicMaterial({color:'#e8d3b2',transparent:true,opacity:.08,depthWrite:false}));glass.position.set(8.89,2.05,z);glass.rotation.y=-PI/2;glass.renderOrder=3;P.scene.add(glass);
   // Real thin glass cross mullion and a restrained reflection strip.
   P.b.box(.045,2.57,.035,'#51423b',{at:[8.85,.765,z]});
 }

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

// Original window frames retain their old glass position; layered, projecting
// stone profiles create real recess depth before it, with a distinct sill edge.
export function streetWindowTrim(P,{side,x,y,z,ww,hh,col,bend,tilt,row,index,on}){
 const at=(a,h,b)=>[x-side*a,h,z+b],face=color(col,.72),edge=color(col,1.19),light=color(col,.94),rot=[tilt,0,0],B=P.b;
 for(const k of [-1,1]){B.box(.22,hh+.22,.10,face,{at:at(.20,y-.13,k*(ww*.5+.075)),rot,bend,edge:0});B.box(.055,hh+.17,.033,light,{at:at(.33,y-.10,k*(ww*.5+.07)),rot,bend,edge:0});}
 B.box(.32,.14,ww+.39,edge,{at:at(.20,y+hh+.025,0),rot,bend,edge:0});
 B.box(.23,.075,ww+.33,face,{at:at(.25,y+hh+.14,0),rot,bend,edge:0});
 B.box(.40,.085,ww+.46,light,{at:at(.29,y-.22,0),rot,bend,edge:0});
 B.box(.31,.07,ww+.22,face,{at:at(.25,y-.29,0),rot,bend,edge:0});
 // Alternate one or two old ventilation louvers, not a wall of clones.
 if((index+row*2+(side<0?1:0))%8===0){const zz=ww*.32*(index%2?1:-1);
   B.box(.045,hh*.80,.21,color(col,.63),{at:at(.20,y+.12,zz),rot,bend,edge:0});
   for(let i=0;i<5;i++)B.box(.065,.035,.19,face,{at:at(.235,y+.20+i*hh*.13,zz),rot,bend,edge:0});
 }
}
const posterCopy=[
 {title:'THE HELD MOON',eyebrow:'CHANNEL 02  /  THE DREAM FIELD',footer:'A PLACE TO PAUSE  •  THE PUBLIC GARDEN',base:'#26484b',accent:'#e7ce92',kind:0},
 {title:'TOMORROW IS OPEN',eyebrow:'SULPHUR / NIGHT EDITION',footer:'MEET  •  LISTEN  •  TAKE THE LONG WAY',base:'#9a4a3b',accent:'#f0d8a3',kind:1},
 {title:'AFTERPRINT',eyebrow:'PAPER   /   SIGNAL   /   MEMORY',footer:'PUBLIC READING ROOM  •  CH 01',base:'#4b566e',accent:'#bcd0c9',kind:2},
 {title:'GLASS JAW',eyebrow:'CH 06  /  THE FLOOR IS YOURS',footer:'STEP INSIDE  •  SHOW UP  •  BREATHE',base:'#7d5336',accent:'#e9c97a',kind:3},
];
// 512×768 original illustrated posters, physically mounted inside a thin
// metal frame with standoff, not emissive floating billboard art.
export function streetFramedPoster(P,card,i,z){
 const q=posterCopy[i%posterCopy.length],t=card(512,768,(c,W,H,r)=>{
   c.fillStyle=q.base;c.fillRect(0,0,W,H);c.strokeStyle=q.accent;c.lineWidth=6;c.strokeRect(14,14,W-28,H-28);
   c.fillStyle='rgba(29,36,42,.24)';c.fillRect(26,26,W-52,74);type(c,q.eyebrow,W/2,64,23,W*.83,q.accent);
   const cx=W/2,cy=H*.43;
   if(q.kind===0){const g=c.createRadialGradient(cx-32,cy-45,15,cx,cy,166);g.addColorStop(0,'#f1e1ac');g.addColorStop(1,'#ac9170');c.fillStyle=g;c.beginPath();c.arc(cx,cy,168,0,TAU);c.fill();
     c.strokeStyle='rgba(76,98,99,.62)';c.lineWidth=3;for(let j=0;j<14;j++){c.beginPath();const y=cy-152+j*21;for(let k=0;k<72;k++){const x=cx-169+k*338/71;const r2=(x-cx)**2+(y-cy)**2;if(r2<168**2)c.lineTo(x,y+Math.sin(k*.22+j)*5);else c.moveTo(x,y);}c.stroke();}
     c.fillStyle=q.base;c.beginPath();c.moveTo(cx-175,cy+99);c.quadraticCurveTo(cx,cy+61,cx+175,cy+103);c.lineTo(cx+175,cy+165);c.lineTo(cx-175,cy+165);c.closePath();c.fill();
   }else if(q.kind===1){for(let j=0;j<28;j++){c.strokeStyle=j%2?q.accent:'#be7758';c.lineWidth=3;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(j*TAU/28)*170,cy+Math.sin(j*TAU/28)*170);c.stroke();}c.fillStyle=q.accent;c.beginPath();c.arc(cx,cy,95,0,TAU);c.fill();c.fillStyle=q.base;c.beginPath();c.arc(cx,cy,75,0,TAU);c.fill();type(c,'OPEN',cx,cy,39,142,q.accent);}
   else if(q.kind===2){for(let j=0;j<9;j++){c.save();c.translate(cx,cy);c.rotate(-.23+j*.055);c.fillStyle=j%2?q.accent:'#d6ad91';c.fillRect(-125+j*7,-145+j*9,180,240);c.strokeStyle='#364850';c.lineWidth=2;c.strokeRect(-118+j*7,-138+j*9,166,226);c.restore();}c.strokeStyle='#4f6571';c.lineWidth=4;for(let j=0;j<10;j++){c.beginPath();c.moveTo(cx-51,cy-70+j*15);c.lineTo(cx+91,cy-70+j*15);c.stroke();}}
   else{c.strokeStyle=q.accent;c.lineWidth=6;for(let j=0;j<6;j++){c.beginPath();c.arc(cx,cy,54+j*23,-PI*.84,PI*.84);c.stroke();}c.fillStyle=q.accent;c.beginPath();c.moveTo(cx-110,cy+46);c.lineTo(cx,cy-140);c.lineTo(cx+110,cy+46);c.lineTo(cx+54,cy+130);c.lineTo(cx-54,cy+130);c.closePath();c.fill();c.fillStyle=q.base;c.beginPath();c.ellipse(cx,cy+25,52,72,0,0,TAU);c.fill();}
   c.globalAlpha=.15;for(let j=0;j<2100;j++){c.fillStyle=j%2?cream:ink;c.fillRect(r()*W,r()*H,.7+r()*1.5,.7+r()*1.5);}c.globalAlpha=1;
   c.fillStyle='rgba(28,34,40,.30)';c.fillRect(26,H*.69,W-52,H*.23);type(c,q.title,W/2,H*.765,53,W*.87,q.accent);type(c,q.footer,W/2,H*.888,19,W*.86,cream);
 },601+i);
 const x=-8.89,y=2.08,w=1.28,h=1.87;P.b.box(.085,h+.085,w+.085,'#504a3d',{at:[x,y-h/2-.04,z],edge:.012});
 plane(P,w,h,t,[x+.052,y,z],[0,PI/2,0],null,{clean:true,glow:.025,brush:.02});
 for(const a of [-1,1])for(const b of [-1,1])P.b.cyl(.018,.018,.013,'#9a8762',{at:[x+.06,y+a*(h/2-.025),z+b*(w/2-.025)],rot:[0,0,PI/2],mid:true,n:8});
}
