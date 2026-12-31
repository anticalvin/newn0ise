// Original late-80s cross-laced alloy, shared visual geometry for native player
// and traffic variants. The existing physics radius/track/pivots stay authoritative.
import * as THREE from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const periodSaloon=p=>p.modern==='saloon'&&p.name==='Gusheshe'&&!p.livery;
export function periodWheelParts(r,side,detail=true,crossLaced=true){
 const out=[],add=(g,color,kind)=>out.push({g,color,kind});const n=detail?(crossLaced?32:24):12;
 const points=(detail?[[.62,-.115],[.83,-.115],[.94,-.103],[1,-.068],[1,.068],[.94,.103],[.83,.115],[.62,.115],[.62,-.115]]:[[.62,-.115],[.9,-.11],[1,-.07],[1,.07],[.9,.11],[.62,.115],[.62,-.115]]).map(([v,x])=>new THREE.Vector2(v*r,x));
 add(new THREE.LatheGeometry(points,n).rotateZ(Math.PI/2),0x121416,'tyre');
 const x=side*.105,disc=(rr,wide,offset,color)=>add(new THREE.CylinderGeometry(rr,rr,wide,n).rotateZ(Math.PI/2).translate(x+side*offset,0,0),color,'rim');
 disc(r*.73,.021,-.025,0x25292d);disc(r*.18,.035,.005,0x92989c);
 add(new THREE.TorusGeometry(r*.705,.012,detail?6:4,n).rotateY(Math.PI/2).translate(x+side*.01,0,0),0xc3c8c9,'rim');
 const count=detail?(crossLaced?12:5):6,from=r*.20,to=r*.675;
 for(let j=0;j<count;j++){const a=j*Math.PI*2/count;for(const bend of [-1,1]){if((!detail||!crossLaced)&&bend===-1)continue;const b=a+(crossLaced?bend*.23:.1);const y0=Math.cos(a)*from,z0=Math.sin(a)*from,y1=Math.cos(b)*to,z1=Math.sin(b)*to,dy=y1-y0,dz=z1-z0;
  add(new THREE.BoxGeometry(.023,Math.hypot(dy,dz),detail?(crossLaced?.023:.066):.034).rotateX(Math.atan2(dz,dy)).translate(x+side*(crossLaced&&detail?bend*.004:0),(y0+y1)/2,(z0+z1)/2),0xaeb5b7,'rim');}}
 if(detail)for(let i=0;i<4;i++){const t=i*Math.PI/2;add(new THREE.CylinderGeometry(.012,.012,.012,8).rotateZ(Math.PI/2).translate(x+side*.025,Math.cos(t)*r*.135,Math.sin(t)*r*.135),0xc4c9ca,'rim');}
 const groups=new Map();for(const part of out){const k=part.kind+':'+part.color;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(part);}return [...groups.values()].map(group=>{if(group.length===1)return group[0];const g=mergeGeometries(group.map(o=>o.g));for(const o of group)o.g.dispose();return {...group[0],g};});
}
