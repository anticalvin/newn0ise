// Original rooftop suite aligned to the upper part of 16 on Bree.
// Local +Z faces south-west. All furniture batches share one roof transform.
import {dressSuite} from './suite-props.js';
import {grain} from './finish.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const BREE = {lat:-33.91754037,lon:18.42165491};
/* the tile the flat stands in is loaded, with its ground */
export const suiteReady = world => { const t = world.tiles.get('-2_4'); return !!(t?.hf && t.data?.buildings.some(b => b.id === 1125233758)); };
export function suite(world) {
  const t=world.tiles.get('-2_4');
  const tower=t?.data?.buildings.find(b=>b.id===1125233758);
  const part=tower?.parts?.find(b=>b.id===1420022504);
  if(!part || !t.hf) return null;
  const x=-1365,z=4007, angle=-.72, c=Math.cos(angle), s=Math.sin(angle);
  let ground=-Infinity;
  for(let i=0;i<part.p.length;i+=2) ground=Math.max(ground,t.hf.at(part.p[i]/10,part.p[i+1]/10));
  const y=ground+part.h+.4;
  const group=new THREE.Group(), solid=[], batches=[[],[],[]];
  group.name='16 on Bree'; group.rotation.y=angle;
  group.position.set(x-world.origin.x,y,z-world.origin.z);
  const oak=0x925a38, plaster=0xefe0ca, black=0x282529, stone=0xd3bf9d, sage=0x586658, brass=0xcd9553;
  function add(geo,col,X,Y,Z,batch=0){
    geo.translate(X,Y,Z);
    const rgb=new THREE.Color(col), colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i);
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    batches[batch].push(geo);
  }
  function box(X,Y,Z,w,h,d,col,block=false,batch=0){
    add(new THREE.BoxGeometry(w,h,d),col,X,Y+h/2,Z,batch);
    if(block) solid.push([X,Z,w/2+.34,d/2+.34]);
  }
  const pot=(X,Y,Z,r,h,col)=>add(new THREE.CylinderGeometry(r,.76*r,h,12),col,X,Y+h/2,Z);
  // Limestone shell, smoked glass, open terrace with a continuous handrail.
  box(0,-.44,0,17,.43,16,stone);
  for(let i=0;i<68;i++) box(-8.375+i*.25,-.022,0,.245,.022,16,i%3?0xb28157:0x986746);
  box(0,3.62,-1.5,17,.26,13,plaster);
  box(0,0,-7.95,17,3.62,.14,plaster);
  for(const side of [-1,1]){
    for(let j=0;j<=6;j++) box(side*8.42,0,-7.9+j*2.13,.095,3.62,.085,black);
    box(side*8.42,0,-1.5,.035,3.6,12.9,0x99bdca,false,1);
    box(side*5.14,0,4.87,6.6,3.62,.04,0x99bdca,true,1);
    for(let j=0;j<4;j++) box(side*(1.84+2.17*j),0,4.87,.09,3.62,.1,black);
    box(side*8.42,0,6.4,.05,1.1,3.1,0xa6c6ce,false,1);
    box(side*8.42,1.1,6.4,.1,.07,3.1,black);
  }
  box(0,0,7.94,16.9,1.1,.045,0xa6c6ce,false,1);
  box(0,1.1,7.94,17,.07,.09,black);
  for(let i=-4;i<=4;i++) box(i*2.1,0,7.94,.06,1.1,.06,black);
  // Lift doors, call panel, illuminated reveals and slatted bedroom screen.
  box(0,0,-7.81,2.7,2.92,.22,black);
  for(const side of [-1,1]) box(side*.54,0,-7.68,1.06,2.7,.06,brass);
  box(1.23,1.2,-7.66,.1,.16,.03,0xffcc78,false,2);
  box(2,0,-5.5,.14,3.62,5,plaster,true);
  box(2,0,1.3,.14,3.62,4.8,oak,true);
  for(let i=0;i<29;i++) box(1.89,0,-1+i*.165,.09,3.6,.085,0x663f29);
  box(1.78,.99,1.32,.12,1.48,2.8,black);
  box(1.708,1.04,1.32,.03,1.38,2.7,0x1c3445);
  // Linen seating, rug, stone coffee table, books.
  box(-2,.005,1.35,5.1,.025,4.9,0xb25337);
  for(let i=0;i<14;i++) box(-4.38+i*.36,.031,1.35,.055,.009,4.7,0xecbb77);
  box(-3.9,.04,1.3,1.3,.38,4.2,sage,true);
  box(-4.44,.36,1.3,.24,.66,4.2,sage);
  for(let i=0;i<4;i++){
    box(-3.81,.42,-.245+i*1.03,1.06,.21,1,sage);
    box(-4.18,.64,-.245+i*1.03,.24,.45,.93,i%2?stone:0xdd9254);
  }
  pot(-1.47,.04,1.4,.59,.36,oak);pot(-1.47,.4,1.4,.94,.09,plaster);
  solid.push([-1.47,1.4,1.23,1.23]);
  for(let i=0;i<3;i++)box(-1.42,.49+.052*i,1.48,.54,.05,.37,[black,brass,sage][i]);
  // Kitchen with stone waterfall island, stools, pendants and espresso station.
  box(-5,0,-7.32,5.9,.98,1,oak,true);
  box(-5,.98,-7.32,6,.08,1.08,plaster);
  for(let i=0;i<8;i++){
    box(-7.6+i*.744,1.86,-7.57,.73,1.38,.58,oak);
    box(-7.6+i*.744,1.8,-7.57,.73,.04,.54,0xffcd85,false,2);
  }
  box(-6.6,1.06,-7.3,.75,.62,.51,black);
  for(let i=0;i<4;i++)pot(-5.9+i*.21,1.06,-7.1,.075,.16,plaster);
  box(-4.92,0,-4.79,4.45,1,1.22,stone,true);
  box(-4.92,1,-4.79,4.57,.09,1.49,plaster);
  for(let i=0;i<3;i++){
    const X=-6.3+i*1.38;
    pot(X,0,-3.49,.065,.72,brass);pot(X,.72,-3.49,.32,.12,black);
    pot(X,2.46,-4.79,.02,1.16,black);
    add(new THREE.SphereGeometry(.235,12,8),0xffcc87,X,2.36,-4.79,2);
  }
  // Suite, artwork, bedside lamps and music desk.
  box(5.27,0,-5.72,3.42,.44,3.94,oak,true);
  box(5.27,.44,-5.72,3.35,.34,3.86,plaster);
  box(5.27,.78,-5.04,3.43,.14,2.53,sage);
  box(5.27,.92,-4.33,3.44,.04,.68,0xba6943);
  for(const side of [-1,1]){
    box(5.27+side*.8,.78,-6.94,1.41,.22,.74,0xfff4dd);
    pot(5.27+side*2.25,0,-7,.41,.65,oak);
    pot(5.27+side*2.25,.65,-7,.22,.43,0xffbc70);
  }
  for(let i=0;i<3;i++)box(4+i*1.28,1.45,-7.81,1.14,1.67,.06,[0xcf693f,0x254c56,0xdca13b][i]);
  box(5.45,.79,3.48,3.85,.12,1,oak,true);
  for(const side of [-1,1]){
    box(5.45+side*1.65,0,3.48,.09,.8,.96,black);
    box(5.45+side*1.39,.91,3.69,.48,.72,.42,black);
  }
  box(5.45,.91,3.79,1.8,.92,.09,0x192832);
  for(let i=0;i<32;i++)box(4.39+i*.068,.91,3.19,.064,.045,.34,i%7===0?black:plaster);
  for(const X of [-7,7,-5,5]){
    pot(X,0,6.2,.48,.76,stone);
    for(let i=0;i<8;i++) add(new THREE.SphereGeometry(.16,6,6).scale(1,4,1).rotateZ(.57).rotateY(i*2.4),i%2?0x46652c:0x849458,X,1.08,6.2);
  }
  // Low media console and a stack of records under the screen.
  box(1.54,.16,1.34,.58,.42,3.64,oak,true);
  for(let i=0;i<17;i++) box(1.49,.58,.04+i*.037,.35,.32,.03,[black,brass,stone,sage][i%4]);
  box(1.48,.58,2.39,.41,.08,.65,black);
  pot(1.48,.66,2.39,.18,.022,0x383736);
  pot(1.48,.685,2.39,.045,.01,brass);
  for(const X of [-6.94,-2.73]){
    pot(X,0,3.05,.28,.07,black);
    pot(X,.07,3.05,.024,1.35,brass);
    add(new THREE.CylinderGeometry(.25,.36,.46,16),0xffdb9c,X,1.59,3.05,2);
  }
  // Listening wall with a channel of warm light, walnut shelving and framed prints.
  box(-7.2,0,1.48,.79,.14,2.66,black);
  box(-7.2,.79,1.48,.85,.09,2.66,oak,true);
  for(const z of [.18,2.78])box(-7.2,0,z,.79,.8,.06,oak);
  for(let i=0;i<3;i++){
    const z=.46+i*1.05;
    box(-8.22,1.41,z,.09,1.54,.97,black);
    box(-8.16,1.47,z,.04,1.42,.85,[0x9a3427,0x19474a,0xca8746][i]);
    add(new THREE.CylinderGeometry(.31,.31,.02,32).rotateZ(Math.PI/2),plaster,-8.13,2.42-i*.23,z);
  }
  box(-7.57,.745,1.48,.06,.04,2.53,0xffae56,false,2);
  solid.push([5.45,2.34,.57,.57],[7.69,-4.15,.61,.61],[-7.52,3.84,.67,.67]);
  const materials=[new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76}),
    new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.105,depthWrite:false}),
    new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})];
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
    mesh.receiveShadow=i===0;
    group.add(mesh);
  });
  for(const [X,Z] of [[-3,2],[-4.8,-4.5],[5,-3]]){
    const light=new THREE.PointLight(0xffca89,10,8);
    light.position.set(X,2.8,Z);group.add(light);
  }
  const undress=dressSuite(group);
  return { group,y,x,z,angle,groundAt:()=>y,
    resolve(X,Z){
      let u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c;
      for(const [a,b,w,d] of solid){
        const dx=u-a,dz=v-b;
        if(Math.abs(dx)>=w||Math.abs(dz)>=d) continue;
        if(w-Math.abs(dx)<d-Math.abs(dz)) u=a+(dx<0?-w:w);
        else v=b+(dz<0?-d:d);
      }
      u=THREE.MathUtils.clamp(u,-8,8);v=THREE.MathUtils.clamp(v,-7.25,7.48);
      return {x:x+c*u+s*v,z:z-s*u+c*v};
    },
    dispose(){undress();group.removeFromParent();for(const mesh of group.children){mesh.geometry?.dispose();mesh.material?.dispose();}}
  };
}
