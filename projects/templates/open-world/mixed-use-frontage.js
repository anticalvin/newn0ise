// A visual layer for *mapped* shops/food/financial tenants inside larger buildings.
// No invented tenants, door, inventory, property or interaction changes. One atlas
// and merged wall-fitting mesh per streamed tile; each sign has an independent
// schedule. The fixed exterior safety lamp is separate from an open shop sign.
import * as THREE from 'three';
import {mappedBusinessFields} from './business-display.js';
import {fictionalBrandStyle,drawFictionalBrandSign} from './fictional-brand-style.js';
import {retailIdentityStyle,drawRetailIdentity} from './retail-identity-art.js';
import {shopHours} from './shop-hours.js';
import {GROUND} from './ground.js';
import {clipWallArt} from './wallart.js';
export const FRONTAGE_CLOCK={value:12},FRONTAGE_MAX=24;
const commercial=k=>/^(shop:([a-z_]+)|amenity:(restaurant|cafe|fast_food|bar|pub|nightclub|pharmacy|bank|ice_cream))$/.test(k||'')&&!/^(shop:(vacant|closed|no|disused|abandoned|construction))$/.test(k);
const excluded=/^(construction|warehouse|industrial|garage|roof|shed|church|school|hospital|clinic|civic|government|house|detached|bungalow|hut|farm|semidetached_house)$/;
const rand=(id,s=0)=>((Math.imul(id|0,2654435761)^Math.imul(s,1597334677))>>>0)/4294967296;
function inside(p,x,z){let yes=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const a=p[i]/10,b=p[i+1]/10,c=p[j]/10,d=p[j+1]/10;if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;}return yes;}
function labelOf(p){const kind=p.k,alias=p.sourceName!==undefined?p:{...p,...mappedBusinessFields(kind,p.n||'')};const name=alias.n||'',mapped=name!==String(p.sourceName??p.n??'');const st=fictionalBrandStyle(name)||retailIdentityStyle(name,alias.k);const word=kind.split(':')[1].replaceAll('_',' ');const categories={restaurant:'KITCHEN',cafe:'COFFEE',fast_food:'TAKEAWAY',pub:'PUB',nightclub:'NIGHT CLUB',pharmacy:'PHARMACY',bank:'BANK',ice_cream:'ICE CREAM'};return {label:(mapped||st?name:categories[word]||word.toUpperCase()).slice(0,48),kind:alias.k,style:st};}
export function planFrontages(tile,H,street,clear,skip=()=>false,max=FRONTAGE_MAX){
 if(!street||!clear||tile.country&&!tile.town)return [];
 const B=tile.buildings.filter(b=>b.h>=8&&!b.parts?.length&&!b.mh&&!b.compactMassing&&!excluded.test(b.k||'')&&!skip(b.id,b.p)).map(b=>{const p=b.p;let area=0,cx=0,cz=0,lo=Infinity,hi=-Infinity;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;area+=p[i]*p[j+1]-p[i+1]*p[j];cx+=p[i]/10;cz+=p[i+1]/10;const y=H(p[i]/10,p[i+1]/10);lo=Math.min(lo,y);hi=Math.max(hi,y);}return {b,p,area:Math.abs(area)/200,sign:Math.sign(area),cx:cx/(p.length/2),cz:cz/(p.length/2),lo,hi,tenants:[]};}).filter(q=>q.area>=50&&q.hi-q.lo<2.4);
 for(const p of tile.pois||[]){if(!commercial(p.k)||(p.level!=null&&Number(p.level)>0)||(p.floor!=null&&Number(p.floor)>0))continue;const x=p.x/10,z=p.z/10;const q=B.filter(q=>inside(q.p,x,z)).sort((a,b)=>a.area-b.area)[0];if(q)q.tenants.push({...p,x,z});}
 for(const q of B){if(!q.tenants.length&&(q.b.shop||commercial('amenity:'+q.b.am)))q.tenants.push({id:q.b.id,k:q.b.shop?'shop:'+q.b.shop:'amenity:'+q.b.am,n:q.b.n,sourceName:q.b.sourceName,x:q.cx,z:q.cz});}
 const plans=[];for(const q of B.filter(q=>q.tenants.length).sort((a,b)=>a.b.id-b.b.id)){
   const {p,b,sign}=q,walls=[];for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,ax=p[i]/10,az=p[i+1]/10,dx=p[j]/10-ax,dz=p[j+1]/10-az,L=Math.hypot(dx,dz);if(L<6.3)continue;const tx=dx/L,tz=dz/L,nx=sign*tz,nz=-sign*tx;const slots=[];for(let u=1.8;u<L-1.65;u+=3.25){if(Math.abs(u-L/2)<1.2)continue;const x=ax+tx*u,z=az+tz*u;if(![.2,1.2].every(d=>clear(x+nx*d,z+nz*d))||![2.5,4.5,7,10].some(d=>street(x+nx*d,z+nz*d)))continue;const w=Math.min(2.9,2*Math.min(u,L-u)-.24);if(w<1.9)continue;const g=H(x,z),g1=H(x+nx*1.4,z+nz*1.4),sl=Math.max(Math.abs(H(x-tx*w*.5,z-tz*w*.5)-g),Math.abs(H(x+tx*w*.5,z+tz*w*.5)-g));if(sl>.45||Math.abs(g-g1)>.6)continue;slots.push({x,z,tx,tz,nx,nz,u,w,y:Math.min(q.hi,(g+g1)*.5)+2.83});}if(slots.length)walls.push(...slots);}
   const seen=new Set(),used=[];for(const tenant of q.tenants.sort((a,b)=>a.id-b.id)){if(used.length>=4)break;
     const l=labelOf(tenant),key=l.kind+'\0'+l.label;if(!l.label||seen.has(key))continue;seen.add(key);const slot=walls.filter(s=>!used.some(p=>Math.hypot(s.x-p.x,s.z-p.z)<3.4)).sort((a,b)=>Math.hypot(a.x-tenant.x,a.z-tenant.z)-Math.hypot(b.x-tenant.x,b.z-tenant.z))[0];if(!slot)continue;
     used.push(slot);const neon=/^(amenity:(bar|pub|nightclub|restaurant|fast_food|cafe))$/.test(tenant.k)||rand(tenant.id,57)<.24;const hours=shopHours(tenant)||{from:8,to:19};plans.push({...slot,...l,poiId:tenant.id,owner:b.id,sourceKind:tenant.k,neon,hours,white:rand(tenant.id,23)<.38,region:tile.region});if(plans.length>=max)return plans;
   }
 }
 return plans;
}
// Fixed outdoor fixtures illuminate the nearby actual wall and pavement at
// night. Neon tenant letters use their own operating schedule, not this map.
export function frontageLights(plans){return plans.map(p=>({x:p.x+p.nx*.32,z:p.z+p.nz*.32,nx:p.nx,nz:p.nz,white:p.white?1:0,reach:6.4,power:.42}));}
const palette={capetown:['#164b58','#6f3b2e','#39444b','#285548'],johannesburg:['#35304c','#682a2e','#3f474b','#875032'],durban:['#26595d','#824043','#284a72','#5e7844']};
// The original sign artwork determines which actual letter/mark pixels emit.
// Avoid a glowing entire panel and preserve the exact vector artwork.
export function copyInkMask(g,e,x,y,w,h,power=1){const c=g.getImageData?.(x,y,w,h)?.data,mask=e.createImageData?.(w,h);if(!c||!mask)return;const m=mask.data,br=c[0],bg=c[1],bb=c[2];for(let j=0;j<c.length;j+=4){const diff=Math.max(Math.abs(c[j]-br),Math.abs(c[j+1]-bg),Math.abs(c[j+2]-bb)),lum=.2126*c[j]+.7152*c[j+1]+.0722*c[j+2],k=power*Math.max(0,Math.min(1,(diff-24)/50))*Math.max(0,Math.min(1,(lum-30)/85));for(let a=0;a<3;a++)m[j+a]=c[j+a]*k;m[j+3]=255;}e.putImageData(mask,x,y);}
export function makeFrontage(plans,hole){
 if(!plans.length)return null;const make=()=>{const c=document.createElement('canvas');c.width=512;c.height=Math.ceil((plans.length+2)/2)*64;return c;},colour=make(),glow=make(),g=colour.getContext('2d'),e=glow.getContext('2d');g.fillStyle='#1b2023';g.fillRect(0,0,colour.width,colour.height);e.fillStyle='#000';e.fillRect(0,0,glow.width,glow.height);
 const P=[],N=[],U=[],S=[],I=[],ranges=[];const boxCell=(i)=>[i%2*256,Math.floor(i/2)*64];
 const quad=(p,lo,hi,bot,top,depth,cell,hours)=>{const k=P.length/3,[u,v]=boxCell(cell),a=(u+4)/colour.width,b=(u+252)/colour.width,c=1-(v+60)/colour.height,d=1-(v+4)/colour.height;for(const [t,y,uu,vv] of [[lo,bot,a,c],[hi,bot,b,c],[hi,top,b,d],[lo,top,a,d]]){P.push(p.x+p.tx*t+p.nx*depth,p.y+y,p.z+p.tz*t+p.nz*depth);N.push(p.nx,0,p.nz);U.push(p.tx*p.nz-p.tz*p.nx<0?a+b-uu:uu,vv);S.push(hours.from,hours.to);}if(p.tx*p.nz-p.tz*p.nx>0)I.push(k,k+1,k+2,k,k+2,k+3);else I.push(k,k+2,k+1,k,k+3,k+2);};
 // Slim physical housings on the exterior wall. Side/cap triangles read
 // the matte dark corner of the fixture atlas (never a luminous side wall).
 const casing=(p,lo,hi,bot,top,front)=>{const [cx,cy]=boxCell(plans.length),u=(cx+6)/colour.width,v=1-(cy+6)/colour.height,back=.018;
   const at=([t,y,d])=>[p.x+p.tx*t+p.nx*d,p.y+y,p.z+p.tz*t+p.nz*d];
   const add=(Q,n)=>{const k=P.length/3,R=Q.map(at);for(const r of R){P.push(...r);N.push(...n);U.push(u,v);S.push(0,24);}const [a,b,c]=R,A=b.map((q,i)=>q-a[i]),B=c.map((q,i)=>q-a[i]),cross=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];if(cross.reduce((s,x,i)=>s+x*n[i],0)>0)I.push(k,k+1,k+2,k,k+2,k+3);else I.push(k,k+2,k+1,k,k+3,k+2);};
   add([[lo,bot,back],[lo,top,back],[lo,top,front],[lo,bot,front]],[-p.tx,0,-p.tz]);add([[hi,bot,back],[hi,bot,front],[hi,top,front],[hi,top,back]],[p.tx,0,p.tz]);add([[lo,top,back],[hi,top,back],[hi,top,front],[lo,top,front]],[0,1,0]);add([[lo,bot,back],[lo,bot,front],[hi,bot,front],[hi,bot,back]],[0,-1,0]);};
 for(let i=0;i<plans.length;i++){const p=plans[i],[x,y]=boxCell(i),colors=palette[p.region]||palette.capetown,bg=p.style?.bg||colors[Math.floor(rand(p.poiId,34)*colors.length)],fg=p.style?.fg||'#f0ead7',accent=p.style?.accent||['#eba754','#74cab5','#d87593'][Math.floor(rand(p.poiId,41)*3)];g.fillStyle=bg;g.fillRect(x+4,y+4,248,56);const authored=drawRetailIdentity(g,x+4,y+4,p.label,248,56)||drawFictionalBrandSign(g,x+4,y+4,p.label,p.style,248,56);if(!authored){g.fillStyle=accent;g.fillRect(x+8,y+8,5,48);g.fillRect(x+15,y+54,231,2);g.font='bold 25px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.fillText(p.label,x+133,y+32,222);}
   // Use only thin edge/letter-shaped masks, never an entire white billboard.
   if(p.neon){if(authored){copyInkMask(g,e,x+4,y+4,248,56);}else{e.font='bold 25px Arial';e.textAlign='center';e.textBaseline='middle';e.fillStyle=fg;e.fillText(p.label,x+133,y+32,222);}e.strokeStyle=accent;e.lineWidth=2;e.strokeRect(x+8,y+8,240,48);}
   const start=P.length/3;quad(p,-p.w*.5,p.w*.5,-.24,.30,.12,i,p.hours);casing(p,-p.w*.5,p.w*.5,-.24,.30,.12);ranges.push({id:p.poiId,start,end:P.length/3});
   const last=plans.length+Number(p.white),[lx,ly]=boxCell(last);g.fillStyle='#282d30';g.fillRect(lx+4,ly+4,248,56);g.fillStyle=p.white?'#c3ccd3':'#c5c3b3';g.fillRect(lx+25,ly+24,206,21);e.fillStyle=p.white?'#d7e7ff':'#ffdba1';e.fillRect(lx+25,ly+24,206,21);const half=.18+rand(p.poiId,61)*.11,lampY=.48+rand(p.poiId,62)*.14;quad(p,-half,half,lampY,lampY+.17,.18,last,{from:0,to:24});casing(p,-half,half,lampY,lampY+.17,.18);
 }
 const tex=new THREE.CanvasTexture(colour),em=new THREE.CanvasTexture(glow);for(const t of [tex,em]){t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setAttribute('aSchedule',new THREE.Float32BufferAttribute(S,2));geo.setAttribute('aShow',new THREE.Float32BufferAttribute(new Float32Array(P.length/3).fill(1),1));geo.setIndex(I);geo.computeBoundingSphere();
 const mat=clipWallArt(new THREE.MeshStandardMaterial({map:tex,emissiveMap:em,emissive:0xffffff,emissiveIntensity:.82,side:THREE.DoubleSide,roughness:.74,metalness:.05}),hole);const old=mat.onBeforeCompile;mat.customProgramCacheKey=()=> 'mz-mixed-use-sign-v1-'+Number(!!hole?.uHole);mat.onBeforeCompile=sh=>{old.call(mat,sh);Object.assign(sh.uniforms,{uFrontHour:FRONTAGE_CLOCK,uFrontNight:GROUND.uNight});sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aSchedule; attribute float aShow; flat varying vec2 vSchedule; flat varying float vShow;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSchedule=aSchedule;vShow=aShow;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFrontHour,uFrontNight; flat varying vec2 vSchedule; flat varying float vShow;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vShow<.5)discard;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat open= vSchedule.x<vSchedule.y ? step(vSchedule.x,uFrontHour)*(1.-step(vSchedule.y,uFrontHour)) : max(step(vSchedule.x,uFrontHour),1.-step(vSchedule.y,uFrontHour));totalEmissiveRadiance*=open*smoothstep(.25,.85,uFrontNight);');};
 const mesh=new THREE.Mesh(geo,mat);mesh.name='Mapped mixed-use storefronts and facade lights';mesh.receiveShadow=true;mesh.userData.kind='mixed-use';mesh.userData.planCount=plans.length;let lastCover;mesh.userData.setCovered=ids=>{if(ids===lastCover)return;lastCover=ids;const attr=geo.attributes.aShow;for(const q of ranges)attr.array.fill(ids?.has(q.id)?0:1,q.start,q.end);attr.needsUpdate=true;};return mesh;
}
export function disposeFrontage(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.emissiveMap.dispose();mesh.material.dispose();}
