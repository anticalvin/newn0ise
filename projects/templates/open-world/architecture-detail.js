import { FIXTURE } from './fixture-surface.js';
// Near facade/roof fittings: genuine, shallow relief around the existing window
// shader, without moving a footprint, glass plane, door, roof or collision mesh.
// Separate geometry, bounded per chunk, omitted at mid/far LOD. Dimensions derive
// from the facade's actual wall bay coordinates, not a generic facade stamp.
import * as THREE from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Exactly representable integer arithmetic mirrored in finish.js GLSL. Only the
// opening presence/width/height uses this, not the window colour/lighting decor.
export function openingSeeds(bay,row,sd){const k=Math.floor(Math.fround(sd)*611+.001),a=((bay+1)*131+(row+1)*57+k*137)%1021;const h=(a*a*13+a*71+19)%1021;return[h/1021,((h*263+k*41+37)%1021)/1021];}
export function openingSpec(style,bay,row,bays,h,sd,door,quiet){
 const rows=style===8?1:Math.max(1,Math.floor(h/3.25+.5)),H=Math.max(.4,h/rows),[seed,seed2]=openingSeeds(bay,row,sd);let hw=.72,lo=.95,hi=2.3,open=true;
 if(style===0){hw=9;lo=.92;hi=H-.62;}else if(style===1){hw=9;lo=-1;hi=H+1;}else if(style===2){hw=.50+.12*sd;lo=.72;hi=Math.min(H-.42,2.62);}else if(style===3){hw=.74+.22*sd;lo=.9;hi=2.42;}else if(style===4){hw=1.06;lo=.42;hi=H-.40;}else if(style===5){hw=1.12;lo=.06;hi=2.38;open=seed>.12;}else if(style===6){hw=seed>.6?1.02:.62;lo=seed2>.8?1.35:.92;hi=2.18;open=seed>.18;}else if(style===8){hw=.46+.10*sd;lo=1.55;hi=Math.max(3,Math.min(H-.7,2.4+H*.42));open=H>3.9;}else{hw=.95;lo=H-1.35;hi=H-.55;open=bay%3===0;}
 const shop=rows>=3&&row===0&&style!==6&&style!==7&&!quiet,entry=door&&row===0&&bay===Math.floor(bays*.5);if(shop){hw=1.36;lo=.34;hi=H-.98;open=true;}if(entry){hw=style===6||rows<3?.52:.92;lo=0;hi=2.18;open=true;}
 if(style!==1)hi=Math.min(hi,h-.55-row*H);hi=Math.min(hi,H);lo=Math.max(0,lo);open=open&&hi>lo+.3;return{rows,H,hw,lo,hi,open,entry,shop};
}
const rgb=c=>c.isColor?c:new THREE.Color(c),tint=(c,k)=>rgb(c).clone().multiplyScalar(k);
export class ArchitectureDetail {
 constructor(maxTriangles=20000){this.max=Math.max(0,Math.min(80000,maxTriangles|0));this.count=0;this.facadeCount=0;this.roofCount=0;this.stats={windows:0,bands:0,plant:0,accessPanels:0,blockedPanels:0,triangles:0};this.pos=[];this.nor=[];this.col=[];this.fac=[];this.base=[];this.style=[];this.index=[];this.walls=[];this.roofSamples=[];}
 room(n){return this.count+n<=this.max;}
 quad(P,n,c,base,sd,mark=1){if(!this.room(2))return false;const q=this.pos.length/3,cc=rgb(c);for(const p of P){this.pos.push(...p);this.nor.push(...n);this.col.push(cc.r,cc.g,cc.b);this.fac.push(0,0,0,mark);this.base.push(base);this.style.push(0,sd);}const [a,b,e]=P,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=e[0]-a[0],vy=e[1]-a[1],vz=e[2]-a[2];if((uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]>=0)this.index.push(q,q+1,q+2,q,q+2,q+3);else this.index.push(q,q+2,q+1,q,q+3,q+2);this.count+=2;return true;}
 // Wall-local frame coordinates: forward is the facade normal, y is true height.
 mapper(w){return (u,y,d=0)=>[w.ax+w.tx*u+w.nx*d,y,w.az+w.tz*u+w.nz*d];}
 box(w,u0,u1,y0,y1,d0,d1,c,mark=w.finish??1){if(!this.room(10)||u1-u0<.007||y1-y0<.007)return false;const P=this.mapper(w),N=[w.nx,0,w.nz],T=[w.tx,0,w.tz],dark=tint(c,.83);this.quad([P(u0,y0,d1),P(u1,y0,d1),P(u1,y1,d1),P(u0,y1,d1)],N,c,w.gmin,w.sd,mark);this.quad([P(u0,y1,d0),P(u1,y1,d0),P(u1,y1,d1),P(u0,y1,d1)],[0,1,0],c,w.gmin,w.sd,mark);this.quad([P(u0,y0,d0),P(u1,y0,d0),P(u1,y0,d1),P(u0,y0,d1)],[0,-1,0],dark,w.gmin,w.sd,mark);this.quad([P(u0,y0,d0),P(u0,y0,d1),P(u0,y1,d1),P(u0,y1,d0)],T.map(x=>-x),c,w.gmin,w.sd,mark);this.quad([P(u1,y0,d0),P(u1,y0,d1),P(u1,y1,d1),P(u1,y1,d0)],T,c,w.gmin,w.sd,mark);return true;}
 ring(w,center,y0,y1,hw,c,style){const mark=style===0||style===1?FIXTURE.PAINT:FIXTURE.MASONRY;const b=.065+(style===2?.025:0),d=style===4?.17:style===6?.085:.115;if(!this.room(30))return false;
 const P=this.mapper(w),N=[w.nx,0,w.nz],T=[w.tx,0,w.tz],outer=[[center-hw-b,y0-b],[center+hw+b,y0-b],[center+hw+b,y1+b],[center-hw-b,y1+b]],inner=[[center-hw+.01,y0+.01],[center+hw-.01,y0+.01],[center+hw-.01,y1-.01],[center-hw+.01,y1-.01]],ns=[[0,-1,0],T,[0,1,0],T.map(x=>-x)];
 for(let i=0;i<4;i++){const j=(i+1)%4,a=outer[i],b2=outer[j],e=inner[j],f=inner[i],at=(p,z)=>P(p[0],p[1],z);this.quad([at(a,d),at(b2,d),at(e,d),at(f,d)],N,c,w.gmin,w.sd,mark);this.quad([at(a,.004),at(b2,.004),at(b2,d),at(a,d)],ns[i],c,w.gmin,w.sd,mark);this.quad([at(f,.004),at(e,.004),at(e,d),at(f,d)],ns[i].map(v=>-v),tint(c,.68),w.gmin,w.sd,mark);}
 // Separate solid sill nose with a shadowed underside; never on a doorway.
 if(y0-w.gb>.52&&style!==5)this.box(w,center-hw-b-.035,center+hw+b+.035,y0-b-.038,y0-b+.008,.004,d+.058,tint(c,1.04),mark);this.stats.windows++;return true;
 }
 queue(w){if(w.L>2.4&&w.h>2.8&&w.style!==8&&w.bays>0)this.walls.push(w);}
 // Buildings are visited in rounds (one wall per structure, then next) so a long
 // tower can't consume the whole chunk. Real roadway-facing walls win the first
 // round; capped upper storeys are intentionally kept in the existing shader.
 finishWindows(){const by=new Map();for(const w of this.walls){if(!by.has(w.id))by.set(w.id,[]);by.get(w.id).push(w);}const groups=[...by.values()];for(const g of groups)g.sort((a,b)=>(b.street-a.street)||b.L-a.L);const spent=new Map();for(let k=0;k<3;k++)for(const g of groups){const w=g[k];if(!w||!this.room(34))continue;const left=400-(spent.get(w.id)||0);if(left<30)continue;const before=this.count;this.wall(w,left);spent.set(w.id,(spent.get(w.id)||0)+this.count-before);}}
 wall(w,budget){const {style:st,bays,h,L,gb}=w,bw=L/bays,first=openingSpec(st,0,0,bays,h,w.sd,w.door,w.quiet),H=first.H;const c=st===2||st===6?new THREE.Color(w.sd>.7?0x665749:0xd3cfc1):st===0||st===1?new THREE.Color(0x44484c):st===3?new THREE.Color(0xa79b89):tint(w.wc,.85);const start=this.count;
 // Continuous glazing forms get expressed mullions and slim spandrels, not
 // oversized square picture frames that would obscure their actual glass.
 if(st===0||st===1){for(let r=1;r<Math.min(6,first.rows);r++){if(this.count-start+20>budget||!this.room(20))break;const y=gb+r*H,lo=st===1?y+.70:y+.90,hi=st===1?y+H-.045:y+H-.62;if(hi>gb+h-.45||hi<=lo)continue;this.box(w,.12,L-.12,lo-.035,lo+.02,.004,.10,c,FIXTURE.PAINT);this.box(w,.12,L-.12,hi-.025,hi+.026,.004,.08,c,FIXTURE.PAINT);this.stats.bands++;if(r<4)for(let b=1;b<bays;b++){if(this.count-start+10>budget||!this.room(10))break;const u=b*bw;this.box(w,u-.029,u+.029,lo,hi,.004,.075,c,FIXTURE.PAINT);}}return;}
 // Industrial clerestories keep their simple ribbed cladding. For them the
 // small raised edge is enough; no invented apartment balconies or windows.
 const rows=st===6?Math.min(2,first.rows):Math.min(4,first.rows),startRow=st===6||first.rows<2?0:1;
 for(let r=startRow;r<rows;r++)for(let b=0;b<bays;b++){
  if(this.count-start+34>budget||!this.room(34))return;const spec=openingSpec(st,b,r,bays,h,w.sd,w.door,w.quiet);if(!spec.open||spec.entry||spec.shop||(r===0&&spec.lo<.72))continue;
  const hw=spec.hw*bw/2.95;if(hw>bw*.5-.13||hw<.18)continue;const y0=gb+r*H+spec.lo,y1=gb+r*H+spec.hi;if(y0<w.bottom+.25||y1>gb+h-.40)continue;
  this.ring(w,(b+.5)*bw,y0,y1,hw,c,st);
 }
 }
 roofPlant(w){if(!this.room(100)||this.roofCount+100>this.max*.24)return;const {x,z,tx,tz,width,depth,top,height,big,gmin,sd}=w, nx=tz,nz=-tx;const front={ax:x-tx*width*.5-nx*depth*.5,az:z-tz*width*.5-nz*depth*.5,tx,tz,nx:-nx,nz:-nz,gmin,sd};const paint=new THREE.Color(big?0xa9a39a:0x7d858b),dark=new THREE.Color(0x333a40),metal=new THREE.Color(0x737b80);const before=this.count;
 // Existing mechanical body remains. Small cap rim/vent frame and actual
 // separated louver blades are attached to its side; no roof footprint change.
 if(big){const sides=[{...front,L:width,side:0},{ax:x+tx*width*.5+nx*depth*.5,az:z+tz*width*.5+nz*depth*.5,tx:-tx,tz:-tz,nx,nz,gmin,sd,L:width,side:1},{ax:x+tx*width*.5-nx*depth*.5,az:z+tz*width*.5-nz*depth*.5,tx:nx,tz:nz,nx:tx,nz:tz,gmin,sd,L:depth,side:2},{ax:x-tx*width*.5+nx*depth*.5,az:z-tz*width*.5+nz*depth*.5,tx:-nx,tz:-nz,nx:-tx,nz:-tz,gmin,sd,L:depth,side:3}];
 const clear=f=>{const u=f.L*.42;for(const lat of [-.44,0,.44])for(const d of [.35,.8,1.3]){const xx=f.ax+f.tx*(u+lat)+f.nx*d,zz=f.az+f.tz*(u+lat)+f.nz*d;if(w.inside&&!w.inside(xx,zz))return false;if((w.occupied||[]).some(o=>Math.hypot(o[0]-x,o[1]-z)>.01&&Math.hypot(o[0]-xx,o[1]-zz)<o[2]+.24))return false;}return true;};const door=sides.find(clear);
 if(door){const half=clamp(door.L*.125,.36,.49),a=door.L*.42-half,b=door.L*.42+half;this.box(door,a,b,top+.06,top+Math.min(2.05,height-.12),.003,.036,dark,FIXTURE.RECESS);this.box(door,a+.045,b-.045,top+.10,top+Math.min(1.99,height-.17),.039,.052,paint,FIXTURE.PAINT);this.box(door,b-.11,b-.08,top+.85,top+.98,.052,.076,metal,FIXTURE.METAL);this.stats.accessPanels++;}else this.stats.blockedPanels++;}
 else {const u0=width*.12,u1=width*.88,y0=top+height*.24,y1=top+height*.82;this.box(front,u0,u1,y0,y1,.003,.026,dark,FIXTURE.RECESS);for(let i=0;i<5;i++){const y=y0+(y1-y0)*(i+.5)/5;this.box(front,u0+.035,u1-.035,y-.02,y+.018,.027,.063,metal,FIXTURE.METAL);}}
 // Cap is a raised coping on the existing machine, inside its perimeter.
 this.box(front,.015,width-.015,top+height-.055,top+height+.014,-.025,.025,paint,FIXTURE.PAINT);
 if(!big&&this.room(76)){const r=Math.min(width,depth)*.29,y=top+height,p=(a,R,Y)=>[x+Math.cos(a)*R,Y,z+Math.sin(a)*R];for(let k=0;k<12;k++){const a=k*Math.PI/6,b=(k+1)*Math.PI/6;this.quad([p(a,r,y+.024),p(b,r,y+.024),p(b,r*.77,y+.024),p(a,r*.77,y+.024)],[0,1,0],metal,gmin,sd,FIXTURE.METAL);this.quad([p(a,r*.77,y+.004),p(b,r*.77,y+.004),p(b,r*.77,y+.024),p(a,r*.77,y+.024)],[-Math.cos((a+b)/2),0,-Math.sin((a+b)/2)],dark,gmin,sd,FIXTURE.RECESS);this.quad([p(a,r*.10,y+.003),p(a,r*.77,y+.003),p(b,r*.77,y+.003),p(b,r*.10,y+.003)],[0,1,0],dark,gmin,sd,FIXTURE.RECESS);}for(let k=0;k<3;k++){const a=k*Math.PI/3,b=a+Math.PI;const A=p(a,r*.76,y+.029),B=p(b,r*.76,y+.029),d=.017,u=Math.cos(a+Math.PI/2)*d,v=Math.sin(a+Math.PI/2)*d;this.quad([[A[0]+u,A[1],A[2]+v],[A[0]-u,A[1],A[2]-v],[B[0]-u,B[1],B[2]-v],[B[0]+u,B[1],B[2]+v]],[0,1,0],metal,gmin,sd,FIXTURE.METAL);}}
 this.roofCount+=this.count-before;if(this.count>before){this.stats.plant++;if(this.roofSamples.length<48)this.roofSamples.push({x,z,y:top+height,big,width,depth,tx,tz});}
 }
 geometry(){this.finishWindows();if(!this.count)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));g.setAttribute('aFacade',new THREE.Float32BufferAttribute(this.fac,4));g.setAttribute('aBase',new THREE.Float32BufferAttribute(this.base,1));g.setAttribute('aStyle',new THREE.Float32BufferAttribute(this.style,2));g.setIndex(this.index);g.computeBoundingSphere();this.stats.triangles=this.count;g.userData.architecture={...this.stats,cap:this.max,roofSamples:this.roofSamples};return g;}
}
