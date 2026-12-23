// Original analog workstation details. Every asset here is room-scale
// geometry, locally drawn paper artwork or an existing practical's light.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const std=o=>new THREE.MeshStandardMaterial(o);
const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
const box=(p,w,h,d,m,x,y,z,r=.003)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d,r)/2),m,x,y,z);
function tube(p,points,r,m,segments=24){return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a))),segments,r,6,false),m);}
function headphoneHook(root){
 // A closed-back studio headset suspended from the outer desk leg, with
 // separate metal yokes, padded cups and a gravity-draped cable.
 const g=new THREE.Group();g.name='Room detail · studio headphones';g.position.set(-1.012,.74,-1.96);g.rotation.y=.45;root.add(g);
 const soft=std({color:0x242526,roughness:.91}),plastic=std({color:0x343638,roughness:.53});
 const steel=std({color:0x8a8882,metalness:.70,roughness:.42}),cable=std({color:0x17191a,roughness:.85});
 box(g,.09,.013,.024,steel,.04,.02,.005);
 const pts=Array.from({length:18},(_,i)=>{const a=Math.PI*i/17;return [.083*Math.cos(a),-.04+.094*Math.sin(a),0];});
 tube(g,pts,.007,steel);tube(g,pts.slice(3,-3).map(([x,y,z])=>[x,y-.008,z]),.012,soft);
 for(const side of [-1,1]){
  tube(g,[[side*.083,-.04,0],[side*.096,-.075,0],[side*.095,-.118,.023]],.004,steel,12);
  const ear=new THREE.Group();ear.position.set(side*.083,-.107,0);ear.rotation.z=side*.12;g.add(ear);
  const cup=mesh(ear,new THREE.CylinderGeometry(.047,.039,.026,24),plastic);cup.rotation.z=Math.PI/2;cup.scale.z=1.16;
  const pad=mesh(ear,new THREE.TorusGeometry(.035,.010,8,28),soft,-side*.014,0,0);pad.rotation.y=Math.PI/2;pad.scale.y=1.17;
  const cap=mesh(ear,new THREE.CylinderGeometry(.026,.026,.004,20),steel,side*.014,0,0);cap.rotation.z=Math.PI/2;
 }
 tube(g,[[-.10,-.134,0],[-.13,-.20,.015],[-.10,-.43,.05],[-.11,-.48,.12],[-.13,-.38,.18]],.002,cable,24);
}
const studyDefs=[
 {x:-.214,y:.062,w:.19,h:.176,rot:-.045,cell:0},
 {x:-.014,y:.042,w:.19,h:.176,rot:.024,cell:1},
 {x:.191,y:.068,w:.19,h:.176,rot:-.026,cell:2},
 {x:-.213,y:-.101,w:.19,h:.102,rot:.025,cell:3},
 {x:-.014,y:-.104,w:.19,h:.102,rot:-.02,cell:4},
 {x:.187,y:-.102,w:.19,h:.102,rot:.02,cell:5}
];
function drawAtlas(factory){
 const c=factory(768,512),ctx=c.getContext('2d');c.width=768;c.height=512;
 const w=256,h=256;
 for(let i=0;i<6;i++){
  const x=(i%3)*w,y=Math.floor(i/3)*h;ctx.save();ctx.translate(x,y);
  ctx.fillStyle=i===1?'#242b2d':'#ddd5bf';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=i===1?'#d7ddd5':'#3d403b';ctx.font='bold 15px monospace';ctx.fillText(['N0 / STUDY 04','N0ISE / FACE','N0 / FORM 07','PRINT / CHECK','FRAME / NOTES','PALETTE / 01'][i],17,24);
  ctx.fillStyle=i===1?'#d9774b':'#655e54';ctx.fillRect(16,33,224,2);
  if(i===0){
   // Dimensional study: nested marching-line ink forms and measurement ticks.
   ctx.strokeStyle='#585f55';ctx.lineWidth=2;
   for(let j=0;j<14;j++){ctx.beginPath();ctx.ellipse(129,125,86-j*4,44+j*1.1,j*.12,0,Math.PI*2);ctx.stroke();}
   ctx.fillStyle='#b34931';ctx.fillRect(73,185,110,2);ctx.fillRect(73,179,2,13);ctx.fillRect(181,179,2,13);
  }else if(i===1){
   ctx.strokeStyle='#d9774b';ctx.lineWidth=2.5;
   for(let row=0;row<5;row++)for(let col=0;col<6;col++){const xx=35+col*37,yy=57+row*29;ctx.beginPath();ctx.arc(xx,yy,8+4*Math.sin(row*3+col),0,Math.PI*2);ctx.stroke();}
  }else if(i===2){
   // Perspective construction diagram, not generic random marks.
   ctx.strokeStyle='#59665d';ctx.lineWidth=2;
   const poly=a=>{ctx.beginPath();a.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();};
   poly([[55,83],[150,53],[212,91],[113,124]]);poly([[55,83],[113,124],[113,187],[55,145]]);poly([[113,124],[212,91],[212,154],[113,187]]);
   ctx.strokeStyle='#b34931';ctx.beginPath();ctx.moveTo(51,157);ctx.lineTo(220,61);ctx.stroke();
  }else if(i===5){
   ['#282c31','#cb6a40','#a19f83','#c3b78e','#62716d'].forEach((col,j)=>{ctx.fillStyle=col;ctx.fillRect(16+j*45,60,41,83);});
  }else{
   ctx.fillStyle='#4b4d47';ctx.font='16px monospace';
   const lines=i===3?['01  ink density','02  paper grain','03  negative space']:['v. 07 / after dark','hold shadows','export  /  9:16'];
   lines.forEach((line,j)=>ctx.fillText(line,18,66+j*31));
  }
  ctx.fillStyle=i===1?'#e3d6ba':'#343e37';ctx.font='11px monospace';ctx.fillText('WORK IN PROGRESS  /  N0-021',18,237);
  ctx.restore();
 }
 return c;
}
function workboard(root,makeCanvas){
 const g=new THREE.Group();g.name='Room detail · working reference board';g.position.set(2.05,1.11,-2.455);root.add(g);
 const frame=std({color:0x6d5137,roughness:.83}),back=std({color:0x706454,roughness:1}),paper=std({color:0xd8cfb8,roughness:.96});
 box(g,.66,.38,.026,frame,0,0,0);box(g,.622,.344,.008,back,0,0,.017);
 const atlas=new THREE.CanvasTexture(drawAtlas(makeCanvas));atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
 const art=std({map:atlas,roughness:.95});
 for(const {x,y,w,h,rot,cell} of studyDefs){
  const sheet=new THREE.Group();sheet.position.set(x,y,.022);sheet.rotation.z=rot;g.add(sheet);
  box(sheet,w,h,.0015,paper,0,0,0,.0006);
  const geo=new THREE.PlaneGeometry(w-.002,h-.002),uv=geo.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+cell%3)/3,(uv.getY(k)+1-Math.floor(cell/3))/2);
  const page=mesh(sheet,geo,art,0,0,.001);page.userData.noCast=true;
 }
 const tack=std({color:0xbb8952,metalness:.45,roughness:.41}),pinGeo=new THREE.SphereGeometry(.006,8,6);
 const pins=new THREE.InstancedMesh(pinGeo,tack,studyDefs.length),matrix=new THREE.Matrix4();
 studyDefs.forEach((d,i)=>pins.setMatrixAt(i,matrix.makeTranslation(d.x,d.y+d.h*.42,.028)));
 g.add(pins);
}
export function makeDeskStudioDetails(scene,{mobile=false,makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})}={}){
 const root=new THREE.Group();root.name='Room · analog studio accessories';scene.add(root);
 headphoneHook(root);workboard(root,makeCanvas);
 root.traverse(o=>{if(o.isMesh){o.castShadow=!o.userData.noCast;o.receiveShadow=true;}});
 // Existing amber line under the wood rail was only bright-painted mesh.
 // Its new, shadowless spot is restrained and aimed at the desktop, not a
 // stronger ambient wash. Single added light; it follows the always-lit rail.
 const practical=new THREE.SpotLight(0xffbc83,mobile?.16:.24,1.8,1.03,.65,2);
 practical.name='Room practical · under-shelf amber rail';practical.position.set(0,1.448,-2.385);practical.target.position.set(0,.79,-1.99);
 scene.add(practical,practical.target);
 return {root,practical};
}
