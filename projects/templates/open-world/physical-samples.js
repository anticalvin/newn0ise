// Fictional, consented local dispatch samples. A scene prop, a hand and a
// protected Goods record are one custody chain; mission rewards belong to the
// caller, not this visual interaction. No network or financial authority.
import * as T from 'three';
import {goodMesh} from './belongings.js';
import {GOODS,title} from './goods.js';
import {actualPalm} from './food-hand.js';
const SM=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},key=(a,b)=>a+':'+b,ok=(msg='')=>({ok:true,msg}),bad=msg=>({ok:false,msg}),
  ident=s=>typeof s==='string'&&/^[A-Za-z0-9][-A-Za-z0-9_.]{0,63}$/.test(s),text=(v,max=80)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const SAMPLE=new Set(['samplevoucher','samplegem','sampleparcel']);
const dispose=m=>{m?.removeFromParent();m?.traverse(o=>{if(o.isMesh)o.geometry?.dispose();});};
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion();
function positionOf(p){if(Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180)return {lat:p.lat,lon:p.lon};if(Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x)<1e7&&Math.abs(p.z)<1e7)return {x:p.x,z:p.z};return null;}
export function sampleSpec(s){
 if(!ident(s?.id)||!ident(s.region)||!text(s.label)||!text(s.destination?.label)||!Array.isArray(s.items)||s.items.length<1||s.items.length>12)return null;
 const dest=positionOf(s.destination);if(!dest)return null;const ids=new Set(),items=[];for(const v of s.items){const p=positionOf(v);if(!ident(v.id)||ids.has(v.id)||!SAMPLE.has(v.def)||!p)return null;ids.add(v.id);items.push({id:v.id,def:v.def,...p});}
 return {id:s.id,region:s.region,label:s.label,items,destination:{label:s.destination.label,...dest}};
}
export class ParcelTransfer {
 constructor(samples){this.samples=samples;this.w=samples.w;this.pending=null;}
 begin({mesh,tag,valid,commit,finish=()=>{},deposit=false,at=null}){
   if(this.pending||!mesh?.isObject3D||!valid?.())return false;
   this.pending={mesh,tag,valid,commit,finish,deposit,at,phase:deposit?'unpack':'lift',t:0,origin:{...this.w.origin},original:{position:mesh.position.clone(),quaternion:mesh.quaternion.clone()}};
   this.w.brawl?.holster?.();this.bag();return true;
 }
 bag(){const b=this.samples.l.daily?.own?.carry;if(b)b.packingLeft=Math.max(b.packingLeft||0,1.2);}
 abort(tag){const p=this.pending;if(!p||tag&&p.tag!==tag)return false;this.pending=null;p.mesh.position.copy(p.original.position);p.mesh.quaternion.copy(p.original.quaternion);p.finish(false);return true;}
 aim(){const p=this.pending;return p?{kind:'sample-transfer',text:p.phase==='hold'?'Put exact item into your bag':p.deposit?'Returning the item…':'Collecting the item…'}:null;}
 pack(){const p=this.pending;if(!p||p.phase!=='hold')return false;if(!p.valid())return this.abort();p.phase='pack';p.t=0;this.bag();return true;}
 update(dt){
   const p=this.pending;if(!p)return;if(!p.valid()||!this.samples.onFoot()){this.abort();return;}const o=this.w.origin;if(o&&(p.origin.x!==o.x||p.origin.z!==o.z)){const dx=p.origin.x-o.x,dz=p.origin.z-o.z;p.original.position.x+=dx;p.original.position.z+=dz;if(p.at){p.at.x+=dx;p.at.z+=dz;}p.origin={...o};}this.bag();p.t+=Math.min(.1,Math.max(0,dt));
   if(p.phase==='lift'&&p.t>=.34){p.phase='hold';p.t=0;return;}
   if(p.phase==='hold')return;
   if(p.phase==='pack'&&p.t>=.52||p.phase==='unpack'&&p.t>=.85){
     const r=p.commit();this.pending=null;if(!r||r.ok===false){p.mesh.position.copy(p.original.position);p.mesh.quaternion.copy(p.original.quaternion);p.finish(false);this.w.say?.(r?.msg||'Could not transfer item; try again.',2200);return;}
     p.finish(true);if(r.msg)this.w.say?.(r.msg,2200);this.w.a?.hap?.();this.w.a?.fx?.play?.('pickup',.65);
   }
 }
 pose(st){const p=this.pending;if(!p||!st||typeof st!=='object'||st.act)return;st.foodHold='tray';st.act='foodTray';st.actT=1;st.actHold=true;if(p.phase==='lift'&&p.t<.18)st.crouch=true;}
 late(){
   const p=this.pending,ch=this.w.a?.player?.character||this.w.a?.character;if(!p||!ch)return;const hand=actualPalm(ch);if(!hand)return;
   const n=hand.normal.clone(),z=hand.forward.clone(),x=V().crossVectors(n,z).normalize();z.crossVectors(x,n).normalize();const q=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,z)),palm=hand.position.clone().addScaledVector(n,Math.max(.008,hand.palm*.14));
   // Same physical fitted accessory; choose a conservative side-of-torso
   // entrance when a skinned bag has no separate scene pivot.
   const bag=ch.chest?.localToWorld(V(.31,-.27,-.05))||ch.root.localToWorld(V(.29,.91,-.06)),m=p.mesh;
   if(m.parent){m.parent.worldToLocal(palm);m.parent.worldToLocal(bag);const parentQ=m.parent.getWorldQuaternion(Q());q.premultiply(parentQ.invert());}
   if(p.phase==='lift'){m.position.lerpVectors(p.original.position,palm,SM(p.t/.34));m.quaternion.copy(p.original.quaternion).slerp(q,SM(p.t/.34));}
   else if(p.phase==='hold'){m.position.copy(palm);m.quaternion.copy(q);}
   else if(p.phase==='pack'){m.position.lerpVectors(palm,bag,SM(p.t/.52));m.quaternion.copy(q);}
   else {const u=p.t/.85,target=p.at||p.original.position;m.position.copy(u<.45?bag.clone().lerp(palm,SM(u/.45)):palm.clone().lerp(target,SM((u-.45)/.55)));m.quaternion.copy(q);}
 }
}
export class PhysicalSamples {
 constructor(life){this.l=life;this.w=life.w;this.meshes=new Map();this.transfer=new ParcelTransfer(this);this.clock=0;}
 get goods(){return this.l.daily.goods;}
 get jobs(){return this.l.data.me.sampleJobs??=(Object.create(null));}
 get(id){return Object.hasOwn(this.jobs,id)?this.jobs[id]:null;}
 active(){return Object.values(this.jobs).find(j=>!j.done)||null;}
 status(id){const j=this.get(id);if(!j)return null;return {id:j.id,region:j.region,label:j.label,collected:j.items.filter(o=>Object.hasOwn(j.collected,o.id)).map(o=>o.id),deposited:j.items.filter(o=>j.deposited.includes(o.id)).map(o=>o.id),total:j.items.length,done:!!j.done,active:!j.done};}
 start(s){const v=sampleSpec(s);if(!v)return bad('Invalid dispatch samples or return point.');const old=this.get(v.id);if(old)return JSON.stringify(sampleSpec(old))===JSON.stringify(v)?{...ok('Dispatch already exists.'),status:this.status(v.id)}:bad('This dispatch ID is already assigned.');if(this.active())return bad('Finish or cancel your current sample dispatch first.');
   this.jobs[v.id]={...v,collected:Object.create(null),deposited:[],done:false};if(this.l.save()===false){delete this.jobs[v.id];return bad('Could not save dispatch.');}return {...ok('Dispatch ready.'),status:this.status(v.id)};
 }
 cancel(id){const j=this.get(id);if(!j||j.done)return bad('No active dispatch to cancel.');if(this.transfer.pending?.tag===id)this.transfer.abort();const g=this.goods,old=[...g.items];for(const o of j.items){const n=j.collected[o.id];if(n!==undefined)g.releaseContract(n,key(id,o.id));}delete this.jobs[id];if(this.l.save()===false){g.items.splice(0,g.items.length,...old);this.jobs[id]=j;return bad('Could not save cancellation.');}this.update(0);return ok('Dispatch cancelled.');
 }
 onFoot(){const w=this.w;return !!(w.active&&w.ready&&w.mode==='play'&&!w.online&&!w.a?.online&&!w.home&&!w.storeActive&&!w.driving&&!w.skate?.active&&!w.boarding&&!w.tour?.mode&&!w.knocked&&!w.prompting&&!w.a?.phone?.open&&!w.walker?.swimming&&!w.walker?.c&&!w.walker?.m&&w.walker?.onGround&&!w.sitting?.on&&!this.l.haul?.on&&!this.l.daily?.held&&!this.l.daily?.law?.struggle&&!this.l.daily?.law?.led);}
 local(p){const w=this.w;return 'lat'in p?w.frame.toLocal(p.lat,p.lon):{x:p.x,z:p.z};}
 floor(p){const w=this.w,q=this.local(p);if(!Number.isFinite(q.x)||!Number.isFinite(q.z)||w.tilePending(q.x,q.z))return null;const y=w.walkGroundAt(q.x,q.z,w.walker.y);return Number.isFinite(y)?{...q,y}:null;}
 near(p,r=1.7){const q=this.floor(p),s=this.w.walker;return q&&Math.hypot(q.x-s.x,q.z-s.z)<r&&Math.abs(q.y-s.y)<.9;}
 practice(){const w=this.w,s=w.walker;if(!this.onFoot())return bad('Start practice outside while standing on a clear street.');if(this.get('parcel-practice'))return this.get('parcel-practice').done?bad('Parcel handling practice already completed.'):ok('Your practice samples are nearby.');if(this.active())return bad('Finish your current dispatch first.');
   const pts=[];for(let r=2;r<=13&&pts.length<4;r+=1.5)for(let i=0;i<12&&pts.length<4;i++){const a=i*Math.PI/6+(r*.13),x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r,p=this.floor({x,z});if(!p||Math.abs(p.y-s.y)>.35||w.bi?.inside(x,z)||w.resolve(x,z,.45,null,p.y).moved||w.graph?.clearOfRoads&&!w.graph.clearOfRoads(x,z,.4)||pts.some(q=>Math.hypot(q.x-x,q.z-z)<1.25))continue;pts.push({x,z});}
   if(pts.length<4)return bad('Find a larger open pavement before starting practice.');const dest=pts.pop();const r=this.start({id:'parcel-practice',region:w.regionKey,label:'Parcel handling practice',items:[...SAMPLE].map((def,i)=>({id:'sample-'+(i+1),def,...pts[i]})),destination:{label:'Practice return tray',...dest}});return r.ok?{...r,msg:'Pick up each sample, pack it using the interact prompt, then return each at the teal tray.'}:r;
 }
 collect(j,o){const g=this.goods,k=key(j.id,o.id);if(j.done||Object.hasOwn(j.collected,o.id)||g.room<1)return bad('Item already collected or bag full.');const prior=g.items.find(i=>i.contract===k),n=g.d.n,it=g.claimContract(o.def,k,{by:'dispatch',place:j.label});if(!it)return bad('Could not reserve bag slot.');j.collected[o.id]=it.id;if(this.l.save()===false){delete j.collected[o.id];if(!prior){g.releaseContract(it.id,k);g.d.n=n;}return bad('Could not save transfer; item returned.');}this.l.event='sample:collect:'+j.id+':'+o.id;this.w.say?.(title(it)+' · in your bag',1800);return ok();}
 deposit(j,o){const g=this.goods,k=key(j.id,o.id),it=g.get(j.collected[o.id]);if(!it||it.at!=='bag'||it.contract!==k||j.deposited.includes(o.id))return bad('Assigned item is not in your bag.');const i=g.items.indexOf(it);if(!g.releaseContract(it.id,k))return bad('Could not release item.');j.deposited.push(o.id);j.done=j.deposited.length===j.items.length;if(this.l.save()===false){j.deposited.pop();j.done=false;g.items.splice(i,0,it);return bad('Could not save return; item remains in bag.');}this.l.event='sample:deposit:'+j.id+':'+o.id;this.w.say?.(j.done?'Dispatch complete · all samples returned':'Sample returned · '+j.deposited.length+' / '+j.items.length,2400);return ok();}
 mesh(id,def,p,marker=false){
   let m=this.meshes.get(id);if(!m){m=marker?this.marker():goodMesh(def);m.name=id;m.userData.sampleObject=id;this.l.group.add(m);this.meshes.set(id,m);}
   if(this.transfer.pending?.mesh!==m)m.position.set(p.x-this.w.origin.x,p.y+.012,p.z-this.w.origin.z);m.visible=true;return m;
 }
 marker(){const g=new T.Group(),m=new T.Mesh(new T.BoxGeometry(.44,.025,.32),new T.MeshStandardMaterial({color:0x4e847c,roughness:.8}));g.add(m);m.position.y=.015;const r=new T.Mesh(new T.RingGeometry(.26,.31,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x90ded3,transparent:true,opacity:.74,side:T.DoubleSide,depthWrite:false}));r.position.y=.032;g.add(r);return g;}
 clearMeshes(){for(const m of this.meshes.values())if(m!==this.transfer.pending?.mesh)dispose(m);this.meshes.clear();}
 update(dt){
   this.transfer.update(dt);const w=this.w,j=this.active(),want=new Set(),f=w.walker;
   const show=(id,def,p,marker)=>{const q=this.floor(p);if(!q||Math.hypot(q.x-f.x,q.z-f.z)>75)return;want.add(id);this.mesh(id,def,q,marker);};
   if(j?.region===w.regionKey&&!w.home){for(const o of j.items)if(!Object.hasOwn(j.collected,o.id))show(key(j.id,o.id),o.def,o,false);if(j.items.every(o=>Object.hasOwn(j.collected,o.id)))show(key(j.id,'return'),null,j.destination,true);}
   const b=this.l.business?.target?.();if(b?.region===w.regionKey&&!w.home&&b.contractKey)show('business:'+b.contractKey,b.def,b,b.phase!=='collect');
   for(const [id,m] of this.meshes)if(!want.has(id)&&m!==this.transfer.pending?.mesh){dispose(m);this.meshes.delete(id);}
 }
 aim(){
   if(!this.onFoot())return null;const x=this.transfer.aim();if(x)return x;const w=this.w,j=this.active();
   if(j?.region===w.regionKey){const nearby=j.items.filter(o=>!Object.hasOwn(j.collected,o.id)&&this.meshes.has(key(j.id,o.id))&&this.near(o)).map(o=>{const p=this.local(o);return {o,d:Math.hypot(p.x-w.walker.x,p.z-w.walker.z)};}).sort((a,b)=>a.d-b.d||a.o.id.localeCompare(b.o.id));if(nearby.length){const o=nearby[0].o;return {kind:'sample-pick',id:j.id,object:o.id,text:'Pick up '+title({def:o.def})};}
     if(j.items.every(o=>Object.hasOwn(j.collected,o.id))&&this.near(j.destination)){const o=j.items.find(o=>!j.deposited.includes(o.id));if(o)return {kind:'sample-return',id:j.id,object:o.id,text:'Return '+title({def:o.def})+' · '+j.destination.label};}}
   const b=this.l.business?.target?.();if(b?.region===w.regionKey&&this.meshes.has('business:'+b.contractKey)&&this.l.business.near?.())return {kind:'sample-business',contractKey:b.contractKey,phase:b.phase,text:b.phase==='collect'?'Pick up assigned consignment':'Return consignment · '+b.label};
   return null;
 }
 use(t){
   const w=this.w;if(!this.onFoot())return false;if(t?.kind==='sample-transfer')return this.transfer.pack();
   if(t?.kind==='sample-business'){const b=this.l.business?.target?.();if(!b||b.contractKey!==t.contractKey||b.phase!==t.phase||!this.l.business.near?.())return false;const deposit=b.phase==='deliver',id='business:'+b.contractKey,m=deposit?goodMesh(b.def):this.meshes.get(id);if(!m)return false;const q=this.floor(b);if(!q)return false;if(deposit)this.l.group.add(m);
     const valid=()=>{const n=this.l.business?.target?.();return n?.contractKey===b.contractKey&&n.phase===b.phase&&this.l.business.near?.()&&(deposit||this.goods.room>0);};const commit=()=>{const r=deposit?this.l.business.deliver():this.l.business.collect();if(r?.ok&&!deposit)this.l.business.route?.();return r;},finish=pass=>{if(deposit||pass){dispose(m);if(!deposit)this.meshes.delete(id);}};
     if(!this.transfer.begin({mesh:m,tag:id,valid,commit,finish,deposit,at:V(q.x-w.origin.x,q.y+.045,q.z-w.origin.z)})){if(deposit)dispose(m);w.say?.('Stand beside the assigned item and check bag space.',2000);return false;}return true;
   }
   const j=this.get(t?.id),o=j?.items.find(q=>q.id===t.object);if(!j||!o||j.done||j.region!==w.regionKey)return false;const dep=t.kind==='sample-return';if(dep?!this.near(j.destination)||!j.items.every(o=>Object.hasOwn(j.collected,o.id))||j.deposited.includes(o.id):!this.near(o)||Object.hasOwn(j.collected,o.id))return false;
   const id=key(j.id,o.id),m=dep?goodMesh(o.def):this.meshes.get(id);if(!m)return false;if(dep)this.l.group.add(m);const q=this.floor(dep?j.destination:o);if(!q){if(dep)dispose(m);return false;}
   const valid=()=>this.get(j.id)===j&&!j.done&&this.w.regionKey===j.region&&(dep?this.near(j.destination)&&this.goods.get(j.collected[o.id])?.at==='bag':!Object.hasOwn(j.collected,o.id)&&this.goods.room>0&&!!this.floor(o)),commit=()=>dep?this.deposit(j,o):this.collect(j,o),finish=pass=>{if(dep||pass){dispose(m);if(!dep)this.meshes.delete(id);}};
   if(!this.transfer.begin({mesh:m,tag:j.id,valid,commit,finish,deposit:dep,at:V(q.x-w.origin.x,q.y+.045,q.z-w.origin.z)})){if(dep)dispose(m);w.say?.('Check bag space and your assigned item.',2000);return false;}return true;
 }
 marks(at,c){const j=this.active(),w=this.w;if(!j||j.region!==w.regionKey)return;const targets=j.items.every(o=>Object.hasOwn(j.collected,o.id))?[j.destination]:j.items.filter(o=>!Object.hasOwn(j.collected,o.id));for(const o of targets){const p=this.local(o);at(p.x,p.z,()=>{c.fillStyle='#55cfc0';c.strokeStyle='#182523';c.lineWidth=1.8;c.beginPath();c.moveTo(0,-7);c.lineTo(7,0);c.lineTo(0,7);c.lineTo(-7,0);c.closePath();c.fill();c.stroke();});}}
 pose(st){this.transfer.pose(st);}late(){this.transfer.late();}
 leave(){this.transfer.abort();this.clearMeshes();}
}
