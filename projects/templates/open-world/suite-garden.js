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

// Small sculpted leaves, anchored to actual stems. Finite faces on both sides,
// using ordinary material batches rather than unlit billboard blobs. Each
// eight-triangle leaf has a bent midrib; the underside gets the same normals/UV set
// as the rest of the suite's indexed batches.
function leafMesh(length, width, bend, direction) {
  const p = new Float32Array([
    0,0,0, -width*.46,length*.31,bend*.44, 0,length*.36,bend*.68, width*.46,length*.31,bend*.44,
    -width*.38,length*.70,bend*.91, 0,length*.73,bend, width*.38,length*.70,bend*.91, 0,length,bend*.7,
  ]);
  const faces=[0,2,1,0,3,2,1,2,4,2,5,4,2,3,5,3,6,5,4,5,7,5,6,7];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([.5,0,0,.31,.5,.36,1,.31,0,.70,.5,.73,1,.70,.5,1],2));
  // Duplicate only the tiny leaves' backs, so ordinary FrontSide culling works
  // from either view without changing the large shared shell material.
  const both = [];
  for(let i=0;i<faces.length;i+=3) { const a=faces[i],b=faces[i+1],c=faces[i+2]; both.push(a,b,c); }
  g.setIndex(both);
  g.computeVertexNormals();
  const top = g.clone().toNonIndexed(), bottom = g.toNonIndexed();
  const bp=bottom.attributes.position, bu=bottom.attributes.uv;
  // Reverse each triangle and separate the two leaf surfaces by a tiny
  // local thickness to avoid coincident z-fighting.
  for(let i=0;i<bp.count;i+=3){
    const ax=bp.getX(i+1),ay=bp.getY(i+1),az=bp.getZ(i+1),au=bu.getX(i+1),av=bu.getY(i+1);
    bp.setXYZ(i+1,bp.getX(i+2),bp.getY(i+2),bp.getZ(i+2));bu.setXY(i+1,bu.getX(i+2),bu.getY(i+2));
    bp.setXYZ(i+2,ax,ay,az);bu.setXY(i+2,au,av);
  }
  // Return the leaf front and back as one (non-indexed) geometry. add() assigns an index.
  const bpos = Array.from(bp.array);for(let i=2;i<bpos.length;i+=3)bpos[i]-=.0008;
  const full = new THREE.BufferGeometry();
  full.setAttribute('position',new THREE.Float32BufferAttribute([...top.attributes.position.array,...bpos],3));
  full.setAttribute('uv',new THREE.Float32BufferAttribute([...top.attributes.uv.array,...bu.array],2));
  full.computeVertexNormals();
  full.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize()));
  g.dispose();top.dispose();bottom.dispose();
  return full;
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
  const leaf=(a,dir,len,w,col,bend=len*.14)=>add(leafMesh(len,w,bend,dir),col,a.x,a.y,a.z);
  const shrub=(x,z,base,size)=>{
    const n=8;
    for(let i=0;i<n;i++){
      const a=i*TAU/n+rnd()*.25,h=size*(.52+.58*rnd()),d=size*(.25+.33*rnd());
      const b=v3(x+Math.cos(a)*d,base+h,z+Math.sin(a)*d), root=v3(x,base,z);
      rod(root,b,.013*size,.006*size,0x5d6550);
      for(let j=0;j<6;j++){
        const p=root.clone().lerp(b,.24+j*.14),s=a+(j%2?1:-1)*(.7+rnd()*.6);
        leaf(p,v3(Math.cos(s),.52+rnd()*.25,Math.sin(s)),size*(.26+rnd()*.18),size*.10,C.tender[(i+j)%5]);
      }
    }
  };
  const rosette=(x,z,base,size)=>{
    for(let layer=0;layer<2;layer++)for(let i=0;i<10;i++){
      const a=TAU*i/10+layer*.34,dir=v3(Math.cos(a),layer?1.35:.32,Math.sin(a));
      leaf(v3(x,base+.035,z),dir,size*(layer?.68:1)*( .8+.2*rnd()),size*.21,layer?0x718c74:0x547667,-size*.15);
    }
  };
  const restio=(x,z,base,size)=>{
    for(let i=0;i<12;i++){
      const a=rnd()*TAU,h=size*(.5+.65*rnd()),d=size*(.10+.22*rnd()),root=v3(x+(rnd()-.5)*.18,base,z+(rnd()-.5)*.18),mid=root.clone().add(v3(Math.cos(a)*d*.44,h*.57,Math.sin(a)*d*.44)),tip=root.clone().add(v3(Math.cos(a)*d,h,Math.sin(a)*d));
      rod(root,mid,.009,.005,i%3?0x718358:0x9c9869,0,4);rod(mid,tip,.005,.002,0x9da67a,0,4);
      if(i%4===0)rod(tip,tip.clone().add(v3(.008,.078,-.006)),.009,.004,0xb3a076,0,5);
    }
  };
  // Open raised trough (cap and honest soil, not a sealed block of vegetation).
  const bed=(x,z,w,d)=>{
    box(x,Y,z,w,.12,d,C.shadow);
    const lip=.12,h=.50;
    for(const s of [-1,1]){
      box(x+s*(w-lip)/2,Y+.12,z,lip,h-.12,d,C.stone);
      box(x,Y+.12,z+s*(d-lip)/2,w-2*lip,h-.12,lip,C.stone);
      box(x+s*(w-.14)/2,Y+h,z,.16,.05,d+.05,C.edge);
      box(x,Y+h,z+s*(d-.14)/2,w-.26,.05,.16,C.edge);
    }
    box(x,Y+.31,z,w-2*lip,.11,d-2*lip,C.earth);
    const long=Math.max(w,d),n=Math.round(long/.86),wide=w>d;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n-.5,px=x+(wide?u*(w-.30):0),pz=z+(!wide?u*(d-.30):0),t=i%5;
      if(t===0||t===3)rosette(px,pz,Y+.42,.43+rnd()*.18);
      else if(t===1||t===4)restio(px,pz,Y+.42,.62+rnd()*.24);
      else shrub(px,pz,Y+.42,.42+rnd()*.13);
    }
  };
  // Long oiled boards with staggered, supported joints, narrow dark gaps and
  // matching deck top at -.35. Real planks, not a textured rectangle floating
  // above the player's feet. Outer strips stay behind the terrace guardrail.
  const minX=-10.8,maxX=10.8,minZ=8.35,maxZ=20.4,w=.30;
  box(0,Y-.052,midpoint(minZ,maxZ),maxX-minX,.024,maxZ-minZ,0x493e36);
  for(let i=0;i<72;i++){
    const x=minX+(i+.5)*w; let z=minZ,j=0;
    while(z<maxZ-.012){
      const end=Math.min(maxZ,z+(j===0?1.06+(i%4)*.71:2.84)),d=end-z;
      box(x,Y-.028,midpoint(z,end),w-.008,.028,Math.max(.001,d-.006),C.oak[(i+j*2)%5]);z=end;j++;
    }
  }
  // Low service and drainage strips separate planting from the deck. They sit
  // flush at the same walking level and never encroach on the stairs.
  for(const x of [-9.05,9.05]){
    box(x,Y-.015,14.0,.18,.015,11.2,0x565b58);
    for(let i=0;i<39;i++)box(x,Y-.001,8.55+i*.28,.155,.002,.027,0x9caaa3);
  }
  // Raised swimming basin: exact bed height, a ceramic coping, continuous
  // sidewalls, waterproof lining and submerged staircase. The near-wall
  // opening is real, interrupted only by the walkable stair run.
  const cz=midpoint(P.near,P.far),dz=P.far-P.near,fullW=2*(P.half+P.wall);
  box(0,Y,cz,2*P.half,P.bed-.011-Y,dz,C.grout);
  // Inlaid tiles (top exactly P.bed), restrained seams and shade variation.
  const tile=.38,nx=Math.ceil(2*P.half/tile),nz=Math.ceil(dz/tile),tw=2*P.half/nx,td=dz/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(-P.half+(i+.5)*tw,P.bed-.011,P.near+(j+.5)*td,tw-.005,.011,td-.005,C.tiles[(i*13+j*7)%4]);
  const wallH=P.rim-Y-.082;
  for(const s of [-1,1]){
    const side=s*(P.half+P.wall/2);
    box(side,Y,cz,P.wall,wallH,dz+2*P.wall,C.stone);
    box(side,Y+wallH,cz,P.wall+.06,.082,dz+2*P.wall+.04,C.edge);
    const w2=P.half+P.wall-P.entry,frontX=s*(P.entry+w2/2);
    box(frontX,Y,P.near-P.wall/2,w2,wallH,P.wall,C.stone);
    box(frontX,Y+wallH,P.near-P.wall/2,w2,.082,P.wall+.04,C.edge);
    // Partial immersed wall tile grid uses few narrow, real joints rather than
    // expensive high-res tile models.
    for(let row=0;row<6;row++){
      const y=P.bed+(P.rim-P.bed)*row/6+.003, h=(P.rim-P.bed)/6-.006;
      for(let j=0;j<10;j++)box(s*(P.half-.011),y,P.near+(j+.5)*dz/10,.022,h,dz/10-.005,C.tiles[(row+j)%4]);
      for(let j=0;j<8;j++)box(s*(P.entry+(j+.5)*w2/8),y,P.near+.011,w2/8-.005,h,.022,C.tiles[(row*3+j)%4]);
    }
    // Exterior stone plinth / reveal and poolside skimmer.
    box(s*(P.half+P.wall+.006),Y+.08,cz,.012,.032,dz+.51,C.shadow);
    box(s*(P.half-.015),P.water-.085,cz-.72,.03,.105,.32,C.dark);
    box(s*(P.half-.021),P.water-.073,cz-.72,.025,.018,.28,C.steel,false,3);
  }
  // Glazed city-facing edge: load-bearing sill and clean blue glass holds the
  // shallow water behind it. The separate roof perimeter balustrade is behind.
  box(0,Y,P.far+P.wall/2,fullW,.105,P.wall,C.stone);
  box(0,Y+.105,P.far+P.wall/2,fullW,.06,P.wall,C.steel,false,3);
  box(0,Y+.165,P.far+.018,2*P.half,P.rim-(Y+.165),.045,0x8dbfc1,false,1);
  box(0,P.rim-.025,P.far+.018,fullW,.025,.12,C.steel,false,3);
  for(let i=0;i<=4;i++)box(-P.half+i*P.half*.5,Y+.155,P.far+.05,.046,P.rim-(Y+.155),.07,C.steel,false,3);
  // Exact top planes reproduce all five dry/wet step intervals. Thin contrasting
  // nosings at the visible tread edge are on the surface, not extra obstacles.
  for(const [a,b,y] of P.steps){
    const wet=a>=P.near;
    box(0,Y,midpoint(a,b),2*P.entry,y-Y,b-a,wet?C.tiles[1]:C.edge);
    box(0,y+.001,a+.019,2*P.entry-.03,.003,.038,wet?0x6c9693:0xb6ad9b);
  }
  // Actual recessed-looking drain covers and underwater lamps: bounded glow
  // at the lens, no oversized emissive bloom. They don't change standing floor.
  for(const x of [-1.4,1.4]){
    box(x,P.bed+.001,14.05,.22,.003,.15,C.steel,false,3);
    for(let j=0;j<7;j++)box(x-.08+j*.027,P.bed+.0045,14.05,.010,.001,.125,C.dark);
  }
  for(const x of [-3,-1.8,1.8,3]){
    box(x,P.bed+.31,P.near+.019,.20,.12,.022,C.steel,false,3);
    box(x,P.bed+.322,P.near+.032,.16,.095,.009,0xc4e8de,false,2);
  }
  // Curved, brushed stainless stair handrails stand on the actual coping,
  // outside the collision-clear 1.8 m centre path. Tube has real cross-section.
  for(const s of [-1,1]){
    const x=s*1.28;
    const args=[v3(x,.14,10.20),v3(x,.60,10.37),v3(x,1.02,10.77),v3(x,1.16,11.05),v3(x,1.12,11.47)];
    const curve=new THREE.CatmullRomCurve3(args);add(new THREE.TubeGeometry(curve,30,.024,10,false),C.steel,0,0,0,3);
    rod(v3(x,-.05,10.205),args[0],.024,.024,C.steel,3,10);
    rod(v3(x,P.rim,11.06),args[3],.024,.024,C.steel,3,10);
    pot(x,P.rim,11.06,.076,.012,C.steel);
  }
  // Planting at the gate and along the outside edge of the walk. No random
  // placement can obstruct the pool aisle or native walk route.
  for(const x of [-7.4,7.4])bed(x,9.3,5.4,1);
  bed(0,19.45,20.4,1.05);
  bed(-10.15,14.15,1.03,8.3);bed(10.15,14.15,1.03,8.3);
  // Guardrail matches actual navigable extent. Back/side beds beyond it mask
  // the building edge; all of this sits inside the surveyed upper roof part.
  const railTop=Y+1.12,railH=.98;
  for(const s of [-1,1]){
    box(s*R.half,Y+railH/2-.49,midpoint(R.near,R.far),.042,railH,R.far-R.near,0xc7dfe0,false,1);
    box(s*R.half,railTop-.055,midpoint(R.near,R.far),.09,.055,R.far-R.near+.06,C.dark,false,3);
    for(let i=0;i<=6;i++)box(s*R.half,Y,R.near+i*(R.far-R.near)/6,.075,1.12,.075,C.dark,false,3);
    // Short return along near edge: gate path is open; visual edge not
    // mistaken for accessible adjacent lower roof.
    const a=1.17,b=R.half;
    box(s*midpoint(a,b),Y,R.near,b-a,railH,.04,0xc7dfe0,false,1);
    box(s*midpoint(a,b),railTop-.055,R.near,b-a+.08,.055,.09,C.dark,false,3);
    for(let i=0;i<=4;i++)box(s*(a+i*(b-a)/4),Y,R.near,.075,1.12,.075,C.dark,false,3);
  }
  box(0,Y,R.far,2*R.half,railH,.04,0xc7dfe0,false,1);
  box(0,railTop-.055,R.far,2*R.half+.06,.055,.09,C.dark,false,3);
  for(let i=0;i<=12;i++)box(-R.half+i*R.half/6,Y,R.far,.075,1.12,.075,C.dark,false,3);

  // Fallback loungers are inset from the rear guard and have non-rigid
  // upholstery. More detailed separate CLI props may replace these only when
  // ready; these footprints never obstruct the return from the pool.
  const soft=(x,y,z,w,h,d,r,c,rot=0)=>{
    add(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.48,h*.48,d*.48)).rotateX(rot),c,x,y+h/2,z);
  };
  if(!detailProps)for(const x of [-2.9,-1.3,1.3,2.9]){
    for(const dx of [-.31,.31]){
      box(x+dx,Y,17,.055,.27,1.85,C.dark,false,3);
      for(const z of [16.22,17.77])box(x+dx,Y,z,.078,.32,.075,C.dark,false,3);
    }
    soft(x,Y+.30,16.69,.74,.13,1.22,.06,0xe3d9c5);
    soft(x,Y+.49,17.55,.74,.125,.66,.06,0xe3d9c5,-.61);
    soft(x,Y+.425,16.4,.54,.027,.52,.012,0x7d9f98);
  }
  if(!detailProps)for(const x of [-2.1,2.1]){
    pot(x,Y,16.75,.16,.09,C.dark);pot(x,Y+.09,16.75,.036,.34,C.steel);pot(x,Y+.43,16.75,.23,.045,C.edge);
  }
  // Potted trees: branching trunks and individually bent leaves; no green
  // polyhedral blobs. Root balls sit entirely inside their large ceramic tubs.
  const tree=(x,z)=>{
    const shell=new THREE.LatheGeometry([new THREE.Vector2(.38,0),new THREE.Vector2(.50,.08),new THREE.Vector2(.57,.58),new THREE.Vector2(.56,.64),new THREE.Vector2(.49,.64),new THREE.Vector2(.48,.56),new THREE.Vector2(.34,.11)].map(v=>v),24);
    add(shell,0x8d6251,x,Y,z);
    pot(x,Y+.53,z,.47,.045,C.earth);const root=v3(x,Y+.57,z),top=v3(x+.05,Y+2.13,z+.04);
    rod(root,top,.077,.038,0x665647,0,10);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+rnd()*.6,mid=root.clone().lerp(top,.57+.25*rnd()),end=top.clone().add(v3(Math.cos(a)*.51,.20+rnd()*.34,Math.sin(a)*.51));
      rod(mid,end,.028,.009,0x746450,0,7);
      for(let j=0;j<6;j++){
        const q=mid.clone().lerp(end,.40+j*.10),b=a+(j%2?1:-1)*(.52+rnd()*.59),tip=q.clone().add(v3(Math.cos(b)*.22,.12+rnd()*.07,Math.sin(b)*.22));
        rod(q,tip,.008,.004,0x665e4c,0,5);
        for(let k=0;k<5;k++){
          const t=b+k*TAU/5;leaf(tip,v3(Math.cos(t),.36+rnd()*.4,Math.sin(t)),.18+.12*rnd(),.10+.035*rnd(),C.tender[(i+j+k)%5]);
        }
      }
    }
  };
  for(const [x,z] of [[-5.2,17.4],[5.2,17.4],[-8.4,16],[8.4,16]])tree(x,z);
  if(!detailProps)for(const x of [-8.1,8.1]){
    pot(x,Y,11.2,.36,.52,0x876e5d);pot(x,Y+.49,11.2,.30,.046,C.earth);rosette(x,11.2,Y+.53,.57);
  }
  // Discrete bollard lamps along the pool edge: real housing, small warm lens,
  // optical shade. Avoid bright full-surface emissive posts and extra lights.
  if(!detailProps)for(const [x,z] of [[-4.65,11.2],[4.65,11.2],[-4.65,15.15],[4.65,15.15]]){
    box(x,Y,z,.17,.045,.17,C.dark);
    box(x,Y+.045,z,.11,.37,.11,C.dark);
    for(const dx of [-1,1])box(x+dx*.05,Y+.415,z,.014,.087,.12,C.dark);
    box(x,Y+.432,z,.085,.043,.085,0xffc985,false,2);
    box(x,Y+.502,z,.16,.025,.16,C.dark);
  }
  // Quiet roof plant behind existing suite: concrete service panels and a
  // ventilated screen, not occupiable scenery outside the permitted terrace.
  for(const x of [-10.1,10.1])box(x,Y-.05,0,1.57,.05,16,0xb9b0a0);
  box(0,Y-.05,-14.4,21.8,.05,12,0xaaa294);
  for(const x of [-7,-3.4,.2,3.8]){
    box(x,Y,-14,2.2,1.5,1.6,0xa4aaab);
    for(const dx of [-.50,.50]){
      pot(x+dx,Y+1.50,-14,.42,.10,C.dark);
      for(let i=0;i<9;i++){
        const g=new THREE.BoxGeometry(.72,.012,.025).rotateY(i*Math.PI/9);
        add(g,0x707978,x+dx,Y+1.608,-14,3);
      }
    }
    for(let i=0;i<6;i++)box(x,Y+.22+i*.16,-13.194,1.8,.043,.014,C.dark);
  }
  bed(0,-9.2,18,.9);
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
  const g=new THREE.PlaneGeometry(2*half,depth,64,32).rotateX(-Math.PI/2);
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
