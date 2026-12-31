// The person on the board. A real fitted human (src/human.js) posed every frame from what the physics is doing: feet are solved onto the
// bolts, hips ride the forces, hands balance, grab, or catch the fall. Before the body has arrived, or if it cannot, N0BODY skates instead.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {len} from './sim.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),PI=Math.PI,clamp=THREE.MathUtils.clamp,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const DECK={half:.56,wide:.142,top:.148,truck:.35,wheel:.045};
/* ---------- the board ---------- */
export function makeBoard(){
  const g=new THREE.Group(),cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  const shape=(u,v)=>{/* u along -1..1, v across -1..1 */const L=DECK.half,e=Math.max(0,Math.abs(u)-.68)/.32,w=DECK.wide*Math.sqrt(Math.max(0,1-e**2.35)),x=u*L,k=Math.max(0,Math.abs(u)-.62)/.38;return [x,.062*k**1.45+.011*(v*v)*(1-k),v*w]};
  const face=(y,flip)=>{const nx=72,nz=14,G=new THREE.PlaneGeometry(1,1,nx,nz),p=G.attributes.position,uv=G.attributes.uv;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)*2,q=shape(u,v);p.setXYZ(i,q[0],q[1]+y,q[2]);uv.setXY(i,(u+1)/2,(v+1)/2)}if(!flip){const a=G.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}}G.computeVertexNormals();return G};
  const T=.013,grip=cv(1024,256,(c,w,h)=>{c.fillStyle='#17181a';c.fillRect(0,0,w,h);for(let i=0;i<26000;i++){const v=Math.random()*70|0;c.fillStyle=`rgba(${v+30},${v+30},${v+34},.55)`;c.fillRect(Math.random()*w,Math.random()*h,1.2,1.2)}c.fillStyle='rgba(120,112,100,.13)';for(const [x,y,r] of [[330,120,70],[770,130,80],[800,150,46]]){c.beginPath();c.ellipse(x,y,r,r*.6,.3,0,7);c.fill()}}),
    art=cv(1024,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#ff3a5c');g.addColorStop(.5,'#ff7a3a');g.addColorStop(1,'#ffc23a');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='rgba(20,10,30,.85)';for(let k=0;k<34;k++){c.lineWidth=1+k%4;c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,h/2+(k-17)*9+Math.sin(x*.012+k*.3)*26*Math.sin(k*.2+x*.003));c.stroke()}c.fillStyle='#14101c';c.font='900 190px "Arial Black",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('n0ise',w/2+6,h/2+16);c.fillStyle='#fff6e6';c.fillText('n0ise',w/2,h/2+10);c.fillStyle='rgba(235,220,200,.5)';for(let i=0;i<70;i++){c.save();c.translate(260+Math.random()*500,Math.random()*h);c.rotate(-.1+Math.random()*.2);c.fillRect(0,0,20+Math.random()*150,1+Math.random()*2);c.restore()}});
  const top=new THREE.Mesh(face(DECK.top,true),new THREE.MeshStandardMaterial({map:grip,roughness:.95})),bot=new THREE.Mesh(face(DECK.top-T,false),new THREE.MeshPhysicalMaterial({map:art,roughness:.34,clearcoat:.5,clearcoatRoughness:.3}));
  /* the side of the deck: seven plies you can count */
  {const n=160,p=[],uv=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*PI*2,u=clamp(Math.cos(a)*1.0,-1,1),s=Math.sign(Math.sin(a))||1,q=shape(u,s);for(const y of [0,-T]){p.push(q[0],q[1]+DECK.top+y,q[2]);uv.push(i/n*20,y?0:1)}}for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();
    const ply=cv(8,56,(c)=>{['#e2c391','#c99f62','#e2c391','#2f6f8f','#e2c391','#c99f62','#e2c391'].forEach((k,i)=>{c.fillStyle=k;c.fillRect(0,i*8,8,8)})});ply.wrapS=THREE.RepeatWrapping;g.add(new THREE.Mesh(G,new THREE.MeshStandardMaterial({map:ply,roughness:.6,side:THREE.DoubleSide})))}
  g.add(top,bot);const alu=new THREE.MeshStandardMaterial({color:0xc4c7ca,metalness:1,roughness:.32}),dark=new THREE.MeshStandardMaterial({color:0x1b1c1f,roughness:.7}),ure=new THREE.MeshPhysicalMaterial({color:0xf1ead6,roughness:.45,clearcoat:.2}),wheels=[];
  const metal=[],cyl=(r0,r1,h,s=18)=>new THREE.CylinderGeometry(r0,r1,h,s);
  for(const s of [-1,1]){const x=s*DECK.truck,add=(q,X,Y,Z)=>{q.translate(X,Y,Z);metal.push(q.toNonIndexed())};add(new THREE.BoxGeometry(.092,.012,.066),x,DECK.top-T-.006,0);const h=cyl(.013,.013,.165);h.rotateX(PI/2);add(h,x,DECK.wheel+.004,0);const b=cyl(.02,.03,.05);b.rotateZ(s*.42);add(b,x-s*.006,.092,0);const ax=cyl(.0058,.0058,.262,12);ax.rotateX(PI/2);add(ax,x,DECK.wheel,0);
    for(const bx of [-.03,.03])for(const bz of [-.022,.022]){const q=cyl(.0062,.0062,.003,10);q.translate(x+bx,DECK.top+.0025,bz);metal.push(q.toNonIndexed())}
    const bush=new THREE.Mesh(cyl(.018,.018,.022),new THREE.MeshStandardMaterial({color:0xe2482f,roughness:.5}));bush.position.set(x-s*.004,.083,0);g.add(bush);
    for(const z of [-1,1]){const w=new THREE.Group(),r=DECK.wheel,pr=[[.018,-.021],[r*.8,-.021],[r*.97,-.0155],[r,-.008],[r,.008],[r*.97,.0155],[r*.8,.021],[.018,.021]];const q=new THREE.LatheGeometry(pr.map(a=>new THREE.Vector2(...a)),36);q.rotateX(PI/2);w.add(new THREE.Mesh(q,ure));const c=cyl(.0185,.0185,.036,20);c.rotateX(PI/2);w.add(new THREE.Mesh(c,dark));const m=new THREE.Mesh(new THREE.BoxGeometry(.03,.006,.0425),dark);m.position.y=r*.6;w.add(m);w.position.set(x,r,z*.112);g.add(w);wheels.push(w)}}
  g.add(new THREE.Mesh(mergeGeometries(metal),alu));g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
  return {g,wheels};
}
/* ---------- a skeleton small enough to solve by hand ---------- */
const NAMES='root spine05 spine04 spine03 spine02 spine01 clavicle.L clavicle.R neck01 neck02 neck03 head shoulder01.L upperarm01.L upperarm02.L lowerarm01.L lowerarm02.L wrist.L shoulder01.R upperarm01.R upperarm02.R lowerarm01.R lowerarm02.R wrist.R pelvis.L upperleg01.L upperleg02.L lowerleg01.L lowerleg02.L foot.L pelvis.R upperleg01.R upperleg02.R lowerleg01.R lowerleg02.R foot.R'.split(' ');
function makeRig(bones){
  const B={},list=NAMES.map(n=>{const b=bones.find(b=>b.name===n);if(!b)throw Error('no bone '+n);const o={n,b,parent:B[b.parent?.name]||null,p:b.position.clone(),q:b.quaternion.clone(),wp:V(),wq:Q(),lq:b.quaternion.clone()};B[n]=o;return o});
  const fk=o=>{if(o.parent){o.wp.copy(o.p).applyQuaternion(o.parent.wq).add(o.parent.wp);o.wq.copy(o.parent.wq).multiply(o.lq)}else{o.wp.copy(o.p);o.wq.copy(o.lq)}};
  list.forEach(fk);for(const o of list){o.rp=o.wp.clone();o.rq=o.wq.clone()}
  const down=(from)=>{let on=false;for(const o of list){if(o===from)on=true;if(on){let p=o,ok=false;while(p){if(p===from){ok=true;break}p=p.parent}if(ok)fk(o)}}};
  return {B,list,fk,all(){list.forEach(fk)},down,
    /* turn a bone by a rotation given in world axes, on top of its rest */
    world(o,q){o.lq.copy(o.parent?o.parent.wq:Q()).invert().multiply(q);fk(o)},flush(){for(const o of list){o.b.quaternion.copy(o.lq);if(!o.parent)o.b.position.copy(o.p)}}};
}
const t1=V(),t2=V(),t3=V(),m1=new THREE.Matrix4();
const basis=(x,y,z,out)=>out.setFromRotationMatrix(m1.makeBasis(x,y,z));
export function createRider(scene,{G=21}={}){
  const root=new THREE.Group();scene.add(root);const board=makeBoard();root.add(board.g);
  /* N0BODY, for the first seconds and for machines that skip the human */
  const ghost=new THREE.Group();root.add(ghost);{const pr=[];for(let i=0;i<=26;i++){const t=i/26;pr.push(new THREE.Vector2(t<.45?.24*Math.sin(t/.45*PI/2):.24+.05*(t-.45)/.55,1.42-(t<.45?.28*(1-Math.cos(t/.45*PI/2)):.28+(t-.45)/.55*.9)))}const g=new THREE.LatheGeometry(pr,56),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=sm(.9,.24,y);p.setXYZ(i,p.getX(i)*(1+.1*k*Math.sin(a*7)),y+.05*k*Math.cos(a*7),p.getZ(i)*(1+.1*k*Math.sin(a*7)))}g.computeVertexNormals();
    const s=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:0xf2efe8,roughness:.8,sheen:1,sheenRoughness:.5,side:THREE.DoubleSide}));s.castShadow=s.receiveShadow=true;ghost.add(s);const e=new THREE.MeshStandardMaterial({color:0x0c0c10,roughness:.25});for(const x of [-.075,.075]){const o=new THREE.Mesh(new THREE.SphereGeometry(.036,18,14),e);o.scale.set(.8,1.35,.5);o.position.set(x,1.16,.225);ghost.add(o)}const m=new THREE.Mesh(new THREE.SphereGeometry(.03,18,14),e);m.scale.set(.9,1.1,.4);m.position.set(0,1.04,.25);ghost.add(m)}
  let rig=null,human=null;const st={up:V(0,1,0),hip:V(),hipV:V(),handL:V(),handR:V(),look:V(1,0,0),chest:V(0,0,1),roll:0,first:true,pitch:0,yaw:0};
  function attach(h){human=h;const L=h.rootObj;L.position.set(0,0,0);L.rotation.set(0,0,0);L.scale.setScalar(1);root.add(L);L.updateMatrixWorld(true);rig=makeRig(h.bones);ghost.visible=false;const b=rig.B,d=(a,c)=>b[a].rp.distanceTo(b[c].rp);
    rig.leg=[d('upperleg01.L','lowerleg01.L'),d('lowerleg01.L','foot.L')];rig.arm=[d('upperarm01.L','lowerarm01.L'),d('lowerarm01.L','wrist.L')];rig.hipY=b.root.rp.y;rig.ankle=b['foot.L'].rp.y;st.first=true}
  /* two-bone solve. `pole` is where the joint should bulge to */
  function limb(a,b,c,target,pole,l0,l1){const B=rig.B,A=B[a],M=B[b],E=B[c];const from=A.wp,dir=t1.copy(target).sub(from);let d=dir.length();const max=(l0+l1)*.995;if(d>max){dir.multiplyScalar(max/d);d=max}dir.normalize();const x=clamp((l0*l0+d*d-l1*l1)/(2*d),-l0,l0),h=Math.sqrt(Math.max(0,l0*l0-x*x)),side=t2.copy(pole).addScaledVector(dir,-dir.dot(pole)).normalize(),knee=t3.copy(from).addScaledVector(dir,x).addScaledVector(side,h);
    const end=from.clone().addScaledVector(dir,d),aim=(o,next,to,s)=>{/* rest frame of the bone (where its child was, which way it bent) onto the new one */const y0=next.rp.clone().sub(o.rp).normalize(),z0=o.poleRest,x0=y0.clone().cross(z0).normalize(),zz=x0.clone().cross(y0),y1=to.clone().sub(o.wp).normalize(),x1=y1.clone().cross(s).normalize(),z1=x1.clone().cross(y1),q=basis(x1,y1,z1,Q()).multiply(basis(x0,y0,zz,Q()).invert());rig.world(o,q.multiply(o.rq))};
    const s=side.clone(),k=knee.clone();aim(A,M,k,s);rig.down(A);aim(M,E,end,s);rig.down(M);return k}
  function setup(){const B=rig.B;for(const s of ['L','R']){B['upperleg01.'+s].poleRest=V(0,0,1);B['lowerleg01.'+s].poleRest=V(0,0,1);B['upperarm01.'+s].poleRest=V(0,0,-1);B['lowerarm01.'+s].poleRest=V(0,0,-1)}}
  const F=V(),U=V(),R=V(),pos=V(),deckQ=Q(),deckP=V(),bodyUp=V(),tr=V();
  /* ---------- falling ---------- */
  let doll=null,cast=null;
  function drop(P,vel,hull){cast=hull.cast;const pts={};if(rig){for(const [k,n] of Object.entries({pel:'root',chest:'spine01',head:'head',sL:'upperarm01.L',sR:'upperarm01.R',eL:'lowerarm01.L',eR:'lowerarm01.R',hL:'wrist.L',hR:'wrist.R',tL:'upperleg01.L',tR:'upperleg01.R',kL:'lowerleg01.L',kR:'lowerleg01.R',aL:'foot.L',aR:'foot.R'}))pts[k]=rig.B[n].wp.clone()}
    else pts.pel=V(...P.p).add(V(0,.7,0)),pts.head=pts.pel.clone().add(V(0,.6,0));
    const v=V(...vel),up=V(...P.up),old={};for(const k in pts){const h=clamp(pts[k].clone().sub(V(...P.p)).dot(up),0,1.6);old[k]=pts[k].clone().addScaledVector(v,-(.55+.42*h)/120).addScaledVector(V(Math.random()-.5,Math.random()*.6,Math.random()-.5),-.012)}
    const link=(a,b,s=1)=>pts[a]&&pts[b]&&links.push([a,b,pts[a].distanceTo(pts[b]),s]),links=[];
    for(const [a,b] of [['pel','chest'],['chest','head'],['chest','sL'],['chest','sR'],['sL','sR'],['pel','tL'],['pel','tR'],['tL','tR'],['sL','tL'],['sR','tR'],['sL','tR'],['sR','tL'],['head','sL'],['head','sR'],['sL','eL'],['eL','hL'],['sR','eR'],['eR','hR'],['tL','kL'],['kL','aL'],['tR','kR'],['kR','aR'],['pel','head']])link(a,b);
    doll={pts,old,links,acc:0,t:0,b:{p:board.g.position.clone(),q:board.g.quaternion.clone(),v:v.clone().multiplyScalar(.9).add(V(0,2+Math.random()*2,0)),w:V((Math.random()-.5)*14,(Math.random()-.5)*10,(Math.random()-.5)*14)}}}
  function fall(dt){const D=doll;D.t+=dt;D.acc+=dt;const h=1/120;while(D.acc>=h){D.acc-=h;
      for(const k in D.pts){const p=D.pts[k],o=D.old[k],v=p.clone().sub(o).multiplyScalar(.995);o.copy(p);p.add(v);p.y-=G*h*h;const d=p.clone().sub(o),l=d.length(),r=k==='head'?.13:k==='pel'||k==='chest'?.12:.06;if(l>1e-6){const c=cast(o.x,o.y,o.z,d.x/l,d.y/l,d.z/l,l+r);if(c&&c.t<l+r){const n=V(c.nx,c.ny,c.nz),e=p.clone().sub(V(c.x,c.y,c.z)).dot(n);if(e<r){p.addScaledVector(n,r-e);const t=p.clone().sub(o),vn=t.dot(n);t.addScaledVector(n,-vn);o.copy(p).addScaledVector(t,-.9).addScaledVector(n,Math.min(0,vn)*.2)}}}
        const c=cast(p.x,p.y+.35,p.z,0,-1,0,.35+r);if(c&&c.ny>.2&&p.y<c.y+r){p.y=c.y+r;o.x+=(p.x-o.x)*.12;o.z+=(p.z-o.z)*.12;o.y=Math.min(o.y,p.y)}}
      for(let i=0;i<10;i++){for(const [a,b,r,s] of D.links){const A=D.pts[a],B=D.pts[b],d=t1.copy(B).sub(A),l=d.length()||1e-6;d.multiplyScalar((l-r)/l*.5*s);A.add(d);B.sub(d)}
        for(const s of ['L','R']){/* knees and elbows do not fold flat, nor bend the wrong way far */const lim=(a,c,m)=>{const A=D.pts[a],C=D.pts[c];if(!A)return;const d=t1.copy(C).sub(A),l=d.length();if(l<m){d.multiplyScalar((l-m)/l*.5);A.add(d);C.sub(d)}};lim('t'+s,'a'+s,.42);lim('s'+s,'h'+s,.28)}}
      const b=D.b;b.v.y-=G*h;const l=b.v.length()*h,d=b.v.clone().normalize(),c=cast(b.p.x,b.p.y+.12,b.p.z,d.x,d.y,d.z,l+.14);if(c){const n=V(c.nx,c.ny,c.nz),vn=b.v.dot(n);if(vn<0){b.v.addScaledVector(n,-1.35*vn);b.v.multiplyScalar(.82);b.w.multiplyScalar(.7);if(n.y>.7&&Math.abs(vn)<2.5){/* settle on wheels or on its back */const u=V(0,1,0).applyQuaternion(b.q),q=Q().setFromUnitVectors(u,V(0,u.y>-.2?1:-1,0));b.q.premultiply(Q().slerp(q,.25));b.w.multiplyScalar(.4)}}}else b.p.addScaledVector(b.v,h);const w=b.w.length();if(w>1e-3)b.q.premultiply(Q().setFromAxisAngle(b.w.clone().divideScalar(w),w*h)).normalize()}
    board.g.position.copy(D.b.p);board.g.quaternion.copy(D.b.q);const p=D.pts;
    if(!rig){ghost.position.copy(p.pel).add(V(0,-.7,0));ghost.quaternion.setFromUnitVectors(V(0,1,0),p.head.clone().sub(p.pel).normalize());ghost.position.copy(p.pel).addScaledVector(p.head.clone().sub(p.pel).normalize(),-.7);return}
    const B=rig.B;for(const o of rig.list)o.lq.copy(o.q);const y=p.chest.clone().sub(p.pel).normalize(),x=p.tL.clone().sub(p.tR);x.addScaledVector(y,-x.dot(y)).normalize();const z=x.clone().cross(y);B.root.p.copy(p.pel);B.root.lq.copy(basis(x,y,z,Q())).multiply(B.root.rq);rig.all();
    /* the ribcage follows the shoulders */const sx=p.sL.clone().sub(p.sR);sx.addScaledVector(y,-sx.dot(y)).normalize();const qz=basis(sx,y,sx.clone().cross(y),Q());rig.world(B.spine02,qz.clone().multiply(B.spine02.rq));rig.down(B.spine02);const hy=p.head.clone().sub(p.chest).normalize();rig.world(B.neck01,Q().setFromUnitVectors(y,hy).multiply(qz).multiply(B.neck01.rq));rig.down(B.neck01);
    for(const s of ['L','R']){const mid=(a,k,c,f)=>{const m=p[a].clone().add(p[c]).multiplyScalar(.5),o=p[k].clone().sub(m);return o.lengthSq()>1e-4?o:f};limb('upperarm01.'+s,'lowerarm01.'+s,'wrist.'+s,p['h'+s],mid('s'+s,'e'+s,'h'+s,z.clone().negate()),...rig.arm);limb('upperleg01.'+s,'lowerleg01.'+s,'foot.'+s,p['a'+s],mid('t'+s,'k'+s,'a'+s,z.clone()),...rig.leg)}rig.flush()}
  /* ---------- riding ---------- */
  let clock=0;
  function pose(P,dt,speed){
    clock+=dt;const dir=P.fakie?-1:1;F.set(...P.f);U.set(...P.up);R.crossVectors(F,U).normalize();pos.set(...P.p);
    for(const w of board.wheels)w.rotation.z-=(P.air?.985:1)*(st.spin=P.air?(st.spin||0)*.995:speed*dir)*dt/DECK.wheel*.25;
    /* the board under the feet: pop, flips, manuals, grinds */
    let pitch=0,roll=0,yaw=0,lift=0;const pt=P.popT,fl=P.flip&&!P.flip.done?P.flip:null;
    if(P.air&&pt<.42){pitch=.62*Math.sin(clamp(pt/.13,0,1)*PI/2)*(1-sm(.1,.3,pt))*dir;lift=.06*Math.sin(PI*clamp(pt/.42,0,1))}
    if(P.manual)pitch=(P.manual.nose?-1:1)*dir*(.3+P.bal*.13);
    if(P.grind){const g=P.grind,a={'5-0':.3,tailslide:.24,nosegrind:-.28,noseslide:-.22,'crooked grind':-.2,'overcrook':-.2,'smith grind':-.16,'feeble grind':.12}[g.type]||0;pitch=a*dir;roll=P.bal*.12+({'smith grind':.12,'feeble grind':-.12,'crooked grind':.1}[g.type]||0);lift=-.045}
    if(fl){const t=fl.t,e=sm(.04,.93,t);roll=-fl.roll*fl.n*PI*2*e;yaw=fl.yaw*fl.n*PI*2*e;lift+=.05*Math.sin(t*PI)}
    if(P.vert&&P.air)lift+=0;const lean=P.air?0:P.lean*.13*clamp(speed/5,.4,1);st.pitch=mix(st.pitch,pitch,1-Math.exp(-(P.popT<.4?45:18)*dt));
    const piv=P.manual||P.air&&pt<.42?-Math.sign(st.pitch)*DECK.truck:0;deckQ.copy(basis(F,U,R,Q()));const lq=Q().setFromEuler(new THREE.Euler(roll+lean,yaw,st.pitch,'YZX'));deckQ.multiply(lq);
    deckP.copy(pos).addScaledVector(U,lift+(piv?Math.abs(Math.sin(st.pitch))*DECK.truck:0));if(fl)deckP.addScaledVector(U,.0);
    board.g.position.copy(deckP);board.g.quaternion.copy(deckQ);if(fl){/* a flipping board turns about its own middle, not about the ground */const c=V(0,DECK.top*.7,0);board.g.position.add(c.clone().applyQuaternion(basis(F,U,R,Q()))).sub(c.applyQuaternion(deckQ))}
    /* which way is up for a body: along the push of the ground, not along the ground */
    const load=P.air?0:clamp(speed*speed*Math.max(0,P.curve)/G,0,2.2);bodyUp.set(0,1,0).addScaledVector(U,.55+load).normalize();if(P.air)bodyUp.set(0,.55,0).addScaledVector(U,1).normalize();if(!P.air&&!P.grind)bodyUp.addScaledVector(R,P.lean*dir*(.1+.24*clamp(speed/14,0,1))).normalize();if(P.grind)bodyUp.addScaledVector(R,P.bal*.32).normalize();
    if(st.first){st.up.copy(bodyUp)}st.up.lerp(bodyUp,1-Math.exp(-(P.air?7:13)*dt)).normalize();
    const land=P.landT<.6?clamp(P.landF*.045,0,.62)*Math.sin(PI*clamp(P.landT/.42,0,1)**.55)*(1-sm(.2,.6,P.landT)):0;let cr=clamp(P.crouch+land,0,1);if(P.air&&pt<.12)cr=mix(P.hold?cr:.55,.02,sm(0,.09,pt));if(fl)cr=Math.max(cr,.42);
    const kick=P.kick,up=st.up,fwd=t1.copy(F).multiplyScalar(dir),bal=P.grind||P.manual?1:0;
    if(!rig){ghost.position.copy(deckP).addScaledVector(U,-.02);if(fl)ghost.position.addScaledVector(U,.22*Math.sin(fl.t*PI));const z=V().copy(R).addScaledVector(fwd,.7);z.addScaledVector(up,-z.dot(up)).normalize();ghost.quaternion.copy(basis(up.clone().cross(z),up.clone(),z,Q()));ghost.scale.set(1+cr*.12,1-cr*.3,1+cr*.12);st.first=false;return}
    if(!rig.B['upperleg01.L'].poleRest)setup();const B=rig.B,[l0,l1]=rig.leg,full=l0+l1;
    /* feet: left leads. Marks on the grip, carried by the deck unless the trick has the board to itself */
    const mark=(x,z,toe)=>V(x,DECK.top+rig.ankle*.92,z).applyQuaternion(deckQ).add(deckP);
    const still=basis(F,U,R,Q()),stay=(x,z,h)=>V(x,DECK.top+rig.ankle*.92+h,z).applyQuaternion(still).add(deckP);
    const slide=P.air&&pt<.3?.1*Math.sin(clamp(pt/.3,0,1)*PI):0;let fx=.27+slide*(dir>0?1:0),bx=-.33-(P.hold||P.air&&pt<.3?.07:0);
    let fl_=mark(fx,.0),fr_=mark(bx,-.005);const tail=P.grab&&/nose/.test(P.grab.name);void tail;
    if(fl){const t=fl.t,o=sm(0,.18,t)*(1-sm(.78,.97,t)),flick=Math.sin(clamp((t-.02)/.34,0,1)*PI)*(fl.roll?1:.25);fl_=stay(fx+.05*o,-.0,.2*o).addScaledVector(R,-flick*.24*Math.sign(fl.roll||1)).addScaledVector(U,flick*.1);fr_=stay(bx,.0,.17*o).addScaledVector(R,(fl.yaw?-.16*Math.sign(fl.yaw):.03)*Math.sin(clamp(t/.4,0,1)*PI))}
    let push=0;if(kick>.02&&!P.air){push=kick;const u=clamp((P.push-.1)/.52,0,1),g=V().copy(pos).addScaledVector(R,.24).addScaledVector(F,dir*(.34-1.02*u)).addScaledVector(U,rig.ankle*.95+.16*Math.sin(u*PI*1.0+PI)*0+.12*sm(.82,1,u)+.1*(1-sm(0,.12,u)));const back=dir>0?fr_:fl_;back.lerp(g,kick)}
    /* hips: a spring between the feet, pulled down by crouching, thrown about by the ride */
    const mid=fl_.clone().add(fr_).multiplyScalar(.5);if(push)mid.lerp(dir>0?fl_:fr_,push*.62);const height=full*mix(.955,.5,cr)*(1-.1*push),tall=rig.hipY-rig.B['upperleg01.L'].rp.y;
    const want=mid.clone().addScaledVector(up,height+tall).addScaledVector(R,-.05-.17*cr+(push?.1*push:0)).addScaledVector(fwd,.02+(P.hold?-.04:0)-(P.manual?(P.manual.nose?-.08:.08):0));
    if(st.first||st.hip.distanceToSquared(want)>4){st.hip.copy(want);st.hipV.set(0,0,0)}
    /* the spring works in the board's own frame so speed does not leave the body behind */
    {const o=st.lastPos?t2.copy(pos).sub(st.lastPos):t2.set(0,0,0);st.hip.add(o);const k=P.air?260:420,c=2*Math.sqrt(k)*.72,n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++){t3.copy(want).sub(st.hip).multiplyScalar(k).addScaledVector(st.hipV,-c);st.hipV.addScaledVector(t3,h);st.hip.addScaledVector(st.hipV,h)}(st.lastPos||(st.lastPos=V())).copy(pos)}
    /* never further than the legs reach */
    for(const f of [fl_,fr_]){const o=st.hip.clone().addScaledVector(up,-tall).sub(f),l=o.length(),m=full*.985;if(l>m)st.hip.addScaledVector(o,(m-l)/l)}
    /* where the chest points: across the board, opened towards where you are going; square to it when pushing */
    const open=mix(.55,.35,cr)+push*.75+(P.air?.1:0)+P.steer*dir*.25*(P.air?0:1),tw=P.air?clamp(P.spinV*.1,-.5,.5):0;
    const facing=(a,o)=>{o.copy(R).multiplyScalar(Math.cos(a)).addScaledVector(fwd,Math.sin(a));o.addScaledVector(up,-o.dot(up)).normalize();return o};
    const hipZ=facing(open*.55,V()),chZ=facing(open+.18+tw,V());st.chest.lerp(chZ,st.first?1:1-Math.exp(-14*dt)).normalize();
    for(const o of rig.list)o.lq.copy(o.q);const frame=(z,bend,side=0)=>{const zz=z.clone().addScaledVector(up,-z.dot(up)).normalize(),x=up.clone().cross(zz);const q=basis(x,up.clone(),zz,Q());return Q().setFromAxisAngle(x,bend).multiply(Q().setFromAxisAngle(zz,side)).multiply(q)};
    const bend=.1+cr*.78+push*.35+(P.grab?.3:0),sideB=P.lean*-.12+(P.grind?-P.bal*.35:0);const qh=frame(hipZ,bend*.42,0);B.root.p.copy(st.hip);B.root.lq.copy(qh).multiply(B.root.rq);rig.all();
    const spine=['spine05','spine04','spine03','spine02','spine01'];spine.forEach((n,i)=>{const t=(i+1)/5,z=hipZ.clone().lerp(st.chest,t).normalize();rig.world(B[n],frame(z,bend*(.42+.72*t)-.02,sideB*t).multiply(B[n].rq))});rig.down(B.spine01);
    /* eyes on the line ahead, or on the landing */
    tr.copy(speed>1?V(...P.v).normalize():fwd);if(P.air&&!P.vert)tr.addScaledVector(up,-.42);else if(P.vert&&P.air)tr.copy(U).multiplyScalar(.5).add(V(0,-.9,0));else tr.addScaledVector(up,-.18-cr*.1);if(fl)tr.copy(deckP).sub(B.head.wp).normalize();st.look.lerp(tr.normalize(),st.first?1:1-Math.exp(-9*dt)).normalize();
    {const lim=st.look.clone(),d=lim.dot(st.chest);if(d<.12)lim.addScaledVector(st.chest,.12-d+.1).normalize();const q0=frame(st.chest,bend*1.1,sideB),y=up.clone().addScaledVector(st.chest,bend*.35).normalize(),z=lim.clone().addScaledVector(y,-lim.dot(y)*.45).normalize(),yy=y.clone().addScaledVector(z,-y.dot(z)).normalize(),ql=basis(yy.clone().cross(z),yy,z,Q());for(const [n,k] of [['neck01',.25],['neck02',.45],['neck03',.68],['head',.96]]){rig.world(B[n],q0.clone().slerp(ql,k).multiply(B[n].rq))}}
    /* arms: out and low when calm, wide when it matters */
    const c=B.spine01.wp,wide=clamp(.3+speed*.02+(P.air?.32:0)+bal*.45+Math.abs(P.lean)*.12+land*.5,0,1),wob=Math.sin(clock*2.3)*.02+P.bal*.22*bal,X=st.chest.clone().cross(up).negate();/* X: towards the left hand */
    const hand=(s)=>{const k=s>0?1:-1,o=c.clone().addScaledVector(X,k*mix(.3,.62,wide)).addScaledVector(up,mix(-.52,-.1,wide)+k*wob+(P.air&&pt<.35?.16*Math.sin(pt/.35*PI):0)-cr*.1).addScaledVector(st.chest,mix(.16,.22,cr)+(s<0?-.04:.06)*wide);if(push)o.addScaledVector(fwd,k*.26*Math.sin(clamp(P.push/.6,0,1)*PI*2)).addScaledVector(up,-.12*push);if(P.hold)o.addScaledVector(up,-.2*P.charge).addScaledVector(st.chest,-.12*P.charge);return o};
    let hl=hand(1),hr=hand(-1);const e=st.first?1:1-Math.exp(-(P.grab?20:11)*dt);const rel=(o,w)=>{/* smoothing relative to the body */o.lerp(w.clone().sub(c),e);return c.clone().add(o)};
    if(P.grab){const g=P.grab.name,at=(x,z)=>V(x,DECK.top-.0,z).applyQuaternion(deckQ).add(deckP);if(/indy|stalefish|crail/.test(g))hr=at(g==='crail'?.4:g==='stalefish'?-.08:-.02,g==='stalefish'?-.17:.17);else if(/melon|method/.test(g))hl=at(.06,-.17);else if(/nose/.test(g))hl=at(.56,.02);else if(/roast/.test(g))hr=at(-.1,-.16);else hr=at(-.56,.02);if(g==='method')hr.addScaledVector(up,.35)}
    hl=rel(st.handL,hl);hr=rel(st.handR,hr);
    const elbow=k=>up.clone().multiplyScalar(-.75).addScaledVector(st.chest,-.55).addScaledVector(X,k*.55);limb('upperarm01.L','lowerarm01.L','wrist.L',hl,elbow(1),...rig.arm);limb('upperarm01.R','lowerarm01.R','wrist.R',hr,elbow(-1),...rig.arm);
    /* legs: knees go over the toes */
    const knee=k=>R.clone().multiplyScalar(.9).addScaledVector(F,k*mix(.42,.3,cr)).addScaledVector(up,.12);const kl=knee(1),kr=knee(-1).lerp(fwd.clone().multiplyScalar(1.1),dir>0?push:0);if(dir<0&&push)kl.lerp(fwd,push);limb('upperleg01.L','lowerleg01.L','foot.L',fl_,kl,l0,l1);limb('upperleg01.R','lowerleg01.R','foot.R',fr_,kr,l0,l1);
    /* soles flat on the grip, toes a little open */
    const sole=(n,a,w,q0)=>{const q=q0.clone().multiply(Q().setFromAxisAngle(V(0,1,0),a));rig.world(B[n],q.multiply(B[n].rq));void w};
    const boardFeet=fl?still:deckQ.clone().multiply(Q().setFromEuler(new THREE.Euler(-roll-lean,-yaw,0,'YZX')).normalize());const footQ=fl?still:P.grind||P.manual||P.air&&pt<.42?deckQ:boardFeet;void footQ;const qf=fl?still:deckQ,runQ=basis(U.clone().cross(fwd),U.clone(),fwd.clone(),Q());
    sole('foot.L',.42,0,dir<0&&push>.02?qf.clone().slerp(runQ,push):qf);sole('foot.R',.12,0,dir>0&&push>.02?qf.clone().slerp(runQ,push):qf);
    rig.flush();st.first=false}
  return {root,board,attach,ghost,get human(){return human},state:st,
    update(P,dt,hull){const sp=len(P.v);if(P.bail>0){if(!doll)drop(P,P.v,hull);fall(dt)}else{if(doll){doll=null;st.first=true;st.lastPos=null}pose(P,dt,sp)}root.visible=true},
    centre(o){if(doll)return o.copy(doll.pts.pel);return o.copy(rig?st.hip:pos)},get falling(){return !!doll},reset(){doll=null;st.first=true;st.lastPos=null},
    /* replay: everything that moves, as numbers */
    snap(){const a=[...board.g.position.toArray(),...board.g.quaternion.toArray()];if(rig){a.push(...rig.B.root.p.toArray());for(const o of rig.list)a.push(o.lq.x,o.lq.y,o.lq.z,o.lq.w)}else a.push(...ghost.position.toArray(),...ghost.quaternion.toArray());return new Float32Array(a)},
    show(a,b,k){const q=Q(),r=Q();const vec=(o,i)=>o.set(a[i]+(b[i]-a[i])*k,a[i+1]+(b[i+1]-a[i+1])*k,a[i+2]+(b[i+2]-a[i+2])*k),quat=(o,i)=>o.copy(q.fromArray(a,i).slerp(r.fromArray(b,i),k));if(a.length!==b.length)return;vec(board.g.position,0);quat(board.g.quaternion,3);if(rig&&a.length>20){vec(rig.B.root.p,7);rig.list.forEach((o,i)=>quat(o.lq,10+i*4));rig.flush();st.hip.copy(rig.B.root.p)}else if(!rig){vec(ghost.position,7);quat(ghost.quaternion,10)}}};
}
/* the default skater, dressed from the wardrobe. Somebody's own character from the Character page wins if there is one */
export const LOOK={base:'male',gender:1,stature:177,statureUser:true,age:.46,muscle:.5,weight:.42,race:{african:.55,asian:.1,caucasian:.35},skinTex:'young_african_male',tone:1.12,hair:{style:'afro01',color:'#1a1310'},brows:{style:'eyebrow001',color:'#17100c'},suit:{style:'none',color:'#555555'},
  top:{style:'elvs_hooded_sweat_jacket1',color:'#d8d2c4'},bottom:{style:'mindfront_male_trousers_1',color:'#6f7f95'},shoes:{style:'punkduck_comfortable_sneakers',color:'#f2f0ea'},head:{style:'mindfront_knitted_hat_01',color:'#d1452f'}};
export async function loadHuman(){
  const {createHuman,DEFAULT}=await import('../../human.js');const h=await createHuman({THREE,base:'assets/human/',onTex:()=>{}});
  let saved=null;try{const c=JSON.parse(localStorage.getItem('n0.core.character')||'null');if(c&&c.format==='n0character'&&c.look&&!c.look.nude)saved=c.look}catch{}
  const wear=async l=>{h.load({...structuredClone(DEFAULT),...structuredClone(l)});await h.apply();await h.outfit()};
  try{await wear(saved||LOOK)}catch(e){if(!saved)throw e;await wear(LOOK)}
  h.pose('A-pose');h.root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});
  return {bones:h.bones,rootObj:h.root,api:h,own:!!saved};
}
