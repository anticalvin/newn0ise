import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
// The bedroom: procedural PBR furniture plus locally bundled Poly Haven props (CC0) with procedural fallbacks.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const R=(a,b)=>a+Math.random()*(b-a);
export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function tex(c,rep,srgb=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
function noise(g,w,h,a){const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)}
const std=o=>new THREE.MeshStandardMaterial(o);
export const DESK_Y=.775,DESK_Z=-2.1,W=6,H=3,D=4.5,ZC=-.25;
export const WIN={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};
export function buildWorld(scene,{mobile}){
  const interactive=[],mat={};
  const box=(w,h,d,m,x,y,z,p=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
  const cyl=(rt,rb,h,m,x,y,z,p=scene,s=24)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s),m);o.position.set(x,y,z);p.add(o);return o};
  const aoTex=(()=>{const c=mkCanvas(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(0,0,0,.65)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return tex(c)})();
  const aoMat=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,fog:false});
  const ao=(x,z,w,d,y=.003)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),aoMat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.userData.noCast=true;scene.add(m)}; // baked-look contact shadows
  const wallC=mkCanvas(1024,1024),wallR=mkCanvas(1024,1024);{const g=wallC.getContext('2d');g.fillStyle='#26303a';g.fillRect(0,0,1024,1024);
   for(let i=0;i<900;i++){const x=R(0,1024),y=R(0,1024),r=R(20,120),gr=g.createRadialGradient(x,y,0,x,y,r);const l=R(-1,1);gr.addColorStop(0,l>0?'rgba(255,255,255,.025)':'rgba(0,0,0,.035)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
   noise(g,1024,1024,7);const r=wallR.getContext('2d');r.fillStyle='#bdbdbd';r.fillRect(0,0,1024,1024);noise(r,1024,1024,70);}
  mat.wall=std({map:tex(wallC,[2,1]),roughnessMap:tex(wallR,[2,1],false),roughness:.92,bumpMap:tex(wallR,[2,1],false),bumpScale:.25});
  const flC=mkCanvas(1024,1024),flR=mkCanvas(1024,1024);{const g=flC.getContext('2d'),q=flR.getContext('2d');const ph=1024/8;
   for(let row=0;row<8;row++){let x=-R(0,400);while(x<1024){const len=R(300,700),base=[R(88,118),R(58,78),R(36,50)];
     g.fillStyle=`rgb(${base[0]|0},${base[1]|0},${base[2]|0})`;g.fillRect(x,row*ph,len,ph);
     for(let k=0;k<26;k++){g.strokeStyle=`rgba(${R(30,60)|0},${R(18,35)|0},10,${R(.08,.3)})`;g.lineWidth=R(.6,2.2);g.beginPath();let y=row*ph+R(0,ph);g.moveTo(x,y);for(let xx=x;xx<=x+len;xx+=40){y+=R(-1.5,1.5);g.lineTo(xx,y)}g.stroke()}
     if(Math.random()<.35){g.fillStyle='rgba(40,22,10,.35)';g.beginPath();g.ellipse(x+R(40,len-40),row*ph+R(20,ph-20),R(4,9),R(2,5),0,0,7);g.fill()}
     q.fillStyle=`rgb(${R(90,150)|0},${R(90,150)|0},${R(90,150)|0})`;q.fillRect(x,row*ph,len,ph);
     g.fillStyle='rgba(10,6,3,.85)';g.fillRect(x,row*ph,2,ph);q.fillStyle='#fff';q.fillRect(x,row*ph,2,ph);x+=len}
    g.fillStyle='rgba(10,6,3,.85)';g.fillRect(0,row*ph,1024,2);q.fillStyle='#fff';q.fillRect(0,row*ph,1024,2)}
   noise(g,1024,1024,10);noise(q,1024,1024,40)}
  const flT=tex(flC,[2.2,1.6]);mat.carp=std({map:flT,roughnessMap:tex(flR,[2.2,1.6],false),roughness:.75,bumpMap:tex(flR,[2.2,1.6],false),bumpScale:-.6,envMapIntensity:1.2});
  const woodC=mkCanvas(512,256);{const g=woodC.getContext('2d');g.fillStyle='#5a3a24';g.fillRect(0,0,512,256);
   for(let i=0;i<70;i++){g.strokeStyle=`rgba(${R(20,40)|0},${R(10,20)|0},5,${R(.15,.45)})`;g.lineWidth=R(1,3);g.beginPath();let y=R(0,256);g.moveTo(0,y);for(let x=0;x<=512;x+=32){y+=R(-2,2);g.lineTo(x,y)}g.stroke()}noise(g,512,256,12)}
  const woodT=tex(woodC);mat.wood=std({map:woodT,bumpMap:woodT,bumpScale:.6,roughness:.5});
  mat.beige=new THREE.MeshPhysicalMaterial({color:0xd9cfb6,roughness:.5,clearcoat:.25,clearcoatRoughness:.5});
  mat.beigeDark=std({color:0xb9ae95,roughness:.6});mat.black=std({color:0x161616,roughness:.45});
  mat.metal=std({color:0x9aa0a8,metalness:.9,roughness:.3});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat.carp);floor.rotation.x=-Math.PI/2;floor.position.set(0,0,ZC);scene.add(floor);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W,D),std({color:0xd8d4cc,roughness:.95}));ceil.rotation.x=Math.PI/2;ceil.position.set(0,H,ZC);scene.add(ceil);
  const right=new THREE.Mesh(new THREE.PlaneGeometry(D,H),mat.wall);right.rotation.y=-Math.PI/2;right.position.set(3,H/2,ZC);scene.add(right);
  const front=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat.wall);front.rotation.y=Math.PI;front.position.set(0,H/2,2);scene.add(front);
  [floor,ceil,right,front].forEach(m=>{m.receiveShadow=true;m.userData.noCast=true});
  const frameMat=std({color:0x473627,roughness:.5});
  const bz=-2.5,wx0=WIN.x-WIN.w/2,wx1=WIN.x+WIN.w/2,wy0=WIN.y-WIN.h/2,wy1=WIN.y+WIN.h/2;
  [[W,wy0,0,wy0/2],[W,H-wy1,0,(H+wy1)/2],[wx0+3,WIN.h,(wx0-3)/2,WIN.y],[3-wx1,WIN.h,(3+wx1)/2,WIN.y]].forEach(([w,h,x,y])=>{const m=box(w,h,.1,mat.wall,x,y,bz-.05);m.castShadow=m.receiveShadow=true});
  [[WIN.w+.1,.06,.12,WIN.x,wy0,bz],[WIN.w+.1,.06,.12,WIN.x,wy1,bz],[.06,WIN.h,.12,wx0,WIN.y,bz],[.06,WIN.h,.12,wx1,WIN.y,bz],[WIN.w,.035,.05,WIN.x,WIN.y-WIN.h*.18,bz+.02]].forEach(a=>box(...a.slice(0,3),frameMat,...a.slice(3)));
  box(WIN.w+.2,.03,.2,frameMat,WIN.x,wy0-.02,bz+.1);
  const skirt=std({color:0xcfc8b8,roughness:.6});
  box(W,.1,.02,skirt,0,.05,-2.49).userData.noCast=true;box(.02,.1,D,skirt,2.99,.05,ZC).userData.noCast=true;
  const slatMat=std({color:0x9c724e,roughness:.55,side:THREE.DoubleSide});const blinds=new THREE.Group();blinds.position.set(WIN.x,wy1-.02,bz+.06);scene.add(blinds);
  for(let i=0;i<18;i++){const s=box(WIN.w-.05,.005,.045,slatMat,0,-.04-i*.074,0,blinds);s.rotation.x=.9;s.userData.action='blinds'}
  box(WIN.w,.04,.06,frameMat,WIN.x,wy1-.01,bz+.06).userData.action='blinds';
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(WIN.w,WIN.h),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.02,metalness:0,transparent:true,opacity:.035,envMapIntensity:.12,depthWrite:false}));pane.position.set(WIN.x,WIN.y,bz+.005);pane.userData={noCast:true,action:'window'};scene.add(pane);interactive.push(pane);
  interactive.push(blinds);
  // left wall: poster collage + a transparent spray layer on top
  const WALL={w:D,h:H,cw:mobile?1536:2048,ch:mobile?1024:1365};
  const wc=mkCanvas(WALL.cw,WALL.ch),wb=mkCanvas(WALL.cw/2,WALL.ch/2);drawCollage(wc,wb);const wallTex=tex(wc),relief=tex(wb,null,false);
  const left=new THREE.Mesh(new THREE.PlaneGeometry(D,H),std({map:wallTex,roughness:.92,bumpMap:relief,bumpScale:1.15}));left.rotation.y=Math.PI/2;left.position.set(-3,H/2,ZC);left.receiveShadow=true;left.userData.noCast=true;scene.add(left);
  const paintCv=mkCanvas(WALL.cw,WALL.ch),paintTex=tex(paintCv);
  const paint=new THREE.Mesh(new THREE.PlaneGeometry(D,H),new THREE.MeshPhysicalMaterial({map:paintTex,emissiveMap:paintTex,emissive:0xffffff,emissiveIntensity:.11,bumpMap:relief,bumpScale:1.05,transparent:true,roughness:.55,clearcoat:.28,clearcoatRoughness:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  paint.rotation.y=Math.PI/2;paint.position.set(-2.995,H/2,ZC);paint.receiveShadow=true;paint.userData={noCast:true,action:'wall'};scene.add(paint);
  const dY=DESK_Y,dZ=DESK_Z;
  box(1.9,.035,.8,mat.wood,0,dY-.0175,dZ);
  [[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([x,z])=>box(.05,dY-.035,.05,mat.wood,x,(dY-.035)/2,dZ+z));
  box(.45,.5,.72,mat.wood,-.67,.5,dZ);
  box(.4,.2,.01,mat.wood,-.67,.38,dZ+.365);box(.12,.015,.02,mat.metal,-.67,.42,dZ+.375);
  // top drawer slides open (something is hidden inside)
  const drawer=new THREE.Group();drawer.position.set(-.67,.62,dZ+.365);scene.add(drawer);
  box(.4,.2,.01,mat.wood,0,0,0,drawer);box(.12,.015,.02,mat.metal,0,.04,.01,drawer);
  const dIn=std({color:0x2a1c12,roughness:.9});box(.38,.008,.62,dIn,0,-.085,-.31,drawer);box(.008,.15,.62,dIn,-.186,-.015,-.31,drawer);box(.008,.15,.62,dIn,.186,-.015,-.31,drawer);box(.38,.15,.008,dIn,0,-.015,-.62,drawer);
  drawer.traverse(o=>o.userData.action='drawer');interactive.push(drawer);
  ao(0,dZ,2.4,1.3);
  // CRT monitor
  const mon=new THREE.Group();mon.position.set(0,dY,-2.18);scene.add(mon);
  cyl(.13,.15,.02,mat.beige,0,.01,0,mon,32);box(.1,.05,.1,mat.beige,0,.04,0,mon);
  box(.47,.41,.09,mat.beige,0,.27,.175,mon);
  const bg=new THREE.BoxGeometry(.43,.37,.34);{const p=bg.attributes.position;for(let i=0;i<p.count;i++)if(p.getZ(i)<0){p.setX(i,p.getX(i)*.62);p.setY(i,p.getY(i)*.64+.02)}bg.computeVertexNormals()}
  const body=new THREE.Mesh(bg,mat.beige);body.position.set(0,.26,-.04);mon.add(body);
  for(let i=0;i<8;i++)box(.2,.006,.004,mat.beigeDark,0,.37,-.05-i*.018,mon).rotation.x=-.2;
  const bez=std({color:0x4a463d,roughness:.7});
  // One dark recessed face behind the rounded glass. Four separate rails let the
  // cream body show through the corners and below the curved preview screen.
  box(.39,.302,.008,bez,0,.27,.224,mon);
  const SW=.35,SH=.265;
  const sg=new THREE.PlaneGeometry(SW,SH,24,18);{const p=sg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/(SW/2),y=p.getY(i)/(SH/2);p.setZ(i,.012*(1-x*x*.6)*(1-y*y*.6))}sg.computeVertexNormals()}
  const scrC=mkCanvas(640,480),scrTex=tex(scrC);
  const mask=mkCanvas(256,192),mx=mask.getContext('2d');
  const mw=mask.width,mh=mask.height,rx=mw*.05,ry=mh*.065; // match #tube's rounded aperture
  mx.fillStyle='#000';mx.fillRect(0,0,mw,mh);
  mx.fillStyle='#fff';mx.beginPath();mx.moveTo(rx,0);
  mx.ellipse(mw-rx,ry,rx,ry,0,-Math.PI/2,0);
  mx.ellipse(mw-rx,mh-ry,rx,ry,0,0,Math.PI/2);
  mx.ellipse(rx,mh-ry,rx,ry,0,Math.PI/2,Math.PI);
  mx.ellipse(rx,ry,rx,ry,0,Math.PI,Math.PI*1.5);
  mx.closePath();mx.fill();
  const screenMask=tex(mask);
  const screen=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({map:scrTex,alphaMap:screenMask,alphaTest:.5}));screen.name='Room CRT preview';screen.userData.noCast=true;screen.position.set(0,.27,.229);mon.add(screen);
  const glass=new THREE.Mesh(sg,new THREE.MeshPhysicalMaterial({color:0x101418,roughness:.04,envMapIntensity:1.6,transparent:true,opacity:.2,clearcoat:1,alphaMap:screenMask,alphaTest:.05}));glass.position.set(0,.27,.231);glass.userData.noCast=true;mon.add(glass);
  const lblC=mkCanvas(256,48);{const g=lblC.getContext('2d');g.fillStyle='#d9cfb6';g.fillRect(0,0,256,48);g.fillStyle='#6b6455';g.font='bold 30px "Arial Black",Arial';g.fillText('n0ise',8,36);g.font='14px Arial';g.fillText('SyncView 17"',140,32)}
  const lbl=new THREE.Mesh(new THREE.PlaneGeometry(.12,.0225),std({map:tex(lblC),roughness:.6}));lbl.position.set(-.1,.095,.2205);mon.add(lbl);
  box(.025,.018,.01,mat.beigeDark,.17,.095,.222,mon);
  const ledMat=new THREE.MeshBasicMaterial({color:0x331a00});const led=new THREE.Mesh(new THREE.SphereGeometry(.0045,10,10),ledMat);led.position.set(.135,.095,.222);mon.add(led);
  const noteC=mkCanvas(64,64);{const g=noteC.getContext('2d');g.fillStyle='#ffe96b';g.fillRect(0,0,64,64);g.fillStyle='#334';g.font='bold 14px Comic Sans MS, cursive';g.fillText('brb',14,28);g.fillText('☺',24,50)}
  const note=new THREE.Mesh(new THREE.PlaneGeometry(.055,.055),std({map:tex(noteC),roughness:.9,side:THREE.DoubleSide}));note.position.set(.215,.39,.2215);note.rotation.z=-.15;mon.add(note);
  mon.traverse(o=>o.userData.action='monitor');interactive.push(mon);
  const screenWorld=new THREE.Vector3();mon.updateMatrixWorld(true);screen.getWorldPosition(screenWorld);screenWorld.z+=.005;
  const glow=new THREE.PointLight(0x9fc8ff,0,2.6,2);glow.position.copy(screenWorld).add(new THREE.Vector3(0,0,.25));scene.add(glow);
  // keyboard, mouse, tower, speakers
  const kb=new THREE.Group();kb.position.set(0,dY,-1.84);scene.add(kb);
  box(.42,.02,.15,mat.beige,0,.01,0,kb).rotation.x=.06;
  const keys=new THREE.InstancedMesh(new THREE.BoxGeometry(.021,.01,.021),std({color:0xe8e0cc,roughness:.6}),90);
  {const m=new THREE.Matrix4();let i=0;for(let r=0;r<5;r++)for(let c=0;c<18;c++){m.makeTranslation(-.19+c*.0225,.025-r*.0013,-.045+r*.024);keys.setMatrixAt(i++,m)}}kb.add(keys);
  kb.traverse(o=>o.userData.action='keyboard');interactive.push(kb);
  box(.26,.003,.21,std({color:0x1a1a4a,roughness:1}),.36,dY+.0015,-1.86);
  const mouse=new THREE.Mesh(new THREE.SphereGeometry(.03,16,12),mat.beige);mouse.scale.set(1,.55,1.6);mouse.position.set(.36,dY+.012,-1.86);scene.add(mouse);
  box(.2,.46,.46,mat.beige,.62,.23,-2.15);ao(.62,-2.15,.6,.7);
  [.38,.33].forEach(y=>box(.16,.035,.01,mat.beigeDark,.62,y,-1.917));box(.1,.008,.01,mat.black,.62,.27,-1.917);
  const tled=new THREE.Mesh(new THREE.SphereGeometry(.005,8,8),new THREE.MeshBasicMaterial({color:0x33ff66}));tled.position.set(.68,.12,-1.917);scene.add(tled);
  [-.36,.36].forEach(x=>{box(.1,.17,.11,mat.beige,x,dY+.085,-2.1);const c=cyl(.03,.03,.01,mat.black,x,dY+.1,-2.044);c.rotation.x=Math.PI/2;const t=cyl(.014,.014,.01,mat.black,x,dY+.035,-2.044,scene,16);t.rotation.x=Math.PI/2});
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,dY+.12,-2.36),new THREE.Vector3(.1,dY+.02,-2.46),new THREE.Vector3(.4,dY-.02,-2.48),new THREE.Vector3(.55,.4,-2.45),new THREE.Vector3(.62,.2,-2.38)]),40,.006,6),mat.black));
  // lamp
  const lampMat=new THREE.MeshPhysicalMaterial({color:0x8a1020,metalness:.5,roughness:.3,clearcoat:.6});
  const lamp=new THREE.Group();lamp.position.set(-.72,dY,-2.22);scene.add(lamp);
  cyl(.07,.08,.02,lampMat,0,.01,0,lamp);cyl(.008,.008,.32,mat.metal,0,.17,.03,lamp,8).rotation.x=.2;
  const a2=cyl(.008,.008,.26,mat.metal,.06,.38,.12,lamp,8);a2.rotation.z=-1.0;a2.rotation.x=.3;
  const shade=new THREE.Mesh(new THREE.ConeGeometry(.08,.13,24,1,true),new THREE.MeshStandardMaterial({color:0x8a1020,metalness:.6,roughness:.35,side:THREE.DoubleSide}));
  shade.position.set(.17,.42,.18);shade.rotation.set(.35,0,.7);lamp.add(shade);shade.userData.noCast=true;
  const bulbMat=new THREE.MeshBasicMaterial({color:0xffe2a8});bulbMat.color.multiplyScalar(3);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.025,12,12),bulbMat);bulb.position.set(.16,.4,.18);lamp.add(bulb);bulb.userData.noCast=true;
  const spot=new THREE.SpotLight(0xffb066,3.8,4.5,.75,.55,2);spot.position.set(-.56,dY+.39,-2.04);spot.target.position.set(-.2,dY,-1.85);scene.add(spot,spot.target);
  spot.castShadow=true;spot.shadow.mapSize.set(mobile?512:1024,mobile?512:1024);spot.shadow.bias=-.0005;spot.shadow.normalBias=.02;spot.shadow.camera.near=.05;spot.shadow.radius=4;
  const warm=new THREE.PointLight(0xff9a55,.6,3,2);warm.position.set(-.55,dY+.5,-2.0);scene.add(warm);
  lamp.traverse(o=>o.userData.action='lamp');interactive.push(lamp);
  // lava lamp
  const lava=new THREE.Group();lava.position.set(.76,dY,-2.3);scene.add(lava);
  const chrome=std({color:0xb9bcc4,metalness:1,roughness:.2});
  cyl(.035,.06,.09,chrome,0,.045,0,lava);cyl(.02,.034,.05,chrome,0,.3,0,lava);
  const lglass=new THREE.Mesh(new THREE.CylinderGeometry(.034,.05,.2,24,1,true),new THREE.MeshBasicMaterial({color:0x6a0f5a,transparent:true,opacity:.55,side:THREE.DoubleSide}));lglass.position.y=.19;lglass.userData.noCast=true;lava.add(lglass);
  const blobMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff5a2a).multiplyScalar(1.8)});
  const blobs=[0,1,2,3].map(i=>{const b=new THREE.Mesh(new THREE.SphereGeometry(.016+i*.003,14,12),blobMat);lava.add(b);b.userData={ph:i*1.7,sp:.25+i*.07,noCast:true};return b});
  const lavaL=new THREE.PointLight(0xff3a7a,.9,2.2,2);lavaL.position.set(.76,dY+.2,-2.15);scene.add(lavaL);
  // Ribbed timber and a recessed amber rail frame the desk.
  {
    const slat=std({color:0x653d28,roughness:.77});
    const base=std({color:0x211e22});
    box(2.06,1.47,.024,base,0,.735,-2.482);
    const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(.037,1.45,.038),slat,39);
    for(let i=0;i<39;i++)ribs.setMatrixAt(i,new THREE.Matrix4().makeTranslation(-.988+i*.052,.735,-2.46));
    ribs.receiveShadow=true;scene.add(ribs);
    box(2.08,.04,.076,slat,0,1.49,-2.45);
    box(2.03,.011,.012,new THREE.MeshBasicMaterial({color:0xffb459}),0,1.466,-2.409);
    // Skirting and a framed print on the previously blank front wall.
    box(6,.105,.04,skirt,0,.054,1.975);
    const print=new THREE.TextureLoader().load('assets/room-cape.jpg');print.colorSpace=THREE.SRGBColorSpace;
    box(1.6,1.06,.06,mat.black,-2,1.65,1.96);
    const picture=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.96),new THREE.MeshBasicMaterial({map:print}));
    picture.rotation.y=Math.PI;picture.position.set(-2,1.65,1.925);scene.add(picture);
  }
  // desk clutter and floor stuff
  const mug=new THREE.Group();mug.position.set(.56,dY,-1.86);scene.add(mug);
  {const mm=new THREE.MeshPhysicalMaterial({color:0x151515,roughness:.25,clearcoat:.8});cyl(.035,.032,.09,mm,0,.045,0,mug);
   const hd=new THREE.Mesh(new THREE.TorusGeometry(.025,.007,8,16,Math.PI),mm);hd.position.set(.035,.05,0);hd.rotation.z=-Math.PI/2;mug.add(hd);
   const cof=cyl(.031,.031,.002,new THREE.MeshPhysicalMaterial({color:0x1a0d05,roughness:.05,clearcoat:1}),0,.075,0,mug);cof.userData.noCast=true}
  for(let i=0;i<9;i++)cyl(.06,.06,.0025,std({color:i%3?0xcfd6e0:0xe8e8ff,metalness:.8,roughness:.15}),-.42,dY+.002+i*.0028,-2.28,scene,32);
  cyl(.006,.006,.1,mat.black,-.42,dY+.05,-2.28,scene,8);
  [0,1,2].forEach(i=>{const c=box(.14,.012,.125,std({color:[0x1d6b9a,0xb02a5a,0xd8d8d8][i],roughness:.5}),-.28,dY+.006+i*.012,-1.9);c.rotation.y=.2+i*.15});
  box(.3,.08,.18,std({color:0x15151a,roughness:.4}),-.15,.04,-2.25);box(.28,.03,.2,std({color:0x111111,roughness:.5}),-.15,.095,-2.25);
  const chair=new THREE.Group();chair.position.set(.25,0,-1.2);chair.rotation.y=-.35;scene.add(chair);
  const fab=std({color:0x1b1d26,roughness:.95});
  cyl(.24,.24,.07,fab,0,.48,0,chair,28);cyl(.025,.025,.38,mat.metal,0,.25,0,chair,10);
  for(let i=0;i<5;i++){const l=box(.3,.025,.04,mat.black,0,.05,0,chair);l.rotation.y=i*Math.PI*2/5;l.translateX(.15)}
  const cb=box(.42,.5,.06,fab,0,.85,.22,chair);cb.rotation.x=-.12;box(.04,.3,.03,mat.metal,0,.6,.24,chair);ao(.25,-1.2,.8,.8);chair.traverse(o=>{o.userData.action='chair'});interactive.push(chair);
  box(.24,.025,1.3,mat.wood,2.87,1.3,-1.2);box(.24,.025,1.3,mat.wood,2.87,1.72,-1.2);
  {const cds=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.125,.011),std({roughness:.4}),56);const m=new THREE.Matrix4(),c=new THREE.Color();
   for(let i=0;i<56;i++){const sh=i<30?0:1,k=sh?i-30:i;m.makeTranslation(2.88,(sh?1.733:1.313)+.0625,-1.8+k*.0125+(sh?.15:0));cds.setMatrixAt(i,m);c.setHSL(Math.random(),.6,R(.25,.6));cds.setColorAt(i,c)}scene.add(cds)}
  const rugC=mkCanvas(512,512);{const g=rugC.getContext('2d');g.fillStyle='#cfc6b4';g.fillRect(0,0,512,512);
   ['#2c2a28','#8a6a4a','#2c2a28'].forEach((col,i)=>{g.strokeStyle=col;g.lineWidth=[10,4,10][i];g.beginPath();g.arc(256,256,226-i*14,0,7);g.stroke()});
   for(let k=0;k<6;k++){g.strokeStyle=k%2?'#8a6a4a':'#2c2a28';g.lineWidth=6;g.beginPath();g.arc(256,256,120-k*16,0,7);g.stroke()}
   for(let y=0;y<512;y+=3){g.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`;g.fillRect(0,y,512,1)}noise(g,512,512,26)}
  const rugT=tex(rugC);const rug=new THREE.Mesh(new THREE.CircleGeometry(1.1,64),std({map:rugT,bumpMap:rugT,bumpScale:1,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(.3,.004,-.8);rug.receiveShadow=true;rug.userData.noCast=true;scene.add(rug);
  // posters
  // Record ledges with screen-printed sleeves and half-exposed vinyl.
  for(const side of [-1,1]){
    const x=side*.765;
    box(.41,.022,.11,mat.wood,x,1.505,-2.445);
    box(.41,.032,.012,mat.black,x,1.521,-2.394);
    const ink=side<0?'#ff632e':'#89ced0',paper=side<0?'#241828':'#14282d';
    const cv=mkCanvas(512,512),ctx=cv.getContext('2d');
    ctx.fillStyle=paper;ctx.fillRect(0,0,512,512);
    ctx.strokeStyle=ink;ctx.lineWidth=5;
    for(let i=0;i<23;i++){
      ctx.beginPath();ctx.ellipse(256+75*Math.sin(i*.24),205,185-i*5,145-i*4,i*.14,0,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle='#fff3cf';ctx.font='bold 67px sans-serif';
    ctx.fillText(side<0?'OFF AXIS':'RIPTIDE',23,453);
    ctx.font='20px monospace';ctx.fillText('N0ISE RECORDS   /   33 RPM',28,486);noise(ctx,512,512,25);
    const disc=cyl(.146,.146,.005,mat.black,x+side*.052,1.673,-2.463);
    disc.rotation.x=Math.PI/2-.11;
    const sleeve=box(.305,.305,.009,std({map:tex(cv),roughness:.68}),x-side*.034,1.67,-2.445);
    sleeve.rotation.x=-.11;
  }
  for(const dx of [0,.023]){
    const path=new THREE.CatmullRomCurve3([[.32,1.65],[.36,1.43],[.34,1.22],[.26,.81]].map(([x,y])=>new THREE.Vector3(x+dx,y,-2.476)));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(path,20,.005,6),mat.black));
  }
  box(1.35,.036,.24,mat.wood,2.29,1.41,-2.38);
  for(let i=0;i<18;i++){
    const h=.21+.085*Math.abs(Math.sin(i*17));
    box(.038,h,.16,std({color:[0x904734,0xc49b5b,0x282a30,0x416365,0xddd2ae][i%5]}),1.72+i*.04,1.428+h/2,-2.38);
  }
  const POSTER_DEF=[{w:.6,h:.85,pos:[-1.32,1.9,-2.485],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.485],ry:0,rz:-.025},{w:.7,h:1.0,pos:[2.985,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[2.68,1.71,-2.485],ry:0,rz:-.04}];
  const posters=POSTER_DEF.map((d,i)=>{const cw=512,ch=Math.round(512*d.h/d.w),c=mkCanvas(cw,ch);drawPoster(i,c.getContext('2d'),cw,ch);
   const t=tex(c),m=new THREE.Mesh(new THREE.PlaneGeometry(d.w,d.h),std({map:t,roughness:.75}));
   m.position.set(...d.pos);m.rotation.set(0,d.ry,d.rz);m.receiveShadow=true;m.userData={action:'poster',idx:i,noCast:true};scene.add(m);
   const tape=std({color:0xf5f0d0,transparent:true,opacity:.7,roughness:.8});
   [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sy])=>{const tp=new THREE.Mesh(new THREE.PlaneGeometry(.07,.025),tape);tp.position.set(sx*d.w/2*.92,sy*d.h/2*.95,.002);tp.rotation.z=sx*sy*.6;tp.userData={action:'poster',idx:i,noCast:true};m.add(tp)});
   interactive.push(m);return {mesh:m,canvas:c,tex:t,i}});
  // Single bed along the west wall. The exposed frame is a skateable ledge.
  {
    const bed=new THREE.Group();scene.add(bed);bed.position.set(-2.39,0,.87);
    const cotton=std({color:0xf5ead8,roughness:1}),denim=std({color:0x24496c,roughness:.96});
    const cloth=(w,h,d,x,y,z,m,folds=0)=>{
      const geo=new RoundedBoxGeometry(w,h,d,folds?10:4,Math.min(h*.44,.085)),pos=geo.attributes.position;
      if(folds)for(let i=0;i<pos.count;i++){
        const a=pos.getX(i),b=pos.getZ(i);
        pos.setY(i,pos.getY(i)+.014*Math.sin(19*a+b*6)+.009*Math.sin(b*27+a*9));
      }
      geo.computeVertexNormals();
      const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;bed.add(o);return o;
    };
    box(1.04,.26,1.97,mat.wood,0,.17,0,bed);
    box(1.05,.85,.07,mat.wood,0,.43,.98,bed);
    cloth(1.02,.17,1.93,0,.37,0,cotton);
    cloth(1.07,.14,1.44,0,.49,-.23,denim,1);
    cloth(1.06,.09,.21,0,.56,.39,cotton,1);
    cloth(.79,.19,.42,0,.53,.72,cotton,1).rotation.y=-.08;
    cloth(1.08,.075,.42,0,.57,-.65,std({color:0xbe5936}),1);
    for(const z of [-.78,-.74,-.53,-.49])box(1.055,.01,.016,cotton,0,.612,z,bed);
    ao(-2.39,.87,1.38,2.32);
  }
  // table for the skate diorama (skate.js adds the park on top)
  const table=new THREE.Group();table.position.set(2.15,0,.1);scene.add(table);
  box(1.45,.05,1.12,mat.wood,0,.62,0,table);[[-.66,-.5],[.66,-.5],[-.66,.5],[.66,.5]].forEach(([x,z])=>box(.06,.6,.06,mat.wood,x,.3,z,table));ao(2.15,.1,1.9,1.6);
  const boom=box(.4,.18,.12,std({color:0x2a2a30,roughness:.4,metalness:.4}),2.8,1.31+.09,-.9);boom.rotation.y=-.6;
  scene.traverse(o=>{if(o.isMesh){if(!o.userData.noCast)o.castShadow=true;o.receiveShadow=true}});
  // locally bundled Poly Haven props [id, height m, x, y, z, rotY]
  box(1.25,.03,.29,mat.wood,2.29,1.02,-2.355);
  const PROPS=[['boombox',.2,2.8,1.3125,-.9,-.6],['potted_plant_01',.8,-1.75,0,-2.3,0],['metal_trash_can',.45,1.1,0,-2.2,0],['wicker_basket_01',.3,-1.28,0,-1.98,.3,.5],['alarm_clock_01',.09,.3,dY,-2.3,.3],['book_encyclopedia_set_01',.22,2.85,1.7325,-.79,-1.57,.38],['vintage_radio_transceiver',.22,2.86,1.7325,-1.13,-1.57,.26],['throw_pillows_01',.2,-1.0,0,-.5,.5],['spray_paint_bottles',.3,-2.6,0,-1.2,.8],['wooden_stool_01',.45,-2.6,0,-.1,.2],
    ['potted_plant_02',.34,-2.04,.915,-2.36,.2,.26],
    ['ceramic_vase_01',.2,-2.55,.915,-2.36,.3,.13],
    ['gamepad',.055,-.51,dY,-1.83,.24,.17],
    ['binder_notebook',.035,.76,dY,-1.89,-.08,.24],
    ['portable_cassette_player',.08,-.5,dY,-2.066,-.25,.125],
    ['cassette_player',.15,2.56,1.428,-2.37,-.2,.23],
    ['filmstrip_projector_8mm',.28,2.63,1.035,-2.35,-.4,.31],
    ['vintage_video_camera',.19,2.16,1.035,-2.35,-.4,.3],
    ['security_camera_01',.23,-2.83,2.74,1.69,.9,.28],
    ['american_football',.17,1.42,0,-2.18,.4,.27],
    ['spray_paint_bottles_02',.25,-2.68,0,.5,.5,.33]];
  const loader=new GLTFLoader(),props={loaded:0,total:PROPS.length,failed:0};
  const fall=(id,h,x,y,z)=>{const m=new THREE.Group();
   if(id==='potted_plant_01'){m.add(new THREE.Mesh(new THREE.CylinderGeometry(h*.2,h*.15,h*.3,16),std({color:0x8a4b2f})));const l=new THREE.Mesh(new THREE.IcosahedronGeometry(h*.3,1),std({color:0x2f5a34,roughness:.9}));l.position.y=h*.55;m.add(l);m.position.set(x,y+h*.15,z)}
   else{m.add(new THREE.Mesh(new THREE.BoxGeometry(h*.8,h,h*.8),std({color:0x55503f,roughness:.8})));m.position.set(x,y+h/2,z)}
   m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});scene.add(m)};
  props.start=async done=>{
    const run=async([id,h,x,y,z,ry,mw])=>{
      try{const g=(await loader.loadAsync(`assets/room-props/${id}/model.gltf`)).scene;
       const b=new THREE.Box3().setFromObject(g),s=Math.min(h/Math.max(.001,b.max.y-b.min.y),mw?mw/Math.max(.001,b.max.x-b.min.x,b.max.z-b.min.z):1e9);g.scale.setScalar(s);b.setFromObject(g);
       g.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
       const pv=new THREE.Group();pv.name=id;pv.position.set(x,y,z);pv.rotation.y=ry;pv.add(g);scene.add(pv);
       g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});if(id==='boombox')boom.visible=false;
      }catch(e){props.failed++;if(['potted_plant_01','metal_trash_can','wicker_basket_01'].includes(id))fall(id,h,x,y,z)}
      props.loaded++;done&&done(props.loaded,props.total,id)};
    const q=[...PROPS];await Promise.all([0,1].map(async()=>{while(q.length)await run(q.shift())}));
  };
  return {interactive,drawer,kb,mug,mat,box,cyl,ao,posters,mon,screen,scrC,scrTex,screenWorld,glow,ledMat,lamp,spot,warm,bulbMat,blobs,lavaL,table,paintCv,paintTex,paint,wallTex,WALL,props,blinds,SW,SH};
}
export function drawPoster(i,g,w,h){
 g.save();
 if(i===0){g.fillStyle='#050505';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=14)for(let x=0;x<w;x+=14){const d=Math.hypot(x-w*.6,y-h*.42)/(w*.75);const r=Math.max(0,6*(1-d));g.fillStyle='#e8e8e8';g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  g.font=`900 ${w*.3}px "Arial Black",Arial`;g.fillStyle='#ff1f4b';g.fillText('n0ise',w*.05+6,h*.62+6);g.fillStyle='#fff';g.fillText('n0ise',w*.05,h*.62);
  g.font=`bold ${w*.035}px monospace`;g.fillStyle='#ff1f4b';g.fillText('SIGNAL / STATIC — VOL.01',w*.06,h*.08);g.fillStyle='#fff';g.fillText('LIVE FROM THE NOISE FLOOR',w*.06,h*.92);
  for(let x=w*.62;x<w*.94;x+=R(3,9))g.fillRect(x,h*.88,R(1,4),h*.06)}
 else if(i===1){g.fillStyle='#c6ff00';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.18)';
  for(let x=0;x<w;x+=w/12){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<h;y+=w/12){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  g.fillStyle='#000';g.font=`900 ${w*.2}px "Arial Black",Arial`;['NOISE','IS THE','SIGNAL'].forEach((t,k)=>g.fillText(t,w*.05,h*(.28+k*.2)));
  g.beginPath();g.arc(w*.78,h*.84,w*.13,0,7);g.lineWidth=5;g.stroke();g.font=`bold ${w*.045}px monospace`;g.fillText('AWAKEN',w*.68,h*.85);g.font=`bold ${w*.03}px monospace`;g.fillText('n0ise.net',w*.06,h*.95)}
 else if(i===2){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#08104a');gr.addColorStop(1,'#00a3c8');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const og=g.createRadialGradient(w*.4,h*.36,w*.04,w*.5,h*.42,w*.36);og.addColorStop(0,'#fff');og.addColorStop(.35,'#c9d6ff');og.addColorStop(.7,'#5a3cff');og.addColorStop(1,'#120a40');
  g.fillStyle=og;g.beginPath();g.arc(w*.5,h*.42,w*.36,0,7);g.fill();g.fillStyle='#fff';
  for(let k=0;k<7;k++){const x=R(.08,.92)*w,y=R(.06,.75)*h,s=R(6,16);g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*.25,y);g.lineTo(x,y+s);g.lineTo(x-s*.25,y);g.fill();g.beginPath();g.moveTo(x-s,y);g.lineTo(x,y+s*.25);g.lineTo(x+s,y);g.lineTo(x,y-s*.25);g.fill()}
  g.font=`900 ${w*.12}px "Arial Black",Arial`;g.fillStyle='#ff7a00';g.fillText('ANTI',w*.07,h*.86);g.fillStyle='#fff';g.fillText('CALVIN',w*.07,h*.96)}
 else{g.fillStyle='#f4f1ea';g.fillRect(0,0,w,h);g.fillStyle='#e0102a';g.beginPath();g.arc(w*.14,h*.5,h*.16,0,7);g.fill();
  g.fillStyle='#111';g.font=`900 ${h*.42}px "Arial Black",Arial`;g.fillText('n0ise',w*.27,h*.66);g.font=`bold ${h*.1}px monospace`;g.fillText('● REC  00:00:00',w*.27,h*.88)}
 g.restore();
 const v=g.createRadialGradient(w/2,h/2,w*.3,w/2,h/2,w*.9);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(40,30,10,.35)');g.fillStyle=v;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,h*.5,w,2);noise(g,w,h,18);
}
// left wall: painted-over brick with a cluster of wheat-paste posters on the right; the rest is open for paint
function drawCollage(c,b){const g=c.getContext('2d'),w=c.width,h=c.height,q=b.getContext('2d'),k=b.width/w;let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 g.fillStyle='#59534e';g.fillRect(0,0,w,h);q.fillStyle='#000';q.fillRect(0,0,b.width,b.height);
 const bh=h/3/(.075/.0105*1)/1, BH=h/(3/.075), BW=BH*215/65, M=BH*.16;
 for(let row=0,y=0;y<h;row++,y+=BH){const off=row%2?BW/2:0;for(let x=-off;x<w;x+=BW){const t=.85+r()*.3,base=[165*t,153*t,141*t];
   g.fillStyle=`rgb(${base[0]|0},${base[1]|0},${base[2]|0})`;g.fillRect(x+M/2,y+M/2,BW-M,BH-M);
   // Chipped arrises and directional occlusion along the recessed joints.
   const edge=g.createLinearGradient(0,y+M/2,0,y+BH-M/2);
   edge.addColorStop(0,'#fff9e78a');edge.addColorStop(.09,'#fff9e700');
   edge.addColorStop(.77,'#180e0a00');edge.addColorStop(1,'#180e0a73');
   g.fillStyle=edge;g.fillRect(x+M/2,y+M/2,BW-M,BH-M);
   for(let j=0;j<24;j++){
     g.fillStyle=r()<.5?'#21171040':'#faf2db50';
     g.fillRect(x+r()*BW,y+(r()<.5?M/2:BH-M),r()*7,r()*4);
   }
   for(let i=0;i<14;i++){g.fillStyle=`rgba(${r()<.5?255:60},${r()<.5?250:55},${r()<.5?240:50},${r()*.08})`;g.fillRect(x+M/2+r()*(BW-M-6),y+M/2+r()*(BH-M-4),2+r()*8,1+r()*4)}
   q.fillStyle=`rgb(${200+r()*55|0},${200+r()*55|0},${200+r()*55|0})`;q.fillRect((x+M/2)*k,(y+M/2)*k,(BW-M)*k,(BH-M)*k);
   if(r()<.08){q.fillStyle='#777';q.fillRect((x+M+r()*BW*.6)*k,(y+M+r()*BH*.4)*k,6*k*3,3*k*3)}}}
 // dirt near the floor, water stains from the top
 let gr=g.createLinearGradient(0,h,0,h*.75);gr.addColorStop(0,'rgba(40,34,28,.45)');gr.addColorStop(1,'rgba(40,34,28,0)');g.fillStyle=gr;g.fillRect(0,h*.75,w,h*.25);
 for(let i=0;i<10;i++){const x=r()*w,ww=20+r()*60;gr=g.createLinearGradient(0,0,0,h*(.15+r()*.3));gr.addColorStop(0,'rgba(70,60,45,.22)');gr.addColorStop(1,'rgba(70,60,45,0)');g.fillStyle=gr;g.fillRect(x,0,ww,h*.45)}
 const pal=['#e0102a','#c6ff00','#f4f1ea','#ffd400','#111111','#2f5fd0','#ff7a00','#f4f1ea'];
 for(let i=0;i<22;i++){const pw=w*(.07+r()*.07),ph=pw*(1.25+r()*.4),x=w*(.66+r()*.3)-pw/2,y=h*(.08+r()*.62),bg=pal[(r()*pal.length)|0];let fg=pal[(r()*pal.length)|0];if(fg===bg)fg='#111111';
  g.save();g.translate(x+pw/2,y+ph/2);g.rotate((r()-.5)*.08);g.fillStyle=bg;g.fillRect(-pw/2,-ph/2,pw,ph);
  g.fillStyle=fg;const kk=(r()*4)|0;
  if(kk===0){g.beginPath();g.arc(0,-ph*.1,pw*.3,0,7);g.fill()}else if(kk===1){for(let j=0;j<6;j++)g.fillRect(-pw/2+pw*.08,-ph/2+ph*(.1+j*.1),pw*(.3+r()*.55),ph*.05)}else if(kk===2){g.beginPath();g.moveTo(-pw/2,ph/2);g.lineTo(0,-ph*.4);g.lineTo(pw/2,ph/2);g.fill()}else{for(let a=0;a<pw;a+=pw/8)g.fillRect(-pw/2+a,-ph/2,pw/16,ph)}
  g.fillStyle=bg==='#111111'?'#fff':'#000';g.font=`900 ${pw*.16}px "Arial Black",Arial`;g.fillText(['NOISE','LIVE','STATIC','VOL.'+((r()*9)|0),'SIGNAL','n0ise','DEGAUSS','15.7K'][(r()*8)|0],-pw*.44,ph*.42);
  // paper texture: brick shows through the paste, torn corners
  g.globalCompositeOperation='multiply';g.globalAlpha=.25;g.drawImage(c,x,y,pw,ph,-pw/2,-ph/2,pw,ph);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  if(r()<.5){g.fillStyle='#8a8478';g.beginPath();g.moveTo(pw/2,-ph/2);g.lineTo(pw/2-pw*r()*.3,-ph/2);g.lineTo(pw/2,-ph/2+ph*r()*.2);g.fill()}
  g.restore()}
 const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(r()-.5)*32;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)}
