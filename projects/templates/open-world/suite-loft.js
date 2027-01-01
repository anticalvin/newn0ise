// The Bree suite's mezzanine is one coherent playable two-height space.
// Coordinates are local to the unchanged surveyed suite origin.
import * as THREE from 'three';
import {ROOF} from './homeplan.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const clamp=THREE.MathUtils.clamp,R=.38;
export const LOFT={height:2.94,underside:2.72,ceil:5.74,
  stair:{a:.15,b:1.78,north:-6.43,south:-2.53,n:15},
  landing:{a:.15,b:2.12,north:-7.78,south:-6.43},
  deck:{a:2.12,b:6.54,north:-7.78,south:-1.65}};
// Clear side of the upper outdoor terrace: between planters and loungers,
// away from the banquette, glazing, central stair and pool coping.
export const TERRACE_BAG=Object.freeze({x:-6.45,z:12.90,pivot:2.66,postZ:13.76,approachX:-5.35,approachZ:12.90,floor:ROOF.deck});
const S=LOFT.stair,L=LOFT.landing,D=LOFT.deck,Y=LOFT.height,H=LOFT.underside;
const rise=Y/S.n,run=(S.south-S.north)/S.n;
const inside=(u,v,r,m=0)=>u>=r.a-m&&u<=r.b+m&&v>=r.north-m&&v<=r.south+m;
export const stairHeight=v=>clamp(Math.floor((S.south-v)/run)+1,1,S.n)*rise;
const stairCentre=u=>u>=S.a+R-.001&&u<=S.b-R+.001;
const atUpper=(u,v)=>inside(u,v,D,.001)||inside(u,v,L,.001);
export function loftSupport(u,v,last=0){
  if(atUpper(u,v)&&last>=Y-.52)return Y;
  if(inside(u,v,S,.0001)){
    const h=stairHeight(v);
    if(last>=h-.48)return h;
  }
  return null;
}
// Movement uses the previous Walker position & support height; no room-state
// teleport. The low flight is a physical obstruction when approached side-on.
const lowNorth=S.south-Math.ceil((2.03+.14)/rise)*run;
const push=(u,v,list)=>{for(const [a,b,w,d] of list){const x=u-a,z=v-b;if(Math.abs(x)>=w||Math.abs(z)>=d)continue;if(w-Math.abs(x)<d-Math.abs(z))u=a+(x<0?-w:w);else v=b+(z<0?-d:d);}return [u,v];};
const upperSolids=[[5.55,-4.0,.83,1.42],[3.95,-5.9,.70,.62],[4.44,-4.02,.64,.68],[5.82,-6.83,.78,.55],[5.82,-2.34,.70,.67]];
export function loftResolve(u,v,pu,pv,last){
  if(!Number.isFinite(last))last=0;
  if(!Number.isFinite(pu)){pu=u;pv=v;}
  // Landing shares the top stair's support height. Only the stair entrance
  // and the crossing between landing/deck are open; all other edges rail.
  const prevOnTop=last>=Y-.52&&atUpper(pu,pv);
  if(prevOnTop){
    const inDeck=inside(pu,pv,D,.001)&&pu>D.a+.05;
    if(u>=S.a+R&&u<=S.b-R&&v>L.south-R&&v<=S.south+.05&&!inDeck)return {upper:true,u,v};
    // Pick the appropriate safe part of the continuous union without
    // clamping a person on the deck back to the landing's front edge.
    if(u>=D.a+R){u=clamp(u,D.a+R,D.b-R);v=clamp(v,D.north+R,D.south-R);}
    else if(v<=L.south-R+1e-4){u=clamp(u,L.a+R,D.a+R);v=clamp(v,L.north+R,L.south-R);}
    else if(inDeck){u=D.a+R;v=clamp(v,D.north+R,D.south-R);}
    else{u=clamp(u,L.a+R,L.b-R);v=clamp(v,L.north+R,L.south-R);}
    [u,v]=push(u,v,upperSolids);
    return {upper:true,u,v};
  }
  const sh=inside(pu,pv,S,.015)?stairHeight(pv):0;
  const walkingFlight=sh>0&&last>=sh-.28;
  if(walkingFlight){
    if(v<=S.north){
      u=clamp(u,L.a+R,S.b-R);v=clamp(v,L.north+R,S.north);
    }else if(v>=S.south){u=clamp(u,S.a+R,S.b-R);}
    else u=clamp(u,S.a+R,S.b-R);
    return {upper:true,u,v};
  }
  // Approach at the foot (northbound) rather than climbing through the
  // side face. A ground-floor person can walk beneath the high treads.
  if(stairCentre(u)&&pv>=S.south-.1&&v>=S.south-run*1.8)return {upper:false,u,v};
  [u,v]=push(u,v,[[(S.a+S.b)/2,(lowNorth+S.south)/2,(S.b-S.a)/2+R,(S.south-lowNorth)/2+R]]);
  return {upper:false,u,v};
}
const steel=0x34342f,bronze=0x9b7850,walnut=0x6a4932,olive=0x51594b,cream=0xcdbda5,stone=0xb2a792;
function beam(k,a,b,w,d,col,batch=0){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),mid=A.clone().add(B).multiplyScalar(.5),vec=B.sub(A),g=new THREE.BoxGeometry(w,vec.length(),d);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),vec.normalize()));k.add(g,col,mid.x,mid.y,mid.z,batch);
}
export function mezzanine(k){
  const {box,add}=k;
  // Thick dark steel plate fascia and honed warm stone divide the two levels.
  for(const r of [D,L]){
    box((r.a+r.b)/2,H,(r.north+r.south)/2,r.b-r.a,Y-H-.018,r.south-r.north,walnut);
    const n=Math.ceil((r.b-r.a)/.19),dx=(r.b-r.a)/n;
    for(let i=0;i<n;i++)box(r.a+(i+.5)*dx,Y-.018,(r.north+r.south)/2,dx-.004,.018,r.south-r.north-.015,i%3?0x9b7756:0xa58463);
  }
  box(D.a+.008,H,(S.north+D.south)/2,.03,Y-H,S.north-D.south===0?.001:Math.abs(S.north-D.south),steel,false,3);
  box((D.a+D.b)/2,H,D.south-.015,D.b-D.a,Y-H,.03,steel,false,3);
  // Stair treads are physically supported by a continuous central stringer
  // and an edge spine. All foot supports use these exact stair dimensions.
  beam(k,[.96,.04,S.south+.04],[.96,Y-.16,S.north-.06],.30,.20,steel,3);
  beam(k,[1.68,.035,S.south],[1.68,Y-.17,S.north],.10,.13,steel,3);
  for(let i=0;i<S.n;i++){
    const z=S.south-(i+.5)*run,y=(i+1)*rise;
    box((S.a+S.b)/2,y-.135,z,S.b-S.a,.135,run-.009,walnut);
    box((S.a+S.b)/2,y-.035,z+run*.47,S.b-S.a+.014,.035,.045,bronze,false,3);
    box((S.a+S.b)/2,y-.005,z+.045,S.b-S.a-.035,.004,.012,0xc3a57c);
    for(const side of [S.a,S.b])if(i%2===0||i===S.n-1)box(side,y,z,.042,.92,.042,steel,false,3);
  }
  for(const side of [S.a,S.b])beam(k,[side,rise+.92,S.south-run*.5],[side,Y+.92,S.north+run*.5],.055,.055,bronze,3);
  // Clear balustrades and slender brass shoe/top rail along open edges.
  function rail(x1,z1,x2,z2){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),a=Math.atan2(dx,dz),n=Math.max(1,Math.ceil(len/1.10));
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,X=x1+dx*t,Z=z1+dz*t;
      add(new THREE.BoxGeometry(.026,.90,len/n-.05).rotateY(a),0xaed2d9,X,Y+.51,Z,1);
      add(new THREE.BoxGeometry(.095,.085,len/n).rotateY(a),steel,X,Y+.043,Z,3);
    }
    for(let i=0;i<=n;i++){const t=i/n;box(x1+dx*t,Y,z1+dz*t,.047,1.03,.047,steel,false,3);}
    beam(k,[x1,Y+1.02,z1],[x2,Y+1.02,z2],.060,.060,bronze,3);
  }
  rail(D.a,S.north,D.a,D.south);rail(D.a,D.south,D.b,D.south);rail(L.a,L.north,L.a,L.south);
  // Loft reading den: deep olive banquette with stitched individual cushions,
  // low stone plinth, collector shelf and a warm recessed panel behind it.
  const soft=(x,y,z,w,h,d,r,col,ry=0)=>add(new RoundedBoxGeometry(w,h,d,3,Math.min(r,h*.48,w*.48,d*.48)).rotateY(ry),col,x,y+h/2,z);
  const sx=5.55,sz=-4.0;
  box(sx,Y+.05,sz,1.06,.22,2.48,walnut);
  soft(sx,Y+.26,sz,.99,.21,2.44,.09,olive);
  for(let i=-1;i<=1;i++){soft(sx-.08,Y+.46,sz+i*.76,.79,.16,.72,.06,0x677060);soft(sx+.40,Y+.55,sz+i*.76,.18,.57,.73,.07,0x606957);}
  for(const z of [sz-1.18,sz+1.18])soft(sx,Y+.44,z,1.01,.37,.18,.075,0x565e50);
  for(let i=0;i<24;i++)box(5.98,Y+.15,-5.14+i*.10,.04,1.34,.035,0x725438);
  soft(4.44,Y+.04,-4.02,.95,.10,1.03,.045,stone);
  soft(4.44,Y+.10,-4.02,.68,.26,.79,.06,walnut);
  soft(4.44,Y+.36,-4.02,.96,.065,1.05,.032,cream);
  for(let i=0;i<3;i++)box(4.44+i*.07,Y+.425+i*.026,-4.02,.29,.024,.21,[0x405b53,0x936242,0xd4bd98][i]);
  // Separate reading chair on a low sculpted timber frame.
  for(const x of [3.70,4.2])for(const z of [-6.16,-5.66])box(x,Y,z,.055,.36,.055,walnut);
  soft(3.95,Y+.32,-5.9,.75,.20,.77,.08,cream);
  soft(3.95,Y+.50,-6.19,.74,.68,.15,.06,cream);
  // Solid back, shelves and objects: no loose painted image on glass.
  box(5.82,Y,-7.30,1.25,1.88,.08,walnut);
  for(let j=0;j<4;j++){
    box(5.82,Y+.26+j*.42,-6.98,1.25,.055,.58,walnut);
    for(let i=0;i<5;i++)box(5.35+i*.19,Y+.315+j*.42,-6.99,.15,.22+.045*((i+j)%3),.26,[0x52655b,0xa86e4c,0x887d65,0xd1bda0][(i+j)%4]);
  }
  box(5.82,Y+.02,-6.83,1.25,.22,.77,walnut);
  // CLI bracts/vase occupies the clear east corner at the loft floor.
  // Framed carpet textile across the loft's quiet area (no geometry blocking).
  box(4.36,Y+.003,-4.28,2.5,.012,2.6,0x9a8b72);
  for(let i=0;i<13;i++)box(3.18+i*.19,Y+.015,-4.28,.008,.002,2.5,0xcbbba1);
}
export function trainingNook(group,k,world,pos){
  const {solid}=k,B=TERRACE_BAG,Y=B.floor;
  const box=(x,y,z,...args)=>k.box(x,y+Y,z,...args),add=(geo,col,x,y,z,batch)=>k.add(geo,col,x,y+Y,z,batch);
  // A freestanding, braced powder-coated steel stand on its own grounded
  // ballast feet. No ceiling attachment, no load on a glazing rail.
  box(B.x,.004,B.z,1.78,.018,2.05,0x303635);
  for(let i=0;i<6;i++)box(B.x-.81+i*.31,.023,B.z,.008,.002,2.02,0x56605a);
  const frame=0x333b3f,plate=0x464b4e;
  box(B.x,0,B.postZ,1.36,.09,.26,frame);
  for(const sign of [-1,1]){
    const X=B.x+sign*.55;
    box(X,0,B.z+.50,.16,.075,1.15,frame);
    box(X,.075,B.postZ,.32,.22,.33,plate);
    // Feet and ballast are real obstacles, not invisible full-width walls.
    solid.push([X,B.z+.50,.44,.93]);
  }
  box(B.x,.09,B.postZ,.15,2.60,.15,frame);
  box(B.x,2.64,(B.postZ+B.z)/2,.15,.13,B.postZ-B.z+.15,frame);
  box(B.x,2.57,B.z,.19,.09,.19,steel,false,3);
  const a=new THREE.Vector3(B.x,2.12,B.postZ),b=new THREE.Vector3(B.x,2.65,B.z+.16),d=b.clone().sub(a);
  const brace=new THREE.CylinderGeometry(.043,.043,d.length(),8);
  brace.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  add(brace,frame,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,3);
  solid.push([B.x,B.postZ,.46,.46]);
  const pivot=new THREE.Group();pivot.name='Suite training bag';pivot.position.set(B.x,Y+B.pivot,B.z);group.add(pivot);
  const leather=new THREE.MeshStandardMaterial({color:0x433e37,roughness:.66}),stitch=new THREE.MeshStandardMaterial({color:0xa88c66,roughness:.72}),metal=new THREE.MeshStandardMaterial({color:0x827e70,metalness:.82,roughness:.36});
  const put=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;pivot.add(o);return o;};
  for(let j=0;j<4;j++){const o=put(new THREE.TorusGeometry(.041,.011,7,12),metal,0,-.06-j*.075,0);o.rotation.y=j%2?Math.PI/2:0;}
  const pts=[[.04,-1.94],[.16,-1.91],[.235,-1.84],[.245,-.80],[.212,-.69],[.14,-.62],[.015,-.60]];
  put(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),28),leather,0,0,0);
  for(const y of [-1.80,-.77,-1.05]){const o=put(new THREE.TorusGeometry(.241,.012,6,28),stitch,0,y,0);o.rotation.x=Math.PI/2;}
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const o=put(new THREE.CylinderGeometry(.010,.010,.42,8),metal,Math.sin(a)*.11,-.45,Math.cos(a)*.11);o.rotation.z=Math.sin(a)*.56;o.rotation.x=-Math.cos(a)*.56;}
  solid.push([B.x,B.z,.62,.62]);
  let ax=0,az=0,vx=0,vz=0;
  const strike=(p,power=1)=>{
    if(!p||!Number.isFinite(p.y)||Math.abs(p.y-pos.y-Y)>.40)return false;
    const c=Math.cos(pos.angle),s=Math.sin(pos.angle),u=(p.x-pos.x)*c-(p.z-pos.z)*s,v=(p.x-pos.x)*s+(p.z-pos.z)*c;
    const dx=B.x-u,dz=B.z-v,d=Math.hypot(dx,dz);
    if(d<.25||d>1.55)return false;
    const yaw=p.yaw-pos.angle,fx=Math.sin(yaw),fz=Math.cos(yaw);
    if((dx*fx+dz*fz)/d<.58)return false;
    const q=clamp(Number(power)||1,.2,1.7)*.65;vx=clamp(vx-fz*q,-1.6,1.6);vz=clamp(vz+fx*q,-1.6,1.6);
    return true;
  };
  const update=dt=>{dt=clamp(dt||0,0,.05);vx+=(-ax*16-vx*2.4)*dt;vz+=(-az*16-vz*2.4)*dt;ax=clamp(ax+vx*dt,-.22,.22);az=clamp(az+vz*dt,-.22,.22);pivot.rotation.set(ax,0,az);};
  return {strike,update,dispose(){pivot.removeFromParent();pivot.traverse(o=>o.geometry?.dispose());[leather,stitch,metal].forEach(m=>m.dispose());}};
}
