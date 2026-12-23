import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
// The bedroom: procedural PBR furniture plus locally bundled Poly Haven props (CC0) with procedural fallbacks.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mountPoster,mountWallFlyers,mountRightWallPosters} from './poster-surface.js';
import {makeRoomMaps,furnitureUV} from './room-materials.js';
import {makeRoomFallback} from './prop-fallbacks.js';
import {makeMonitorTrim,makeKeyboard} from './hero-desk.js';
import {makeDeskStudioDetails} from './desk-studio-details.js';

export const R=(a,b)=>a+Math.random()*(b-a);
export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function tex(c,rep,srgb=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
function noise(g,w,h,a){const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)}
const std=o=>new THREE.MeshStandardMaterial(o);
export const DESK_Y=.775,DESK_Z=-2.1,W=6,H=3,D=4.5,ZC=-.25;
export const WIN={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};
export function buildWorld(scene,{mobile}){
  const interactive=[],mat={};
  const box=(w,h,d,m,x,y,z,p=scene)=>{const timber=m===mat.wood,rounded=(timber||m===mat.beige)&&Math.min(w,h,d)>.012;const geo=rounded?new RoundedBoxGeometry(w,h,d,2,Math.min(.009,Math.min(w,h,d)*.12)):new THREE.BoxGeometry(w,h,d);if(timber)furnitureUV(geo,w,h,d);const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};
  const cyl=(rt,rb,h,m,x,y,z,p=scene,s=24)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s),m);o.position.set(x,y,z);p.add(o);return o};
  const aoTex=(()=>{const c=mkCanvas(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(15,12,9,.5)');r.addColorStop(.45,'rgba(15,12,9,.22)');r.addColorStop(1,'rgba(15,12,9,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return tex(c)})();
  const aoMat=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,fog:false});
  const ao=(x,z,w,d,y=.003)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),aoMat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.userData.noCast=true;scene.add(m)}; // baked-look contact shadows
  // Separate PBR channels in physical units: plaster grain <1mm, board
  // seams a few mm, timber pores sub-mm. This avoids the previous faux
  // embossed noise (bumpScale .25–.6) on every broad flat surface.
  mat.wall=std({...makeRoomMaps('wall',mobile,[3,1.5]),roughness:1,bumpScale:.0018});
  mat.carp=std({...makeRoomMaps('floor',mobile,[W/2.4,D/1.8]),roughness:1,bumpScale:.003,envMapIntensity:.5});
  mat.wood=std({...makeRoomMaps('wood',mobile),bumpScale:.0016,roughness:1,envMapIntensity:.55});
  const textile=makeRoomMaps('fabric',mobile,[8,8]);
  const fabric=color=>std({...textile,color,roughness:1,bumpScale:.0008});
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
  const left=new THREE.Mesh(new THREE.PlaneGeometry(D,H),std({map:wallTex,roughness:.92,bumpMap:relief,bumpScale:.0075}));left.rotation.y=Math.PI/2;left.position.set(-3,H/2,ZC);left.receiveShadow=true;left.userData.noCast=true;scene.add(left);
  const paintCv=mkCanvas(WALL.cw,WALL.ch),paintTex=tex(paintCv);
  const paint=new THREE.Mesh(new THREE.PlaneGeometry(D,H),new THREE.MeshPhysicalMaterial({map:paintTex,emissiveMap:paintTex,emissive:0xffffff,emissiveIntensity:.11,bumpMap:relief,bumpScale:.004,transparent:true,roughness:.55,clearcoat:.28,clearcoatRoughness:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  paint.rotation.y=Math.PI/2;paint.position.set(-2.995,H/2,ZC);paint.receiveShadow=true;paint.userData={noCast:true,action:'wall'};scene.add(paint);
  mountWallFlyers(scene,{mobile});
  mountRightWallPosters(scene,{mobile});
  const dY=DESK_Y,dZ=DESK_Z;
  // Walnut top with visible edge band, softened corners and structural rail.
  box(1.9,.035,.8,mat.wood,0,dY-.0175,dZ);
  const deskEdge=std({color:0x74563b,roughness:.52});
  box(1.886,.026,.010,deskEdge,0,dY-.018,dZ+.398);
  const frameDark=std({color:0x352a22,roughness:.64});
  box(1.82,.075,.032,frameDark,0,dY-.065,dZ+.35);
  [[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([x,z])=>{
   box(.05,dY-.035,.05,mat.wood,x,(dY-.035)/2,dZ+z);
   box(.058,.013,.058,frameDark,x,.0065,dZ+z);
  });
  // Visible carcass, open inset and fitted drawer fronts.
  box(.024,.51,.72,mat.wood,-.89,.49,dZ);
  box(.024,.51,.72,mat.wood,-.45,.49,dZ);
  box(.416,.024,.72,mat.wood,-.67,.247,dZ);
  box(.414,.51,.018,frameDark,-.67,.493,dZ-.35);
  box(.414,.024,.69,frameDark,-.67,.51,dZ-.01);
  box(.415,.21,.022,mat.wood,-.67,.372,dZ+.365);
  box(.38,.006,.006,frameDark,-.67,.482,dZ+.379);
  const handleMat=std({color:0x858079,metalness:.74,roughness:.3});
  for(const x of [-.72,-.62])box(.011,.019,.018,handleMat,x,.425,dZ+.379);
  box(.117,.015,.012,handleMat,-.67,.425,dZ+.393);
  // top drawer slides open (something is hidden inside)
  const drawer=new THREE.Group();drawer.position.set(-.67,.62,dZ+.365);scene.add(drawer);
  box(.415,.205,.022,mat.wood,0,0,0,drawer);for(const x of [-.05,.05])box(.011,.019,.018,handleMat,x,.04,.014,drawer);box(.117,.015,.012,handleMat,0,.04,.028,drawer);
  const dIn=std({color:0x2a1c12,roughness:.9});box(.38,.008,.62,dIn,0,-.085,-.31,drawer);box(.008,.15,.62,dIn,-.186,-.015,-.31,drawer);box(.008,.15,.62,dIn,.186,-.015,-.31,drawer);box(.38,.15,.008,dIn,0,-.015,-.62,drawer);
  drawer.traverse(o=>o.userData.action='drawer');interactive.push(drawer);
  ao(0,dZ,2.4,1.3);ao(-.72,-2.22,.24,.24,dY+.0006);ao(0,-2.18,.42,.39,dY+.0005);ao(0,-1.84,.56,.23,dY+.0006);ao(.36,-1.86,.16,.15,dY+.001);ao(.56,-1.86,.15,.15,dY+.0007);ao(.76,-2.3,.19,.19,dY+.0006);
  // CRT monitor
  const mon=new THREE.Group();mon.position.set(0,dY,-2.18);scene.add(mon);
  makeMonitorTrim(mon,mat.beige,mat.beigeDark);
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
  const glass=new THREE.Mesh(sg,new THREE.MeshPhysicalMaterial({color:0xb3bec5,roughness:.10,envMapIntensity:.65,transparent:true,opacity:.10,clearcoat:.8,clearcoatRoughness:.12,alphaMap:screenMask,alphaTest:.05,depthWrite:false}));glass.position.set(0,.27,.231);glass.userData.noCast=true;mon.add(glass);
  const lblC=mkCanvas(256,48);{const g=lblC.getContext('2d');g.fillStyle='#d9cfb6';g.fillRect(0,0,256,48);g.fillStyle='#6b6455';g.font='bold 30px "Arial Black",Arial';g.fillText('n0ise',8,36);g.font='14px Arial';g.fillText('SyncView 17"',140,32)}
  const lbl=new THREE.Mesh(new THREE.PlaneGeometry(.12,.0225),std({map:tex(lblC),roughness:.6}));lbl.position.set(-.1,.095,.2205);mon.add(lbl);
  box(.027,.020,.006,mat.beigeDark,.17,.095,.218,mon);box(.020,.014,.009,mat.beige,.17,.095,.223,mon);for(const x of [.078,.094,.11])box(.011,.011,.006,mat.beigeDark,x,.095,.222,mon);
  const ledMat=new THREE.MeshBasicMaterial({color:0x331a00});const led=new THREE.Mesh(new THREE.SphereGeometry(.0045,10,10),ledMat);led.position.set(.135,.095,.222);mon.add(led);
  const noteC=mkCanvas(64,64);{const g=noteC.getContext('2d');g.fillStyle='#ffe96b';g.fillRect(0,0,64,64);g.fillStyle='#334';g.font='bold 14px Comic Sans MS, cursive';g.fillText('brb',14,28);g.fillText('☺',24,50)}
  const note=new THREE.Mesh(new THREE.PlaneGeometry(.055,.055),std({map:tex(noteC),roughness:.9,side:THREE.DoubleSide}));note.position.set(.215,.39,.2215);note.rotation.z=-.15;mon.add(note);
  mon.traverse(o=>o.userData.action='monitor');interactive.push(mon);
  const screenWorld=new THREE.Vector3();mon.updateMatrixWorld(true);screen.getWorldPosition(screenWorld);screenWorld.z+=.005;
  const glow=new THREE.PointLight(0x9fc8ff,0,2.6,2);glow.position.copy(screenWorld).add(new THREE.Vector3(0,0,.25));scene.add(glow);
  // keyboard, mouse, tower, speakers
  const kb=new THREE.Group();kb.position.set(0,dY,-1.84);scene.add(kb);
  makeKeyboard(kb,mat.beige,mat.beigeDark);
  kb.traverse(o=>o.userData.action='keyboard');interactive.push(kb);
  const matRubber=std({color:0x232b36,roughness:.93});
  box(.26,.003,.21,matRubber,.36,dY+.0015,-1.86);
  // Familiar wired scroll mouse, split button seam and textured wheel.
  const mouse=new THREE.Mesh(new THREE.SphereGeometry(.03,24,16),mat.beige);mouse.scale.set(1,.52,1.6);mouse.position.set(.36,dY+.017,-1.86);scene.add(mouse);
  box(.002,.002,.036,mat.beigeDark,.36,dY+.031,-1.84);
  const wheel=cyl(.006,.006,.005,mat.black,.36,dY+.031,-1.854,scene,12);wheel.rotation.z=Math.PI/2;
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.36,dY+.01,-1.903],[.37,dY+.002,-1.95],[.42,dY+.002,-2.02],[.43,dY+.006,-2.12],[.35,dY+.003,-2.37]].map(p=>new THREE.Vector3(...p))),24,.0015,5),mat.black));
  // Rear tower with body, separate front fascia and recessed bay slots.
  box(.2,.46,.46,mat.beige,.62,.23,-2.15);ao(.62,-2.15,.6,.7);
  box(.194,.445,.014,mat.beigeDark,.62,.232,-1.914);
  [.38,.333].forEach(y=>{box(.166,.038,.010,mat.beige,.62,y,-1.903);box(.118,.005,.005,mat.black,.61,y+.004,-1.895);box(.015,.008,.006,mat.beigeDark,.689,y-.006,-1.895)});
  box(.163,.029,.010,mat.beige,.62,.285,-1.903);box(.12,.004,.006,mat.black,.61,.288,-1.895);
  const grills=new THREE.InstancedMesh(new THREE.BoxGeometry(.134,.0025,.004),mat.beigeDark,19),gm=new THREE.Matrix4();
  for(let i=0;i<19;i++)grills.setMatrixAt(i,gm.makeTranslation(.62,.071+i*.008,-1.904));scene.add(grills);
  const towerButton=cyl(.014,.014,.007,mat.beige,.66,.25,-1.897,scene,20);towerButton.rotation.x=Math.PI/2;
  const tled=new THREE.Mesh(new THREE.SphereGeometry(.0035,8,8),new THREE.MeshBasicMaterial({color:0x91b344}));tled.position.set(.635,.25,-1.894);scene.add(tled);
  // Multimedia speakers: rubber surrounds and real domed cones.
  const coneMat=std({color:0x333431,roughness:.91}),rimMat=std({color:0x212220,roughness:.78});
  [-.36,.36].forEach(x=>{
   box(.105,.174,.11,mat.beige,x,dY+.087,-2.1);
   box(.094,.162,.006,mat.beigeDark,x,dY+.087,-2.042);
   for(const [y,r] of [[dY+.114,.032],[dY+.042,.017]]){
    const driver=new THREE.Mesh(new THREE.CircleGeometry(r,24),rimMat);driver.position.set(x,y,-2.037);scene.add(driver);
    const cone=new THREE.Mesh(new THREE.CylinderGeometry(r*.39,r*.84,.008,24,1,true),coneMat);cone.rotation.x=Math.PI/2;cone.position.set(x,y,-2.035);scene.add(cone);
    const dust=new THREE.Mesh(new THREE.SphereGeometry(r*.41,16,8),coneMat);dust.scale.z=.26;dust.position.set(x,y,-2.029);scene.add(dust);
    const surround=new THREE.Mesh(new THREE.TorusGeometry(r*.87,r*.075,6,24),rimMat);surround.position.set(x,y,-2.032);scene.add(surround);
   }
  });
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
  const warm=new THREE.PointLight(0xffba87,.6,3,2);warm.position.set(-.55,dY+.5,-2.0);scene.add(warm);
  lamp.traverse(o=>o.userData.action='lamp');interactive.push(lamp);
  // lava lamp
  const lava=new THREE.Group();lava.position.set(.76,dY,-2.3);scene.add(lava);
  const chrome=std({color:0xb9bcc4,metalness:1,roughness:.2});
  cyl(.035,.06,.09,chrome,0,.045,0,lava);cyl(.02,.034,.05,chrome,0,.3,0,lava);
  const lglass=new THREE.Mesh(new THREE.CylinderGeometry(.034,.05,.2,24,1,true),new THREE.MeshBasicMaterial({color:0x6a0f5a,transparent:true,opacity:.55,side:THREE.DoubleSide}));lglass.position.y=.19;lglass.userData.noCast=true;lava.add(lglass);
  const blobMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff5a2a).multiplyScalar(1.8)});
  const blobs=[0,1,2,3].map(i=>{const b=new THREE.Mesh(new THREE.SphereGeometry(.016+i*.003,14,12),blobMat);lava.add(b);b.userData={ph:i*1.7,sp:.25+i*.07,noCast:true};return b});
  const lavaL=new THREE.PointLight(0xd95578,.9,2.2,2);lavaL.position.set(.76,dY+.2,-2.15);scene.add(lavaL);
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
    const picture=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.96),std({map:print,roughness:.83}));
    picture.rotation.y=Math.PI;picture.position.set(-2,1.65,1.925);scene.add(picture);
  }
  makeDeskStudioDetails(scene,{mobile});
  // desk clutter and floor stuff
  const paperMat=std({color:0xe7dbba,roughness:.92}),paperEdge=std({color:0xc0ab8c,roughness:.98});
  const notepad=new THREE.Group();notepad.position.set(-.56,dY+.004,-1.87);notepad.rotation.y=-.18;scene.add(notepad);
  box(.116,.005,.152,mat.beigeDark,0,.002,0,notepad);
  box(.109,.008,.145,paperEdge,0,.006,0,notepad);
  box(.109,.0007,.145,paperMat,0,.0105,0,notepad);
  const notebookRuling=new THREE.InstancedMesh(new THREE.BoxGeometry(.089,.00015,.0007),std({color:0xa49e89,roughness:1}),12);
  for(let i=0;i<12;i++)notebookRuling.setMatrixAt(i,new THREE.Matrix4().makeTranslation(0,.011,-.046+i*.008));notepad.add(notebookRuling);
  const pencil=new THREE.Group();pencil.position.set(-.52,dY+.012,-1.78);pencil.rotation.y=.70;scene.add(pencil);
  cyl(.0028,.0028,.145,std({color:0xb38c32,roughness:.7}),0,0,0,pencil,6).rotation.z=Math.PI/2;
  cyl(0,.0028,.013,std({color:0x896b43,roughness:.8}),-.078,0,0,pencil,6).rotation.z=Math.PI/2;
  cyl(.001,.001,.006,mat.black,-.087,0,0,pencil,6).rotation.z=Math.PI/2;
  const mug=new THREE.Group();mug.position.set(.56,dY,-1.86);scene.add(mug);
  {const mm=new THREE.MeshPhysicalMaterial({color:0x151515,roughness:.25,clearcoat:.8});const shell=new THREE.Mesh(new THREE.CylinderGeometry(.035,.032,.09,32,1,true),mm);shell.material.side=THREE.DoubleSide;shell.position.y=.045;mug.add(shell);cyl(.032,.032,.004,mm,0,.002,0,mug);const lip=new THREE.Mesh(new THREE.TorusGeometry(.033,.0025,8,32),mm);lip.rotation.x=Math.PI/2;lip.position.y=.09;mug.add(lip);
   const hd=new THREE.Mesh(new THREE.TorusGeometry(.025,.007,8,16,Math.PI),mm);hd.position.set(.035,.05,0);hd.rotation.z=-Math.PI/2;mug.add(hd);
   const cof=cyl(.031,.031,.002,new THREE.MeshPhysicalMaterial({color:0x1a0d05,roughness:.05,clearcoat:1}),0,.075,0,mug);cof.userData.noCast=true}
  for(let i=0;i<9;i++)cyl(.06,.06,.0025,std({color:i%3?0xcfd6e0:0xe8e8ff,metalness:.8,roughness:.15}),-.42,dY+.002+i*.0028,-2.28,scene,32);
  cyl(.006,.006,.1,mat.black,-.42,dY+.05,-2.28,scene,8);
  [0,1,2].forEach(i=>{const c=box(.14,.012,.125,std({color:[0x1d6b9a,0xb02a5a,0xd8d8d8][i],roughness:.5}),-.28,dY+.006+i*.012,-1.9);c.rotation.y=.2+i*.15});
  box(.3,.08,.18,std({color:0x15151a,roughness:.4}),-.15,.04,-2.25);box(.28,.03,.2,std({color:0x111111,roughness:.5}),-.15,.095,-2.25);
  const chair=new THREE.Group();chair.position.set(.25,0,-1.2);chair.rotation.y=-.35;scene.add(chair);
  const fab=fabric(0x30333b);
  cyl(.24,.24,.07,fab,0,.48,0,chair,28);cyl(.025,.025,.38,mat.metal,0,.25,0,chair,10);
  for(let i=0;i<5;i++){const l=box(.3,.025,.04,mat.black,0,.05,0,chair);l.rotation.y=i*Math.PI*2/5;l.translateX(.15);const a=i*Math.PI*2/5;for(const k of [-1,1]){const wheel=cyl(.024,.024,.014,mat.black,.28*Math.cos(a)-k*.012*Math.sin(a),.023,-.28*Math.sin(a)-k*.012*Math.cos(a),chair,10);wheel.rotation.z=Math.PI/2;wheel.rotation.y=a}}
  const cb=box(.42,.5,.06,fab,0,.85,.22,chair);cb.rotation.x=-.12;box(.04,.3,.03,mat.metal,0,.6,.24,chair);ao(.25,-1.2,.8,.8);chair.traverse(o=>{o.userData.action='chair'});interactive.push(chair);
  box(.24,.025,1.3,mat.wood,2.87,1.3,-1.2);box(.24,.025,1.3,mat.wood,2.87,1.72,-1.2);
  {const cds=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.125,.011),std({roughness:.4}),56);const m=new THREE.Matrix4(),c=new THREE.Color();
   for(let i=0;i<56;i++){const sh=i<30?0:1,k=sh?i-30:i;m.makeTranslation(2.88,(sh?1.733:1.313)+.0625,-1.8+k*.0125+(sh?.15:0));cds.setMatrixAt(i,m);c.setHSL(Math.random(),.6,R(.25,.6));cds.setColorAt(i,c)}scene.add(cds)}
  const rugC=mkCanvas(512,512);{const g=rugC.getContext('2d');g.fillStyle='#cfc6b4';g.fillRect(0,0,512,512);
   ['#2c2a28','#8a6a4a','#2c2a28'].forEach((col,i)=>{g.strokeStyle=col;g.lineWidth=[10,4,10][i];g.beginPath();g.arc(256,256,226-i*14,0,7);g.stroke()});
   for(let k=0;k<6;k++){g.strokeStyle=k%2?'#8a6a4a':'#2c2a28';g.lineWidth=6;g.beginPath();g.arc(256,256,120-k*16,0,7);g.stroke()}
   for(let y=0;y<512;y+=3){g.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`;g.fillRect(0,y,512,1)}noise(g,512,512,26)}
  const rugT=tex(rugC);const rug=new THREE.Mesh(new THREE.CircleGeometry(1.1,64),std({map:rugT,bumpMap:textile.bumpMap,bumpScale:.0017,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(.3,.004,-.8);rug.receiveShadow=true;rug.userData.noCast=true;scene.add(rug);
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
  const POSTER_DEF=[{w:.6,h:.85,pos:[-1.32,1.9,-2.496],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.496],ry:0,rz:-.025},{w:.7,h:1.0,pos:[2.996,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[2.68,1.71,-2.496],ry:0,rz:-.04}];
  const posters=POSTER_DEF.map((d,i)=>{const cw=512,ch=Math.round(512*d.h/d.w),c=mkCanvas(cw,ch);drawPoster(i,c.getContext('2d'),cw,ch);
   const p=mountPoster(scene,d,c,i);interactive.push(p.mesh);return p});
  // Single bed along the west wall. The exposed frame is a skateable ledge.
  {
    const bed=new THREE.Group();scene.add(bed);bed.position.set(-2.39,0,.87);
    const cotton=fabric(0xf5ead8),denim=fabric(0x365877);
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
    cloth(1.08,.075,.42,0,.57,-.65,fabric(0xbe5936),1);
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
  const fall=(id,h,x,y,z,ry)=>{const fallback=makeRoomFallback(id,h);if(!fallback)return;
    const holder=new THREE.Group();holder.position.set(x,y,z);holder.rotation.y=ry;holder.add(fallback);scene.add(holder);
    if(!y)ao(x,z,h*.9,h*.9);
  };
  props.start=async done=>{
    const run=async([id,h,x,y,z,ry,mw])=>{
      try{const g=(await loader.loadAsync(`assets/room-props/${id}/model.gltf`)).scene;
       const b=new THREE.Box3().setFromObject(g),s=Math.min(h/Math.max(.001,b.max.y-b.min.y),mw?mw/Math.max(.001,b.max.x-b.min.x,b.max.z-b.min.z):1e9);g.scale.setScalar(s);b.setFromObject(g);
       g.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
       const pv=new THREE.Group();pv.name=id;pv.position.set(x,y,z);pv.rotation.y=ry;pv.add(g);scene.add(pv);
       g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});if(id==='boombox')boom.visible=false;
      }catch(e){props.failed++;fall(id,h,x,y,z,ry)}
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
// Left-wall masonry only. The printed paper sheets are separate geometry.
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
 const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(r()-.5)*32;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)}
