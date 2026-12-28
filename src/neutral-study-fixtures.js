// Neutral, original, deliberately stylized phone and articulated sleeve/palm.
// No gameplay, real user character, camera recording or input.
import * as THREE from 'three';
import { NEUTRAL_STUDY_SCHEMA } from './neutral-study.js';

const V=(...a)=>new THREE.Vector3(...a),Q=a=>new THREE.Quaternion().setFromAxisAngle(V(1,0,0),a);
const shoulder=[-.09,.31,0], upper=[0,-.20,0],lower=[0,-.19,0],contact=[0,-.035,.013];
const boneNames=['upperarm01.R','lowerarm01.R','wrist.R'];
const matrix=(p,q)=>new THREE.Matrix4().compose(V(...p),q,V(1,1,1));

function rigFixture(){
  const rig=new THREE.Group();rig.name='neutral-arm-rig';
  const bones=boneNames.map(name=>{const b=new THREE.Bone();b.name=name;return b;});
  bones[0].position.fromArray(shoulder);bones[1].position.fromArray(upper);bones[2].position.fromArray(lower);
  rig.add(bones[0]);bones[0].add(bones[1]);bones[1].add(bones[2]);rig.updateMatrixWorld(true);
  // A real indexed two-material SkinnedMesh, with per-piece weights; segmented
  // stylized sleeves/palm are intentional, not an anatomical hand simulation.
  const materials=[new THREE.MeshStandardMaterial({name:'indigo sleeve',color:'#31464f',roughness:.82}),new THREE.MeshStandardMaterial({name:'warm mannequin skin',color:'#bc8d66',roughness:.72})];
  const pos=[],normal=[],idx=[],skin=[],weight=[],groups=[];
  const add=(g,b,offset,mat,scale=[1,1,1])=>{
    g.scale(...scale);g.translate(...offset);g.applyMatrix4(bones[b].matrixWorld);
    const p=g.getAttribute('position'),N=g.getAttribute('normal'),base=pos.length/3,start=idx.length;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(N.getX(i),N.getY(i),N.getZ(i));skin.push(b,0,0,0);weight.push(1,0,0,0);}
    if(g.index)for(let i=0;i<g.index.count;i++)idx.push(base+g.index.getX(i));else for(let i=0;i<p.count;i++)idx.push(base+i);
    groups.push({start,count:idx.length-start,mat});g.dispose();
  };
  add(new THREE.CapsuleGeometry(.037,.143,8,24),0,[0,-.088,0],0,[1.05,1,.96]);
  add(new THREE.CapsuleGeometry(.031,.137,8,24),1,[0,-.079,0],0,[1,1,.96]);
  add(new THREE.CapsuleGeometry(.018,.020,6,20),2,[0,.008,0],1,[.96,1,.8]);
  add(new THREE.CapsuleGeometry(.027,.036,8,24),2,[0,-.035,0],1,[.94,1,.48]);
  add(new THREE.CapsuleGeometry(.010,.031,6,16),2,[.028,-.028,.007],1,[1,1,.93]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skin,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weight,4));g.setIndex(idx);for(const a of groups)g.addGroup(a.start,a.count,a.mat);
  const skinMesh=new THREE.SkinnedMesh(g,materials);skinMesh.name='articulated-sleeve-and-palm';rig.add(skinMesh);rig.updateMatrixWorld(true);skinMesh.bind(new THREE.Skeleton(bones));return rig;
}
function roundedPlate(w,h,r,d,bevel){
  const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:10,steps:1});g.translate(0,0,-d/2);return g;
}
function phoneFixture(){
  const root=new THREE.Group();root.name='neutral-phone-prop';
  const mat=(name,color,roughness=.6,metalness=0)=>new THREE.MeshStandardMaterial({name,color,roughness,metalness});
  const body=mat('charcoal casing','#252d30',.36,.5),rim=mat('silver rim','#b2b8b7',.34,.86),screen=mat('quiet blue display','#274754',.28,.04),ink=mat('static display art','#e2e3d3',.62),teal=mat('static cyan card','#58958b',.58);
  const add=(name,g,m,x=0,y=0,z=0)=>{const q=new THREE.Mesh(g,m);q.name=name;q.position.set(x,y,z);root.add(q);};
  add('phone-casing',roundedPlate(.068,.137,.006,.008,.0015),body);
  add('phone-rim',roundedPlate(.065,.133,.006,.0014,.0005),rim,0,0,.005);
  add('phone-display',roundedPlate(.063,.131,.005,.001,.0003),screen,0,0,.0062);
  add('display-art-card',roundedPlate(.051,.035,.003,.0003,0),teal,0,.021,.0072);
  for(let i=0;i<3;i++)add('display-art-line-'+i,new THREE.BoxGeometry(.036-i*.006,.0024,.0004),ink,-i*.003,-.008-i*.009,.0073);
  add('display-art-footer',roundedPlate(.025,.0045,.002,.0004,0),ink,0,-.051,.0073);
  add('volume-detail',new THREE.BoxGeometry(.0018,.019,.003),body,.035,.026,0);
  return root;
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function compactCameraFixture(){
  const root=new THREE.Group();root.name='neutral-camera-prop';
  const mat=(name,color,roughness=.55,metalness=0)=>new THREE.MeshStandardMaterial({name,color,roughness,metalness});
  const body=mat('camera charcoal','#2c3435',.45,.15),alloy=mat('brushed alloy','#929e9c',.42,.7),dark=mat('lens housing','#182126',.28,.4),glass=mat('decorative lens','#47717a',.2,.45),stripe=mat('warm trim','#c7a76c',.6);
  const add=(name,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);root.add(o);return o;};
  add('camera-body',roundedPlate(.084,.055,.005,.022,.0015),body);
  add('camera-face-trim',roundedPlate(.079,.05,.004,.0015,.0004),alloy,0,0,.0125);
  const cyl=(r,h)=>new THREE.CylinderGeometry(r,r,h,48).rotateX(Math.PI/2);
  add('camera-lens-barrel',cyl(.020,.017),dark,-.009,0,.021);
  add('camera-lens-ring',cyl(.0205,.003),alloy,-.009,0,.03);
  add('camera-static-lens',cyl(.017,.0015),glass,-.009,0,.032);
  add('camera-grip',roundedPlate(.021,.043,.003,.005,.001),dark,.028,0,.015);
  add('camera-shutter-decoration',cyl(.006,.004).rotateX(-Math.PI/2),alloy,.026,.030,0);
  add('camera-status-art',new THREE.BoxGeometry(.013,.003,.001),stripe,.028,.020,.018);
  return root;
}
function parcelFixture(){
  const root=new THREE.Group();root.name='neutral-parcel-prop';
  const mat=(name,color,roughness=.72)=>new THREE.MeshStandardMaterial({name,color,roughness});
  const cardboard=mat('warm kraft carton','#b79061',.92),crease=mat('carton flap seam','#755b40',.94),tape=mat('paper packing tape','#dbc79d',.79),label=mat('blank parcel label','#ebe8df',.83),ink=mat('decorative label art','#505553',.88);
  const add=(name,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);root.add(o);};
  const w=.115,h=.082,d=.065;
  add('parcel-carton',roundedPlate(w,h,.003,d,.001),cardboard);
  add('front-flap-seam',new THREE.BoxGeometry(w-.003,.0017,.001),crease,0,0,d/2+.001);
  add('paper-tape-front',new THREE.BoxGeometry(.024,h,.0011),tape,0,0,d/2+.0016);
  add('paper-tape-top',new THREE.BoxGeometry(.024,.0011,d),tape,0,h/2+.0016,0);
  add('blank-label',new THREE.BoxGeometry(.039,.025,.0012),label,-.028,.014,d/2+.0018);
  for(let i=0;i<4;i++)add('printed-line-'+i,new THREE.BoxGeometry(.028-i*.004,.0014,.0004),ink,-.028-i*.001,.019-i*.004,d/2+.0026);
  return root;
}
const specs=Object.freeze({
  phone:{make:phoneFixture,id:'neutral-phone-v1',anchor:[0,-.042,-.006],marker:'surface.screen',surface:[0,0,.0072]},
  camera:{make:compactCameraFixture,id:'neutral-camera-v1',anchor:[0,-.015,-.0125],marker:'surface.lens',surface:[-.009,0,.032]},
  parcel:{make:parcelFixture,id:'neutral-parcel-v1',anchor:[0,-.025,-.0335],marker:'parcel.base',surface:[0,-.042,0]}
});
export function neutralFixture(kind='phone'){
  if(!Object.hasOwn(specs,kind))throw new Error('Choose a neutral phone, compact camera or parcel.');
  const spec=specs[kind],anchor=spec.anchor,rig=rigFixture(),prop=spec.make();
  const times=[...new Set([...Array.from({length:25},(_,i)=>i*75),650,1150])].sort((a,b)=>a-b);
  const keys=times.map(t=>{
    const lift=t<=650?smooth(t/650):t<=1150?1:smooth((1800-t)/650),settle=t>=650&&t<=1150?Math.sin(Math.PI*(t-650)/500)*.035:0;
    const qa=Q(-.15-.21*lift),qb=Q(-.18-1.63*lift+settle),qc=Q(.18+1.43*lift);
    const wristWorld=matrix(shoulder,qa).multiply(matrix(upper,qb)).multiply(matrix(lower,qc)),wrQ=new THREE.Quaternion().setFromRotationMatrix(wristWorld),p=V(...contact).applyMatrix4(wristWorld).sub(V(...anchor).applyQuaternion(wrQ));
    return {time_ms:t,prop:{position_m:p.toArray(),quaternion:wrQ.toArray()},pose:{[boneNames[0]]:[...qa.toArray(),...shoulder],[boneNames[1]]:[...qb.toArray(),...upper],[boneNames[2]]:[...qc.toArray(),...lower]}};
  });
  const data={schema:NEUTRAL_STUDY_SCHEMA,rigId:'neutral-arm-v1',prop:{kind,id:spec.id,anchors:[{id:'grip.right',position_m:[...anchor],quaternion:[0,0,0,1]},{id:spec.marker,position_m:[...spec.surface],quaternion:[0,0,0,1]}]},keys,contacts:[{id:'palm-support',anchor:'grip.right',bone:boneNames[2],offset_local:contact,max_error_m:.005}]};
  return {rig,prop,rigId:data.rigId,propId:data.prop.id,data};
}


export const neutralPhoneFixture=()=>neutralFixture('phone');
