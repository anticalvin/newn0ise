import {suiteLighting,suiteInside} from './suite-lighting.js';
// Original rooftop suite aligned to the upper part of 16 on Bree.
// Local +Z faces south-west. All furniture batches share one roof transform.
import { garden, water, overflow } from './suite-garden.js';
import {dressSuite} from './suite-props.js';
import {rooms} from './suite-rooms.js';
import { ROOF, POOL, onRoof, roofFloor, inPool } from './homeplan.js';
import {LOFT,loftSupport,loftResolve,mezzanine,trainingNook} from './suite-loft.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {grain} from './finish.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const BREE = {lat:-33.91754037,lon:18.42165491};
/* the tile the flat stands in is loaded, with its ground */
export const suiteReady = world => { const t = world.tiles.get('-2_4'); return !!(t?.hf && t.data?.buildings.some(b => b.id === 1125233758 && b.parts?.some(p => p.id === 1420022504))); };
export function suite(world) {
  const t=world.tiles.get('-2_4');
  const tower=t?.data?.buildings.find(b=>b.id===1125233758);
  const part=tower?.parts?.find(b=>b.id===1420022504);
  if(!part || !t.hf) return null;
  const x=-1365,z=4007, angle=-.72, c=Math.cos(angle), s=Math.sin(angle);
  let ground=-Infinity;
  for(let i=0;i<part.p.length;i+=2) ground=Math.max(ground,t.hf.at(part.p[i]/10,part.p[i+1]/10));
  const y=ground+part.h+.4;
  const group=new THREE.Group(), solid=[], interactionWalls=[], batches=[[],[],[],[],[]], METAL=new Set([0xcd9553,0x858b8d,0xb6b8b5,0x464b4e,0xaaaead,0xabb0af,0x7f8c8f,0x9ea7a8,0x888d8d,0x333b3f]);   // matte, glass, glowing, metal, glazed
  group.name='16 on Bree'; group.rotation.y=angle;
  group.position.set(x-world.origin.x,y,z-world.origin.z);
  const oak=0x925a38, plaster=0xefe0ca, black=0x282529, stone=0xd3bf9d, sage=0x586658, brass=0xcd9553;
  function add(geo,col,X,Y,Z,batch=0){
    if(!batch && METAL.has(col))batch=3;
    if(!geo.index)geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    geo.translate(X,Y,Z);
    const rgb=new THREE.Color(col), colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i);
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    batches[batch].push(geo);
  }
  function box(X,Y,Z,w,h,d,col,block=false,batch=0){
    add(new THREE.BoxGeometry(w,h,d),col,X,Y+h/2,Z,batch);
    if(block) { solid.push([X,Z,w/2+.38,d/2+.38]); if(h>=1.7 && Math.min(w,d)<.5) interactionWalls.push([X,Z,w/2,d/2]); }
  }
  const pot=(X,Y,Z,r,h,col)=>add(new THREE.CylinderGeometry(r,.76*r,h,12),col,X,Y+h/2,Z);
  // Preserve the surveyed slab and circulation. A restrained, warm Cape Town
  // palette: honed limestone, oiled thermowood, bronze-black aluminium, ivory.
  box(0,-.44,0,17,.43,16,stone);
  // Running-bond exterior terrace boards, no boards showing through the interior.
  for (const side of [-1,1]) for(let i=0;i<7;i++) for(let j=0;j<6;j++) {
    const X=side*(6.72+i*.25), Z=-6.82+j*2.125;
    box(X,-.018,Z,.238,.018,2.113,[0x88705a,0x9c8167,0xa38a72][(i+2*j)%3]);
  }
  // Front terrace broad limestone slabs with finely recessed joints, laid at the
  // same walk level as the indoor parquet. Keep the central door run flush.
  for(let i=0;i<17;i++)for(let j=0;j<3;j++)
    box(-8+i,-.017,5.39+j*1.045,.985,.017,1.032,[0xd2c2a7,0xd8c9b3,0xc6b79e][(2*i+j)%3]);
  for(let i=0;i<52;i++) {
    const X=-6.375+i*.25, offset=(i%3)*.31; let z=-7.88, j=0;
    while(z<4.86-.005) {
      const l=Math.min(1.72+(j===0?offset:0),4.86-z);
      if(l>.009)box(X,-.004,z+l/2,.244,.008,l-.006,[0xc5a27e,0xb79573,0xd0ad89,0xc8a580][(i+2*j)%4]);
      z+=l;j++;
    }
  }
  // Double-height living volume. Dark slim beams and rhythmic walnut soffit
  // slats give the room a designed architectural scale, not a blank ceiling.
  box(0,LOFT.ceil,-1.5,13.2,.28,13,0xded2bd);
  box(0,LOFT.ceil+.24,-1.5,13.48,.14,13.16,0x534c41);
  box(0,0,-7.95,13.2,LOFT.ceil,.14,0xd6c9b2);
  for(let i=0;i<38;i++)box(-6.42+i*.227,LOFT.ceil-.10,-1.5,.098,.10,12.8,0x6c4f36);
  for(const z of [-5.1,-1.6,2.2])box(-2.15,LOFT.ceil-.22,z,8.68,.16,.115,0x303333,false,3);
  for(const z of [-5.1,-1.6,2.2])for(const x of [-5.5,-2.2,.8])box(x,LOFT.ceil-.225,z,.38,.019,.055,0xf2d7aa,false,2);
  // Honest vertical shadow joints and limestone seam courses behind the
  // stair/lift zone, no opaque art on glazing.
  for(let j=0;j<18;j++)box(0,0.14+j*.31,-7.875,12.9,.008,.009,0xaaa08f);
  for(const x of [-4.40,-1.52,1.78,4.70])box(x,0,-7.873,.009,LOFT.ceil,.012,0xb1a38c);
  const glass=0xc2d8de, rail=0x333b3f;
  // Glazing is deliberately transparent, not a texture or an opaque art wall.
  // Side fixed panes end at each actual unobstructed gallery opening.
  // Front leaves are shown stacked in their recessed track, leaving an actual
  // 3.70 m clear opening. Vertical handles belong to the parked leaves.
  for(const side of [-1,1]){
    const a=-7.90,b=side<0?2.90:1.15,doorEnd=side<0?4.87:3.10,span=(b-a)/5;
    const pane=(zc,w)=>{
      box(side*6.6,.085,zc,.022,3.385,w-.075,glass,false,1);
      box(side*6.6,.07,zc,.12,.055,w,black);
      box(side*6.6,3.47,zc,.12,.065,w,black);
    };
    for(let j=0;j<5;j++)pane(a+(j+.5)*span,span);
    solid.push([side*6.6,(a+b)/2,.405,(b-a)/2+.38]);
    for(let j=0;j<=5;j++)box(side*6.6,0,a+j*span,.085,3.62,.085,black);
    if(side>0){
      pane((doorEnd+4.87)/2,4.87-doorEnd);
      solid.push([side*6.6,(doorEnd+4.87)/2,.405,(4.87-doorEnd)/2+.38]);
    }
    const g=(b+doorEnd)/2;
    box(side*6.6,3.5,g,.12,.12,doorEnd-b,black);
    box(side*6.6,.0,g,.13,.025,doorEnd-b,black);
    box(side*6.6,0,b,.105,3.62,.105,black);
    box(side*6.6,0,doorEnd,.105,3.62,.105,black);
    box(side*6.6,0,4.87,.105,3.62,.105,black);
    // Actual fixed fronts, divided into two bays, plus raised-detail slider
    // track and parked leaf. Nothing spans the center above shoe level.
    for(let j=0;j<2;j++){
      const X=side*(3.04+j*2.35);
      box(X,.09,4.87,2.24,3.37,.022,glass,false,1);
      box(X,.045,4.87,2.34,.065,.12,black);
      box(X,3.46,4.87,2.34,.075,.12,black);
    }
    solid.push([side*4.225,4.87,2.755,.47]);
    for(let j=0;j<3;j++)box(side*(1.865+2.345*j),0,4.87,.085,3.62,.10,black);
    const PX=side*3.06;
    for(const x of [-1.15,1.15])box(PX+x,.03,4.74,.08,3.45,.07,black);
    box(PX,.035,4.74,2.3,.07,.07,black);
    box(PX,3.45,4.74,2.3,.07,.07,black);
    box(PX,.10,4.74,2.21,3.35,.022,glass,false,1);
    box(side*1.98,1.04,4.67,.055,.42,.09,brass);
    // Fine terrace balustrade panels, posts & metal shoe with real divisions.
    for(let j=0;j<8;j++){
      const Z=-6.9+j*1.97;
      box(side*8.42,.055,Z,.035,1.025,1.91,glass,false,1);
      box(side*8.42,0,Z,.13,.07,1.97,rail);
    }
    box(side*8.42,1.1,0,.095,.06,15.9,rail);
    for(let j=0;j<=8;j++)box(side*8.42,0,-7.88+j*1.97,.065,1.1,.065,rail);
    box(side*7.51,0,-7.94,1.8,1.1,.045,glass,false,1);
    box(side*7.51,1.1,-7.94,1.8,.07,.09,rail);
    // Slim contrasting stone-facing fascia and ventilated soffit reveals.
    box(side*6.64,3.52,-1.52,.15,.25,13.1,0x807361);
    for(let j=0;j<16;j++)box(side*6.7,3.49,-7.62+j*.8,.25,.03,.036,black);
  }
  // Upper-level glass and dark vertical rails. Complete the two-story
  // envelope independently of the open lower slider positions.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const Z=-6.835+j*2.13;
      box(side*6.6,3.62,Z,.025,LOFT.ceil-3.69,2.06,glass,false,1);
      box(side*6.6,3.57,-7.90+j*2.13,.095,LOFT.ceil-3.57,.095,black,false,3);
    }
    box(side*6.6,3.57,4.87,.095,LOFT.ceil-3.57,.095,black,false,3);
    box(side*6.6,LOFT.ceil-.155,-1.51,.13,.155,12.85,black,false,3);
    box(side*6.65,LOFT.ceil-.01,-1.51,.14,.25,13.0,0x655847);
  }
  for(let j=0;j<6;j++){
    const X=-5.50+j*2.2;
    box(X,3.62,4.87,2.12,LOFT.ceil-3.69,.025,glass,false,1);
    box(-6.6+j*2.2,3.57,4.87,.095,LOFT.ceil-3.57,.095,black,false,3);
  }
  box(6.6,3.57,4.87,.095,LOFT.ceil-3.57,.095,black,false,3);
  box(0,LOFT.ceil-.15,4.87,13.2,.15,.11,black,false,3);
  box(0,LOFT.ceil-.025,4.98,13.4,.26,.18,0x6f6353);
  // Recessed centre tracks and a broad flush threshold. A shallow reveal
  // covers the transition to the deck rather than a floating sill.
  for(const z of [4.74,4.87])box(0,.003,z,3.72,.017,.035,0x858b8d);
  // The garden owns the broad open terrace rise, continuous side wings
  // and outer roof perimeter. Never double it with a gate or duplicate rail.
  box(0,3.49,4.86,13.2,.16,.12,black);
  box(0,3.53,4.72,13.2,.09,.13,0x8d7151);
  // Controlled, warm integrated linear light and a small engraved-like lift
  // header, beyond a genuinely modelled door frame. The lift remains the
  // existing interaction, not a hole through the building envelope.
  for(let j=0;j<7;j++)box(-5.4+j*1.8,3.4,4.67,.42,.035,.12,0xe8c69e,false,2);
  for(const side of [-1,1]){
    box(side*1.29,0,-7.79,.18,2.83,.25,black);
    box(side*1.14,0,-7.67,.08,2.74,.075,brass);
    box(side*.54,.025,-7.72,1.065,2.69,.075,0xb4986a,false,3);
    box(side*.047,.075,-7.665,.014,2.58,.008,0x605546);
  }
  box(0,2.70,-7.79,2.72,.24,.25,black);
  box(0,2.75,-7.63,2.32,.035,.045,brass);
  box(0,.004,-7.61,2.29,.022,.29,0x858b8d);
  box(1.55,1.12,-7.81,.18,.39,.065,black);
  box(1.55,1.33,-7.77,.09,.075,.015,0xdfb077,false,2);
  box(1.55,1.18,-7.77,.055,.055,.015,brass);
  box(0,2.825,-7.64,.33,.085,.018,0x171a1d);
  for(let j=0;j<3;j++)box(-.09+j*.09,2.845,-7.626,.042,.037,.009,0xffcb80,false,2);
  // The rear envelope remains impassable even though the lift is modelled as
  // separate leaves. This is the ordinary "Take the lift down" interaction.
  solid.push([0,-7.92,6.95,.43]);
  box(2,0,-5.5,.16,LOFT.underside,5,0xc7b9a1,true);
  // Limestone stair back with a deliberate ribbed walnut accent at the
  // training end, lit by a recessed bronze channel.
  for(let i=0;i<13;i++)box(1.902,0,-7.65+i*.14,.042,LOFT.underside-.03,.055,0x705039);
  for(let j=0;j<8;j++)box(1.909,.26+j*.302,-4.76,.012,.010,2.75,0x9f927e);
  box(1.88,.15,-4.76,.025,.035,2.65,0xf0c98c,false,2);
  box(2,0,1.3,.16,3.62,4.8,0x624a37,true);
  for(let i=0;i<29;i++) box(1.89,0,-1+i*.165,.09,3.6,.085,0x663f29);
  box(1.78,.99,1.32,.12,1.48,2.8,black);
  // Independent display surface so the world can attach playback without
  // changing the merged shell's material. Black when switched off.
  const tvMaterial=new THREE.MeshBasicMaterial({color:0x05090d,toneMapped:false});
  const tvScreen=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.38),tvMaterial);
  tvScreen.rotation.y=-Math.PI/2;tvScreen.position.set(1.704,1.73,1.32);
  tvScreen.name='Suite television display';group.add(tvScreen);
  // Layered designer seating: individual upholstered sections, shaped back
  // bolsters, piping, bronze plinths and stitched loose cushions.
  const soft=(X,Y,Z,w,h,d,r,col,ry=0)=>add(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w*.48,h*.48,d*.48)).rotateY(ry),col,X,Y+h/2,Z);
  const upholstery=(X,Z,yaw,col)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),at=(u,v)=>[X+c*u+s*v,Z-s*u+c*v];
    const piece=(u,y,v,w,h,d,r,col)=>{const [x,z]=at(u,v);soft(x,y,z,w,h,d,r,col,yaw);};
    piece(0,.05,0,2.52,.12,.94,.055,0x4d4031);
    piece(0,.16,0,2.53,.23,.97,.10,col);
    for(let i=-1;i<=1;i++){
      piece(i*.76,.38,.105,.75,.145,.70,.065,col);
      piece(i*.76,.49,-.38,.73,.45,.22,.075,col);
      piece(i*.76,.511,.395,.71,.014,.014,.006,0xa29983);
      piece(i*.76,.83,-.25,.69,.016,.018,.006,0xa29983);
    }
    for(const side of [-1,1]){
      piece(side*1.18,.36,0,.20,.28,.92,.08,col);
      piece(side*.82,.53,-.11,.34,.31,.16,.065,side<0?0xb67b50:0xbeb29d);
    }
  };
  upholstery(-4.0,1.3,Math.PI/2,0x666e5e);
  upholstery(-2.2,-1.45,0,0xac9f89);
  box(-2,.005,1.35,5.1,.023,4.9,0x675e51);
  box(-2,.029,1.35,4.88,.006,4.68,0x9a8970);
  // Original geometric woven border and alternating warm lines.
  for(let i=0;i<31;i++)box(-4.40+i*.16,.036,1.35,.012,.003,4.56,i%4?0xaa987d:0x796954);
  for(const z of [-.87,3.57])box(-2,.038,z,4.75,.004,.13,0x353e37);
  solid.push([-4.0,1.3,.98,1.62],[-2.2,-1.45,1.52,.86]);
  // Low sculptural stone table with warm halo, pedestal and chamfered top.
  add(new THREE.CylinderGeometry(.46,.61,.33,40),0x69523d,-1.47,.205,1.4);
  add(new THREE.CylinderGeometry(.93,.88,.105,48),0xd2c4ac,-1.47,.43,1.4);
  add(new THREE.TorusGeometry(.89,.013,7,48).rotateX(Math.PI/2),0x9c8767,-1.47,.475,1.4,3);
  solid.push([-1.47,1.4,1.23,1.23]);

  // Walnut cabinetry with honest appliance construction: steel fridge doors with
  // split freezer drawer, recessed handles, oven hob, sink and stone worktops.
  box(-3.32,0,-7.36,2.98,.92,1,0x68503a,true);
  box(-3.32,.92,-7.36,3.06,.075,1.08,plaster);
  for(let i=0;i<4;i++){
    const X=-4.43+i*.74;
    box(X,.08,-6.82,.71,.76,.055,0x74503b);
    for(let j=0;j<9;j++)box(X-.31+j*.077,.10,-6.785,.016,.71,.012,0x926d49);
    box(X,.73,-6.78,.28,.025,.04,brass);

  }
  // Real open pantry: walnut carcass, calibrated shelf boards matching the
  // shared Goods stock display, actual depth and recessed LED strip.
  const pantry={x:-2.35,w:1.40,z:-7.44,d:.64};
  box(pantry.x,1.44,-7.745,pantry.w,1.53,.035,0x705238);
  for(const X of [-3.025,-1.675])box(X,1.44,pantry.z,.05,1.53,.64,0x705238);
  for(const Y of [1.48,1.96,2.44,2.94]){
    box(pantry.x,Y,pantry.z,pantry.w,.03,.64,walnutColour(),false);
    box(pantry.x,Y+.006,-7.109,pantry.w,.022,.021,0x9f7a4d,false,3);
  }
  function walnutColour(){return 0x8c6848;}
  for(const Y of [1.91,2.39,2.89])box(pantry.x,Y,-7.20,1.22,.015,.035,0xf4dcb0,false,2);
  // Full-height brushed stainless double door refrigerator, freezer below.
  box(-5.72,.055,-7.27,1.38,2.27,1.04,0x343738,true);
  box(-5.72,2.325,-7.27,1.38,.04,1.04,0x858b8d);
  for(const side of [-1,1]){
    box(-5.72+side*.322,.72,-6.727,.625,1.56,.07,0xb6b8b5);
    box(-5.72+side*.075,1.05,-6.655,.035,.73,.045,0x464b4e);
  }
  box(-5.72,.13,-6.727,1.28,.54,.075,0xaaaead);
  box(-5.72,.565,-6.655,.91,.042,.04,0x464b4e);
  // Integrated oven and a black flush hob, rings and temperature controls.
  box(-2.95,.09,-6.79,1.04,.75,.055,0x333538);
  box(-2.95,.23,-6.745,.91,.46,.027,0x181f26);
  box(-2.95,.75,-6.738,.72,.12,.028,0xabb0af);
  for(const dx of [-.25,.25])pot(-2.95+dx,.998,-7.31,.18,.012,black);
  box(-2.95,.994,-7.31,1.1,.015,.69,black);
  box(-4.22,.99,-7.25,.84,.02,.54,0x7f8c8f);
  box(-4.22,1.015,-7.25,.72,.025,.43,0x404b50);
  pot(-4.22,1.03,-7.5,.031,.29,0x9ea7a8);
  box(-4.22,1.28,-7.43,.045,.045,.21,0x9ea7a8);
  box(-3.12,1.01,-7.62,.62,.48,.38,black);
  for(let i=0;i<3;i++)pot(-3.82+i*.21,1.01,-7.07,.075,.16,plaster);
  // Island with waterfall ends, stool backs and pendant downlights.
  box(-4.55,0,-4.76,3.75,.98,1.18,stone,true);
  box(-4.55,.98,-4.76,3.9,.09,1.43,plaster);
  for(const side of [-1,1])box(-4.55+side*1.87,.04,-4.76,.085,.95,1.43,plaster);
  for(let i=0;i<3;i++){
    const X=-5.65+i*1.1;
    pot(X,0,-3.49,.21,.055,black);pot(X,.055,-3.49,.065,.665,brass);pot(X,.72,-3.49,.29,.12,black);
    box(X,.81,-3.24,.46,.24,.08,oak);
    pot(X,2.46,-4.79,.02,1.16,black);
    add(new THREE.SphereGeometry(.19,12,8),0xffcc87,X,2.36,-4.79,2);
  }
  // Deep green fluted island front, bronze toe-kick and articulated chairs.
  for(let j=0;j<37;j++)box(-6.34+j*.10,.075,-4.11,.055,.86,.032,0x586356);
  box(-4.55,.026,-4.075,3.65,.045,.045,0x9c7951,false,3);
  for(let i=0;i<3;i++)box(-5.65+i*1.1,.94,-4.80,.38,.018,.32,0xbda88b);
  garden({box,pot,add,detailProps:true});
  const pool=water(world); pool.position.set(0,ROOF.water,(POOL.near+POOL.far)/2); group.add(pool,overflow(world));
  // Suite, artwork, bedside lamps and music desk.
  solid.push([4.88,-5.72,1.88,2.35]); rooms({box,pot,add,solid});
  mezzanine({box,pot,add,solid});
  const training=trainingNook(group,{box,pot,add,solid},world,{x,z,y,angle});
  for(const side of [-1,1]){
    if(side<0){pot(3.02,0,-7,.28,.65,oak);pot(3.02,.65,-7,.16,.43,0xffbc70);}
    else {box(6.36,1.57,-7.78,.18,.25,.12,brass);box(6.36,1.6,-7.67,.19,.2,.14,0xe8bb83,false,2);}
  }
  // Original framed prints sit ONLY on opaque surfaces. Small-scale layered
  // geometric Cape landscape studies; no artwork sits over the bay windows.
  const frame=(X,Y,Z,w,h,yaw,palette,variant)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw), point=(u,v,d)=>[X+c*u+s*d,Y+v,Z-s*u+c*d];
    const panel=(u,v,d,ww,hh,dd,col)=>add(new THREE.BoxGeometry(ww,hh,dd).rotateY(yaw),col,...point(u,v,d));
    const art=(poly,d,col)=>{const S=new THREE.Shape();poly.forEach(([u,v],i)=>i?S.lineTo(u*w,v*h):S.moveTo(u*w,v*h));S.closePath();const g=new THREE.ShapeGeometry(S).rotateY(yaw);add(g,col,...point(0,0,d));};
    panel(0,0,.02,w,h,.045,0x4d4033);panel(0,0,.046,w-.045,h-.045,.017,0xdbcab0);
    panel(0,0,.057,w-.17,h-.17,.009,palette[0]);
    const lift=(variant%3)*.065;
    art([[-.4,-.24],[-.28,-.05],[-.14,.03+lift],[.06,-.06],[.22,.13-lift],[.4,-.01],[.4,-.40],[-.4,-.4]],.064,palette[1]);
    art([[-.4,-.29],[-.24,-.23],[-.03,-.12],[.13,-.22],[.28,-.14],[.4,-.25],[.4,-.4],[-.4,-.4]],.067,palette[2]);
    const sun=new THREE.CircleGeometry(Math.min(w,h)*.085,32).rotateY(yaw);
    add(sun,palette[3],...point((variant%2?.22:-.17)*w,.22*h,.065));
    // Two low-contrast poster bands register as deliberate composition, not text.
    panel(0,-.33*h,.071,w*.45,.012,.005,0xcbb79c);
    panel(-w*.08,-.36*h,.071,w*.29,.006,.005,0xcbb79c);
  };
  const gallery=[[0xb5a68b,0x456067,0x6d7770,0xcb8750],[0xd1b69d,0x6f3e35,0xb26342,0xe4c17d],[0x9bb3b7,0x465768,0x718580,0xf0dfae]];
  for(let i=0;i<3;i++)frame(3.28+i*1.35,2.09,-7.862,1.1,1.10,0,gallery[i],i); // rear plaster wall
  for(let i=0;i<3;i++)frame(-5.12+i*1.55,4.27,-7.862,1.40,1.62,0,gallery[2-i],i+1); // high rear limestone wall
  // Built-in shallow wardrobe front recessed within the east divider reveal,
  // rather than a freestanding object in the bedroom circulation lane.
  for(let i=0;i<3;i++){
    box(2.11,.10,-6.85+i*.72,.06,2.58,.68,0x846143);
    box(2.16,1.10,-6.85+i*.72+.24,.035,.34,.025,brass);
  }
  // Listening/display niche on the other opaque face of the existing TV wall.
  for(let i=0;i<3;i++)box(2.19,.58+i*.54,1.28,.17,.045,2.72,oak);
  for(let i=0;i<7;i++)box(2.19,.63,0.29+i*.21,.12,.29,.17,[0x646f64,0xbe9e75,0x9c6452][i%3]);

  box(4.4,.79,3.48,3.85,.12,1,oak,true);
  for(const side of [-1,1]){
    box(4.4+side*1.65,0,3.48,.09,.8,.96,black);
    box(4.4+side*1.39,.91,3.69,.48,.72,.42,black);
  }
  // Desk is a real slim flat-panel workstation, not a solid rectangular tablet.
  box(4.4,.91,3.75,.48,.055,.37,black);
  box(4.4,.965,3.79,.07,.34,.09,0x888d8d);
  box(4.4,1.23,3.79,1.36,.74,.085,black);
  box(4.4,1.27,3.738,1.27,.65,.015,0x153b51,false,2);
  box(4.4,1.27,3.727,1.27,.055,.009,0x1e6584,false,2);
  for(let i=0;i<4;i++)box(3.85+i*.15,1.82,3.726,.10,.077,.008,[0xc8e2ea,0xfecc74,0x61d1bb,0xc8e2ea][i],false,2);
  box(4.38,.91,3.07,.93,.035,.34,black);
  for(let row=0;row<5;row++)for(let col=0;col<15;col++){
    if(row===4&&col>3&&col<10)continue;
    box(3.95+col*.06,.945,2.94+row*.057,.047,.018,.044,0xd1cfca);
  }
  box(4.35,.945,3.167,.35,.018,.044,0xd1cfca);
  add(new THREE.SphereGeometry(.085,12,8).scale(.72,.39,1.22),black,5.07,.947,3.12);
  // Low media console and a stack of records under the screen.
  box(1.54,.16,1.34,.58,.42,3.64,oak,true);
  for(let i=0;i<17;i++) box(1.49,.58,.04+i*.037,.35,.32,.03,[black,brass,stone,sage][i%4]);
  box(1.48,.58,2.39,.41,.08,.65,black);
  pot(1.48,.66,2.39,.18,.022,0x383736);
  pot(1.48,.685,2.39,.045,.01,brass);
  for(const X of [-5.66,-2.73]){
    pot(X,0,3.05,.28,.07,black);
    pot(X,.07,3.05,.024,1.35,brass);
    add(new THREE.CylinderGeometry(.25,.36,.46,16),0xffdb9c,X,1.59,3.05,2);
  }
  // Listening wall with a channel of warm light, walnut shelving and framed prints.
  box(-5.77,0,1.48,.79,.14,2.66,black);
  box(-5.77,.79,1.48,.85,.09,2.66,oak,true);
  for(const z of [.18,2.78])box(-5.77,0,z,.79,.8,.06,oak);
  // The listening console stays below the glazing sill. No framed prints
  // or opaque screens are hung on glass; the skyline remains visible.
  box(-6.145,.14,1.48,.035,.645,2.54,0x805b3d);
  for(const z of [.87,2.09])box(-5.77,.14,z,.745,.645,.035,0x805b3d);
  // End cupboard leaves face the room (+X), not across the compartments.
  // Leave the two central shelving bays open for the existing book model.
  for(const z of [.51,2.45]){
    box(-5.345,.16,z,.045,.60,.59,0x805b3d);
    box(-5.307,.56,z,.035,.025,.28,brass);
  }
  box(-6.07,.745,1.48,.06,.04,2.53,0xffae56,false,2);
  solid.push([4.4,2.34,.57,.57],[-5.9,-1.8,.52,.52],[-3.75,3.78,.73,.73]);
  const materials=[new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76}),
    new THREE.MeshStandardMaterial({vertexColors:true,color:0xf1f4f0,roughness:.115,metalness:0,transparent:true,opacity:.095,depthWrite:false,side:THREE.DoubleSide}),
    new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.9}),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:0})];
  materials[0].onBeforeCompile=shader=>{
    shader.uniforms.uSuiteGrain={value:grain()};
    shader.vertexShader='varying vec3 suitePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsuitePos=position;');
    shader.fragmentShader='uniform sampler2D uSuiteGrain; varying vec3 suitePos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 planar = suitePos.xz+suitePos.y*vec2(.31,.76);
      float noiseValue=texture2D(uSuiteGrain,planar*.4).r;
      float floorGrain=texture2D(uSuiteGrain,planar*vec2(1.8,.09)).r;
      diffuseColor.rgb *= .87+.26*noiseValue;
      if(suitePos.y<.003) diffuseColor.rgb *= .69+.43*floorGrain;
      float contact = length(max(abs(suitePos.xz-vec2(-3.9,1.3))-vec2(.62,2.09),0.));
      contact = min(contact,length(suitePos.xz-vec2(-1.47,1.4))-.55);
      if(suitePos.y<.05) diffuseColor.rgb *= mix(.46,1.,smoothstep(0.,.55,contact));
    `);
  };
  // Sculptural double-height pendant rings: bronze profiles and restrained
  // luminous inner bands suspended from actual ceiling rods.
  const hang=(X,Z,h,r)=>{
    const cap=h+.43;
    add(new THREE.CylinderGeometry(.014,.014,LOFT.ceil-cap,12),0x7c6a4e,X,(LOFT.ceil+cap)/2,Z,3);
    add(new THREE.CylinderGeometry(.07,.07,.035,14),0x7c6a4e,X,cap,Z,3);
    for(let j=0;j<3;j++){
      const t=j*Math.PI*2/3,from=new THREE.Vector3(X,cap,Z),to=new THREE.Vector3(X+Math.cos(t)*r,h,Z+Math.sin(t)*r),v=to.clone().sub(from),center=from.clone().add(to).multiplyScalar(.5),g=new THREE.CylinderGeometry(.006,.006,v.length(),8);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));add(g,0x7c6a4e,center.x,center.y,center.z,3);
    }
    add(new THREE.TorusGeometry(r,.035,9,52).rotateX(Math.PI/2),0x9d7950,X,h,Z,3);
    add(new THREE.TorusGeometry(r-.026,.017,8,52).rotateX(Math.PI/2),0xf0d0a1,X,h-.026,Z,2);
  };
  hang(-3.2,1.45,4.30,.80);hang(-2.65,.42,4.00,.59);hang(-4.05,2.40,4.65,.46);
  batches.forEach((items,i)=>{
    if(!items.length)return;
    const mesh=new THREE.Mesh(mergeGeometries(items),materials[i]);
    mesh.name=['Suite architectural surfaces','Suite clear glazing','Suite integrated lighting','Suite metallic hardware','Suite glazed ceramics'][i];
    for(const geo of items)geo.dispose();
    mesh.receiveShadow=i===0||i>2;mesh.castShadow=i===0||i>2;
    group.add(mesh);
  });
  for(const [X,Z] of [[-3,2],[-4.8,-4.5],[4.9,-5],[5,-1]]){
    const light=new THREE.PointLight(0xffd5a2,7.5,6.5);
    light.position.set(X,2.8,Z);group.add(light);
  }
  // Small, local pools of warm light. The cage lanterns are at deck
  // height and the upper terrace sconces sit on the front mullions.
  // Deliberately unshadowed, short range and low intensity; never blow out
  // the pool or use an emissive wash over the whole roof.
  for(const [X,Y,Z,intensity,range] of [
    [-4.75,1.06,11.8,1.7,3.1],[4.75,1.06,11.8,1.7,3.1],
    [-6.6,2.08,5.12,1.25,2.8],[6.6,2.08,5.12,1.25,2.8]
  ]){
    const light=new THREE.PointLight(0xffd7a0,intensity,range,2);
    light.position.set(X,Y,Z);light.name='Suite terrace local lighting';group.add(light);
  }
  const loftLamp=new THREE.PointLight(0xffd7a0,4.6,4.9,2);loftLamp.position.set(4.44,5.22,-3.9);loftLamp.name='Suite loft reading light';group.add(loftLamp);
  const lighting=suiteLighting(group),undress=dressSuite(group,world,lighting.attach);lighting.attach(group);lighting.update(world.a?.env?.day??1);
  return { group,y,x,z,angle,name:'16 on Bree',isSuite:true,assets:undress.assets,
    isInside(X,Z,Y){return suiteInside((X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c,Number.isFinite(Y)?Y-y+1.5:1.6);},
    updateLighting:day=>lighting.update(day),lighting,tvScreen,tvMaterial,interactionWalls,couchSeat:{x:-3.86,z:1.30,y:.47,yaw:Math.PI/2},loftHeight:LOFT.height,pantry:true,updatePantry:items=>{undress.updatePantry(items);lighting.attach(group);},trainingBagStrike:training.strike,updateTrainingBag:training.update,
    groundAt:(X,Z,last)=>{const u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c,relative=Number.isFinite(last)?last-y:0;return y+(loftSupport(u,v,relative)??roofFloor(u,v));},
    waterAt:(X,Z)=>inPool((X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c)?y+ROOF.water:null,
    resolve(X,Z){
      let u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c;
      const prev=world.walker,pu=prev?(prev.x-x)*c-(prev.z-z)*s:u,pv=prev?(prev.x-x)*s+(prev.z-z)*c:v,last=prev&&Number.isFinite(prev.y)?prev.y-y:0;
      const loft=loftResolve(u,v,pu,pv,last);u=loft.u;v=loft.v;
      if(!loft.upper){
        for(const [a,b,w,d] of solid){
          const dx=u-a,dz=v-b;
          if(Math.abs(dx)>=w||Math.abs(dz)>=d) continue;
          if(w-Math.abs(dx)<d-Math.abs(dz))u=a+(dx<0?-w:w);
          else v=b+(dz<0?-d:d);
        }
        // Broad full-width garden stairs replace the old narrow gate.
        if(v>7.51&&Math.abs(u)<=ROOF.gate-.3 || v>=ROOF.near || pv>=ROOF.near&&v>7.51)[u,v]=onRoof(u,v);
        else{u=THREE.MathUtils.clamp(u,-7.98,7.98);v=THREE.MathUtils.clamp(v,-7.51,7.51);}
      }
      const X1=x+c*u+s*v,Z1=z-s*u+c*v;
      return {x:X1,z:Z1,moved:Math.hypot(X1-X,Z1-Z)>1e-5};
    },
    dispose(){training.dispose();undress();group.removeFromParent();for(const mesh of group.children){mesh.geometry?.dispose();mesh.material?.dispose();}}
  };
}
