// Things you can pick up, open, switch and find: the hold-and-inspect system, extra props, light switch,
// ceiling light, blacklight with a hidden message, dust in the window light, and the secrets counter.
import * as THREE from 'three';
import {makeAmbient,view} from './rust.js';
import {mkCanvas,tex,DESK_Y} from './world.js';
const SKEY='n0ise-room-secrets';
export const SECRETS={tape:'The tape in the drawer',polaroid:'Under the keyboard',uv:'Writing in the dark',lava:'Lava lamp, three times',coffee:'Finish the coffee',ghost:'Caught N0BODY three times',zine:'Read the zine to the end',bside:'The B-side',letters:'N 0 I S E',tabletop:'Floor to tabletop',bowl:'Round the bowl'};
export function createExtras({scene,camera,dom,W,sfx,toast,onUse}){
  const std=o=>new THREE.MeshStandardMaterial(o);
  const items=new Map();const interactive=W.interactive;
  const reg=(obj,info)=>{obj.traverse(o=>{o.userData.action='item';o.userData.item=obj});items.set(obj,info);interactive.push(obj);return obj};
  let found={};try{found=JSON.parse(localStorage.getItem(SKEY)||'{}')}catch(e){}
  const secret=k=>{if(found[k])return;found[k]=1;try{localStorage.setItem(SKEY,JSON.stringify(found))}catch(e){}sfx.secret&&sfx.secret();toast(`Secret found · ${SECRETS[k]} · ${Object.keys(found).length}/${Object.keys(SECRETS).length}`)};
  /* ---------- props ---------- */
  const dY=DESK_Y;
  // spray cans by the brick wall
  const label=(col,name)=>{const c=mkCanvas(256,128),g=c.getContext('2d');g.fillStyle='#16161a';g.fillRect(0,0,256,128);g.fillStyle=col;g.fillRect(0,30,256,68);g.fillStyle='#111';g.font='900 34px "Arial Black",Arial';g.fillText(name,14,78);g.fillStyle='#fff';g.font='bold 12px monospace';g.fillText('n0ise · 400ml · matt',14,116);return tex(c)};
  const mkCan=(col,name)=>{const o=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(.033,.033,.19,28,1,true),new THREE.MeshPhysicalMaterial({map:label(col,name),metalness:.55,roughness:.35,clearcoat:.7}));b.position.y=.095;o.add(b);
    const bot=new THREE.Mesh(new THREE.CircleGeometry(.033,24),std({color:0x888,metalness:1,roughness:.3}));bot.rotation.x=Math.PI/2;bot.position.y=.001;o.add(bot);
    const sh=new THREE.Mesh(new THREE.SphereGeometry(.033,24,10,0,Math.PI*2,0,Math.PI/2),std({color:0xc4c8d0,metalness:1,roughness:.2}));sh.position.y=.19;sh.scale.y=.6;o.add(sh);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.029,.031,.05,24),new THREE.MeshPhysicalMaterial({color:col,roughness:.3,clearcoat:.5}));cap.position.y=.225;o.add(cap);
    o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});scene.add(o);return o};
  [['#e8152f','RED',-2.72,-.9,0],['#ffd400','YELLOW',-2.62,-.98,.6],['#19c3ff','CYAN',-2.78,-1.05,1.4],['#111111','BLACK',-2.55,-.82,2]].forEach(([c,n,x,z,r],i)=>{const o=mkCan(c,n);o.position.set(x,0,z);o.rotation.y=r;
    if(i===3){o.rotation.z=Math.PI/2;o.position.y=.033}
    reg(o,{name:`${n.toLowerCase()} can`,desc:'Shake it. Load it. Hit the wall.',use:{label:'Load this colour',fn:()=>{onUse('spray',c)}}})});
  // skateboard leaning on the back wall
  const deck=new THREE.Group();{const dC=mkCanvas(512,128),g=dC.getContext('2d');g.fillStyle='#e8e2d4';g.fillRect(0,0,512,128);g.fillStyle='#e0102a';g.font='900 80px "Arial Black",Arial';g.fillText('n0ise',80,96);g.fillStyle='#111';for(let i=0;i<8;i++)g.fillRect(20+i*60,6,30,4);
    const grip=mkCanvas(256,64);{const q=grip.getContext('2d');q.fillStyle='#141414';q.fillRect(0,0,256,64);for(let i=0;i<3000;i++){q.fillStyle=`rgba(255,255,255,${Math.random()*.1})`;q.fillRect(Math.random()*256,Math.random()*64,1,1)}}
    const shape=new THREE.Shape();const L=.4,Wd=.1;shape.moveTo(-L+Wd,-Wd);shape.lineTo(L-Wd,-Wd);shape.absarc(L-Wd,0,Wd,-Math.PI/2,Math.PI/2);shape.lineTo(-L+Wd,Wd);shape.absarc(-L+Wd,0,Wd,Math.PI/2,Math.PI*1.5);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2});geo.center();
    const uv=geo.attributes.uv,pos=geo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+L)/(2*L),(pos.getY(i)+Wd)/(2*Wd));
    const d=new THREE.Mesh(geo,[std({map:tex(grip),roughness:1}),std({map:tex(dC),roughness:.6})]);deck.add(d);
    const truckM=std({color:0xb8bcc4,metalness:.9,roughness:.35}),whM=std({color:0xf0ead8,roughness:.5});
    [-.27,.27].forEach(x=>{const t=new THREE.Mesh(new THREE.BoxGeometry(.04,.16,.03),truckM);t.position.set(x,0,-.028);deck.add(t);[-.075,.075].forEach(y=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,.032,18),whM);w.position.set(x,y,-.05);deck.add(w)})});
    deck.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
    deck.position.set(1.72,.42,-2.4);deck.rotation.set(-.12,0,Math.PI/2-.05);deck.rotateY(Math.PI);scene.add(deck)}
  reg(deck,{name:'skateboard',desc:'8.0" deck, grip worn on the tail. Ride it in the park on the table.',use:{label:'Skate the park',fn:()=>onUse('skate')}});
  // a cassette hidden in the drawer
  const tape=new THREE.Group();{const c=mkCanvas(256,160),g=c.getContext('2d');g.fillStyle='#1a1a1a';g.fillRect(0,0,256,160);g.fillStyle='#f2efe6';g.fillRect(16,14,224,72);g.fillStyle='#e0102a';g.fillRect(16,14,224,14);g.fillStyle='#111';g.font='bold 20px "Comic Sans MS",cursive';g.fillText('noise floor mix',26,64);g.font='12px monospace';g.fillText('side A · do not tape over',26,80);
    g.fillStyle='#333';g.fillRect(56,96,144,44);g.fillStyle='#ddd';[86,170].forEach(x=>{g.beginPath();g.arc(x,118,14,0,7);g.fill()});
    const b=new THREE.Mesh(new THREE.BoxGeometry(.1,.012,.064),[std({color:0x1a1a1a,roughness:.5}),std({color:0x1a1a1a}),std({map:tex(c),roughness:.5}),std({color:0x1a1a1a}),std({color:0x1a1a1a}),std({color:0x1a1a1a})]);tape.add(b)}
  tape.position.set(-.05,-.075,-.3);tape.rotation.y=.3;W.drawer.add(tape);
  reg(tape,{name:'cassette',desc:'"noise floor mix". Someone hid this.',secret:'tape',use:{label:'Play it on the boombox',fn:()=>onUse('tape')}});
  // a polaroid under the keyboard
  const pol=new THREE.Group();{const c=mkCanvas(256,300),g=c.getContext('2d');g.fillStyle='#f4f2ec';g.fillRect(0,0,256,300);const gr=g.createLinearGradient(0,16,0,236);gr.addColorStop(0,'#1b2440');gr.addColorStop(.6,'#ff7a40');gr.addColorStop(1,'#2a1a1a');g.fillStyle=gr;g.fillRect(16,16,224,220);
    g.fillStyle='#0b0b10';for(let x=16;x<240;x+=18){const h=30+Math.random()*90;g.fillRect(x,236-h,16,h)}g.fillStyle='#ffe0a0';g.beginPath();g.arc(170,120,18,0,7);g.fill();
    g.fillStyle='#223';g.font='22px "Comic Sans MS",cursive';g.fillText('the roof, 3am',40,276);
    const p=new THREE.Mesh(new THREE.PlaneGeometry(.075,.088),std({map:tex(c),roughness:.4,side:THREE.DoubleSide}));p.rotation.x=-Math.PI/2;pol.add(p)}
  pol.position.set(.06,dY+.0012,-1.83);pol.rotation.y=.25;scene.add(pol);
  reg(pol,{name:'polaroid',desc:'"the roof, 3am". On the back: look out the window at night.',secret:'polaroid'});
  W.mug&&reg(W.mug,{name:'coffee',desc:'Cold. Black. Still drinkable?',use:{label:'Take a sip',fn:()=>{sips++;sfx.sip&&sfx.sip();if(sips>=3){secret('coffee');toast('Mug empty. You feel awake.')}else toast(['Cold.','Still cold.'][sips-1]||'')}}});let sips=0;
  /* ---------- things to read ---------- */
  const flat=(w,d,h,col,x,y,z,ry,draw)=>{const o=new THREE.Group();const c=mkCanvas(512,Math.round(512*d/w)),g=c.getContext('2d');draw(g,c.width,c.height);
    const top=std({map:tex(c),roughness:.8}),side=std({color:col,roughness:.8});const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[side,side,top,side,side,side]);m.position.y=h/2;m.castShadow=m.receiveShadow=true;o.add(m);o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);return o};
  const zine=flat(.15,.21,.004,0xf4f1ea,-.55,0,-.35,.5,(g,w,h)=>{g.fillStyle='#f4f1ea';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font='900 120px "Arial Black",Arial';g.fillText('n0ise',20,140);g.fillStyle='#e0102a';g.fillRect(20,170,w-40,8);g.fillStyle='#111';g.font='bold 34px monospace';g.fillText('ZINE #3 · FREE',24,230);
    g.font='28px monospace';['how to degauss','the noise floor','skate the room','N0BODY speaks'].forEach((t,i)=>g.fillText('· '+t,24,300+i*44));for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.05})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}});
  reg(zine,{name:'n0ise zine #3',desc:'Photocopied, stapled, a bit damp.',use:{label:'Read it',fn:()=>onUse('read','zine')}});
  const note=flat(.16,.22,.012,0x1a1a1a,.38,dY,-2.32,-.25,(g,w,h)=>{g.fillStyle='#202020';g.fillRect(0,0,w,h);g.fillStyle='#c6ff00';g.fillRect(w-60,0,24,h);g.fillStyle='#eee';g.font='bold 40px "Comic Sans MS",cursive';g.fillText('sketches',40,120);g.font='26px monospace';g.fillText('do not read',44,170)});
  reg(note,{name:'sketchbook',desc:'Black cover, elastic band, a lime stripe.',use:{label:'Flip through',fn:()=>onUse('read','sketch')}});
  // a crate of records by the shelf
  const crate=new THREE.Group();crate.position.set(2.55,0,-1.95);crate.rotation.y=-.3;scene.add(crate);
  {const wd=std({color:0x8a6a44,roughness:.85});[[.34,.02,.34,0,.01,0],[.34,.24,.02,0,.12,-.16],[.34,.24,.02,0,.12,.16],[.02,.24,.34,-.16,.12,0],[.02,.24,.34,.16,.12,0]].forEach(([w,h,d,x,y,z])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wd);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;crate.add(b)})}
  const RECS=[['n0ise FM vol.1','#e0102a',2],['static garden','#19c3ff',3],['night bus','#ffd400',4],['B-side (do not play)','#111111',5]];
  RECS.forEach(([n,col,v],i)=>{const c=mkCanvas(256,256),g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,256,256);g.fillStyle=col==='#111111'?'#c6ff00':'#111';g.font='900 34px "Arial Black",Arial';g.fillText(n.split(' ')[0],16,60);g.font='bold 18px monospace';g.fillText(n,16,230);g.beginPath();g.arc(190,120,40,0,7);g.globalAlpha=.25;g.fill();g.globalAlpha=1;
    const sl=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(.31,.31,.006),[std({color:col}),std({color:col}),std({color:col}),std({color:col}),std({map:tex(c),roughness:.6}),std({color:0x222})]);m.castShadow=true;sl.add(m);
    sl.position.set(0,.17,-.11+i*.06);sl.rotation.x=-.18;crate.add(sl);
    reg(sl,{name:n,desc:i===3?'Hand-written label: do not play.':'12", 33⅓. Sleeve is a little worn.',use:{label:'Put it on',fn:()=>onUse('record',{name:n,v})}})});
  // headphones on the desk
  const phones=new THREE.Group();{const band=new THREE.Mesh(new THREE.TorusGeometry(.075,.009,8,24,Math.PI),std({color:0x151515,roughness:.5}));phones.add(band);[-1,1].forEach(s=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.03,20),std({color:0x222,roughness:.4}));c.rotation.z=Math.PI/2;c.position.set(s*.075,0,0);phones.add(c)})}
  phones.position.set(-.3,dY+.04,-2.05);phones.rotation.set(-Math.PI/2+.2,0,.4);phones.traverse(m=>{if(m.isMesh)m.castShadow=true});scene.add(phones);
  reg(phones,{name:'headphones',desc:'Closed back, one cushion is peeling. Good for the radio.',use:{label:'Listen closer',fn:()=>onUse('radio')}});
  /* ---------- a ball to throw ---------- */
  const ballM=std({color:0xd8f03a,roughness:.85});const ball=new THREE.Mesh(new THREE.SphereGeometry(.033,20,14),ballM);ball.castShadow=true;ball.position.set(-1.32,.033,1.62);scene.add(ball);ball.userData.action='ball';interactive.push(ball);
  const bv=new THREE.Vector3();let ballLive=false;
  function throwBall(){const f=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);ball.position.copy(camera.position).addScaledVector(f,.3);bv.copy(f).multiplyScalar(6.5);bv.y+=1.2;ballLive=true;sfx.pick&&sfx.pick()}
  function ballStep(dt){
    const skate=api.skate;
    if(skate&&document.body.dataset.s==='skate'){
      const p=skate.where(hp),v=skate.P.v,sp=skate.speed,dx=ball.position.x-p.x,dz=ball.position.z-p.z;
      if(Math.hypot(dx,dz)<.078&&Math.abs(ball.position.y-p.y)<.095&&sp>1&&bv.length()<sp*.09){
        bv.set(v[0]*.11,.68,v[2]*.11);ballLive=true;sfx.bump?.()
      }
    }
    if(!ballLive)return;
    const before=ball.position.y;
bv.y-=9.8*dt;ball.position.addScaledVector(bv,dt);const p=ball.position,r=.033;let hit=0;
    const deskTop=Math.abs(p.x)<.95&&p.z>-2.5&&p.z<-1.7&&p.y<DESK_Y+r&&p.y>DESK_Y-.1;
    const surface=skate&&p.y<1.2?skate.surface(p.x,p.z,before-r):0;
    if(surface>0&&p.y<surface+r&&bv.y<0){
      p.y=surface+r;hit=-bv.y;bv.y*=-.48;bv.x*=.9;bv.z*=.9;
      if(bv.length()<.1)ballLive=false;
    }
    if(p.y<r){p.y=r;if(bv.y<0){hit=Math.abs(bv.y);bv.y*=-.62;bv.x*=.86;bv.z*=.86}}
    if(deskTop&&bv.y<0){p.y=DESK_Y+r;hit=Math.abs(bv.y);bv.y*=-.55}
    if(p.x<-2.96+r||p.x>2.96-r){p.x=Math.max(-2.96+r,Math.min(2.96-r,p.x));hit=Math.abs(bv.x);bv.x*=-.7}
    if(p.z<-2.45+r||p.z>1.96-r){p.z=Math.max(-2.45+r,Math.min(1.96-r,p.z));hit=Math.abs(bv.z);bv.z*=-.7}
    if(p.y>2.97){p.y=2.97;bv.y*=-.5}
    ball.rotation.x+=bv.z*dt/r;ball.rotation.z-=bv.x*dt/r;if(hit>.6)sfx.drop&&sfx.drop();
    if(p.y<=r+.001&&bv.length()<.08){ballLive=false}if(p.y<=r+.001){bv.x*=Math.pow(.4,dt);bv.z*=Math.pow(.4,dt)}}
  /* ---------- night practicals: fairy lights on the bricks, a clamp lamp over the park ---------- */
  const fairy=new THREE.Group();scene.add(fairy);const fbM=new THREE.MeshBasicMaterial({color:0xffc070});const FN=34,fl=[];
  for(let i=0;i<FN;i++){const u=i/(FN-1),z=-2.35+u*4.2,y=2.62-Math.sin((u*3%1)*Math.PI)*.14;const b=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),fbM);b.position.set(-2.93,y,z);b.userData.bulb='fairy';b.userData.noBake=true;fairy.add(b)}
  {const pts=fairy.children.map(b=>b.position.clone());const w=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.0025,4),std({color:0x222}));fairy.add(w)}
  for(let k=0;k<4;k++){const L=new THREE.PointLight(0xffb060,0,3.2,1.6);L.position.set(-2.75,2.45,-2+k*1.25);scene.add(L);fl.push(L)}
  fairy.traverse(o=>{o.userData.action='fairy';o.userData.noCast=true});interactive.push(fairy);
  const clamp=new THREE.Group();clamp.position.set(2.15+.7,.652,.1-.5);scene.add(clamp);
  /* an architect's lamp: clamp, two sprung arms, a deep head hung over the middle of the park */
  const head=new THREE.Vector3(-.62,.66,.34);
  {const m=new THREE.MeshPhysicalMaterial({color:0x17191c,metalness:.3,roughness:.34,clearcoat:.6}),br=std({color:0xc9a35a,metalness:1,roughness:.28}),bar=(a,b,r,mm)=>{const d=new THREE.Vector3().subVectors(b,a),c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),14),mm);c.position.copy(a).addScaledVector(d,.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());clamp.add(c)},P=(...a)=>new THREE.Vector3(...a);
   const e=P(.02,.52,-.03),h=P(-.56,.77,.31);for(const o of [-.012,.012]){bar(P(.0+o,.03,0),e.clone().add(P(o,0,0)),.0042,m);bar(e.clone().add(P(0,0,o)),h.clone().add(P(0,0,o)),.0042,m)}for(const q of [P(0,.03,0),e,h]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.036,24),br);c.rotation.x=Math.PI/2;c.position.copy(q);clamp.add(c)}
   const b=new THREE.Mesh(new THREE.CylinderGeometry(.032,.034,.03,28),m);b.position.y=.012;clamp.add(b);
   const sh=new THREE.Mesh(new THREE.LatheGeometry([[.018,.105],[.03,.1],[.034,.06],[.05,.035],[.078,0],[.0765,0],[.048,.034],[.031,.06]].map(a=>new THREE.Vector2(...a)),48),new THREE.MeshPhysicalMaterial({color:0x17191c,metalness:.3,roughness:.34,clearcoat:.6,side:THREE.DoubleSide}));sh.position.copy(head);sh.rotation.set(.12,0,.1);clamp.add(sh)}
  const clampB=new THREE.Mesh(new THREE.SphereGeometry(.022,20,14),new THREE.MeshBasicMaterial({color:0x332e28}));clampB.position.copy(head).add(new THREE.Vector3(0,.028,0));clampB.userData.noBake=true;clamp.add(clampB);
  const parkL=new THREE.SpotLight(0xfff0dc,0,3.4,1.12,.55,2);parkL.position.copy(clamp.position).add(head).add(new THREE.Vector3(0,.006,0));parkL.target.position.set(2.12,.66,.12);scene.add(parkL,parkL.target);parkL.castShadow=true;parkL.shadow.mapSize.set(2048,2048);parkL.shadow.bias=-.0009;parkL.shadow.normalBias=.0008;parkL.shadow.radius=3;parkL.shadow.camera.near=.03;
  clamp.traverse(o=>{o.userData.action='clamp';o.userData.noCast=true});interactive.push(clamp);
  let fairyOn=null,clampOn=null,nightNow=0;
  function nightLights(nk){nightNow=nk;const f=fairyOn??nk>.35,c=clampOn??nk>.35;fl.forEach((L,i)=>L.intensity=f?.55+.05*i%2:0);fbM.color.set(f?0xffc070:0x3a3026);if(f)fbM.color.multiplyScalar(3);
    clampB.material.color.set(c?0xfff2dc:0x332e28);if(c)clampB.material.color.multiplyScalar(9)}
  /* ---------- ceiling light + switch ---------- */
  const pend=new THREE.Group();pend.position.set(.1,3,-1.1);scene.add(pend);
  {const cord=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.3,6),std({color:0x111}));cord.position.y=-.15;pend.add(cord);
   const shade=new THREE.Mesh(new THREE.CylinderGeometry(.09,.24,.2,32,1,true),std({color:0x1d1d1f,metalness:.4,roughness:.5,side:THREE.DoubleSide}));shade.position.y=-.38;pend.add(shade);shade.userData.noCast=true}
  const cbulbM=new THREE.MeshBasicMaterial({color:0x332e28});const cbulb=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),cbulbM);cbulb.position.y=-.42;cbulb.userData.noBake=true;pend.add(cbulb);
  const ceil=new THREE.PointLight(0xffd6a0,0,7,1.6);ceil.name='room-ceiling-light';ceil.position.set(.1,2.52,-1.1);ceil.castShadow=true;ceil.shadow.mapSize.set(512,512);ceil.shadow.bias=-.002;scene.add(ceil);
  // The old plate was behind the desk's slat panel. Keep this one on the exposed wall below the left poster.
  const sw=new THREE.Group();sw.name='room-ceiling-switch';sw.position.set(-1.2,1.25,-2.48);scene.add(sw);
  const plate=new THREE.Mesh(new THREE.BoxGeometry(.115,.158,.016),std({color:0xdcd6ca,roughness:.47,emissive:0x686055,emissiveIntensity:.38}));sw.add(plate);
  const rocker=new THREE.Mesh(new THREE.BoxGeometry(.046,.064,.019),std({color:0x706557,roughness:.55,emissive:0x27221c,emissiveIntensity:.32}));rocker.position.z=.014;rocker.rotation.x=.25;sw.add(rocker);
  const pilot=new THREE.Mesh(new THREE.BoxGeometry(.029,.007,.004),new THREE.MeshBasicMaterial({color:0x686156}));pilot.position.set(0,-.056,.009);sw.add(pilot);
  // A little extra finger room, without drawing a floating hitbox or covering another prop.
  const switchHit=new THREE.Mesh(new THREE.BoxGeometry(.19,.235,.045),new THREE.MeshBasicMaterial({visible:false}));switchHit.position.z=.008;sw.add(switchHit);
  sw.traverse(o=>{o.userData.action='switch';o.userData.noCast=true});interactive.push(sw);
  let ceilOn=false;const setCeil=on=>{ceilOn=on;ceil.intensity=on?5.5:0;cbulbM.color.set(on?0xfff0d8:0x332e28);if(on)cbulbM.color.multiplyScalar(4);rocker.rotation.x=on?-.25:.25;pilot.material.color.set(on?0xb5d68c:0x686156);sfx.switch&&sfx.switch();checkUV()};
  /* ---------- blacklight + hidden message ---------- */
  const uvT=new THREE.Group();uvT.position.set(-2.93,2.72,-.25);scene.add(uvT);
  {const tube=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.6,12),new THREE.MeshBasicMaterial({color:0x221a33}));tube.rotation.x=Math.PI/2;uvT.add(tube);uvT.userData.tube=tube;
   const fx=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.64),std({color:0x222,metalness:.6,roughness:.4}));fx.position.x=-.02;uvT.add(fx)}
  uvT.traverse(o=>o.userData.action='uv');interactive.push(uvT);
  const uvL=new THREE.PointLight(0x7a3cff,0,4.5,1.8);uvL.position.set(-2.75,2.6,-.25);scene.add(uvL);
  const msgC=mkCanvas(1024,512);{const g=msgC.getContext('2d');g.font='900 150px "Arial Black",Arial';g.lineWidth=10;g.strokeStyle='#39ff88';g.fillStyle='rgba(57,255,136,.25)';
    g.save();g.translate(80,220);g.rotate(-.06);g.fillText('THE NOISE',0,0);g.strokeText('THE NOISE',0,0);g.fillText('IS THE KEY',30,160);g.strokeText('IS THE KEY',30,160);g.restore();
    g.font='40px "Comic Sans MS",cursive';g.fillStyle='#ff4af0';g.fillText('type n0ise anywhere in the room',160,470)}
  const msg=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshBasicMaterial({map:tex(msgC),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
  msg.rotation.y=Math.PI/2;msg.position.set(-2.985,1.35,-.9);msg.userData.noCast=true;scene.add(msg);
  let uvOn=false;
  function checkUV(){const lampsOff=!ceilOn&&!(W.spot.intensity>0);msg.userData.target=uvOn?(lampsOff?1:.18):0}
  const setUV=on=>{uvOn=on;uvL.intensity=on?3:0;uvT.userData.tube.material.color.set(on?0xb070ff:0x221a33);if(on)uvT.userData.tube.material.color.multiplyScalar(2.5);sfx.switch&&sfx.switch();checkUV()};
  /* ---------- dust in the light ---------- */
  const DN=mobileish()?140:320;function mobileish(){return matchMedia('(pointer:coarse)').matches}
  const dp=new Float32Array(DN*3),ds=[];for(let i=0;i<DN;i++){dp[i*3]=-2.9+Math.random()*2.4;dp[i*3+1]=.3+Math.random()*2.4;dp[i*3+2]=-2.4+Math.random()*2.6;ds.push(Math.random()*6.28)}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dustT=(()=>{const c=mkCanvas(32,32),g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32);return tex(c)})();
  const dm=new THREE.PointsMaterial({map:dustT,size:.009,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,color:0xfff2dd});
  let amb=null;const dust=new THREE.Points(dg,dm);dust.frustumCulled=false;scene.add(dust);
  /* ---------- lava lamp clicks ---------- */
  let lavaN=0,lavaHue=0;const lavaCols=[0xff5a2a,0x2aff9a,0x3a7aff,0xff2bd6,0xffe02a];
  /* ---------- hold & inspect ---------- */
  let held=null;const hp=new THREE.Vector3(),hq=new THREE.Quaternion(),rot=new THREE.Quaternion(),tq=new THREE.Quaternion(),fill=new THREE.PointLight(0xffffff,0,1.2,2);scene.add(fill);
  let hd=.42;
  function pickUp(obj){if(held)return;const info=items.get(obj);held={obj,info,parent:obj.parent,lp:obj.position.clone(),lq:obj.quaternion.clone(),ls:obj.scale.clone(),t:0,back:false};
    obj.updateMatrixWorld(true);held.wp=obj.getWorldPosition(new THREE.Vector3());held.wq=obj.getWorldQuaternion(new THREE.Quaternion());held.ws=obj.getWorldScale(new THREE.Vector3());
    scene.attach(obj);const b=new THREE.Box3().setFromObject(obj),sz=b.getSize(new THREE.Vector3()).length();held.k=Math.min(3,.2/Math.max(.02,sz));
    held.c=b.getCenter(new THREE.Vector3()).sub(held.wp);
    rot.identity();hd=.42;sfx.pick&&sfx.pick();if(info.secret)secret(info.secret);return info}
  function putDown(){if(!held||held.back)return;held.back=true;held.t=0;held.fp=held.obj.position.clone();held.fq=held.obj.quaternion.clone();held.fs=held.obj.scale.clone();sfx.drop&&sfx.drop()}
  function rotateBy(dx,dy){if(!held)return;const qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),dx*.01),qx=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),dy*.01);rot.premultiply(qy).premultiply(qx)}
  const ease=t=>1-Math.pow(1-Math.min(1,t),3);
  let drawerOpen=false,drawerX=0,kbLift=0,kbUp=false,rustAnim=null;
  function tick(dt,t){
    // drawer and keyboard
    if(rustAnim){const a=rustAnim();drawerX=a[0];kbLift=a[1]}else{drawerX+=((drawerOpen?.34:0)-drawerX)*Math.min(1,dt*8);kbLift+=((kbUp?1:0)-kbLift)*Math.min(1,dt*7)}
    W.drawer.position.z=-2.1+.365+drawerX;W.kb.position.set(0,DESK_Y+kbLift*.06,-1.84+kbLift*.12);W.kb.rotation.x=-kbLift*.5;
    // dust drifts
    if(amb){amb.step(dt);dp.set(view(amb.dust_ptr(),DN*3))}else for(let i=0;i<DN;i++){ds[i]+=dt*.3;dp[i*3]+=Math.sin(ds[i]*1.3)*.0004;dp[i*3+1]+=Math.sin(ds[i])*.0003-.00008;dp[i*3+2]+=Math.cos(ds[i]*.9)*.0004;if(dp[i*3+1]<.2)dp[i*3+1]=2.7}dg.attributes.position.needsUpdate=true;
    for(let j=0;j<4;j++)ballStep(dt/4);
    msg.material.opacity+=((msg.userData.target||0)-msg.material.opacity)*Math.min(1,dt*3);
    if(!held)return;const h=held;h.t+=dt/.55;const k=ease(h.t);
    if(!h.back){const f=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);hp.copy(camera.position).addScaledVector(f,hd);
      tq.copy(camera.quaternion).multiply(rot);
      const target=hp.clone().sub(h.c.clone().multiplyScalar(h.k));
      h.obj.position.lerpVectors(h.wp,target,k);h.obj.quaternion.slerpQuaternions(h.wq,tq,k);h.obj.scale.copy(h.ws).multiplyScalar(1+(h.k-1)*k);
      fill.position.copy(camera.position).add(new THREE.Vector3(.15,.2,0).applyQuaternion(camera.quaternion));fill.intensity=.6*k}
    else{h.obj.position.lerpVectors(h.fp,h.wp,k);h.obj.quaternion.slerpQuaternions(h.fq,h.wq,k);h.obj.scale.lerpVectors(h.fs,h.ws,k);fill.intensity=.6*(1-k);
      if(h.t>=1){h.parent.attach(h.obj);h.obj.position.copy(h.lp);h.obj.quaternion.copy(h.lq);h.obj.scale.copy(h.ls);held=null;fill.intensity=0;api.onDrop&&api.onDrop()}}}
  const api={live:[parkL,uvL,fill],parkLight:parkL,lamps:()=>({fairy:fairyOn??nightNow>.35,park:clampOn??nightNow>.35}),throwBall,nightLights,toggleFairy(){fairyOn=!(fairyOn??nightNow>.35);nightLights(nightNow);sfx.switch&&sfx.switch();return fairyOn},toggleClamp(){clampOn=!(clampOn??nightNow>.35);nightLights(nightNow);sfx.switch&&sfx.switch();return clampOn},tick,pickUp,putDown,rotateBy,zoom:d=>{hd=Math.min(.7,Math.max(.25,hd+d))},get held(){return held&&!held.back?held:null},get busy(){return !!held},
    itemOf:o=>o&&o.userData.item,info:o=>items.get(o),
    toggleDrawer(){drawerOpen=!drawerOpen;sfx.drawer&&sfx.drawer();return drawerOpen},
    toggleKeyboard(){kbUp=!kbUp;sfx.pick&&sfx.pick();return kbUp},
    toggleCeil(){setCeil(!ceilOn);return ceilOn},get ceilOn(){return ceilOn},
    toggleUV(){setUV(!uvOn);return uvOn},checkUV,
    lavaClick(){lavaN++;sfx.click();if(lavaN%3===0){lavaHue=(lavaHue+1)%lavaCols.length;W.blobs[0].material.color.set(lavaCols[lavaHue]).multiplyScalar(1.8);W.lavaL.color.set(lavaCols[lavaHue]);secret('lava');return true}return false},
    secret,found:()=>Object.keys(found).length,total:Object.keys(SECRETS).length,
    setDust(day){dm.opacity=.15+.55*day},
    /* the Rust engine owns the dust drift once it has loaded; JS keeps drifting until then and if it never does */
    get drawerOpen(){return drawerOpen},get kbUp(){return kbUp},setRustAnim(f){rustAnim=f},
    useRust(){if(amb)return true;amb=makeAmbient(DN,7,[-2.9,.3,-2.4],[-.5,2.7,.2],.2,2.7);if(amb)dp.set(view(amb.dust_ptr(),DN*3));return !!amb}};
  /* ---------- personal desk things (saved locally) ---------- */
  const DKEY='n0ise-desk';let mine={};try{mine=JSON.parse(localStorage.getItem(DKEY)||'{}')}catch(e){}
  const saveMine=()=>{try{localStorage.setItem(DKEY,JSON.stringify(mine))}catch(e){toast('That photo is too big to save. Try a smaller one.')}};
  const onDesk=(o,x,z,ry=0)=>{o.position.set(x,dY,z);o.rotation.y=ry;o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});scene.add(o);return o};
  // photo frame: your own picture
  const frame=onDesk(new THREE.Group(),.86,-2.1,-.55);const phC=mkCanvas(256,320),phT=tex(phC);
  const drawPhoto=src=>{const g=phC.getContext('2d');g.fillStyle='#eee';g.fillRect(0,0,256,320);if(!src){g.fillStyle='#bbb';g.font='bold 22px monospace';g.textAlign='center';g.fillText('your photo',128,170);phT.needsUpdate=true;return}
    const im=new Image();im.onload=()=>{const k=Math.max(256/im.width,320/im.height);g.drawImage(im,(256-im.width*k)/2,(320-im.height*k)/2,im.width*k,im.height*k);phT.needsUpdate=true};im.src=src};drawPhoto(mine.photo);
  {const fm=new THREE.MeshPhysicalMaterial({color:0x2a1d14,roughness:.4,clearcoat:.6});const b=new THREE.Mesh(new THREE.BoxGeometry(.13,.16,.012),fm);b.position.y=.08;b.rotation.x=-.18;frame.add(b);
   const pic=new THREE.Mesh(new THREE.PlaneGeometry(.108,.135),std({map:phT,roughness:.3}));pic.position.set(0,0,.0065);b.add(pic);const leg=new THREE.Mesh(new THREE.BoxGeometry(.02,.14,.006),fm);leg.position.set(0,.07,-.04);leg.rotation.x=.35;frame.add(leg)}
  const setPhoto=url=>{const im=new Image();im.onload=()=>{const c=mkCanvas(256,320),g=c.getContext('2d'),k=Math.max(256/im.width,320/im.height);g.drawImage(im,(256-im.width*k)/2,(320-im.height*k)/2,im.width*k,im.height*k);mine.photo=c.toDataURL('image/jpeg',.82);saveMine();drawPhoto(mine.photo)};im.src=url};
  const pickPhoto=()=>{const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=()=>{const fl=f.files[0];if(fl){const u=URL.createObjectURL(fl);setPhoto(u)}};f.click()};
  reg(frame,{name:'photo frame',desc:'Put your own picture in it. It stays on this desk.',use:{label:'Choose a photo',fn:pickPhoto}});
  // notepad: write your own note
  const padC=mkCanvas(256,360),padT=tex(padC);const drawPad=()=>{const g=padC.getContext('2d');g.fillStyle='#fdf6c8';g.fillRect(0,0,256,360);g.strokeStyle='rgba(80,120,200,.35)';for(let y=60;y<360;y+=28){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()}
    g.fillStyle='#d33';g.fillRect(28,0,2,360);g.fillStyle='#1b1b6b';g.font='22px "Comic Sans MS","Bradley Hand",cursive';const words=(mine.note||'to do: skate more').split(/\s+/);let line='',y=54;words.forEach(w=>{if(g.measureText(line+w).width>200){g.fillText(line,38,y);y+=28;line=''}line+=w+' '});g.fillText(line,38,y);padT.needsUpdate=true};drawPad();
  const pad=onDesk(new THREE.Group(),-.8,-1.83,.25);{const m=new THREE.Mesh(new THREE.BoxGeometry(.1,.008,.14),[std({color:0xf2ead0}),std({color:0xf2ead0}),std({map:padT,roughness:.9}),std({color:0xf2ead0}),std({color:0xf2ead0}),std({color:0xf2ead0})]);m.position.y=.004;pad.add(m);
   const pen=new THREE.Mesh(new THREE.CylinderGeometry(.0035,.0035,.13,8),std({color:0x1a3fae,roughness:.3}));pen.rotation.set(Math.PI/2,0,.4);pen.position.set(.06,.006,0);pad.add(pen)}
  reg(pad,{name:'notepad',desc:'Write anything. It stays on this desk.',use:{label:'Write on it',fn:()=>{const t=prompt('Write a note',mine.note||'');if(t!=null){mine.note=t.slice(0,160);saveMine();drawPad()}}}});
  // film camera: snap the room into the frame
  const cam=onDesk(new THREE.Group(),-.6,-1.82,.3);{const bm=std({color:0x1b1b1d,roughness:.5}),sm=std({color:0xb8bcc4,metalness:1,roughness:.25});const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.07,.045),bm);b.position.y=.035;cam.add(b);
   const tp=new THREE.Mesh(new THREE.BoxGeometry(.12,.012,.045),sm);tp.position.y=.074;cam.add(tp);const ln=new THREE.Mesh(new THREE.CylinderGeometry(.022,.024,.035,24),bm);ln.rotation.x=Math.PI/2;ln.position.set(-.01,.035,.038);cam.add(ln);
   const gl=new THREE.Mesh(new THREE.CircleGeometry(.016,20),new THREE.MeshPhysicalMaterial({color:0x10141c,roughness:0,metalness:.2,clearcoat:1}));gl.position.set(-.01,.035,.0561);cam.add(gl);const bt=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.006,10),sm);bt.position.set(.04,.083,0);cam.add(bt)}
  reg(cam,{name:'film camera',desc:'24 shots left. The photo lands in the frame on the desk.',use:{label:'Take a photo',fn:()=>onUse('snap')}});
  // rubik's cube
  const cube=onDesk(new THREE.Group(),.78,-1.8,.4);{const cols=[0xffffff,0xffd400,0xd01c1c,0xff7a00,0x1a56d6,0x13a34a],q=.019;const st=new THREE.PlaneGeometry(.016,.016);const bod=new THREE.Mesh(new THREE.BoxGeometry(.057,.057,.057),std({color:0x0c0c0c,roughness:.5}));bod.position.y=.0285;cube.add(bod);
   const Z=new THREE.Vector3(0,0,1);[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].forEach((n,fi)=>{const N=new THREE.Vector3(...n),U=new THREE.Vector3(n[1]||n[2]?1:0,0,n[0]?1:0),Vv=new THREE.Vector3().crossVectors(N,U);
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const m=new THREE.Mesh(st,std({color:cols[(fi+a*3+b*5+9)%6],roughness:.35}));m.quaternion.setFromUnitVectors(Z,N);m.position.copy(N).multiplyScalar(.0286).addScaledVector(U,a*q).addScaledVector(Vv,b*q);m.position.y+=.0285;cube.add(m)}})}
  reg(cube,{name:'cube puzzle',desc:'Scrambled. Nobody has ever solved it.',use:{label:'Twist it',fn:()=>{sfx.click&&sfx.click();cube.children.slice(1).forEach(m=>m.material.color.setHex([0xffffff,0xffd400,0xd01c1c,0xff7a00,0x1a56d6,0x13a34a][Math.random()*6|0]))}}});
  // pencil cup and a little succulent
  const cup=onDesk(new THREE.Group(),-.88,-2.06);{const cm=new THREE.MeshPhysicalMaterial({color:0x2b2b30,metalness:.6,roughness:.35});const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.032,.1,20,1,true),cm);c.position.y=.05;cup.add(c);
   [[0xe03a3a,.01,.005,.2],[0x1a1a1a,-.012,.008,-.15],[0xf0c020,.004,-.012,.1],[0x2a62d8,-.006,-.002,-.25]].forEach(([col,x,z,t])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.15,6),std({color:col,roughness:.4}));p.position.set(x,.08,z);p.rotation.set(t*.6,0,t);cup.add(p)})}
  reg(cup,{name:'pencil cup',desc:'Four pens. One works.'});
  const suc=onDesk(new THREE.Group(),-.88,-2.38);{const pot=new THREE.Mesh(new THREE.CylinderGeometry(.04,.032,.06,18),std({color:0xc56b45,roughness:.9}));pot.position.y=.03;suc.add(pot);const lm=std({color:0x5f8f5a,roughness:.7});
   for(let i=0;i<14;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),lm);const a=i*2.4,rr=.008+i*.0018;l.scale.set(.6,1.6,.6);l.position.set(Math.cos(a)*rr,.07+(14-i)*.0012,Math.sin(a)*rr);l.rotation.set(Math.sin(a)*.9,0,-Math.cos(a)*.9);suc.add(l)}}
  reg(suc,{name:'succulent',desc:'Watered once a month. Thriving out of spite.'});
  api.setPhoto=setPhoto;
  return api;
}
