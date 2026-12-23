// Small, original procedural stand-ins for bundled props that fail to load.
// Dimensions are metres. Geometry is generated only on error, with shared
// instanced foliage/stems and basket weave to keep the draw-call budget small.
import * as THREE from 'three';
const standard=opts=>new THREE.MeshStandardMaterial(opts);
const TAU=Math.PI*2;
function mesh(g,geo,mat,y=0){const m=new THREE.Mesh(geo,mat);m.position.y=y;g.add(m);return m;}
function lathe(g,points,mat){return mesh(g,new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),32),mat);}
function instances(g,geometry,material,matrices,colors){
 const m=new THREE.InstancedMesh(geometry,material,matrices.length);matrices.forEach((matrix,i)=>{m.setMatrixAt(i,matrix);if(colors)m.setColorAt(i,colors[i]);});
 m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;g.add(m);return m;
}
const seedRng=()=>{let s=179;return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;};
const up=new THREE.Vector3(0,1,0);
function stemMatrix(a,b,r){
 const dir=b.clone().sub(a),len=dir.length();
 return new THREE.Matrix4().compose(a.clone().lerp(b,.5),new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()),new THREE.Vector3(r,len,r));
}
function plant(g){
 const clay=standard({color:0xa56c4e,roughness:.86}),soil=standard({color:0x352820,roughness:1});
 lathe(g,[[0,0],[.109,0],[.121,.013],[.155,.202],[.166,.202],[.166,.229],[.148,.229],[.145,.214],[.141,.045],[0,.045]],clay);
 mesh(g,new THREE.CylinderGeometry(.14,.14,.013,24),soil,.208);
 const r=seedRng(),green=standard({color:0xffffff,roughness:.76,side:THREE.DoubleSide});
 // A curved lanceolate leaf with an actual raised rib and tapered silhouette.
 const v=[],idx=[];
 for(let i=0;i<=6;i++){const t=i/6,w=.5*Math.pow(Math.sin(Math.PI*t),.8);
  for(let s=-1;s<=1;s++)v.push(s*w,t,.18*Math.sin(Math.PI*t)-(s===0?0:.09*Math.sin(Math.PI*t))-.24*t*t);
  if(i<6){const n=i*3;for(let k=0;k<2;k++)idx.push(n+k,n+k+3,n+k+1,n+k+1,n+k+3,n+k+4);}
 }
 const leaf=new THREE.BufferGeometry();leaf.setAttribute('position',new THREE.Float32BufferAttribute(v,3));leaf.setIndex(idx);leaf.computeVertexNormals();
 const leaves=[],colors=[],stems=[],foliage=['#345738','#416544','#4b7048','#668451','#31533e','#597748'];
 for(let i=0;i<9;i++){
  const a=i*2.399,root=new THREE.Vector3(.016*Math.cos(a),.211,.016*Math.sin(a)),top=new THREE.Vector3(.19*Math.cos(a),.45+r()*.20,.19*Math.sin(a));
  stems.push(stemMatrix(root,top,.0035));
  for(let j=0;j<5;j++){
   const t=.25+j*.17,b=root.clone().lerp(top,t),phi=a+(j%2?.96:-.94)+(r()-.5)*.42;
   const direction=new THREE.Vector3(Math.cos(phi),.25+r()*.55,Math.sin(phi)).normalize();
   const q=new THREE.Quaternion().setFromUnitVectors(up,direction);
   q.multiply(new THREE.Quaternion().setFromAxisAngle(up,(r()-.5)*1.5));
   const size=.13+r()*.055;
   leaves.push(new THREE.Matrix4().compose(b,q,new THREE.Vector3(size*.7,size,size)));colors.push(new THREE.Color(foliage[(r()*foliage.length)|0]));
  }
 }
 instances(g,new THREE.CylinderGeometry(1,1,1,6),standard({color:0x547143,roughness:.9}),stems);
 instances(g,leaf,green,leaves,colors);
}
function basket(g){
 // Low, open woven storage basket: stepped side wall, a dark interior and
 // alternating wicker course positions give it depth, even without textures.
 const wicker=standard({color:0xffffff,roughness:.95}),inner=standard({color:0x67503a,roughness:1});
 lathe(g,[[0,0],[.15,0],[.183,.027],[.222,.256],[.205,.256],[.172,.035],[0,.035]],inner);
 const rings=[],ringColors=[],reeds=[],reedColors=[],r=seedRng();
 const colors=['#987148','#785839','#ad8758','#896945','#b69a70'];
 const cylinder=new THREE.CylinderGeometry(1,1,1,5);
 for(let row=0;row<11;row++){
  const y=.035+row*.019,rad=.183+(.222-.183)*(y/.26);
  rings.push(new THREE.Matrix4().compose(new THREE.Vector3(0,y,0),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2),new THREE.Vector3(rad,rad,rad)));
  ringColors.push(new THREE.Color(colors[row%colors.length]));
 }
 instances(g,new THREE.TorusGeometry(1,.022,5,32),wicker,rings,ringColors);
 for(let i=0;i<44;i++){const a=i*TAU/44;const p=new THREE.Vector3(.181*Math.cos(a),.03,.181*Math.sin(a)),q=new THREE.Vector3(.226*Math.cos(a),.252,.226*Math.sin(a));reeds.push(stemMatrix(p,q,.0048));reedColors.push(new THREE.Color(colors[(r()*colors.length)|0]));}
 instances(g,cylinder,wicker,reeds,reedColors);
 const rim=mesh(g,new THREE.TorusGeometry(.22,.012,8,32),standard({color:0xb79669,roughness:.86}),.257);rim.rotation.x=Math.PI/2;
}
function bin(g){
 const metal=standard({color:0x535457,metalness:.38,roughness:.58}),inside=standard({color:0x252729,roughness:.86});
 lathe(g,[[0,0],[.11,0],[.122,.012],[.153,.39],[.151,.41],[.143,.41],[.138,.025],[0,.025]],metal);
 const m=mesh(g,new THREE.CylinderGeometry(.135,.11,.015,24),inside,.035);
 const edges=[],ribs=[];
 for(const [rad,h] of [[.122,.018],[.15,.383],[.153,.406]])edges.push(new THREE.Matrix4().compose(new THREE.Vector3(0,h,0),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2),new THREE.Vector3(rad,rad,rad)));
 instances(g,new THREE.TorusGeometry(1,.04,6,32),metal,edges);
 for(let i=0;i<24;i++){const a=i*TAU/24;ribs.push(stemMatrix(new THREE.Vector3(.122*Math.cos(a),.028,.122*Math.sin(a)),new THREE.Vector3(.153*Math.cos(a),.385,.153*Math.sin(a)),.003));}
 instances(g,new THREE.CylinderGeometry(1,1,1,6),metal,ribs);
}
export function makeRoomFallback(id,h){
 const group=new THREE.Group();group.name=id+' (local stand-in)';
 if(id==='potted_plant_01')plant(group);
 else if(id==='metal_trash_can')bin(group);
 else if(id==='wicker_basket_01')basket(group);
 else return null;
 // Normalize to exactly the requested height and floor contact, the same
 // convention as the successfully imported original.
 group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(group);
 const s=h/(b.max.y-b.min.y);group.scale.setScalar(s);
 group.position.y=-b.min.y*s;
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
 return group;
}
