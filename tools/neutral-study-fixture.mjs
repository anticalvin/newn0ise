// Neutral, original, deliberately stylized phone and articulated sleeve/palm.
// No gameplay, real user character, camera recording or input.
import * as THREE from 'three';
import { NEUTRAL_STUDY_SCHEMA } from '../src/neutral-study.js';
import { bbox } from '../src/model/geom.js';

const V=(...a)=>new THREE.Vector3(...a),Q=a=>new THREE.Quaternion().setFromAxisAngle(V(1,0,0),a);
const shoulder=[-.09,.31,0], upper=[0,-.20,0],lower=[0,-.19,0],contact=[0,-.035,.013],anchor=[0,-.042,-.006];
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
function propFixture(){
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
export function neutralPhoneFixture(){
  const rig=rigFixture(),prop=propFixture();
  const times=[...new Set([...Array.from({length:25},(_,i)=>i*75),650,1150])].sort((a,b)=>a-b);
  const keys=times.map(t=>{
    const lift=t<=650?smooth(t/650):t<=1150?1:smooth((1800-t)/650),settle=t>=650&&t<=1150?Math.sin(Math.PI*(t-650)/500)*.035:0;
    const qa=Q(-.15-.21*lift),qb=Q(-.18-1.63*lift+settle),qc=Q(.18+1.43*lift);
    const wristWorld=matrix(shoulder,qa).multiply(matrix(upper,qb)).multiply(matrix(lower,qc)),wrQ=new THREE.Quaternion().setFromRotationMatrix(wristWorld),p=V(...contact).applyMatrix4(wristWorld).sub(V(...anchor).applyQuaternion(wrQ));
    return {time_ms:t,prop:{position_m:p.toArray(),quaternion:wrQ.toArray()},pose:{[boneNames[0]]:[...qa.toArray(),...shoulder],[boneNames[1]]:[...qb.toArray(),...upper],[boneNames[2]]:[...qc.toArray(),...lower]}};
  });
  const data={schema:NEUTRAL_STUDY_SCHEMA,rigId:'neutral-arm-v1',prop:{kind:'phone',id:'neutral-phone-v1',anchors:[{id:'grip.right',position_m:anchor,quaternion:[0,0,0,1]},{id:'surface.screen',position_m:[0,0,.0072],quaternion:[0,0,0,1]}]},keys,contacts:[{id:'palm-support',anchor:'grip.right',bone:boneNames[2],offset_local:contact,max_error_m:.005}]};
  return {rig,prop,rigId:data.rigId,propId:data.prop.id,data};
}

// Actual posed mesh snapshot for the existing CPU photo renderer. This is a
// neutral fixture adapter only: no texture/image loading or generic GLB import.
export function fixtureSnapshot(root){
  root.updateMatrixWorld(true);const parts=[],materials=[],matMap=new Map();
  const mi=m=>{
    if(!matMap.has(m)){const h=m.color.getHexString(THREE.SRGBColorSpace),col=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);matMap.set(m,materials.length);materials.push({name:m.name||'neutral',color:col,metallic:m.metalness||0,roughness:m.roughness??.6,opacity:1,glass:0,coat:0});}
    return matMap.get(m);
  };
  root.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry?.attributes.position)return;
    const g=o.geometry,n=g.attributes.position.count,positions=new Float64Array(n*3),v=V();
    for(let i=0;i<n;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);positions.set(v.toArray(),i*3);}
    const idx=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:n},(_,i)=>i),m=Array.isArray(o.material)?o.material:[o.material],mat=new Uint32Array(idx.length/3);
    if(m.length===1)mat.fill(mi(m[0]));
    else {
      const seen=new Uint8Array(mat.length);
      for(const group of g.groups){const j=mi(m[group.materialIndex]);for(let t=group.start/3;t<(group.start+group.count)/3;t++){mat[t]=j;seen[t]++;}}
      if(seen.some(x=>x!==1))throw new Error('Fixture material group coverage invalid.');
    }
    const mesh={pos:positions,idx,mat};parts.push({name:o.name,mesh,bbox:bbox(mesh)});
  });
  return {unit:'m',parts,materials};
}

// Independent fixture-only screen front-plane vertex diagnostic. The actual
// rendered sheet is still required: this is not a full triangle collision test.
export function fixtureScreenCrossings(preview){
  const mesh=preview.rig.getObjectByName('articulated-sleeve-and-palm'),toPhone=preview.placement.matrixWorld.clone().invert().multiply(mesh.matrixWorld),v=V();let crossings=0;
  const tested=mesh.geometry.attributes.position.count;
  for(let i=0;i<tested;i++){mesh.getVertexPosition(i,v);v.applyMatrix4(toPhone);if(Math.abs(v.x)<.0315&&Math.abs(v.y)<.0655&&v.z>.0072)crossings++;}
  return {crossings,tested};
}
