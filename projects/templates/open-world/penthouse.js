// Original rooftop suite aligned to the upper part of 16 on Bree.
// Local +Z faces south-west. All furniture batches share one roof transform.
import { garden, water } from './suite-garden.js';
import {dressSuite} from './suite-props.js';
import {rooms} from './suite-rooms.js';
import { ROOF, onRoof, roofFloor, inPool } from './homeplan.js';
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
  const group=new THREE.Group(), solid=[], batches=[[],[],[],[],[]], METAL=new Set([0xcd9553,0x858b8d,0xb6b8b5,0x464b4e,0xaaaead,0xabb0af,0x7f8c8f,0x9ea7a8,0x888d8d,0x333b3f]);   // matte, glass, glowing, metal, glazed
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
    if(block) solid.push([X,Z,w/2+.38,d/2+.38]);
  }
  const pot=(X,Y,Z,r,h,col)=>add(new THREE.CylinderGeometry(r,.76*r,h,12),col,X,Y+h/2,Z);
  // Keep the existing surveyed slab. Recess the glazing to leave a genuine U-shaped
  // terrace: 1.55 m side galleries and a 3.1 m front terrace; open center doors.
  box(0,-.44,0,17,.43,16,stone);
  for(let i=0;i<68;i++) box(-8.375+i*.25,-.022,0,.245,.022,16,i%3?0x987b62:0x80654f);
  // Interior pale oak parquet is distinct from the weathered terrace decking.
  for(let i=0;i<52;i++) box(-6.375+i*.25,-.004,-1.53,.245,.008,12.7,i%5?0xc9a17a:0xb9926e);
  box(0,3.62,-1.5,13.2,.26,13,plaster);
  box(0,0,-7.95,13.2,3.62,.14,plaster);
  const glass=0xafcdd7, rail=0x333b3f;
  for(const side of [-1,1]){
    // continuous full-height side glazing, with a usable front opening leading to the terrace
    box(side*6.6,0,-2.52,.045,3.6,10.82,glass,true,1);
    for(let j=0;j<=5;j++) box(side*6.6,0,-7.9+j*2.16,.085,3.62,.085,black);
    box(side*6.6,3.5,3.8,.09,.12,2.1,black);
    box(side*6.6,0,3.0,.09,3.62,.085,black);
    box(side*6.6,0,4.87,.09,3.62,.085,black);
    // paired front glazing panels. The central 3.7 m sliding-door opening is real.
    box(side*4.225,0,4.87,4.75,3.62,.04,glass,true,1);
    for(let j=0;j<3;j++) box(side*(1.86+2.34*j),0,4.87,.09,3.62,.1,black);
    box(side*3.9,1.06,4.91,.1,.3,.1,brass);
    // laminated-glass balustrade on both entire sides, not just the front ends.
    box(side*8.42,0,0,.045,1.1,15.9,glass,false,1);
    box(side*8.42,1.1,0,.095,.07,15.9,rail);
    for(let j=0;j<=8;j++) box(side*8.42,0,-7.88+j*1.97,.065,1.1,.065,rail);
    // short rear returns close the U-shaped walkways at the back wall.
    box(side*7.51,0,-7.94,1.8,1.1,.045,glass,false,1);
    box(side*7.51,1.1,-7.94,1.8,.07,.09,rail);
  }
  // The terrace rail opens in the middle: a step down to the roof garden and its pool.
  for(const side of [-1,1]){box(side*4.8,0,7.94,7.3,1.1,.045,glass,false,1);box(side*4.8,1.1,7.94,7.35,.07,.09,rail);for(let i=0;i<=4;i++)box(side*(1.17+i*1.8),0,7.94,.06,1.1,.06,rail);}
  box(0,-.2,8.12,2.3,.18,.36,stone);
  box(0,3.49,4.86,13.2,.16,.12,black);
  // Lift doors, call panel, illuminated reveals and slatted bedroom screen.
  box(0,0,-7.81,2.7,2.92,.22,black);
  for(const side of [-1,1]) box(side*.54,0,-7.68,1.06,2.7,.06,brass);
  box(1.23,1.2,-7.66,.1,.16,.03,0xffcc78,false,2);
  box(2,0,-5.5,.14,3.62,5,plaster,true);
  box(2,0,1.3,.14,3.62,4.8,oak,true);
  for(let i=0;i<29;i++) box(1.89,0,-1+i*.165,.09,3.6,.085,0x663f29);
  box(1.78,.99,1.32,.12,1.48,2.8,black);
  // Independent display surface so the world can attach playback without
  // changing the merged shell's material. Black when switched off.
  const tvMaterial=new THREE.MeshBasicMaterial({color:0x05090d,toneMapped:false});
  const tvScreen=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.38),tvMaterial);
  tvScreen.rotation.y=-Math.PI/2;tvScreen.position.set(1.704,1.73,1.32);
  tvScreen.name='Suite television display';group.add(tvScreen);
  // Linen seating, rug, stone coffee table, books.
  box(-2,.005,1.35,5.1,.025,4.9,0xb25337);
  for(let i=0;i<14;i++) box(-4.38+i*.36,.031,1.35,.055,.009,4.7,0xecbb77);
  solid.push([-4.0,1.3,.98,1.62],[-2.2,-1.45,1.52,.86]);   // the sofas are models, placed by suite-props.js
  pot(-1.47,.04,1.4,.59,.36,oak);pot(-1.47,.4,1.4,.94,.09,plaster);
  solid.push([-1.47,1.4,1.23,1.23]);
  for(let i=0;i<3;i++)box(-1.42,.49+.052*i,1.48,.54,.05,.37,[black,brass,sage][i]);
  // Walnut cabinetry with honest appliance construction: steel fridge doors with
  // split freezer drawer, recessed handles, oven hob, sink and stone worktops.
  box(-3.32,0,-7.36,2.98,.92,1,oak,true);
  box(-3.32,.92,-7.36,3.06,.075,1.08,plaster);
  for(let i=0;i<4;i++){
    const X=-4.43+i*.74;
    box(X,.08,-6.82,.71,.76,.055,0x74503b);
    box(X,.73,-6.78,.28,.025,.04,brass);
    if(i>1){box(X,1.86,-6.07,.79,1.38,.58,oak);box(X,1.8,-6.07,.79,.04,.54,0xffcd85,false,2);}
  }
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
  garden({box,pot,add});
  const pool=water(world); pool.position.set(0,ROOF.water,13.2); group.add(pool);
  // Suite, artwork, bedside lamps and music desk.
  solid.push([4.88,-5.72,1.88,2.35]); rooms({box,pot,add,solid});
  for(const side of [-1,1]){
    if(side<0){pot(3.02,0,-7,.28,.65,oak);pot(3.02,.65,-7,.16,.43,0xffbc70);}
    else {box(6.37,1.57,-7,.12,.25,.20,brass);box(6.29,1.6,-7,.14,.2,.19,0xffbc70,false,2);}
  }
  for(let i=0;i<3;i++)box(3.05+i*1.22,1.45,-7.81,1.14,1.67,.06,[0xcf693f,0x254c56,0xdca13b][i]);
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
  for(let i=0;i<3;i++){
    const z=.46+i*1.05;
    box(-6.44,1.41,z,.09,1.54,.97,black);
    box(-6.38,1.47,z,.04,1.42,.85,[0x9a3427,0x19474a,0xca8746][i]);
    add(new THREE.CylinderGeometry(.31,.31,.02,32).rotateZ(Math.PI/2),plaster,-6.35,2.42-i*.23,z);
  }
  box(-6.07,.745,1.48,.06,.04,2.53,0xffae56,false,2);
  solid.push([4.4,2.34,.57,.57],[-5.55,3.88,.52,.52]);
  const materials=[new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76}),
    new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.105,depthWrite:false}),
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
  batches.forEach((items,i)=>{
    const mesh=new THREE.Mesh(mergeGeometries(items),materials[i]);
    for(const geo of items)geo.dispose();
    mesh.receiveShadow=i===0||i>2;mesh.castShadow=i===0||i>2;
    group.add(mesh);
  });
  for(const [X,Z] of [[-3,2],[-4.8,-4.5],[4.9,-5],[5,-1]]){
    const light=new THREE.PointLight(0xffca89,10,8);
    light.position.set(X,2.8,Z);group.add(light);
  }
  const undress=dressSuite(group);
  return { group,y,x,z,angle,name:'16 on Bree',tvScreen,tvMaterial,couchSeat:{x:-3.86,z:1.30,y:.47,yaw:Math.PI/2},groundAt:(X,Z)=>y+roofFloor((X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c),
    waterAt:(X,Z)=>inPool((X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c)?y+ROOF.water:null,
    resolve(X,Z){
      let u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c;
      for(const [a,b,w,d] of solid){
        const dx=u-a,dz=v-b;
        if(Math.abs(dx)>=w||Math.abs(dz)>=d) continue;
        if(w-Math.abs(dx)<d-Math.abs(dz)) u=a+(dx<0?-w:w);
        else v=b+(dz<0?-d:d);
      }
      if(v>7.7||(v>7.2&&Math.abs(u)<ROOF.gate-.3))[u,v]=onRoof(u,v);
      else{u=THREE.MathUtils.clamp(u,-7.98,7.98);v=THREE.MathUtils.clamp(v,-7.51,7.51);}
      return {x:x+c*u+s*v,z:z-s*u+c*v};
    },
    dispose(){undress();group.removeFromParent();for(const mesh of group.children){mesh.geometry?.dispose();mesh.material?.dispose();}}
  };
}
