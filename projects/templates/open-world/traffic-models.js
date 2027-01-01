// One instanced batch per silhouette. Paint is instance-tinted, trim stays fixed.
import * as THREE from 'three';
import {finishCar,bodyOf} from './carfinish.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function trafficModel(bus,lamps=false) {
  const pieces = [];
  const add = (geo,colour) => {
    const n=geo.attributes.position.count, rgb=new THREE.Color(colour ?? 0xffffff);
    const colors=new Float32Array(n*3);
    for(let i=0;i<n;i++) rgb.toArray(colors,i*3);
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geo.setAttribute('paintMask',new THREE.BufferAttribute(new Float32Array(n).fill(colour==null?1:0),1));
    pieces.push(geo);
  };
  const box=(w,h,d,x,y,z,c)=>add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
  const glass=0x263645, rubber=0x242226, alloy=0xbbafa0;
  const length=bus?4.85:4.1, end=length/2, roof=bus?2.12:1.47;
  box(1.8,.68,length,0,.65,0);
  const cabin=new THREE.BoxGeometry(1.69,roof-1,bus?4.62:2.75);
  const pos=cabin.attributes.position;
  for(let i=0;i<pos.count;i++) if(pos.getY(i)>0){
    pos.setX(i,pos.getX(i)*(bus?.96:.85));
    pos.setZ(i,pos.getZ(i)*(bus?.97:.73));
  }
  cabin.computeVertexNormals();
  add(cabin.translate(0,(1+roof)/2-.02,bus?0:-.21),glass);
  box(bus?1.68:1.49,.105,bus?4.55:2.12,0,roof,bus?0:-.21);
  for(const side of [-1,1]){
    for(const z of (bus?[-2.19,-1.2,-.22,.8,2.19]:[-1.29,-.24,.83]))
      box(.112,roof-.96,.086,side*(bus?.82:.78),(.96+roof)/2,z);
    box(1.83,.14,.14,0,.4,end*side,rubber);
    box(.46,.14,.03,0,.56,(end+.019)*side,0xeee6cb);
    box(.17,.12,.22,side*.95,1.06,bus?1.82:1.01,rubber);
    box(.37,.17,.05,.65*side,.78,end,0xffefbb);
    box(.32,.18,.05,.68*side,.8,-end,0xc53523);
    if(bus){
      box(.03,.12,4.82,.906*side,.78,0,0xd89b19);
      box(.03,.045,4.82,.906*side,.88,0,0x306754);
    }
    for(const z of [-1,1]){
      const wheel=(r,w,x,c)=>add(new THREE.CylinderGeometry(r,r,w,10).rotateZ(Math.PI/2).translate(x*side,.35,z*(end-.73)),c);
      wheel(.33,.24,.835,rubber);
      wheel(.18,.025,.96,alloy);
    }
  }
  box(.84,.21,.045,0,.79,end,rubber);
  const geometry=mergeGeometries(pieces);
  return {geometry,material:paintMaterial(lamps)};
}
function paintMaterial(lamps=false,own=null){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.14});
  material.onBeforeCompile=sh=>{
    sh.vertexShader='attribute float paintMask;\n'+sh.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=mix(color.rgb,vColor.rgb,paintMask);\n#endif');
  };
  return finishCar(material,'fleet',lamps,own&&bodyOf(own));
}

import {trafficGeometry} from '../../../src/core/carmodel.js';
// Normalised CC0 Car Kit vertices, followed by paint/colour and triangle indices.
import kit from '../../../assets/core/kenney/car-kit/traffic.json' with {type:'json'};
export const bodies={
  sedan:['sedan',1.71,1.4,4.46], sports:[null,1.88,1.26,4.44],
  bakkie:['truck',1.8,1.79,5.17], van:[null,1.98,2.4,5.4],
  citi:[null,1.62,1.41,3.8], cross:[null,1.84,1.61,4.4], estate:[null,1.84,1.5,4.85], mpv:[null,1.84,1.76,4.68], exec:[null,1.88,1.46,5.02], dcab:[null,1.88,1.82,5.36], courier:[null,2,2.57,5.8],
  truck:[null,2.24,3.1,7.2], taxi:[null,1.88,2.3,5.36], cashvan:[null,1.98,2.36,5.43], police:[null,1.75,1.58,4.58], policevan:[null,1.84,1.99,5.2], hatch:[null,1.76,1.46,4.02], suv:[null,1.88,1.7,4.56], metro:[null,1.82,1.44,4.62], karoogt:[null,1.76,1.26,4.5], kewer:[null,1.58,1.5,4.05], ouma:[null,1.84,1.44,4.85]
};
export function fleetModel(id,lamps=false,distant=false,nearGeometry=null){
  const [name,w,h,l]=bodies[id], own={citi:'citi',cross:'cross',estate:'estate',mpv:'mpv',exec:'exec',dcab:'dcab',courier:'courier',sedan:'saloon',sports:'sports',taxi:'minibus',bakkie:'bakkie',cashvan:'cashvan',police:'police',policevan:'policevan',hatch:'hatch',suv:'suv',metro:'metro',van:'panelvan',truck:'boxtruck',karoogt:'fastback',kewer:'beetle',ouma:'finned'}[id];
  if(own){
    const geometry=trafficGeometry(own,distant);
    if(distant&&nearGeometry){ // keep extents and contact frame through the LOD handoff
      geometry.computeBoundingBox();nearGeometry.computeBoundingBox();
      const from=geometry.boundingBox,to=nearGeometry.boundingBox,s=to.getSize(new THREE.Vector3()).divide(from.getSize(new THREE.Vector3())),c=from.getCenter(new THREE.Vector3());
      geometry.translate(-c.x,-c.y,-c.z).scale(s.x,s.y,s.z);const t=to.getCenter(new THREE.Vector3());geometry.translate(t.x,t.y,t.z);geometry.computeBoundingBox();geometry.computeBoundingSphere();
    }
    return {geometry,material:paintMaterial(lamps,own)};
  }
  if(!name)return trafficModel(true,lamps);
  const [v,faces]=kit[name],geometry=new THREE.BufferGeometry();
  const pos=[],colors=[],mask=[],color=new THREE.Color();
  for(let i=0;i<faces.length;i+=4){
    const paint=faces[i]<0;
    color.setHex(paint?0xffffff:faces[i]);
    for(let j=1;j<=3;j++){
      const k=faces[i+j]*3;
      pos.push(w*v[k]/1000,h*v[k+1]/1000,l*v[k+2]/1000);
      colors.push(color.r,color.g,color.b);mask.push(+paint);
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('paintMask',new THREE.Float32BufferAttribute(mask,1));
  geometry.computeVertexNormals();
  return {geometry,material:paintMaterial(lamps)};
}
