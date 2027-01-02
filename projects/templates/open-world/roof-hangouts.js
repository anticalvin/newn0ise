// Original roof hangouts use the actual streamed roof skin, never inferred
// building height. All furniture/training pieces remain on verified flat roof
// area with a generous walking perimeter; never connect unrelated roof levels.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {MOTION} from '../../../src/core/charmotion.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function roofPad(s,activity=false){
 const W=activity?4.7:3.4,D=activity?4:3.3,x0=s.x0+W+1.1,x1=s.x1-W-1.1,z0=s.z0+D+1.1,z1=s.z1-D-1.1;
 if(x1<x0||z1<z0)return null;const cx=(x0+x1)/2,cz=(z0+z1)/2,sites=[];
 for(let x=x0;x<=x1+.01;x+=1.4)for(let z=z0;z<=z1+.01;z+=1.4)sites.push([x,z]);sites.unshift([cx,cz]);sites.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cz)-Math.hypot(b[0]-cx,b[1]-cz));
 for(const [x,z] of sites.slice(0,16)){
  const y=s.stand(x,z,s.top+.2);if(!Number.isFinite(y))continue;let ok=true;
  if([[-W,-D],[W,-D],[W,D],[-W,D]].some(([i,j])=>Math.abs((s.stand(x+i,z+j,s.top+.2)??-Infinity)-y)>.105))continue;
  for(let i=-W;i<=W+.01&&ok;i+=.55)for(let j=-D;j<=D+.01;j+=.55){const h=s.stand(x+i,z+j,s.top+.2);if(!Number.isFinite(h)||Math.abs(h-y)>.105){ok=false;break;}}
  // The outer rim remains a walkable route, not a visually floating platform.
  if(ok&&[[-W,-D],[W,-D],[W,D],[-W,D]].every(([i,j])=>Math.abs((s.stand(x+i,z+j,s.top+.2)??-Infinity)-y)<.105))return {x,z,y,activity};
 }return null;
}
export function makeRoofHangout(p,region){
 const group=new THREE.Group();group.name=p.activity?'Rooftop trick yard':'Rooftop lounge';const solids=[],materials=new Set(),rails=[];
 const mat=(color,roughness=.82,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m;};
 const coat=mat(region==='capetown'?0x526d68:region==='durban'?0x4b6a88:0x936447),dark=mat(0x252929),fabric=mat(0x8b8170),wood=mat(0x786048),steel=mat(0x9b9da2,.46,.7),concrete=mat(0x9f9991,.94),stripe=mat(0xd2984f),screen=new THREE.MeshBasicMaterial({color:0x405f78});materials.add(screen);
 const add=(g,m,x,y,z)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;group.add(a);return a;};
 const box=(x,y,z,w,h,d,m,round=0)=>add(round?new RoundedBoxGeometry(w,h,d,2,round):new THREE.BoxGeometry(w,h,d),m,x,y+h/2,z);
 const obstacle=(x,z,w,d,h,climb=false)=>solids.push({x,z,w:w/2,d:d/2,h,climb});
 let surface=(x,z)=>null,seat=null,tv=null;
 if(!p.activity){
  // Worn fabric, divided cushions, separate piping/feet and real CRT depth.
  box(0,.13,-1.65,2.4,.24,.82,dark,.04);box(0,.36,-1.98,2.3,.52,.20,coat,.07);
  for(let i=-1;i<=1;i++){box(i*.69,.37,-1.58,.65,.10,.58,coat,.04);box(i*.69,.49,-1.87,.67,.35,.16,coat,.05);}
  for(const x of [-1.11,1.11]){box(x,.36,-1.62,.19,.32,.82,fabric,.045);for(const z of [-1.96,-1.32])box(x,.025,z,.1,.12,.1,dark);}
  obstacle(0,-1.65,2.4,.9,.87);seat={x:p.x,z:p.z-1.43,y:p.y+.47,h:.47,yaw:0,rooftop:true};
  box(0,.08,.09,1.1,.11,.56,wood,.025);for(const x of [-.45,.45])for(const z of [-.19,.37])box(x,0,z,.06,.08,.06,steel);obstacle(0,.09,1.1,.56,.19);
  box(0,0,1.82,1.38,.64,.58,wood,.035);box(0,.64,1.82,1.1,.65,.53,dark,.075);tv=box(0,.76,1.54,.87,.43,.025,screen,.035);box(.33,.70,1.52,.11,.035,.015,steel);obstacle(0,1.82,1.38,.7,1.29);
  for(const x of [-2.25,2.25]){box(x,.02,-1.7,.48,.39,.48,concrete,.04);box(x,.38,-1.7,.35,.19,.35,coat,.04);obstacle(x,-1.7,.48,.48,.58);}
 }else{
  // A 7m tabletop with smooth quarter transitions. The same piece-wise
  // triangles provide physical support, not a visual-only ramp.
  const N=28,L=7,W=2.65,h=[],pos=[],ix=[];const profile=x=>.94*smooth((x+3.5)/2.25)*smooth((3.5-x)/2.25);
  for(let i=0;i<=N;i++){const x=-L/2+i*L/N,y=profile(x);h.push(y);for(const z of [-W/2,W/2])pos.push(x,y,z);}
  for(let i=0;i<N;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();add(g,concrete,0,0,0);
  for(const sd of [-1,1]){const pp=[],ii=[];for(let i=0;i<=N;i++){const x=-L/2+i*L/N;pp.push(x,h[i],sd*W/2,x,0,sd*W/2);if(i){const a=(i-1)*2;ii.push(a,a+2,a+1,a+2,a+3,a+1);}}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));q.setIndex(ii);q.computeVertexNormals();const side=add(q,coat,0,0,0);side.material.side=THREE.DoubleSide;}
  surface=(x,z)=>{if(Math.abs(x)>L/2||Math.abs(z)>W/2)return null;const f=Math.min(N-1e-7,(x+L/2)/L*N),i=Math.floor(f),u=f-i,dy=(h[i+1]-h[i])/(L/N),n=Math.hypot(dy,1);return {y:h[i]+u*(h[i+1]-h[i]),normal:[-dy/n,1/n,0]};};
  for(const z of [-1.25,1.25]){const y=.99;box(0,y-.035,z,2.38,.07,.065,steel,.02);rails.push({id:'roof:'+p.x+':'+p.z+':'+z,name:'Rooftop ledge',pts:[[p.x-1.19,p.z+z,p.y+y],[p.x+1.19,p.z+z,p.y+y]]});}
  // Low parkour blocks in a separate lane, with approach/landing on the
  // verified same roof. They are not bridges across unverified roof gaps.
  for(const [x,height] of [[-1.6,.55],[.8,.78]]){box(x,0,2.6,1.35,height,.83,concrete,.035);box(x,height-.035,2.6,1.29,.035,.77,stripe);obstacle(x,2.6,1.35,.83,height,true);}
 }
 const lamp=!p.activity?new THREE.PointLight(0xffd3a3,.6,6,2):null;if(lamp){lamp.position.set(0,1.6,-.7);group.add(lamp);}
 return {group,solids,surface,seat,tv,rails,materials,screen,lamp};
}
export class RoofHangouts{
 constructor(w){this.w=w;this.current=null;this.tick=0;this.seen=new WeakMap();}
 activeAt(x,z,y){const c=this.current;return c&&this.w.roofs.live(c.skin)&&Math.abs(x-c.p.x)<6&&Math.abs(z-c.p.z)<6&&Number.isFinite(y)&&y>c.p.y-.45&&y<c.p.y+4?c:null;}
 floor(x,z,y){const c=this.activeAt(x,z,y);if(!c)return null;const X=x-c.p.x,Z=z-c.p.z,s=c.art.surface(X,Z);if(s)return c.p.y+s.y;for(const b of c.art.solids)if(b.climb&&Math.abs(X-b.x)<b.w&&Math.abs(Z-b.z)<b.d&&y>=c.p.y+b.h-.15)return c.p.y+b.h;return null;}
 normal(x,z,y){const c=this.activeAt(x,z,y);return c?.art.surface(x-c.p.x,z-c.p.z)?.normal||null;}
 rails(x,z,y,r){const c=this.activeAt(x,z,y);return c?.art.rails.filter(q=>q.pts.some(p=>Math.hypot(p[0]-x,p[1]-z)<r))||[];}
 push(r,y,rad){const c=this.activeAt(r.x,r.z,y);if(!c)return;const X=r.x-c.p.x,Z=r.z-c.p.z;if(c.p.activity&&Math.abs(X)<3.5&&Math.abs(Z)<1.325+rad&&Math.abs(Z)>1.325-rad){const bank=c.art.surface(X,clamp(Z,-1.325,1.325));if(bank&&c.p.y+bank.y>y+.25){r.z=c.p.z+(Z<0?-1:1)*(1.325+rad);r.moved=true;}}for(const b of c.art.solids){if(y>=c.p.y+b.h-.12)continue;const x=r.x-c.p.x-b.x,z=r.z-c.p.z-b.z,dx=b.w+rad-Math.abs(x),dz=b.d+rad-Math.abs(z);if(dx<=0||dz<=0)continue;if(dx<dz)r.x+=(x<0?-1:1)*dx;else r.z+=(z<0?-1:1)*dz;r.moved=true;}}
 landing(x,y,z){const c=this.activeAt(x,z,y);if(!c)return false;const X=x-c.p.x,Z=z-c.p.z,bank=c.art.surface(X,Z);if(bank&&bank.normal[1]>.7&&Math.abs(y-c.p.y-bank.y)<.045)return true;return c.art.solids.some(b=>b.climb&&Math.abs(X-b.x)<b.w-.18&&Math.abs(Z-b.z)<b.d-.18&&Math.abs(y-c.p.y-b.h)<.045);}
 mantle(x,y,z,dx,dz,reach){const c=this.activeAt(x,z,y);if(!c)return null;let best=null;for(const b of c.art.solids){const h=c.p.y+b.h-y;if(!b.climb||h<MOTION.mantle.minLow||h>MOTION.mantle.high)continue;for(let d=.15;d<=reach;d+=.05){const X=x+dx*d-c.p.x-b.x,Z=z+dz*d-c.p.z-b.z;if(Math.abs(X)>b.w||Math.abs(Z)>b.d)continue;const tx=x+dx*(d+.38),tz=z+dz*(d+.38),top=c.p.y+b.h;if(!this.landing(tx,top,tz))break;if(!best||d<best.d)best={type:h<=MOTION.mantle.vault?'vault':'high',height:h,edge:{x:x+dx*d,y:top,z:z+dz*d},to:{x:tx,y:top,z:tz},roof:true,d};break;}}return best;}
 aim(){const c=this.current,w=this.w,p=w.walker;if(!c||w.home||w.driving||w.threat?.hot||w.skate?.active||Math.abs(p.y-c.p.y)>.5)return null;const s=c.art.seat;if(s&&Math.hypot(p.x-s.x,p.z-(s.z+.65))<1.15)return {kind:'seat',s,text:'Sit on the rooftop couch'};if(c.art.tv&&Math.hypot(p.x-c.p.x,p.z-(c.p.z+1.15))<1.15)return {kind:'roof-tv',text:c.tvOn?'Switch TV off':'Switch rooftop TV on'};return null;}
 toggle(){const c=this.current;if(!c?.art.tv||this.aim()?.kind!=='roof-tv')return false;c.tvOn=!c.tvOn;c.art.screen.color.setHex(c.tvOn?0x405f78:0x080b0d);this.w.say?.(c.tvOn?'Rooftop TV · original ambient display':'TV off',1500);return true;}
 drop(){const c=this.current;if(!c)return;this.current=null;if(this.w.sitting?.on?.rooftop)this.w.sitting.stand();for(const a of c.actors)this.w.a.combat?.remove(a);c.art.group.removeFromParent();c.art.group.traverse(o=>o.geometry?.dispose());for(const m of c.art.materials)m.dispose();}
 update(dt){
  const w=this.w,f=w.walker,c=this.current;if(c){if(!w.roofs.live(c.skin)||w.home||w.god||w.driving||Math.hypot(f.x-c.p.x,f.z-c.p.z)>32||f.y<c.p.y-4){this.drop();return;}c.art.group.position.set(c.p.x-w.origin.x,c.p.y,c.p.z-w.origin.z);if(c.art.lamp)c.art.lamp.intensity=.8*(1-(w.a.env?.day??1));if(c.tvOn&&c.art.tv)c.art.screen.color.setHSL(.57,.32,.27+.035*Math.sin((w.sim?.time||0)*.45));return;}
  if((this.tick-=dt)>0)return;this.tick=.4;if(w.home||w.god||w.driving||w.profile||f.y<w.heightAt(f.x,f.z)+1.8)return;
  let checked=0;for(const s of w.roofs.map.values()){if(!s||!w.roofs.live(s)||f.x<s.x0-5||f.x>s.x1+5||f.z<s.z0-5||f.z>s.z1+5)continue;const id=Number(s.rec?.id||s.rec?.b?.id)||0;if(!id||s.rec?.b?.n||s.rec?.b?.am||Math.abs(id)%3===0)continue;let p=this.seen.get(s);if(p===undefined){if(checked++)break;p=Math.abs(id)%2===0?roofPad(s,true)||roofPad(s,false):roofPad(s,false);this.seen.set(s,p||null);}if(p&&w.tiles?.get){const t=w.tiles.get(s.rec.tile),W=p.activity?4.7:3.4,D=p.activity?4:3.3;const occupied=t?.bldDetails?.some(m=>m.geometry?.userData?.architecture?.roofSamples?.some(q=>Math.abs(q.x+t.ox-p.x)<W+q.width*.65&&Math.abs(q.z+t.oz-p.z)<D+q.depth*.65&&q.y>p.y+.08));if(occupied){this.seen.set(s,null);continue;}}if(!p||f.y<p.y-3.2||f.y>p.y+2||Math.hypot(f.x-p.x,f.z-p.z)>20)continue;
   const art=makeRoofHangout(p,w.regionKey),actors=[];art.group.position.set(p.x-w.origin.x,p.y,p.z-w.origin.z);w.group.add(art.group);this.current={skin:s,p,art,actors,tvOn:!!art.tv};
   for(const [i,x,z,yaw] of (p.activity?[[0,-3.4,2.4,.9],[1,3.4,2.4,-.9]]:[[0,-2.0,.5,1.4],[1,2.0,.5,-1.4]])){if(Math.hypot(f.x-p.x-x,f.z-p.z-z)<.8)continue;const ac=w.a.combat?.add('civilian',p.x+x-w.origin.x,p.z+z-w.origin.z,yaw,{y:p.y+.02,palette:{jacket:i?0x71677d:0x4c826d,pants:0x33383e,trim:0xb6a08d,skin:i?0x906e53:0x745039}});if(!ac)continue;w.indoors?.one?.(ac,'roof:'+id+':'+i);ac.brain=null;ac.noRespawn=ac.civilian=true;ac.name='Rooftop local';ac.streetFloor=()=>p.y+.02;ac.groundFn=()=>ac.streetFloor();actors.push(ac);}
   break;
  }
 }
}
