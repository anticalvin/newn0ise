// Original native Return Court building and props. The shared plan supplies all body footprints.
import * as THREE from 'three';
import {cel,rand} from './paint.js';
import {RETURN_COURT as R,RETURN_GATE,RETURN_WALLS,RETURN_SEATS,RETURN_ROUNDS,RETURN_FURNITURE,RETURN_THINGS} from './street-return-plan.js';
const P2=Math.PI/2,PI=Math.PI,T=PI*2;
const brass='#a98b57',iron='#444a4a',oak='#987459',cream='#d8c6a2',green='#52776c';
function tex(P,card,w,h,at,rot,repeat,palette,brick=false){
 const map=card(512,512,(c,W,H,r)=>{
 c.fillStyle=palette[0];c.fillRect(0,0,W,H);const rows=brick?10:5,cols=brick?5:5,dx=W/cols,dy=H/rows;
 for(let j=0;j<rows;j++)for(let i=-1;i<=cols;i++){
  const x=(i+(brick&&j%2?.5:0))*dx,y=j*dy;c.fillStyle=palette[1+Math.floor(r()*(palette.length-1))];c.fillRect(x+2,y+2,dx-4,dy-4);c.fillStyle='rgba(220,204,170,.12)';c.fillRect(x+2,y+2,dx-4,2);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(x+2,y+dy-4,dx-4,2);
 }
 for(let i=0;i<4400;i++){c.fillStyle=i%2?'rgba(44,36,30,.13)':'rgba(240,224,186,.08)';c.fillRect(r()*W,r()*H,.5+r()*1.6,.5+r()*1.7);}
 },brick?44:72);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(...repeat);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cel({map,brush:.025},P.sky));m.position.set(...at);m.rotation.set(...rot);m.receiveShadow=true;P.scene.add(m);return m;
}
function plaque(P,card,type,name,sub,w,h,at,yaw,col='#344f50'){
 const tx=card(768,256,(c,W,H)=>{c.fillStyle=col;c.fillRect(0,0,W,H);c.strokeStyle='#bfa87b';c.lineWidth=7;c.strokeRect(6,6,W-12,H-12);c.lineWidth=2;c.strokeRect(21,21,W-42,H-42);type(c,name,W/2,H*.39,96,W*.88,'#e6d2aa');type(c,sub,W/2,H*.76,35,W*.80,'#c4b894');});
 const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cel({map:tx,clean:true,glow:.07,brush:0},P.sky));q.position.set(...at);q.rotation.y=yaw;P.scene.add(q);
}
export function returnCourtArt(P,{card,lamp,type}){
 const {b,g,scene}=P,y=R.floor,r=rand(821),B=(w,h,d,c,x,z,dy=0,o={})=>b.box(w,h,d,c,{at:[x,y+dy,z],...o});
 // Exact physical ground plane reaches the old courtyard paving at x=-17.
 tex(P,card,19.12,18.6,[-27.06,y+.001,3.5],[-P2,0,0],[7,6],['#383b3c','#847a68','#776e63','#8a8070','#655f59','#928879'],false);
 for(const z of [-4.35,11.48])B(18.8,.018,.14,'#ac9776',-26.6,z,.004,{edge:0});
 // Stone threshold, actual arched frame with limestone/bronze voussoirs.
 for(const q of RETURN_GATE)b.box(...q.size,q.col,{at:q.at,low:'#382f3f'});
 const x=-16.64,zc=R.gateZ;
 for(const z of [R.gate0-.17,R.gate1+.17]){B(.34,1.72,.34,'#a28d70',x,z,0);B(.49,.15,.50,'#bda889',x,z,1.65);}
 const arc=Array.from({length:25},(_,i)=>[x,1.85+1.8*Math.sin(i*PI/24),zc+1.8*Math.cos(i*PI/24)]);
 b.tube(arc,.15,'#b6a081',{seg:28,n:9});
 for(let i=0;i<13;i++){let a=(i+.5)*PI/13;B(.38,.36,.38,i%2?'#97846c':'#b7a086',x,zc+1.98*Math.cos(a),1.7+1.98*Math.sin(a),{rot:[a-P2,0,0],mid:true});}
 plaque(P,card,type,'RETURN COURT','PUBLIC WALKWAY  /  CH 01',2.68,.58,[x+.18,4.25,zc],P2,'#414d4a');
 for(const z of [R.gate0-.55,R.gate1+.55]){
  b.tube([[x,y+2.8,z],[x+.25,y+2.8,z],[x+.38,y+2.63,z]],.038,brass,{seg:8,n:8});
  b.lathe([[.08,0],[.18,.05],[.19,.28],[.11,.34]],iron,{at:[x+.38,y+2.27,z],n:20});
  g.cyl(.13,.13,.18,'#d8b47e',{at:[x+.38,y+2.35,z],n:14});for(let i=0;i<6;i++){const a=i*T/6;b.tube([[x+.38+.15*Math.cos(a),y+2.32,z+.15*Math.sin(a)],[x+.38+.15*Math.cos(a),y+2.58,z+.15*Math.sin(a)]],.012,iron,{seg:3,n:5});}
  lamp(scene,'#f0c99a',1.25,[x+.52,y+2.45,z],3.4);
 }
 // The physical city room front has true window apertures with glass and jambs.
 for(const q of RETURN_WALLS){
  if(q.id==='hall-front-south'||q.id==='hall-front-north'){
   const [xx,yy,zz]=q.at,[ww,hh,dd]=q.size,a=zz-dd/2,d=zz+dd/2,wa=a+.36,wb=d-.36;
   b.box(ww,hh,.36,q.col,{at:[xx,yy,a+.18]});b.box(ww,hh,.36,q.col,{at:[xx,yy,d-.18]});b.box(ww,.91,wb-wa,q.col,{at:[xx,yy,(wa+wb)/2]});b.box(ww,1.12,wb-wa,q.col,{at:[xx,yy+2.74,(wa+wb)/2]});
   const m=new THREE.Mesh(new THREE.BoxGeometry(.048,1.83,wb-wa),new THREE.MeshStandardMaterial({color:'#b6c6b5',transparent:true,opacity:.13,metalness:.15,roughness:.22,depthWrite:false}));m.position.set(xx,yy+1.83,(wa+wb)/2);scene.add(m);
   for(const zz0 of [wa,wb,(wa+wb)/2])B(.34,1.86,.075,'#343e3f',xx,zz0,.9,{edge:0});
   for(const h of [.92,1.83,2.74])B(.38,.075,wb-wa+.12,'#8e795c',xx,(wa+wb)/2,h);
   B(.49,.12,wb-wa+.28,'#b4a18a',xx,(wa+wb)/2,.79);
  }else b.box(...q.size,q.col,{at:q.at,low:q.id.startsWith('hall-')?'#3c4541':'#353942'});
 }
 // Three materially resolved enclosing blocks. Upper tiers use inset joints and real cornices.
 tex(P,card,18.5,10.25,[-35.994,5.18,3.5],[0,P2,0],[4,3],['#454a48','#6a6d63','#727267','#626660','#838377'],true);
 tex(P,card,19.4,10.72,[-26.7,5.4,-5.382],[0,0,0],[5,3],['#4d433e','#745e51','#8a7162','#67564c','#8c7965'],true);
 tex(P,card,19.4,8.5,[-26.7,4.3,12.382],[0,PI,0],[5,2],['#443d48','#68616e','#665d66','#76707b','#575360'],true);
 for(const s of [-1,1]){
 const z=s<0?-5.33:12.33;for(const xx of [-34,-30,-26,-22,-18.4]){B(.30,8.0,.30,'#7c7261',xx,z,0);for(const yy of [4.35,7.25]){B(2.1,.11,.38,'#b49d79',xx+1.45,z,yy);B(1.6,1.22,.14,'#333b43',xx+1.45,z+s*.04,yy+.13);B(1.49,.94,.12,yy>5?'#736d61':'#a39879',xx+1.45,z+s*.02,yy+.25);for(const d of [-.48,.0,.48])B(.075,1.08,.19,'#655e52',xx+1.45+d,z-s*.09,yy+.18);}}
 B(18.9,.30,.55,'#8d8069',-26.7,z,3.86);B(18.9,.20,.55,'#8d8069',-26.7,z,7.9);
 }
 // Room entry frame is ordinary, open and continuous with the plaza floor.
 for(const z of [5.95,8.65])B(.44,2.85,.20,'#ad9774',-28.54,z,0);
 B(.48,.20,2.92,'#ad9774',-28.55,7.30,2.83);B(.57,.23,6.8,'#a18b6f',-28.52,7.55,3.78);
 plaque(P,card,type,'LETTER HALL','READ  /  LISTEN  /  STAY',2.7,.68,[-28.37,3.46,7.3],P2);
 // Satin tiled room floor, original paper-stock shelves, fully modeled counter and trim.
 // Smooth local physical inner wall/ceiling response replaces harsh quantized lamp bands here only.
 const inner=(w,h,col,at,rot)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({color:col,roughness:.9,metalness:0}));m.position.set(...at);m.rotation.set(...rot);m.receiveShadow=true;scene.add(m);};
 inner(8.12,3.81,'#a3a590',[-35.155,2.065,7.55],[0,P2,0]);inner(6.4,3.81,'#af9078',[-31.95,2.065,3.464],[0,0,0]);inner(6.4,3.81,'#879b89',[-31.95,2.065,11.636],[0,PI,0]);inner(6.42,8.14,'#b3a58a',[-31.95,4.006,7.55],[P2,0,0]);
 for(const zz of [4.0,5.8,7.6,9.4,11.2])B(6.49,.13,.14,'#8c7158',-31.95,zz,3.71,{edge:.025});
 for(const yy of [.19,.76,2.72]){B(.075,.075,8.08,'#947c59',-35.11,7.55,yy,{edge:0});for(const zz of [3.50,11.60])B(6.41,.075,.075,'#947c59',-31.95,zz,yy,{edge:0});}
 for(const xx of [-33.65,-31.83,-30.02]){const z=3.52;B(.93,1.18,.074,'#715940',xx,z,1.15);plaque(P,card,type,['LETTER','CH 01','POSTMARK'][Math.round((xx+33.65)/1.815)],'RETURN COURT',.78,.93,[xx,1.74,z+.052],0,'#526c66');}
 for(const z of [5.35,8.85]){b.tube([[-31.95,y+3.80,z],[-31.95,y+3.61,z]],.025,iron,{seg:4,n:7});b.lathe([[.12,0],[.40,.09],[.41,.19],[.19,.27]],'#8f7658',{at:[-31.95,y+3.25,z],n:28});g.cyl(.30,.30,.038,'#e2c994',{at:[-31.95,y+3.25,z],n:24});lamp(scene,'#f3d9b0',2.15,[-31.95,y+3.17,z],5.8);}
 tex(P,card,6.45,8.18,[-31.95,y+.006,7.55],[-P2,0,0],[2,3],['#514c43','#a59b7e','#93866d','#b6a589','#9a947e'],false);
 const shelf=(xx,zz,len,dir='x')=>{
 const along=dir==='x';const A=(u,v)=>along?[xx,zz+u]:[xx+u,zz];
 const bx=(w,h,d,c,u,yy,v=0)=>{const q=A(u,v);B(along?w:d,h,along?d:w,c,q[0]+(along?v:0),q[1]+(along?0:v),yy,{edge:0});};
 for(const u of [-len/2+.06,len/2-.06])bx(.48,2.34,.10,'#8e6a47',u,0);
 bx(.035,2.34,len,'#614a3b',0,0,-.22);
 for(let row=0;row<4;row++){bx(.48,.075,len,'#b38b63',0,.20+row*.53);for(let j=0;j<Math.floor(len/.17);j++){const u=-len/2+.13+j*.17,hh=.20+r()*.26,c=['#846047','#61877a','#b59965','#8a5752','#bab399','#596b7b'][j%6];bx(.33,hh,.14,c,u,.28+row*.53,.03);bx(.015,hh*.84,.11,'#d6c7a6',u,.30+row*.53,.19);bx(.025,.020,.10,'#876b46',u,.36+row*.53,.205);}}
 };
 shelf(-34.63,8.6,4.72);shelf(-25,-4.89,5.1,'z');
 const counter=(xx,zz,w,d)=>{B(w,.90,d,'#76553e',xx,zz,0);B(w+.10,.09,d+.09,'#bc9e73',xx,zz,.91);for(let a=-w/2+.30;a<w/2;a+=.48){B(.34,.58,.025,'#8d6649',xx+a,zz+d/2+.012,.18);B(.14,.032,.04,brass,xx+a,zz+d/2+.038,.72);}B(w,.06,d,'#513c30',xx,zz,.07);};
 counter(-33.8,4.44,2.15,.7);counter(-25,-3.99,4.95,.62);
 plaque(P,card,type,'POST / 01','CARDS THAT NEVER ARRIVE',3.15,.60,[-25,2.83,-4.87],0,'#774d37');
 // Physically sculpted cups and tea kettle silhouettes, not printed rectangles.
 function cup(x,z,yy,s=1,col='#b7a783'){const pr=[[.045,0],[.052,.015],[.062,.09],[.063,.10],[.054,.101],[.053,.018]].map(([r,h])=>[r*s,h*s]);b.lathe(pr,col,{at:[x,y+yy,z],n:18});b.add(new THREE.TorusGeometry(.038*s,.009*s,7,14),col,{at:[x+.071*s,y+yy+.061*s,z]});}
 for(const [xx,zz] of [[-34.32,4.44],[-33.8,4.44],[-33.4,4.44]])cup(xx,zz,1.0,1.45,'#cfbc91');
 b.lathe([[.06,0],[.15,.025],[.18,.11],[.18,.15],[.12,.23],[.06,.245],[0,.25]],'#82958c',{at:[-33.15,y+1,4.44],n:24});
 b.tube([[-33.28,y+1.12,4.44],[-33.43,y+1.25,4.44],[-33.48,y+1.20,4.44]],.021,'#8f9a8e',{n:9});
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)B(.32,.016,.21,['#d8c7a4','#a4775d','#84988a','#ae995f'][j],-26.95+.7*i,-3.99,.99+.017*j,{edge:0});
 // Open courtyard canopy: structural steel columns, bows, thin roof strips and hanging fixtures.
 for(const q of RETURN_FURNITURE.filter(q=>q.id==='canopy-post')){const [xx,yy,zz]=q.at;B(.18,3.75,.18,iron,xx,zz,0);B(.31,.12,.31,brass,xx,zz,0);B(.24,.16,.24,brass,xx,zz,3.52);}
 const roofY=x=>3.84+.52*Math.sin((x+27.4)/5.8*PI);
 for(const z of [2.1,3.58,5.05,6.53,8.05]){
 b.tube(Array.from({length:13},(_,i)=>{const x=-27.4+i*5.8/12;return[x,y+roofY(x),z];}),.062,iron,{seg:20,n:8});
 for(let i=0;i<6;i++){const x=-27.4+i*5.8/6,w=5.8/6;const v=new Float32Array([x,y+roofY(x),z,x+w,y+roofY(x+w),z,x+w,y+roofY(x+w),z+.94,x,y+roofY(x),z,x+w,y+roofY(x+w),z+.94,x,y+roofY(x),z+.94]);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(v,3));geo.computeVertexNormals();b.add(geo,i%2?'#556c67':'#6a7770',{flat:true});const top=new THREE.BufferGeometry(),up=new Float32Array(v.length);for(let j=0;j<v.length;j+=9)for(let k=0;k<3;k++){const old=j+[0,2,1][k]*3;up.set([v[old],v[old+1]+.028,v[old+2]],j+k*3);}top.setAttribute('position',new THREE.BufferAttribute(up,3));top.computeVertexNormals();b.add(top,i%2?'#556c67':'#6a7770',{flat:true});}
 }
 for(const x of [-27.4,-21.6])b.tube([[x,y+3.84,2.1],[x,y+3.84,8.05]],.07,iron,{seg:4,n:8});
 for(const z of [3.65,6.5]){b.tube([[-24.5,y+4.30,z],[-24.5,y+3.48,z]],.028,iron,{seg:5,n:7});b.lathe([[.09,0],[.28,.12],[.34,.27],[.16,.35]],brass,{at:[-24.5,y+3.23,z],n:24});g.cyl(.15,.15,.06,'#d9bc80',{at:[-24.5,y+3.21,z],n:18});lamp(scene,'#ffce93',1.65,[-24.5,y+3.05,z],5.8);}
 lamp(scene,'#efd7ad',.55,[-31.5,y+3.45,7.5],5.4);lamp(scene,'#f4c696',.55,[-34,y+3.3,5.1],4.4);lamp(scene,'#f1c592',1.45,[-25,y+2.75,-3.55],4.7);
 // Two interior tables plus main communal table: lathed stem, rim and edge grain.
 for(const q of RETURN_ROUNDS.filter(q=>q.id.includes('table'))){const {x,z,r:rr,h}=q;b.lathe([[rr*.54,0],[rr*.56,.055],[rr*.16,.14],[rr*.13,h-.12],[rr*.55,h-.09],[rr,h-.065],[rr,h],[0,h]],oak,{at:[x,y,z],n:32});b.cyl(rr,rr,.045,'#b49a72',{at:[x,y+h-.04,z],n:32});cup(x+rr*.38,z+rr*.15,h,1.2,'#ac8b61');}
 // Seat anchors are shared; everyone can sit at their exact chair, not a prop-only sofa.
 function chair(s){const {x,z,yaw}=s,tx=(a,c)=>[x+Math.cos(yaw)*a+Math.sin(yaw)*c,z-Math.sin(yaw)*a+Math.cos(yaw)*c];
 for(const a of [-.23,.23])for(const c of [-.22,.22]){const lo=tx(a*1.20,c*1.20),hi=tx(a,c);b.tube([[lo[0],y,lo[1]],[hi[0],y+.39,hi[1]]],.033,iron,{seg:4,n:8});}
 B(.63,.075,.62,oak,x,z,.39,{rot:[0,yaw,0]});B(.59,.066,.58,'#846f59',x,z,.465,{rot:[0,yaw,0]});
 for(const a of [-.25,.25]){const lo=tx(a,-.24),hi=tx(a,-.30);b.tube([[lo[0],y+.40,lo[1]],[hi[0],y+.95,hi[1]]],.033,iron,{seg:6,n:8});}
 for(const yy of [.66,.80,.92]){const p=tx(0,-.28);B(.61,.082,.065,'#aa8156',p[0],p[1],yy,{rot:[0,yaw,0]});}
 }
 for(const s of RETURN_SEATS.filter(s=>s.kind==='chair'))chair(s);
 for(const z of [10.45,10.56,10.67,10.78,10.89])B(2.65,.067,.086,'#a18460',-20.99,z,.42);
 for(const yy of [.70,.84,.98])B(2.65,.09,.087,'#a18460',-20.99,11.01,yy);
 for(const x of [-22.09,-19.89])for(const z of [10.4,10.93])B(.085,.45,.085,iron,x,z,0);
 // Native ribbed planters, branching form and individually placed leaf blades.
 for(const q of RETURN_ROUNDS.filter(q=>q.id.includes('planter'))){const {x,z,r:rr}=q;b.lathe([[rr*.78,0],[rr*.80,.08],[rr,.58],[rr,.68],[rr*.91,.69],[rr*.86,.16]],'#8c7461',{at:[x,y,z],n:28});b.cyl(rr*.84,rr*.84,.035,'#3f3d31',{at:[x,y+.62,z],n:24});for(let i=0;i<6;i++){const a=i*T/6,xx=x+Math.cos(a)*rr*.60,zz=z+Math.sin(a)*rr*.60,top=y+.85+r()*.7;b.tube([[x,y+.63,z],[(x+xx)/2,top-.23,(z+zz)/2],[xx,top,zz]],.027,'#695b41',{seg:8,n:6});for(let k=0;k<9;k++){const a0=a+(k%2?1.05:-1.05),h=top-(k/9)*.27;b.add(new THREE.SphereGeometry(.14,6,4),'#628174',{at:[xx+Math.cos(a0)*.12,h,zz+Math.sin(a0)*.12],rot:[.22,a0,.5],scale:[1.55,.16,.67],flat:false,low:'#3d6258'});}}}
 for(const [id,t] of Object.entries(RETURN_THINGS))P.things[id]=new THREE.Vector3(t.at[0],t.seat?y+t.seat[0]:y+1.1,t.at[1]);
}
