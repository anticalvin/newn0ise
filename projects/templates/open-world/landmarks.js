// Authored silhouettes anchored to OSM footprints. Decorative dimensions are
// approximations. Mesh and material lifetimes follow their streaming tile.
import * as THREE from 'three';
import { built } from './builtsurface.js';
export const ICONS = new Map([
  [759354705,'Ponte Tower'],[25636797,'Durban City Hall'],[158441581,'Waterfront Clock Tower'], [62930800,'Hillbrow Tower'], [172893308,'Moses Mabhida Stadium']
]);
const stone=0xc7bda7, cream=0xfff4d4, red=0xae3426, steel=0x596777, glass=0x274253;
export function landmark(tile,b) {
  if(!ICONS.has(b.id))return;
  const root=new THREE.Group(), cache=new Map();
  const xs=b.p.filter((_,i)=>i%2===0), zs=b.p.filter((_,i)=>i%2===1);
  const x=(Math.min(...xs)+Math.max(...xs))/20, z=(Math.min(...zs)+Math.max(...zs))/20;
  root.name=ICONS.get(b.id);
  root.position.set(x,tile.hf.at(x,z),z);
  tile.group.add(root);
  function mesh(geo,color,y=0,X=0,Z=0){
    if(!cache.has(color)){
      const m=built(new THREE.MeshStandardMaterial({color:color===glass?0x1b3346:color,roughness:color===glass?.24:.7,metalness:color===glass?.48:.1}));
      cache.set(color,m);(tile.iconMats ||= []).push(m);
    }
    const o=new THREE.Mesh(geo,cache.get(color));
    o.position.set(X,y,Z);o.castShadow=o.receiveShadow=true;
    root.add(o);tile.meshes.push(o);return o;
  }
  const drum=(r1,r2,y,h,c,n=32)=>mesh(new THREE.CylinderGeometry(r2,r1,h,n),c,y+h/2);
  const rod=(a,d,r,c)=>{
    const v=d.clone().sub(a),m=mesh(new THREE.CylinderGeometry(r,r,v.length(),6),c);
    m.position.lerpVectors(a,d,.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  };
  if(b.id===759354705){
    // Hollow cylindrical shaft, recessed bands of glazing and a crown.
    const radius=(Math.max(...xs)-Math.min(...xs))/20;
    const profile=[];
    const point=(r,y)=>profile.push(new THREE.Vector2(r,y));
    point(radius,-5);
    for(let i=0;i<54;i++){
      const y=i*3;
      point(radius,y);point(radius,y+.62);point(radius-.58,y+.65);point(radius-.58,y+2.95);
    }
    point(radius,162);point(radius*.44,162);point(radius*.44,0);
    const shell=new THREE.LatheGeometry(profile,64);
    const colors=[];
    for(let i=0;i<shell.attributes.position.count;i++){
      const j=i%profile.length;
      const tone=new THREE.Color(j>profile.length-3?steel:j%4===3||j%4===0?glass:stone);
      colors.push(tone.r,tone.g,tone.b);
    }
    shell.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const body=mesh(shell,0xffffff);
    body.material.vertexColors=true;
    mesh(new THREE.CylinderGeometry(radius+.2,radius+.2,10,64,1,true),red,167);
    mesh(new THREE.RingGeometry(radius*.44,radius+.3,64),cream,172).rotation.x=-Math.PI/2;
  } else if(b.id===25636797){
    // A sandstone civic block with a domed drum and paired portico columns.
    root.rotation.y=.21;
    const box=(w,h,d,y,c,X=0,Z=0)=>mesh(new THREE.BoxGeometry(w,h,d),c,y,X,Z);
    box(111,24,69,8,stone);
    box(114,1.4,72,20,cream);
    box(110,2,68,21.5,steel);
    for(const side of [-1,1]){
      box(101,12,1,11,glass,0,side*34.6);
      for(let i=-9;i<=9;i++)box(1.6,15,2,11,cream,i*5.45,side*35.5);
      box(38,2,10,18,cream,0,side*38);
      for(const X of [-16,-13,-7,-4,4,7,13,16])
        mesh(new THREE.CylinderGeometry(.82,1,16,12),cream,9,X,side*41);
    }
    drum(18,17,22,7,cream);drum(17.6,17.6,29,1,stone);
    mesh(new THREE.SphereGeometry(16,32,14,0,Math.PI*2,0,Math.PI/2),0x497973,30);
    drum(3.6,3.2,45,4,cream);drum(3.8,0,49,5,0x497973);
  } else if(b.id===62930800){
    drum(11,7,-4,184,stone);
    drum(7,17,177,6,cream);
    for(let i=0;i<6;i++){
      drum(16,16,183+4*i,3,glass);
      drum(17,17,186+4*i,1,cream);
    }
    drum(16,9,207,5,steel);
    drum(6,3,212,19,stone);
    for(let i=0;i<8;i++)drum(2.4-i*.24,2.16-i*.24,231+i*4.75,4.75,i%2?red:cream,12);
    for(let i=0;i<3;i++)drum(8,8,148+9*i,1.4,steel);
  } else if(b.id===158441581){
    drum(4.9,4.5,-2,16,red,8);
    for(const y of [3,8,13,14])drum(5,5,y,.32,cream,8);
    drum(5.25,0,14.3,4.2,steel,8);
    drum(.11,.08,18,3.5,cream,8);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/8, axis=new THREE.Vector3(Math.sin(a),0,Math.cos(a));
      const at=(r,y)=>axis.clone().multiplyScalar(r).setY(y);
      const clock=mesh(new THREE.CircleGeometry(1.34,32),cream);
      clock.position.copy(at(4.36,10.7));clock.rotation.y=a;
      const origin=at(4.41,10.7);
      rod(origin,at(4.41,11.7),.07,glass);
      rod(origin,origin.clone().add(new THREE.Vector3(.7*Math.cos(a),-.25,-.7*Math.sin(a))),.08,glass);
      for(const y of [1.5,5.7])mesh(new THREE.BoxGeometry(1.45,2.1,.25),glass,y,axis.x*4.48,axis.z*4.48).rotation.y=a;
    }
  } else {
    // The mapped polygon is the arch, not a wall across the pitch.
    root.rotation.y=-.31;
    const ring=(r,h,y,c)=>{
      const o=mesh(new THREE.CylinderGeometry(r,r*.94,h,64,1,true),c,y);
      o.scale.z=1.29;o.material.side=THREE.DoubleSide;
    };
    ring(109,31,13,stone);ring(110,8,25,glass);ring(111,3,31,cream);
    const canopy=mesh(new THREE.RingGeometry(73,112,64),cream,33);
    canopy.rotation.x=-Math.PI/2;canopy.scale.y=1.29;
    const pitch=mesh(new THREE.PlaneGeometry(74,113),0x538653,1);
    pitch.rotation.x=-Math.PI/2;
    for(const side of [-1,1]){
      const start=side===1?0:.48, pts=[];
      for(let i=0;i<=40;i++){
        const u=start+(1-start)*i/40;
        pts.push(new THREE.Vector3(side*48*Math.max(0,(u-.48)/.52),106*Math.sin(Math.PI*u),350*(u-.5)));
      }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,3.6,10,false),cream);
      for(let i=0;i<=14;i++){
        const u=.15+.7*i/14, angle=(u-.5)*Math.PI;
        const anchor=new THREE.Vector3(side*48*Math.max(0,(u-.48)/.52),106*Math.sin(Math.PI*u),350*(u-.5));
        rod(anchor,new THREE.Vector3(side*102*Math.cos(angle),33,132*Math.sin(angle)),.22,steel);
      }
    }
  }
  return root;
}
