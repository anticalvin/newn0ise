// Original, dimensioned CRT workstation details, drawn in metres.
// Meshes are instanced where repeated; legending uses one native texture.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const std=o=>new THREE.MeshStandardMaterial(o);
const rb=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,3,Math.min(r,Math.min(w,h,d)/2));
const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
function roundRect(path,w,h,r){
 const x=-w/2,y=-h/2;
 path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);
 path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);
 path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);path.closePath();
 return path;
}
export function makeMonitorTrim(mon,beige,beigeDark){
 const charcoal=std({color:0x292b2a,roughness:.83});
 const shell=rb(.438,.366,.338,.022),p=shell.attributes.position;
 for(let i=0;i<p.count;i++){const f=(p.getZ(i)+.169)/.338,s=.68+.32*f;p.setX(i,p.getX(i)*s);p.setY(i,p.getY(i)*(.77+.23*f)+.006*(1-f))}
 shell.computeVertexNormals();mesh(mon,shell,beige,0,.26,-.04);
 mesh(mon,rb(.456,.396,.087,.022),beige,0,.27,.175);
 mesh(mon,rb(.431,.373,.009,.004),beigeDark,0,.27,.137);
 // A rounded inward bevel and dark aperture; all geometry remains below the
 // existing curved glass and the screen centre/origin is unchanged.
 const shape=roundRect(new THREE.Shape(),.410,.321,.024);
 shape.holes.push(roundRect(new THREE.Path(),.355,.270,.016));
 const ring=new THREE.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:2,steps:1,curveSegments:12});
 mesh(mon,ring,charcoal,0,.27,.219);
 const vents=new THREE.InstancedMesh(rb(.006,.0016,.043,.0007),charcoal,24);
 const mx=new THREE.Matrix4();
 for(let i=0;i<24;i++){const z=-.015-.007*(i%6),x=(-.075+Math.floor(i/6)*.05);mx.makeTranslation(x,.437+(z+.015)*.085,z);vents.setMatrixAt(i,mx)}
 mon.add(vents);
 const slots=new THREE.InstancedMesh(rb(.003,.006,.11,.001),charcoal,12);
 for(let i=0;i<12;i++){const y=.205+(i%6)*.017,z=-.060;const x=(i<6?-1:1)*(.177+(y-.205)*.025);mx.makeTranslation(x,y,z);slots.setMatrixAt(i,mx)}
 mon.add(slots);
 mesh(mon,rb(.202,.105,.012,.006),beigeDark,0,.26,-.209);
 mesh(mon,rb(.056,.025,.005,.003),charcoal,.028,.229,-.217);
 mesh(mon,rb(.017,.011,.006,.002),charcoal,-.065,.229,-.216);
 const stand=new THREE.Mesh(new THREE.CylinderGeometry(.125,.145,.014,40),beige);stand.position.y=.007;mon.add(stand);
 mesh(mon,rb(.113,.07,.105,.013),beigeDark,0,.044,-.015);
}
// Compact ISO-style 94-key layout: real letter/numeral rows, modifiers,
// cursor island and numeric pad, instead of the old identical 5×18 buttons.
const ROWS=[
 ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'],
 ['`','1','2','3','4','5','6','7','8','9','0','-','=','Back'],
 ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
 ['Caps','A','S','D','F','G','H','J','K','L',';',"'",'Enter'],
 ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift'],
 ['Ctrl','Win','Alt','Space','Alt','Menu','Ctrl']
];
export function keyLayout(){
 const a=[],pitch=.018;
 for(let row=0;row<6;row++){
  let x=-.202;for(const label of ROWS[row]){
   const units=label==='Space'?5:label==='Back'||label==='Shift'||label==='Enter'?1.65:label==='Caps'||label==='Tab'?1.4:1;
   a.push({label,x:x+units*pitch*.5,z:-.058+row*.021,w:units*pitch-.0018,d:.017,modifier:units>1});x+=units*pitch;
  }
 }
 const nums=[['Num','/','*','-'],['7','8','9','+'],['4','5','6',''],['1','2','3','Ent'],['0','','.','']];
 for(let row=0;row<nums.length;row++)for(let col=0;col<4;col++)if(nums[row][col])a.push({label:nums[row][col],x:.116+.018*col,z:-.037+.021*row,w:.0162,d:.017,modifier:row===0});
 for(const [label,x,z] of [['↑',.081,.026],['←',.063,.047],['↓',.081,.047],['→',.099,.047]])a.push({label,x,z,w:.0162,d:.017,modifier:true});
 return a;
}
export function makeKeyboard(kb,beige,beigeDark){
 const shell=rb(.42,.026,.153,.006),p=shell.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-p.getZ(i)*.065);
 shell.computeVertexNormals();mesh(kb,shell,beige,0,.014,0);
 mesh(kb,rb(.407,.008,.138,.003),beigeDark,0,.026,-.002).rotation.x=-.065;
 const layout=keyLayout(),capGeo=rb(.0162,.009,.017,.0016);
 const capMat=std({color:0xffffff,roughness:.8,metalness:0});
 const caps=new THREE.InstancedMesh(capGeo,capMat,layout.length);
 const mx=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-.065);
 const canvas=Object.assign(document.createElement('canvas'),{width:1024,height:512}),g=canvas.getContext('2d');
 const cols=16,cw=64,ch=64,positions=[],uvs=[],index=[];
 for(let i=0;i<layout.length;i++){
  const k=layout[i],y=.032-k.z*.065;
  mx.compose(new THREE.Vector3(k.x,y,k.z),q,new THREE.Vector3(k.w/.0162,1,1));caps.setMatrixAt(i,mx);
  caps.setColorAt(i,new THREE.Color(k.modifier?0xc5bcab:0xe8e0d0));
  const tx=i%cols*cw,ty=Math.floor(i/cols)*ch;
  g.fillStyle='#393d38';g.font=(k.label.length>3?'15':'19')+'px Arial';g.textBaseline='middle';g.textAlign='center';g.fillText(k.label,tx+cw/2,ty+ch/2,cw-6);
  const hw=k.w*.43,hd=k.d*.43,n=positions.length/3;
  for(const [dx,dz,u,v] of [[-hw,-hd,0,1],[hw,-hd,1,1],[hw,hd,1,0],[-hw,hd,0,0]]){
    positions.push(k.x+dx,y+.00465-dz*.065,k.z+dz);uvs.push((tx+u*cw)/1024,1-(ty+(1-v)*ch)/512);
  }
  index.push(n,n+3,n+1,n+1,n+3,n+2);
 }
 kb.add(caps);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(index);geo.computeVertexNormals();
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 mesh(kb,geo,std({map:t,transparent:false,alphaTest:.25,roughness:1,side:THREE.DoubleSide})).userData.noCast=true;
 // Three amber status windows with a shallow molded inset.
 for(let i=0;i<3;i++)mesh(kb,rb(.005,.0015,.003,.0006),std({color:0x817953,emissive:i===0?0x70b52f:0x201a0c,emissiveIntensity:i===0?.45:0}),.141+i*.012,.031,-.061);
}
