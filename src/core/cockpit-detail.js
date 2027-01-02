// Compact original dashboard fittings. Dimensions are in the car's own
// metres and all parts stay within the low dashboard/cluster envelope. No collision,
// seating, controls, brand or external texture is involved.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const rad=Math.PI/180,MAX=240;
export function speedNeedleAngle(mps){
  const kph=Number.isFinite(mps)?Math.abs(mps)*3.6:0;
  return (-45+270*Math.min(1,kph/MAX))*rad;
}
const FONT={'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'4':['101','101','111','001','001'],'6':['111','100','111','101','111'],'8':['111','101','111','101','111']};
export function cockpitDetails(dims,ground=-.8){
  const base=new THREE.Group();base.name='Dashboard instrumentation';
  const pieces=[],put=(g,c)=>{g=g.index?g.toNonIndexed():g;const a=g.attributes.position,n=a.count,color=new THREE.Color(c),rgb=new Float32Array(n*3);for(let i=0;i<n;i++)color.toArray(rgb,i*3);g.setAttribute('color',new THREE.BufferAttribute(rgb,3));pieces.push(g);};
  const box=(w,h,d,x,y,z,c,rz=0)=>put(new THREE.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),c);
  const disc=(r,depth,x,y,z,c)=>put(new THREE.CylinderGeometry(r,r,depth,24).rotateX(Math.PI/2).translate(x,y,z),c);
  const z=dims.cabin[1]-.46,y=dims.belt+ground-.01,driver=-.40,gy=y+.105;
  // Recessed silver-edged speedometer is actual dimensional geometry:
  // housing, black face, raised perimeter tick marks and printed original numerals.
  put(new RoundedBoxGeometry(.172,.143,.078,1,.016).translate(driver,gy-.005,z+.009),0x222728);
  disc(.063,.018,driver,gy,z-.030,0x777c7d);
  disc(.057,.016,driver,gy,z-.040,0x202528);
  for(let i=0;i<=12;i++){
    const a=(-45+270*i/12)*rad,L=i%3===0?.009:.0045,r=.051-L/2;
    box(L,.0018,.0014,driver+Math.cos(a)*r,gy+Math.sin(a)*r,z-.049,0xd7dbd8,a);
  }
  // Five real numerical markings on the dial; printed miniature strokes
  // use no texture uploads and aren't a HUD overlay.
  function text(s,x,y0){const u=.00145,w=s.length*4*u-u;let col=0;for(const n of s){const rows=FONT[n];for(let row=0;row<5;row++)for(let j=0;j<3;j++)if(rows[row][j]==='1')put(new THREE.PlaneGeometry(u*.85,u*.85).rotateY(Math.PI).translate(x+w/2-(col+j+.5)*u,y0+(2-row)*u,z-.049),0xe0e3df);col+=4;}}
  for(const v of [0,60,120,180,240]){const a=(-45+270*v/MAX)*rad;text(String(v),driver+Math.cos(a)*.035,gy+Math.sin(a)*.035);}
  // Two centre vents with dark recessed wells and a separate set of louvers.
  // The air vents and climate buttons are passive decorative fixtures; only
  // the speed needle reflects a live value.
  const vent=(x,w)=>{box(w,.067,.028,x,y+.011,z-.010,0x303437);box(w-.012,.053,.021,x,y+.011,z-.025,0x111516);for(let i=0;i<4;i++)box(w-.026,.004,.014,x,y-.005+i*.011,z-.035,0x353a3d);box(.010,.022,.013,x,y+.005,z-.044,0x34393c);};
  vent(-.092,.147);vent(.092,.147);vent(Math.min(.52,dims.W*.31),.16);
  const cy=y-.085;box(.338,.066,.025,0,cy,z-.014,0x33383a);box(.105,.024,.009,-.08,cy+.006,z-.031,0x161c20);
  for(const x of [.025,.082,.134])disc(.019,.016,x,cy,z-.035,0x3a3f40);
  for(const x of [-.135,-.105,-.075,-.045])box(.017,.009,.01,x,cy-.014,z-.033,0x4f5351);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.12});
  const fixture=new THREE.Mesh(mergeGeometries(pieces),mat);fixture.name='Dashboard vents and gauge';base.add(fixture);pieces.forEach(g=>g.dispose());
  const needleMat=new THREE.MeshStandardMaterial({color:0xb94d35,roughness:.58});
  const needle=new THREE.Mesh(new THREE.BoxGeometry(.045,.004,.003).translate(.015,0,0),needleMat);
  needle.name='Road speed needle';needle.position.set(driver,gy,z-.054);needle.rotation.z=speedNeedleAngle(0);base.add(needle);
  return {root:base,needle,mats:[mat,needleMat],setSpeed(mps){needle.rotation.z=speedNeedleAngle(mps);}};
}
