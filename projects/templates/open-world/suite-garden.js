// Cape rooftop garden: slab-supported walkways, pool structure and an illuminated,
// wind-tolerant planted perimeter. All coordinates and tops agree with homeplan.js.
import * as THREE from 'three';
import { POOL as P, ROOF as R } from './homeplan.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const TAU = 2 * Math.PI;
const palette = {
  oak: [0x91785f, 0x9e8067, 0x9a826e, 0x806955, 0xa18c76],
  stone: 0xd7cfc0, edge: 0xe1d8c8, shadow: 0x8d8c81, steel: 0x858b8d,
  grout: 0x57716c, tiles: [0x86b6b1, 0x78a7a6, 0x91bbb1, 0x80aca9],
  earth: 0x4c3e31, dark: 0x282f31, tender: [0x496d53, 0x6d8a65, 0x78987a, 0x355b45, 0x91a38a],
};
const midpoint = (a, b) => (a + b) / 2;

// Ribbon leaf with a sculpted midrib, a curved tip and actual two-sided
// geometry. Fine taper and cross-section replace angular cards. The face count
// remains bounded for a whole merged garden, even for multiple foliage species.
function leafMesh(length,width,bend,direction,type='leaf',roll=0){
  const pos=[],uv=[],indices=[],segments=type==='aloe'?6:4,side=3;
  for(let face=0;face<2;face++){
    const first=pos.length/3;
    for(let i=0;i<=segments;i++){
      const t=i/segments;
      const shape=type==='aloe'?Math.pow(Math.max(0,1-t),.64)*(.35+.65*Math.min(1,t*8)):
        type==='grass'?(.22+.78*(1-t)):
        Math.pow(Math.sin(Math.PI*t),type==='olive'?.76:.58);
      const w=Math.max(.001,width*.5*shape);
      const curve=bend*Math.sin(t*Math.PI*.85);
      for(let j=0;j<side;j++){
        const k=j-1,ridge=(1-Math.abs(k))*width*(type==='aloe'?.20:.07)*shape;
        pos.push(k*w, length*t,curve+ridge+(face?-.0012:.0012));uv.push(j/(side-1),t);
      }
      if(i>0)for(let j=0;j<side-1;j++){
        const a=first+(i-1)*side+j,b=a+1,c=a+side,d=c+1;
        if(!face)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d);
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  g.rotateY(roll);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize()));
  return g;
}

export function garden({ box, pot, add, detailProps = false }) {
  const Y=R.deck, C=palette;
  // Seed anew on each suite creation, so repeat visits don't rearrange planting.
  let seed=90210;const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
  const rod=(a,b,r0,r1,col,batch=0,sides=7)=>{
    const v=b.clone().sub(a),len=v.length();if(len<1e-6)return;
    const g=new THREE.CylinderGeometry(r1,r0,len,sides);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),v.normalize()));
    const m=a.clone().add(b).multiplyScalar(.5);add(g,col,m.x,m.y,m.z,batch);
  };
  const leaf=(a,dir,len,w,col,bend=len*.14,type='leaf',roll=0)=>add(leafMesh(len,w,bend,dir,type,roll),col,a.x,a.y,a.z);
  const twig=(a,b,r0,r1,col=0x74654c)=>rod(a,b,r0,r1,col,0,6);
  // Mountain shrub: repeated subdivided stems with narrow, subtly curved
  // silver-green leaves. Hand-picked colour variation, not random faceted balls.
  const shrub=(x,z,base,size,flower=false)=>{
    const n=7;
    for(let i=0;i<n;i++){
      const a=i*TAU/n+rnd()*.4,h=size*(.60+.55*rnd()),d=size*(.30+.36*rnd());
      const root=v3(x,base,z),b=v3(x+Math.cos(a)*d,base+h,z+Math.sin(a)*d),mid=root.clone().lerp(b,.50);
      twig(root,mid,.017*size,.009*size);twig(mid,b,.009*size,.004*size);
      for(let j=0;j<4;j++){
        const q=mid.clone().lerp(b,j*.26),s=a+(j%2?1:-1)*(.7+rnd()*.6),tip=q.clone().add(v3(Math.cos(s)*size*.22,size*.12,Math.sin(s)*size*.22));
        twig(q,tip,.005*size,.002*size);
        for(let k=0;k<3;k++){
          const th=s+k*Math.PI*.68;
          leaf(q.clone().lerp(tip,.40+k*.25),v3(Math.cos(th),.52+rnd()*.4,Math.sin(th)),size*(.22+rnd()*.18),size*(.085+.012*rnd()),C.tender[(i+j+k)%5],size*.03,'olive',rnd()*TAU);
        }
      }
      if(flower&&i%2===0){
        const stem=b.clone().add(v3(Math.cos(a)*.02,.125,Math.sin(a)*.02));twig(b,stem,.009,.006,0x61704b);
        const flowerBase=stem.clone();add(new THREE.SphereGeometry(.056,8,6).scale(1,.82,1),0xc89978,flowerBase.x,flowerBase.y,flowerBase.z);
        for(let k=0;k<9;k++){
          const q=k*TAU/9;leaf(flowerBase,v3(Math.cos(q),.64,Math.sin(q)),.082,.032,k%3?0xd9a3a2:0xf0d0af,-.018,'leaf',.2);
        }
      }
    }
  };
  const rosette=(x,z,base,size)=>{
    for(let layer=0;layer<3;layer++)for(let i=0;i<(layer===2?6:10);i++){
      const a=TAU*i/(layer===2?6:10)+layer*.43,dir=v3(Math.cos(a),layer===0?.21:layer===1?.75:1.55,Math.sin(a));
      leaf(v3(x,base+.035+layer*.028,z),dir,size*(layer===0?1:layer===1?.76:.51)*(.85+.15*rnd()),size*(layer===0?.24:.19),[0x547667,0x78977d,0x90a77c][layer],-size*.23,'aloe',.1*(rnd()-.5));
    }
  };
  const restio=(x,z,base,size)=>{
    for(let i=0;i<17;i++){
      const a=rnd()*TAU,h=size*(.53+.71*rnd()),d=size*(.14+.26*rnd()),root=v3(x+(rnd()-.5)*.22,base,z+(rnd()-.5)*.22),mid=root.clone().add(v3(Math.cos(a)*d*.44,h*.54,Math.sin(a)*d*.44)),tip=root.clone().add(v3(Math.cos(a)*d,h,Math.sin(a)*d));
      rod(root,mid,.008,.004,i%3?0x718358:0x9c9869,0,5);rod(mid,tip,.004,.002,0x9da67a,0,5);
      for(let j=0;j<2;j++){
        const q=root.clone().lerp(mid,.36+j*.44);
        leaf(q,v3(Math.cos(a+j),.64,Math.sin(a+j)),h*.30,.018,0x82986b,-.025,'grass',0);
      }
      if(i%3===0)for(let j=0;j<3;j++)rod(tip.clone().add(v3(0,j*.018,0)),tip.clone().add(v3(Math.cos(a+j)*.024,.058+j*.016,Math.sin(a+j)*.024)),.006,.002,0xb3a076,0,5);
    }
  };
  const mulch=(x,z,base,w,d,n=18)=>{
    for(let i=0;i<n;i++){
      const X=x+(rnd()-.5)*w,Z=z+(rnd()-.5)*d,r=.022+rnd()*.030;
      const g=new THREE.IcosahedronGeometry(r,0).scale(1.0+rnd(),.42+rnd()*.22,.75+rnd()).rotateY(rnd()*TAU);
      add(g,[0x817260,0x9b8770,0x6b5542,0x9d9787][i%4],X,base+.01,Z);
    }
  };
  // Actual open stone trough: recessed plinth, routed seam/reveal, chamfered cap,
  // visible particulate bark/mulch around the dense mixed endemic-inspired forms.
  const bed=(x,z,w,d,baseY=Y)=>{
    box(x,baseY,z,w-.08,.085,d-.08,C.shadow);
    const lip=.105,h=.47;
    for(const side of [-1,1]){
      box(x+side*(w-lip)/2,baseY+.085,z,lip,h-.085,d,C.stone);
      box(x,baseY+.085,z+side*(d-lip)/2,w-2*lip,h-.085,lip,C.stone);
      box(x+side*(w-.12)/2,baseY+h,z,.145,.044,d+.035,C.edge);
      box(x,baseY+h,z+side*(d-.12)/2,w-.235,.044,.145,C.edge);
    }
    for(const s of [-1,1])box(x,baseY+.135,z+s*(d*.5+.003),w-.03,.016,.014,C.shadow);
    box(x,baseY+.31,z,w-2*lip,.09,d-2*lip,C.earth);
    mulch(x,z,baseY+.405,w-2*lip-.06,d-2*lip-.06,Math.round(Math.max(w,d)*6));
    const long=Math.max(w,d),n=Math.round(long/.76),wide=w>d;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n-.5,px=x+(wide?u*(w-.29):0),pz=z+(!wide?u*(d-.29):0),t=i%6;
      if(t===0||t===4)rosette(px,pz,baseY+.40,.49+rnd()*.10);
      else if(t===1||t===3)restio(px,pz,baseY+.40,.61+rnd()*.17);
      else shrub(px,pz,baseY+.40,.45+rnd()*.16,t===5);
      // A smaller offset succulent fills the near-side mulch gaps without
      // pushing into the walk or outside the contained trough.
      if(i%3===1)rosette(px+(wide?.20:0),pz+(!wide?.20:0),baseY+.40,.27+rnd()*.06);
    }
  };
  // Broad three-step terrace approach (all top planes from homeplan). No
  // dividing gate, railing or narrow corridor between suite and garden.
  const slab=-.398,minX=-10.8,maxX=10.8,minZ=R.near,maxZ=20.4,plank=.30,
    outer=P.half+P.wall,cz=midpoint(P.near,P.far),dz=P.far-P.near;
  for(const [a,b,y] of R.steps){
    box(0,slab,midpoint(a,b),2*R.gate,y-slab,b-a,C.stone);
    box(0,y-.014,a+.027,2*R.gate-.018,.016,.045,C.edge);
    // Small recessed warm strip below each stone nosing, no big glowing stair.
    box(0,y-.071,a-.004,2*R.gate-.14,.013,.008,0xffd8ac,false,2);
  }
  // Load-bearing-looking platform volumes deliberately LEAVE A BASIN VOID.
  // We don't overlay a big opaque floor across the water or cut tower geometry.
  const support=(xa,xb,za,zb)=>{if(xb-xa>.01&&zb-za>.01)
    box(midpoint(xa,xb),slab,midpoint(za,zb),xb-xa,Y-.029-slab,zb-za,0x918e82);};
  support(minX,maxX,minZ,P.near-P.wall);
  support(minX,-outer,P.near-P.wall,maxZ);support(outer,maxX,P.near-P.wall,maxZ);
  // Lower apron behind the spill lip deliberately remains beneath the
  // visible water horizon. There is no second glass barrier at the basin.
  box(0,slab,midpoint(P.troughFar,maxZ),2*outer,.07,maxZ-P.troughFar,0x92908a);
  // Planked top follows the same segmentation and never covers the pool.
  const boards=(x,dw,za,zb,i)=>{
    let z=za,j=0;while(z<zb-.012){
      const end=Math.min(zb,z+(j===0?1.06+(i%4)*.71:2.84)),d=end-z;
      box(x,Y-.028,midpoint(z,end),dw-.008,.028,Math.max(.001,d-.006),C.oak[(i+j*2)%5]);z=end;j++;
    }
  };
  for(let i=0,x0=minX;x0<maxX-.012;i++,x0+=plank){
    const x1=Math.min(maxX,x0+plank);
    boards(midpoint(x0,x1),x1-x0,minZ,P.near-P.wall,i);
    // Slice the boundary plank instead of approximating the void by its centre.
    if(x0<-outer){const cut=Math.min(x1,-outer);if(cut-x0>.012)boards(midpoint(x0,cut),cut-x0,P.near-P.wall,maxZ,i);}
    if(x1>outer){const cut=Math.max(x0,outer);if(x1-cut>.012)boards(midpoint(cut,x1),x1-cut,P.near-P.wall,maxZ,i);}
  }
  // Fine horizontal fascia reveals, flush deck drains beside the guard line.
  for(const s of [-1,1]){
    box(s*10.804,Y-.22,midpoint(minZ,maxZ),.008,.045,maxZ-minZ-.07,C.shadow);
    box(s*9.05,Y-.012,14.75,.12,.012,10.6,0x535957);
    for(let i=0;i<50;i++)box(s*9.05,Y+.001,9.55+i*.208,.103,.002,.025,0xa0a8a0);
  }
  // Recessed plunge basin: ceramic floor and liners. Tile tops and their
  // grouted base are separated (no co-planar shimmering).
  box(0,slab,cz,2*P.half,P.bed-.012-slab,dz,C.grout);
  const tile=.34,nx=Math.ceil(2*P.half/tile),nz=Math.ceil(dz/tile),tw=2*P.half/nx,td=dz/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(-P.half+(i+.5)*tw,P.bed-.012,P.near+(j+.5)*td,tw-.004,.012,td-.004,C.tiles[(i*13+j*7)%4]);
  const wallHeight=Y-slab-.043;
  for(const s of [-1,1]){
    const side=s*(P.half+P.wall/2);box(side,slab,cz,P.wall,wallHeight,dz+.15,C.stone);
    // Elegant pale coping finished level with the timber decking.
    box(side,Y-.043,cz,P.wall,.043,dz+.15,C.edge);
    // Front coping only across dry edge; submerged access tread stays open.
    const frontWidth=outer-P.entry,x=s*(P.entry+frontWidth/2);
    box(x,slab,P.near-P.wall/2,frontWidth,wallHeight,P.wall,C.stone);
    box(x,Y-.043,P.near-P.wall/2,frontWidth,.043,P.wall,C.edge);
    for(let row=0;row<8;row++){
      const y=P.bed+(Y-P.bed)*row/8+.002,h=(Y-P.bed)/8-.004;
      for(let j=0;j<17;j++)box(s*(P.half-.009),y,P.near+(j+.5)*dz/17,.018,h,dz/17-.004,C.tiles[(row+j)%4]);
      for(let j=0;j<8;j++)box(s*(P.entry+(j+.5)*frontWidth/8),y,P.near+.009,frontWidth/8-.004,h,.018,C.tiles[(row*3+j)%4]);
    }
    // Recessed skimmer/return fittings read in the shallow water.
    box(s*(P.half-.023),P.water-.12,cz-.85,.018,.10,.31,C.dark);
    box(s*(P.half-.034),P.water-.109,cz-.85,.010,.015,.26,C.steel,false,3);
    for(let i=0;i<3;i++){
      const a=P.near+1.1+i*1.7;add(new THREE.CylinderGeometry(.046,.046,.015,12).rotateZ(Math.PI/2),C.steel,s*(P.half-.034),.12,a,3);
      add(new THREE.CylinderGeometry(.023,.023,.019,12).rotateZ(Math.PI/2),0x38595b,s*(P.half-.043),.12,a);
    }
  }
  // Visually vanishing edge: a narrow stone knife at water level, lower
  // spill face and dark catch channel. A thin animated spill sheet can be
  // attached to this crest by overflow(world), separate from the pool surface.
  const spill=P.far+.04;
  box(0,slab,P.far+.015,2*P.half,.65,.075,0x4b6e70);
  box(0,slab,P.far+.015,2*P.half,P.water-.018-slab,.045,0x638987);
  box(0,P.water-.018,P.far+.012,2*P.half,.017,.095,0x9abdb6);
  box(0,slab,midpoint(P.far+.055,P.troughFar),2*P.half,.105,P.troughFar-P.far-.055,0x363e3c);
  box(0,slab+.105,midpoint(P.far+.055,P.troughFar),2*P.half,.02,P.troughFar-P.far-.055,0x385254,false,1);
  // Slot drain and low lip sit deliberately below spill level, preserving
  // the uninterrupted view. This is an authored non-functional game feature.
  box(0,slab+.12,P.troughFar-.04,2*P.half,.10,.085,C.dark);
  for(let i=0;i<44;i++)box(-P.half+(i+.5)*(2*P.half/44),slab+.218,P.troughFar-.04,.018,.004,.08,C.steel,false,3);
  // Flush dry threshold over the central wall thickness, then entry treads descend
  // INTO the basin; no freestanding rim or rails.
  box(0,slab,P.near-P.wall/2,2*P.entry,Y-.034-slab,P.wall,C.stone);
  box(0,Y-.034,P.near-P.wall/2,2*P.entry,.034,P.wall,C.edge);
  for(const [a,b,y] of P.steps){
    box(0,slab,midpoint(a,b),2*P.entry,y-slab,b-a,C.tiles[1]);
    box(0,y+.001,a+.019,2*P.entry-.018,.003,.038,0x6c9693);
    for(let i=1;i<=6;i++)box(-P.entry+i*2*P.entry/7,y+.0005,midpoint(a,b),.004,.002,b-a-.035,C.grout);
  }
  for(const x of [-1.45,1.45]){
    box(x,P.bed+.001,15.85,.24,.003,.16,C.steel,false,3);
    for(let j=0;j<8;j++)box(x-.095+j*.027,P.bed+.0045,15.85,.012,.001,.13,C.dark);
  }
  // Bounded underwater light lenses; no giant emissive surface or rails.
  for(const x of [-3,-1.95,1.95,3]){
    box(x,P.bed+.31,P.near+.025,.19,.12,.025,C.steel,false,3);
    box(x,P.bed+.323,P.near+.043,.15,.092,.008,0xc4e8de,false,2);
  }
  // Planting outside the single perimeter guard. Rear troughs don't cross
  // the infinity edge, so horizon remains completely open in the centre.
  bed(-10.15,14.77,1.03,9.30);bed(10.15,14.77,1.03,9.30);
  for(const s of [-1,1])bed(s*7.30,19.4,5.9,1.05);
  // ONE glazed perimeter. Return sections only where the broad stair is
  // narrower than the deck, and only on rear wings beside the vanishing edge.
  // No raised basin rail, no second row behind pool and no front divider.
  const railH=1.08;
  const rail=(axis,other,a,b,base)=>{
    const len=b-a,m=midpoint(a,b),post=.045,n=Math.max(1,Math.ceil(len/1.35));
    if(axis==='z'){
      box(other,base+.045,m,.033,railH-.10,len,0xd0e3db,false,1);
      box(other,base+railH-.04,m,.062,.04,len+.02,C.dark,false,3);
      for(let i=0;i<=n;i++)box(other,base,a+i*len/n,post,railH,post,C.dark,false,3);
    }else{
      box(m,base+.045,other,len,railH-.10,.033,0xd0e3db,false,1);
      box(m,base+railH-.04,other,len+.02,.04,.062,C.dark,false,3);
      for(let i=0;i<=n;i++)box(a+i*len/n,base,other,post,railH,post,C.dark,false,3);
    }
  };
  for(const s of [-1,1]){
    rail('z',s*R.half,R.near,R.far,Y);
    rail('x',R.near,Math.min(s*R.gate,s*R.half),Math.max(s*R.gate,s*R.half),Y);
    rail('x',R.far,Math.min(s*(outer+.28),s*R.half),Math.max(s*(outer+.28),s*R.half),Y);
    // Only the two side handrails at the short terrace-to-deck stairs;
    // they also connect the outer perimeter along the change in level.
    for(const [a,b,y] of R.steps)rail('z',s*R.gate,a,b,y);
  }
  // Fallback loungers are inset from the rear guard and have non-rigid
  // upholstery. More detailed separate CLI props may replace these only when
  // ready; these footprints never obstruct the return from the pool.
  const soft=(x,y,z,w,h,d,r,c,rot=0)=>{
    add(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.48,h*.48,d*.48)).rotateX(rot),c,x,y+h/2,z);
  };
  if(!detailProps)for(const [x,z0] of R.loungers){
    for(const dx of [-.31,.31]){
      box(x+dx,Y,z0,.055,.27,1.85,C.dark,false,3);
      for(const z of [z0-.78,z0+.77])box(x+dx,Y,z,.078,.32,.075,C.dark,false,3);
    }
    soft(x,Y+.30,z0-.31,.74,.13,1.22,.06,0xe3d9c5);
    soft(x,Y+.49,z0+.55,.74,.125,.66,.06,0xe3d9c5,-.61);
    soft(x,Y+.425,z0-.6,.54,.027,.52,.012,0x7d9f98);
  }
  if(!detailProps)for(const [x,z] of R.tables){
    pot(x,Y,z,.16,.09,C.dark);pot(x,Y+.09,z,.036,.34,C.steel);pot(x,Y+.43,z,.23,.045,C.edge);
  }
  // Detailed turned planters: ribbed fired clay/charcoal vessel, rolled rim,
  // drain gap feet, layered soil/mulch and radial root flare. Multiple forks,
  // tapering trunks and hundreds of sharply sculpted leaves form distinct canopies.
  const vessel=(x,z,r,h,col)=>{
    const points=[[.56*r,0],[.71*r,.019],[.78*r,.055],[.82*r,.10],[.87*r,.19]];
    for(let i=0;i<18;i++){
      const y=.19+(h-.23)*i/17,r1=r*(.88+.095*i/17);
      points.push([r1-(i%2?.014:.001),y]);
    }
    points.push([r,h-.031],[r+.012,h-.016],[r+.012,h+.012],[r-.025,h+.031],[r-.080,h+.031],[r-.090,h-.016],[r-.099,h-.092],[.71*r,.10],[.57*r,.06]);
    add(new THREE.LatheGeometry(points.map(q=>new THREE.Vector2(...q)),40),col,x,Y+.036,z);
    for(let i=0;i<3;i++){
      const a=TAU*i/3;box(x+Math.cos(a)*r*.50,Y,z+Math.sin(a)*r*.50,.14,.040,.13,0x534c42);
    }
    pot(x,Y+h-.065,z,r-.112,.017,C.earth);
    for(let i=0;i<24;i++){
      const a=rnd()*TAU,d=(r-.13)*Math.sqrt(rnd()),p=.02+rnd()*.027,g=new THREE.IcosahedronGeometry(p,0).scale(1.2,.49+rnd()*.3,.85);
      add(g,[0x665240,0x8c7b65,0xa7957d][i%3],x+Math.cos(a)*d,Y+h-.042,z+Math.sin(a)*d);
    }
    return Y+h-.048;
  };
  const tree=(x,z,n)=>{
    const base=vessel(x,z,.635,.70,n%2?0xa18567:0x826655),root=v3(x,base,z);
    const p1=root.clone().add(v3((n%2?.08:-.08),.49,.035)),p2=root.clone().add(v3(.10,1.04,-.06)),top=root.clone().add(v3(.17,1.60,.04));
    twig(root,p1,.091,.064,0x635343);twig(p1,p2,.064,.043,0x74604c);twig(p2,top,.043,.029,0x7b6b56);
    for(let j=0;j<5;j++){
      const a=j*TAU/5,rp=root.clone().add(v3(Math.sin(a)*.26,-.018,Math.cos(a)*.26));
      twig(rp,root.clone().add(v3(0,.22,0)),.027,.037,0x76624e);
    }
    for(let j=0;j<6;j++){
      const a=j*TAU/6,m0=root.clone().add(v3(Math.cos(a)*.072,.12,Math.sin(a)*.072)),m1=p1.clone().add(v3(Math.cos(a)*.057,-.02,Math.sin(a)*.057));
      twig(m0,m1,.008,.005,0x4b4639);
    }
    for(let i=0;i<7;i++){
      const a=i*TAU/7+rnd()*.35,mid=p1.clone().lerp(top,.36+.35*rnd()),fork=mid.clone().add(v3(Math.cos(a)*.41,.23+rnd()*.36,Math.sin(a)*.41));
      const end=top.clone().add(v3(Math.cos(a)*(.63+rnd()*.13),.13+rnd()*.45,Math.sin(a)*(.63+rnd()*.13)));
      twig(mid,fork,.035,.016);twig(fork,end,.016,.007);
      for(let j=0;j<6;j++){
        const q=fork.clone().lerp(end,.14+j*.17),b=a+(j%2?1:-1)*(.72+rnd()*.54),tip=q.clone().add(v3(Math.cos(b)*.26,.10+rnd()*.19,Math.sin(b)*.26));
        twig(q,tip,.009,.003,0x6f6950);
        for(let k=0;k<7;k++){
          const t=b+k*2.4,at=q.clone().lerp(tip,.25+k*.117);
          leaf(at,v3(Math.cos(t),.30+rnd()*.63,Math.sin(t)),.16+.13*rnd(),.075+.032*rnd(),C.tender[(i+j+k+n)%5],.023,'olive',rnd()*TAU);
        }
      }
    }
  };
  if(!detailProps)[...R.olives,...R.palms].forEach(([x,z],i)=>tree(x,z,i));
  if(!detailProps)for(const [x,z] of R.planters){
    const base=vessel(x,z,.37,.50,0x876e5d);rosette(x,z,base,.65);
  }
  if(!detailProps)for(const [x,z] of R.lanterns){
    box(x,Y,z,.25,.055,.25,C.dark);
    box(x,Y+.055,z,.20,.36,.20,0x858b8d,false,1);
    for(const a of [-.096,.096])for(const b of [-.096,.096])box(x+a,Y+.04,z+b,.018,.44,.018,C.dark,false,3);
    for(let i=0;i<5;i++){
      box(x,Y+.096+i*.072,z-.106,.214,.014,.013,C.dark,false,3);
      box(x,Y+.096+i*.072,z+.106,.214,.014,.013,C.dark,false,3);
    }
    box(x,Y+.15,z,.07,.12,.07,0xffc985,false,2);
    box(x,Y+.48,z,.27,.034,.27,C.dark);
  }
  // Quiet roof plant behind existing suite: concrete service panels and a
  // ventilated screen, not occupiable scenery outside the permitted terrace.
  const serviceY=-.35;
  for(const x of [-10.1,10.1])box(x,serviceY-.05,0,1.57,.05,16,0xb9b0a0);
  box(0,serviceY-.05,-14.4,21.8,.05,12,0xaaa294);
  for(const x of [-7,-3.4,.2,3.8]){
    box(x,serviceY,-14,2.2,1.5,1.6,0xa4aaab);
    for(const dx of [-.50,.50]){
      pot(x+dx,serviceY+1.50,-14,.42,.10,C.dark);
      for(let i=0;i<9;i++){
        const g=new THREE.BoxGeometry(.72,.012,.025).rotateY(i*Math.PI/9);
        add(g,0x707978,x+dx,serviceY+1.608,-14,3);
      }
    }
    for(let i=0;i<6;i++)box(x,serviceY+.22+i*.16,-13.194,1.8,.043,.014,C.dark);
  }
  bed(0,-9.2,18,.9,serviceY);
}

/* Water is a bounded, shallow dielectric, not ocean or animated opaque blue
 * floor. The small vertex waves vanish at the rim; physical support and swim
 * use the nominal plan level. We model the sky/solar environment analytically,
 * not a realtime city reflection (no secondary render target/mobile pass).
 * The submerged geometry remains visible through ordinary alpha blending.
 */
export function water(world) {
  const half=P.half, depth=P.far-P.near;
  const uniforms={
    uT:{value:0},uN:{value:0},uRain:{value:0},
    uHalf:{value:new THREE.Vector2(half,depth*.5)},
    uSunWorld:{value:new THREE.Vector3(.3,.8,-.4).normalize()},
  };
  const ripple=`
    float edgeFade(vec2 p,vec2 halfSize){
      vec2 d=halfSize-abs(p);
      return smoothstep(0.0,0.22,min(d.x,d.y));
    }
    float ripple(vec2 p,float t){
      return 0.0045*sin(dot(p,vec2(9.0,4.6))+t*2.2)
           + 0.0032*sin(dot(p,vec2(-5.1,13.0))-t*3.0)
           + 0.0027*sin(dot(p,vec2(16.2,-11.1))+t*4.2);
    }`;
  const m=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
    uniforms,
    vertexShader:`
      uniform float uT; uniform vec2 uHalf;
      varying vec2 vP;
      varying vec3 vView,vSun;
      uniform vec3 uSunWorld;
      ${ripple}
      void main(){
        vec3 q=position;vP=q.xz;
        q.y+=ripple(q.xz,uT)*edgeFade(q.xz,uHalf);
        vec3 X=normalize(modelMatrix[0].xyz),Y=normalize(modelMatrix[1].xyz),Z=normalize(modelMatrix[2].xyz);
        vec3 toEye=cameraPosition-(modelMatrix*vec4(q,1.0)).xyz;
        vView=vec3(dot(toEye,X),dot(toEye,Y),dot(toEye,Z));
        vSun=vec3(dot(uSunWorld,X),dot(uSunWorld,Y),dot(uSunWorld,Z));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);
      }`,
    fragmentShader:`
      uniform float uT,uN,uRain;uniform vec2 uHalf;
      varying vec2 vP;varying vec3 vView,vSun;
      ${ripple}
      // Two interference patterns approximate the refracted moving caustic
      // highlights at shallow depths; bounded energy, soft fading at distance.
      float caustic(vec2 p,float t){
        vec2 q=p*4.1+vec2(sin(p.y*2.0+t*.73),cos(p.x*1.8-t*.64))*.43;
        float a=abs(sin(q.x+.65*sin(q.y*1.27)) + .45*cos(q.y*1.3-t*.44));
        float b=abs(sin(q.y*.83-.54*cos(q.x*1.1-t*.6)) + .22*cos(q.x*.94));
        return clamp(exp(-a*a*16.0)*.65+exp(-b*b*19.0)*.45,0.0,1.0);
      }
      void main(){
        vec2 p=vP;float t=uT;
        float e=.025;
        float h=ripple(p,t), fade=edgeFade(p,uHalf);
        vec2 grad=vec2(ripple(p+vec2(e,0.0),t)-h,ripple(p+vec2(0.0,e),t)-h)/e;
        // Additional shallow capillary ripple detail, and gentle rain variation.
        grad+=vec2(.012*sin(p.x*37.0+p.y*21.0-t*5.0),.014*cos(p.y*29.0-p.x*19.0+t*4.0))*(1.0+uRain*.5);
        vec3 N=normalize(vec3(-grad.x*fade,1.0,-grad.y*fade)), V=normalize(vView);
        float above=step(0.0,V.y);
        if(above<.5)N=-N;
        float f=clamp(dot(N,V),0.0,1.0);
        float F=.0204+.9796*pow(1.0-f,5.0); // Schlick, air/water IOR approx. 1.333
        vec3 R=reflect(-V,N);
        float heaven=clamp(R.y,0.0,1.0), dusk=clamp(1.0-abs(vSun.y)*3.5,0.0,1.0);
        vec3 horizon=mix(vec3(.53,.66,.71),vec3(.82,.62,.43),dusk*.55);
        vec3 sky=mix(horizon,vec3(.16,.37,.63),pow(heaven,.60));
        sky=mix(sky,vec3(.025,.046,.08),uN);
        vec3 L=normalize(vSun);
        float glint=pow(max(dot(R,L),0.0),95.0)*smoothstep(.015,.18,L.y)*(1.0-uN)*(1.0-uRain*.6);
        sky+=vec3(1.0,.87,.60)*glint*.52;
        // Approximate volume absorption in less than a metre of water.
        // Let actual submerged ceramic/step/character geometry show through.
        vec3 transmitted=mix(vec3(.055,.26,.245),vec3(.012,.12,.125),uN);
        float foot=.76/max(.30,abs(V.y));
        transmitted*=exp(-vec3(.37,.10,.07)*foot);
        float c=caustic(p,t)*max(.25,abs(V.y))*(.52+fade*.48);
        transmitted+=mix(vec3(.22,.27,.20),vec3(.05,.20,.19),uN)*c*.34;
        // A light wet contact line adjoining the actual wall, no fake surf/foam.
        vec2 margin=uHalf-abs(p);
        float line=1.0-smoothstep(.008,.047,min(margin.x,margin.y));
        vec3 colour=mix(transmitted,sky,F)+vec3(.08,.11,.10)*line;
        if(above<.5)colour=mix(colour,vec3(.06,.24,.26),.22);
        float alpha=clamp(.16+.80*F+.14*(1.0-abs(V.y))+line*.08+uN*.06,.16,.95);
        gl_FragColor=vec4(colour,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g=new THREE.PlaneGeometry(2*half,depth,64,48).rotateX(-Math.PI/2);
  const o=new THREE.Mesh(g,m);o.name='Roof pool';
  o.onBeforeRender=()=>{
    // Shared game clock when available; standalone previews may use the same
    // monotonic performance clock as the previous suite.
    uniforms.uT.value=(world?.a?.shared?.uTime?.value??performance.now()/1000)%1000;
    uniforms.uN.value=THREE.MathUtils.clamp(world?.dark||0,0,1);
    uniforms.uRain.value=THREE.MathUtils.clamp(world?.a?.weather?.rain||0,0,1);
    const s=world?.a?.env?.lightDir;
    if(s&&Number.isFinite(s.x+s.y+s.z)&&s.lengthSq()>1e-7)uniforms.uSunWorld.value.copy(s).normalize();
  };
  return o;
}

// Thin stylized overflow sheet on the OUTSIDE of the infinity weir. Local
// shader only; no additional render pass or actual fluid/structural simulation.
// Attach directly to the suite group (the coordinates are already suite-local).
export function overflow(world) {
  const top=P.water-.004,bottom=-.26,height=top-bottom;
  const u={uT:{value:0},uN:{value:0}};
  const m=new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
    fragmentShader:`
      varying vec2 vUv;uniform float uT,uN;
      void main(){
        float x=vUv.x,y=vUv.y;
        float thread=.5+.5*sin(x*325.0+sin(x*78.0)*.48);
        float flow=.5+.5*sin(y*27.0+uT*4.2+x*19.0+sin(x*40.0)*.3);
        float fine=pow(thread,4.0)*(.45+.55*flow);
        float alpha=(.18+.32*fine)*smoothstep(.0,.035,x)*smoothstep(.0,.035,1.0-x);
        vec3 colour=mix(vec3(.22,.44,.47)+fine*.14,vec3(.075,.23,.23)+fine*.08,uN);
        gl_FragColor=vec4(colour,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o=new THREE.Mesh(new THREE.PlaneGeometry(2*P.half-.01,height,1,1),m);
  o.position.set(0,midpoint(bottom,top),P.far+.063);o.name='Infinity overflow sheet';
  o.onBeforeRender=()=>{u.uT.value=(world?.a?.shared?.uTime?.value??performance.now()/1000)%1000;u.uN.value=THREE.MathUtils.clamp(world?.dark||0,0,1);};
  return o;
}
