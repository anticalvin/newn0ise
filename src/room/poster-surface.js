// Separate physical sheets, never part of the brick albedo or normal field.
import * as THREE from 'three';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

// Millimetres, not decorative shader displacement: attached corners mostly
// hug the wall, with an asymmetric unsupported lower corner lifting a little.
export function paperLift(x,y,w,h,variant=0){
  const u=x/w+.5,v=y/h+.5,e=Math.pow(Math.abs(u-.5)*2,4);
  const curlSide=variant%2?u:1-u;
  return .0012+.0011*e*(.5+.5*Math.sin(v*7+variant))+
    .011*smooth((curlSide-.68)/.32)*smooth((.35-v)/.35);
}
export function paperGeometry(w,h,variant=0){
  const g=new THREE.PlaneGeometry(w,h,16,20),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,paperLift(p.getX(i),p.getY(i),w,h,variant));
  g.computeVertexNormals();g.computeBoundingBox();return g;
}
let shadowTex;
function contactTexture(){
  if(shadowTex)return shadowTex;
  const c=cv(96,96),g=c.getContext('2d'),d=g.createImageData(96,96);
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
    const du=Math.max(0,Math.abs(x-47.5)-39),dv=Math.max(0,Math.abs(y-47.5)-38);
    const i=(y*96+x)*4;
    d.data[i]=17;d.data[i+1]=13;d.data[i+2]=10;d.data[i+3]=Math.round(100*(1-smooth(Math.hypot(du,dv)/8)));
  }
  g.putImageData(d,0,0);shadowTex=new THREE.CanvasTexture(c);return shadowTex;
}
function paperTexture(c){
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function tag(m,idx){
  if(Number.isInteger(idx))m.userData={action:'poster',idx};
}
export function mountPoster(scene,d,canvas,idx=null){
  const t=paperTexture(canvas);
  const m=new THREE.Mesh(paperGeometry(d.w,d.h,d.variant??idx??0),new THREE.MeshStandardMaterial({map:t,color:0xfff9ef,roughness:.82,metalness:0,side:THREE.DoubleSide}));
  m.name=Number.isInteger(idx)?'Paper poster '+(idx+1):'Printed wall sheet';
  m.position.set(...d.pos);m.rotation.set(0,d.ry||0,d.rz||0);m.castShadow=m.receiveShadow=true;tag(m,idx);scene.add(m);
  // A restrained contact shadow remains in Fast mode, where shadow maps can
  // miss thin objects. It stays behind the paper and does not intercept picks.
  const s=new THREE.Mesh(new THREE.PlaneGeometry(d.w+.025,d.h+.024),new THREE.MeshBasicMaterial({map:contactTexture(),transparent:true,depthWrite:false,opacity:.72}));
  s.position.set(.003,-.004,-.002);s.userData.noCast=true;s.raycast=()=>{};m.add(s);
  // Adhesive bridges the edge of the sheet to its backing wall. Separate
  // geometry carries its own texture/material instead of baking in the print.
  const tape=new THREE.MeshStandardMaterial({color:0xd9bc8e,roughness:.93,metalness:0,transparent:true,opacity:.86,side:THREE.DoubleSide});
  for(const sx of [-1,1]){
    const tw=Math.min(.055,d.w*.13),th=.021,tx=sx*d.w*.39,ty=d.h*.49;
    const tp=new THREE.Mesh(new THREE.PlaneGeometry(tw,th,4,3),tape),p=tp.geometry.attributes.position;
    const a=sx*.34,ca=Math.cos(a),sa=Math.sin(a);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)*ca-p.getY(i)*sa+tx,y=p.getX(i)*sa+p.getY(i)*ca+ty;
      const onSheet=Math.abs(y)<=d.h/2&&Math.abs(x)<=d.w/2;
      p.setXYZ(i,x,y,onSheet?paperLift(x,y,d.w,d.h,d.variant??idx??0)+.0007:-.0005);
    }
    tp.geometry.computeVertexNormals();tp.userData.noCast=true;tag(tp,idx);m.add(tp);
  }
  return {mesh:m,canvas,tex:t,i:idx};
}
// A curated corner of independent fictional local show flyers. Originals:
// limited inks, aligned type, margins, screening and modest aged paper grain.
const designs=[
  ['#e8d9b4','#263235','#b74236','LOW ROOM','SESSION 04 / 22:00','SOUND SYSTEM'],
  ['#26355b','#ead4b3','#dc713c','AFTER','HOURS / VOL. 02','NOISE FLOOR'],
  ['#c9caaf','#173e40','#9a5a43','COAST','FIELD RECORDINGS','N0ISE EDITIONS'],
  ['#e1b945','#21251f','#9c382b','DUST','22.12 / ROOM 01','LIVE SET'],
  ['#342c29','#ead5af','#d07f51','TAPE 03','SIDE A / SIDE B','ANALOG ARCHIVE'],
  ['#e4d9cb','#a33d30','#283e53','STATIC','FREQUENCY STUDY','N0ISE PRESS'],
  ['#34464b','#e7d5ad','#d3a539','DRIFT','NIGHT SESSION','SOUND / SPACE'],
  ['#d3c8a6','#173c3e','#c34b2c','OFFSET','PRINT SERIES 07','SMALL EDITIONS']
];
export function drawFlyer(i,canvas){
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,[paper,ink,accent,title,caption,foot]=designs[i%designs.length];
  g.fillStyle='#e7dac0';g.fillRect(0,0,w,h);
  const m=w*.045;g.fillStyle=paper;g.fillRect(m,m,w-2*m,h-2*m);
  g.fillStyle=ink;g.font='bold '+Math.round(w*.036)+'px monospace';g.fillText('N0 / '+String(i+1).padStart(2,'0'),2*m,h*.11);
  g.save();g.translate(w*.5,h*.43);
  const r=w*.31;g.strokeStyle=accent;g.fillStyle=accent;g.lineWidth=w*.016;
  if(i%4===0){
    for(let k=0;k<12;k++){g.beginPath();g.ellipse(0,0,r,r*(.32+k*.052),k*.17,0,Math.PI*2);g.stroke()}
  }else if(i%4===1){
    for(let k=0;k<13;k++){const y=-r+k*r/6;g.fillRect(-r,y,(.45+.55*Math.abs(Math.sin(k*1.4)))*2*r,w*.025)}
  }else if(i%4===2){
    for(let k=0;k<7;k++){g.beginPath();g.arc(0,0,r*(1-k*.13),.4+k*.6,3.8+k*.6);g.stroke()}
  }else{
    for(let k=0;k<11;k++){g.beginPath();g.moveTo(-r,k*r/6-r);g.lineTo(r,-k*r/6+r);g.stroke()}
  }
  g.restore();
  g.fillStyle=ink;g.font='900 '+Math.round(w*.16)+'px Arial';g.fillText(title,2*m,h*.79,w-4*m);
  g.font='bold '+Math.round(w*.041)+'px monospace';g.fillText(caption,2*m,h*.86,w-4*m);
  g.font=Math.round(w*.03)+'px monospace';g.fillText(foot,2*m,h*.94,w-4*m);
  let seed=921+i*83;const d=g.getImageData(0,0,w,h),a=d.data;
  for(let j=0;j<a.length;j+=4){seed=(seed*16807)%2147483647;const n=(seed/2147483647-.5)*10;a[j]+=n;a[j+1]+=n;a[j+2]+=n}
  g.putImageData(d,0,0);
}
// Along the left wall, poster X-local points toward the back of the room.
// All left-sheet shadows lie ahead of the spray plane (-2.995), and the rest
// of the wall remains free for drawing. Sheets do not interpenetrate.
export const FLYER_LAYOUT=[
  {w:.51,h:.68,z:-2.08,y:2.43,rz:.04},
  {w:.40,h:.57,z:-1.44,y:2.51,rz:-.08},
  {w:.44,h:.66,z:-.85,y:2.40,rz:.07},
  {w:.32,h:.43,z:-2.19,y:1.76,rz:-.05},
  {w:.46,h:.70,z:-1.61,y:1.67,rz:.025},
  {w:.42,h:.63,z:-.97,y:1.60,rz:.045},
  {w:.39,h:.48,z:-1.95,y:1.05,rz:-.07},
  {w:.29,h:.40,z:-1.39,y:.92,rz:.04}
];
export function mountWallFlyers(scene,{mobile=false}={}){
  return FLYER_LAYOUT.map((d,i)=>{
    const n=mobile?256:384,c=cv(n,Math.round(n*d.h/d.w));drawFlyer(i,c);
    return mountPoster(scene,{...d,pos:[-2.991,d.y,d.z],ry:Math.PI/2,variant:i},c);
  });
}

// Right-wall collection: original, fictional graphic ephemera from one room's
// owner, not repeated stock graphics. Keep the record ledges and the owner's
// editable sheet at z=.15 clear. The little ticket near the edge of the
// "No Signal" print is the only intentional overlap.
export const RIGHT_POSTER_LAYOUT=[
  {w:.64,h:.76,z:-2.04,y:2.44,rz:-.045},
  {w:.52,h:.72,z:-1.40,y:2.48,rz:.035},
  {w:.56,h:.71,z:-.78,y:2.46,rz:-.035},
  {w:.48,h:.52,z:-.17,y:2.61,rz:.04},
  {w:.51,h:.54,z:.43,y:2.58,rz:-.035},
  {w:.72,h:.87,z:1.13,y:2.31,rz:.025},
  {w:.38,h:.67,z:1.73,y:2.42,rz:-.045},
  {w:.39,h:.51,z:-2.13,y:1.69,rz:.035},
  {w:.54,h:.64,z:-.71,y:1.32,rz:-.035},
  {w:.60,h:.66,z:1.03,y:1.47,rz:-.04},
  {w:.43,h:.73,z:1.70,y:1.49,rz:.038},
  {w:.67,h:.43,z:.13,y:.83,rz:.025},
  {w:.46,h:.58,z:.94,y:.69,rz:.045},
  {w:.48,h:.53,z:1.65,y:.67,rz:-.025},
  {w:.21,h:.13,z:1.34,y:2.01,rz:.16,layer:1}
];
const collection=[
 ['#d8cfb9','#253d43','#b3402e','TRANSMISSION','FIELD NOTES / NO. 06','01'],
 ['#ac4430','#f4ddb1','#302725','B-SIDE','LATE NIGHT RECORDS','33'],
 ['#142d30','#e0c58c','#b9a249','TIDE TABLE','SOUNDINGS • ATLANTIC','12'],
 ['#d7c941','#282a25','#b64d29','OPEN','STUDIO / 023','04'],
 ['#d2c1a6','#493039','#cc5f3b','N0BODY','THE QUIET SIGNAL','02'],
 ['#262927','#e7cfa3','#b45b3d','NO SIGNAL','TRANSMISSION ENDED','00'],
 ['#c9bca4','#a43b38','#243941','VERTICAL','FORM STUDY / 009','09'],
 ['#354d59','#e3d6b4','#cc8149','RADIO','AFTER MIDNIGHT','03'],
 ['#c8cebb','#2d4545','#ba5841','WAVELENGTH','ANALOG ARCHIVE • 5','05'],
 ['#cfbb9e','#352b29','#a53a32','FLOOR','PRINT ROOM / EDITION 8','08'],
 ['#6a3d37','#eee0bd','#c3a261','SLOW','DUSK / 22:00','22'],
 ['#ded3b5','#213431','#b74d2b','KEEP / MOVING','SIDEWALK STUDIES','17'],
 ['#26393a','#e4cea6','#b65f32','A / B','SOUND IN TWO PARTS','24'],
 ['#d5bd9a','#273f3d','#b6763d','GHOST','NOTHING TO SEE','07'],
 ['#bb733e','#302b25','#ede0b6','ADMIT ONE','ROOM 06 / 22:00','06']
];
export function drawRoomPrint(i,canvas){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,[paper,ink,accent,title,caption,no]=collection[i];
 const m=w*.06,mono=(s)=>'bold '+Math.round(w*s)+'px monospace',heavy=(s)=>'900 '+Math.round(w*s)+'px Arial',serif=(s)=>'italic '+Math.round(w*s)+'px Georgia';
 const txt=(str,x,y,size=.047,font=mono,width=w-2*m)=>{g.font=font(size);g.fillText(str,x,y,width)};
 const line=(x,y,x1,y1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()};
 g.fillStyle=paper;g.fillRect(0,0,w,h);g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=w*.0025;
 // Tight typography and deliberately varied hierarchy/layout, with a shared
 // palette grounded in warm offset paper and just two spot inks per edition.
 txt('N0ISE PRESS  /  '+no,m,h*.055,.035);line(m,h*.077,w-m,h*.077);
 const r=w*.34,cx=w*.5,cy=h*.46;
 g.save();g.translate(cx,cy);
 g.strokeStyle=accent;g.fillStyle=accent;g.lineWidth=w*.009;
 switch(i){
  case 0: // architectural radio beam
   for(let j=0;j<19;j++){const y=-h*.25+j*h*.025;line(-r,y,r*Math.sin(j*.33),h*.18)}
   g.strokeStyle=ink;g.strokeRect(-r,-h*.25,r*2,h*.5);break;
  case 1: // record sleeve
  case 12:
   g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.strokeStyle=paper;g.lineWidth=w*.002;
   for(let j=1;j<20;j++){g.beginPath();g.arc(0,0,r*j/20,0,Math.PI*2);g.stroke()}
   g.fillStyle=paper;g.beginPath();g.arc(0,0,r*.33,0,Math.PI*2);g.fill();g.fillStyle=ink;g.beginPath();g.arc(0,0,r*.065,0,Math.PI*2);g.fill();break;
  case 2: // nautical depth contour map
   for(let j=0;j<14;j++){g.beginPath();for(let k=0;k<=70;k++){const a=k*Math.PI*2/70,rr=r*(.12+j*.067)*(1+.12*Math.sin(3*a+j*.17)+.09*Math.cos(5*a));const x=Math.cos(a)*rr,y=Math.sin(a)*rr*1.1;k?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.stroke()}break;
  case 3: // typographic workshop ticket
   g.rotate(-.20);g.fillRect(-r,-h*.15,2*r,h*.3);g.fillStyle=paper;g.font=heavy(.26);g.textAlign='center';g.fillText('023',0,h*.07,1.7*r);break;
  case 4:case 13: // little n0body emblem
   g.beginPath();g.moveTo(-r*.84,r*.6);g.bezierCurveTo(-r*.8,r*.2,-r,-r*.9,0,-r*.85);g.bezierCurveTo(r,-r*.9,r*.8,r*.2,r*.84,r*.6);g.quadraticCurveTo(r*.42,r*.25,0,r*.6);g.quadraticCurveTo(-r*.42,r*.25,-r*.84,r*.6);g.fill();g.strokeStyle=paper;g.lineWidth=w*.035;
   for(const x of [-r*.34,r*.34]){line(x-r*.11,-r*.15,x+r*.11,-r*.15);line(x,-r*.26,x,-r*.04)}break;
  case 5: // monospaced TV test pattern
   for(let j=0;j<7;j++){g.fillStyle=[paper,ink,accent][j%3];g.fillRect(-r+j*2*r/7,-r,2*r/7-1,r*1.5)}
   g.strokeStyle=ink;g.strokeRect(-r,-r,2*r,2*r);g.fillStyle=accent;g.fillRect(-r,r*.61,2*r,r*.39);break;
  case 6: // strict Swiss geometry
   g.rotate(.24);for(let j=0;j<10;j++){g.fillStyle=j%2?ink:accent;g.fillRect(-r+j*r*.2,-r,r*.1,r*2)}break;
  case 7:case 8: // scope traces
   g.strokeStyle=ink;for(let j=-3;j<=3;j++)line(-r,j*r/4,r,j*r/4);
   g.strokeStyle=accent;for(let j=0;j<3;j++){g.beginPath();for(let k=0;k<100;k++){const x=-r+k/99*2*r,y=Math.sin(k*.20+j*1.6)*Math.sin(k*.045)*r*.6+j*r*.14;k?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}break;
  case 9: // half-tone print of a floorplan
   for(let j=0;j<6;j++){const a=j*r*.11;g.strokeRect(-r+a,-r+a,r*2-a*2,r*2-a*2)}
   g.fillStyle=ink;g.fillRect(-r*.3,-r*.75,r*.6,r*1.5);break;
  case 10: // setting sun, restrained editorial
   for(let j=0;j<20;j++){const y=-r+j*r*.1,x=Math.sqrt(Math.max(0,r*r-y*y));g.fillRect(-x,y,x*2,r*.045)}
   break;
  case 11: // long-format skate publication
   g.rotate(-.12);g.fillRect(-r,-h*.14,r*2,h*.28);g.fillStyle=paper;g.font=heavy(.10);g.textAlign='center';g.fillText('STREET / 17',0,h*.045,r*1.8);break;
  case 14: // small admittance stub
   g.strokeRect(-r,-h*.22,r*2,h*.44);break;
 }
 g.restore();
 g.fillStyle=ink;
 if(i===10||i===2||i===13){txt(title,m,h*.80,.14,serif)}
 else if(i===6||i===3){txt(title,m,h*.80,.18,heavy)}
 else{txt(title,m,h*.80,.145,heavy)}
 txt(caption,m,h*.89,i===14?.048:.038);g.strokeStyle=ink;line(m,h*.92,w-m,h*.92);txt('ORIGINAL EDITION   /   '+no,m,h*.965,.029);
 // Fine monochrome paper grain; no masonry or artificial aging over the art.
 let seed=1021+i*97;const d=g.getImageData(0,0,w,h),a=d.data;
 for(let j=0;j<a.length;j+=4){seed=seed*16807%2147483647;const n=(seed/2147483647-.5)*8;a[j]+=n;a[j+1]+=n;a[j+2]+=n}g.putImageData(d,0,0);
}
export function mountRightWallPosters(scene,{mobile=false}={}){
 if(mobile)return [];
 return RIGHT_POSTER_LAYOUT.map((d,i)=>{
  const n=i===5?512:d.w<.25?192:384,c=cv(n,Math.round(n*d.h/d.w));drawRoomPrint(i,c);
  // Right-wall local +Z faces into room; the layered ticket is set forward
  // beyond the largest achievable curl of its supporting print.
  return mountPoster(scene,{...d,pos:[2.995-(d.layer||0)*.017,d.y,d.z],ry:-Math.PI/2,variant:i},c);
 });
}
