// Physical boot/cargo. Contents remain ordinary Goods records with exactly one location.
// This owns no vehicle mesh/rig: it reads the existing luggage well and trunk articulation.
import * as THREE from 'three';
import {bootOf,bulk,GOODS,title} from './goods.js';
import {FOOD} from './daily-rules.js';
import {goodMesh} from './belongings.js';
import {foodMesh} from './daily.js';
import {validCargoId,cargoIdOf,cargoAt,isCargoAt,newCargoId} from './cargo-key.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const vehicleBootReach=(c,p)=>{if(!c||!p||!Number.isFinite(c.yaw)||!Number.isFinite(c.cls?.len))return false;const dx=p.x-c.x,dz=p.z-c.z,s=Math.sin(c.yaw),a=Math.cos(c.yaw),forward=dx*s+dz*a,lateral=dx*a-dz*s;return Math.abs(lateral)<1.48&&Math.abs(forward+c.cls.len/2+.3)<1.45&&Math.abs(p.y-c.y)<1.45;};
export const safeCargoId=id=>validCargoId(id)?id:null;
export function cargoKnown(life,id){return validCargoId(id)&&life.garages.kept.some(r=>r.cargoId===id);}
export function activeCargoId(life){
 const w=life.w,c=w.car;if(w.a.online||w.life?.rides?.on||life.rides?.on||c.bike||life.garages.lent||!validCargoId(c.cargoId)||cargoKnown(life,c.cargoId))return null;return c.cargoId;
}
export function recoveryRecords(g,active,kept){const known=new Set([active,...kept.map(r=>r.cargoId)].filter(validCargoId));return g.items.filter(i=>isCargoAt(i.at)&&(!cargoIdOf(i.at)||!known.has(cargoIdOf(i.at))));}
export function cargoCheckpoint(g,commit,change){
 const before=structuredClone(g.d.items),n=g.d.n;let value;
 try{value=change();if(!value)return {ok:false,notChanged:true};const r=commit();if(r?.ok)return {ok:true,value};if(r?.partial)return {ok:false,partial:true,value,msg:r.msg};g.d.items=before;g.d.n=n;return {ok:false,msg:r?.msg||'Save failed; the items were not moved.'};}
 catch{g.d.items=before;g.d.n=n;return {ok:false,msg:'Save failed; the items were not moved.'};}
}
const eligible=it=>!!(GOODS[it.def]||FOOD[it.def]); // no weapon or executable asset path
const wipe=g=>{g?.removeFromParent();g?.traverse(o=>o.geometry?.dispose?.());};
function wellOf(model){const well=model?.body?.getObjectByName('luggage well'),floor=well?.children[0],p=floor?.geometry?.parameters;return well?.visible&&p?.width>.25&&p?.depth>.22?{well,w:p.width,d:p.depth,floor:floor.position.y+p.height/2}:null;}
/** Stand actual ordinary item meshes on the existing floor, at native scale, no overlap or clipping.
 * Objects too large for the authored visual cavity stay in the persistent ledger, not shrink/disappear.
 */
export function packedBoot(model,items,make=it=>FOOD[it.def]?foodMesh(it.def):goodMesh(it.def)){
 const q=wellOf(model),group=new THREE.Group();group.name='persistent cargo display';if(!q)return {group,count:0};
 const used=[],W=q.w-.12,D=q.d-.12;let count=0;for(const it of items.slice().sort((a,b)=>a.id-b.id)){if(count>=16||!eligible(it))continue;const m=make(it);if(!m)continue;m.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(m),sz=box.getSize(new THREE.Vector3());if(!sz.toArray().every(Number.isFinite)||sz.x<=0||sz.y>.23||sz.z<=0||sz.x>W||sz.z>D){wipe(m);continue;}
 const candidates=[];for(let z=-D/2;z+sz.z<=D/2+.0001;z+=.055)for(let x=-W/2;x+sz.x<=W/2+.0001;x+=.055)candidates.push({x,z,w:sz.x,d:sz.z});candidates.sort((a,b)=>Math.hypot(a.x+sz.x/2,a.z+sz.z/2)-Math.hypot(b.x+sz.x/2,b.z+sz.z/2));const spot=candidates.find(({x,z})=>!used.some(r=>x<r.x+r.w+.025&&x+sz.x+.025>r.x&&z<r.z+r.d+.025&&z+sz.z+.025>r.z));if(!spot){wipe(m);continue;}used.push(spot);m.position.x+=spot.x-box.min.x;m.position.z+=spot.z-box.min.z;m.position.y+=q.floor+.025-box.min.y;m.name='cargo-thing-'+it.id;group.add(m);count++;}
 q.well.add(group);return {group,count};
}
export class VehicleCargo{
 constructor(life){this.l=life;this.w=life.w;this.g=life.daily.goods;this.g.carKey=()=>cargoAt(activeCargoId(life));this.g.carAccess=()=>this.access();this.g.car=()=>bootOf(this.w.car.clsId);this.key='';this.displayed=0;}
 model(){return this.w.car?.mesh?.userData?.model;}
 near(){const w=this.w,c=w.car;return !w.a.online&&!w.home&&!w.driving&&!w.tour?.mode&&!w.walker?.swimming&&!w.ko?.down&&!this.l.rides?.on&&!this.l.garages.lent&&c.root?.visible&&Math.abs(c.speed||0)<.4&&vehicleBootReach(c,w.walker)&&!!this.model()?.trunk;}
 access(){return !this.blocked&&this.near()&&!!activeCargoId(this.l)&&this.model()?.trunk?.target===1;}
 aim(){return this.near()?{kind:'vehicle-boot',text:this.model().trunk.target?'Inspect boot':'Open boot'}:null;}
 commit(){return this.w.manualSave?.()||{ok:false,msg:'Local save unavailable'};}
 open(){
  if(!this.near())return this.w.say('Stand at the back of your parked car',2000);
  const c=this.w.car;if(!validCargoId(c.cargoId)){const id=newCargoId();if(!id)return this.w.say('Vehicle identity unavailable',2500);
   c.cargoId=id;const r=this.commit();if(!r.ok){if(!r.partial)c.cargoId=null;else this.blocked=true;return this.w.say(r.msg||'Vehicle could not be saved',3600);}
  }
  if(!activeCargoId(this.l))return this.w.say('This vehicle is not available. Fetch the stored car from your garage.',3600);
  this.model().trunk.target=1;this.menu=true;this.refresh();this.render();
 }
 refresh(){
  const model=this.model(),id=activeCargoId(this.l),items=id?this.g.in('car'):[],opened=model?.trunk?.target===1&&id;
  const k=opened?items.map(i=>i.id+':'+i.def+':'+i.q).join('|'):'';
  if(this.lastModel===model&&this.key===k&&this.opened===opened)return;
  wipe(this.display);this.display=null;this.displayed=0;this.lastModel=model;this.key=k;this.opened=opened;
  if(opened){const q=packedBoot(model,items);this.display=q.group;this.displayed=q.count;}
 }
 update(dt){
  const m=this.model();
  // The parked streamed car shares the existing model articulation (no new mesh or rig).
  if(m?.trunk?.target&&!this.near())m.trunk.target=0; m?.update?.(Math.min(.1,dt));
  if(this.menu&&this.w.play?.panel!=='talk')this.menu=false;
  this.refresh();
 }
 render(msg=''){
  if(!this.menu)return;
  const g=this.g,id=activeCargoId(this.l),items=id?g.in('car'):[],old=recoveryRecords(g,id,this.l.garages.kept);
  const itemRow=(it,verb,label,disabled=false)=>'<button class="z-row" data-z="life:boot:'+verb+':'+it.id+'"'+(disabled?' disabled':'')+'><span>'+esc(title(it))+(it.q>1?' × '+it.q:'')+'</span><span>'+label+'</span></button>';
  const local=this.access(),blocked=!local;
  const rows=items.map(it=>itemRow(it,'take','To bag',blocked||!!g.why(it,'bag'))).join('');
  const bag=g.in('bag').filter(eligible).map(it=>itemRow(it,'store','Put in boot',blocked||!!g.why(it,'car'))).join('');
  const recover=old.map(it=>itemRow(it,'recover','Recover to bag',blocked||g.room<1)).join('');
  this.w.shell.open('<header><b>'+esc(this.w.car.cls.name)+' · Boot</b><span>'+g.load+' / '+g.boot+'</span></header><p>One vehicle, its own contents. '+items.length+' stored records; '+this.displayed+' physically shown in this boot. Larger objects and extra quantities stay listed.</p>'+(g.load>g.boot?'<p>Over capacity. Take items out before adding more.</p>':'')+
   (this.blocked?'<p>Save incomplete. Stay in the game and retry before moving more items.</p><button class="z-btn" data-z="life:boot:retry">Retry save</button>':'')+
   '<h4>In this boot</h4><div class="z-menu">'+(rows||'<p>Empty.</p>')+'</div><h4>In your bag</h4><div class="z-menu">'+(bag||'<p>No items.</p>')+'</div>'+
   (old.length?'<h4>Unassigned / off-fleet cargo</h4><p>Saved before a vehicle was identified, or left in a vehicle no longer in your garage. Explicitly recover these items; nothing transfers automatically.</p><div class="z-menu">'+recover+'</div>':'')+
   '<footer><button class="z-btn" data-z="life:boot:close">Close boot</button></footer>','Boot',true);if(msg)this.w.shell.note(msg);
 }
 apply(change){const r=cargoCheckpoint(this.g,()=>this.commit(),change);if(r.partial)this.blocked=true;this.refresh();return r;}
 action(s){
  const [k,n]=s.split(':'),id=+n;if(k==='close'){this.menu=false;if(this.model()?.trunk)this.model().trunk.target=0;this.w.play.close();return;}
  if(k==='retry'&&this.blocked){const r=this.commit();if(r.ok)this.blocked=false;return this.render(r.msg);}
  if(!this.menu||!this.access())return this.w.say('Open the boot of your current parked car first',2200);
  const g=this.g,it=g.get(id);if(!it)return this.render('That thing is no longer here');
  let change;
  if(k==='take'&&it.at===g.carAt)change=()=>g.move(id,'bag');
  if(k==='store'&&it.at==='bag'&&eligible(it))change=()=>g.move(id,'car');
  if(k==='recover'&&g.room>0&&recoveryRecords(g,activeCargoId(this.l),this.l.garages.kept).includes(it))change=()=>{it.at='bag';return true;};
  if(!change)return this.render('That thing is not reachable from this vehicle.');
  const r=this.apply(change);this.render(r.ok?'Saved':r.msg||'No room, or this item is not available.');
 }
 moveFromThings(it,to){if(!this.access()||!((to==='car'&&it.at==='bag')||(to==='bag'&&it.at===this.g.carAt)))return {ok:false,msg:'Stand behind this vehicle and open its boot first.'};return this.apply(()=>this.g.move(it.id,to));}
 storeNew(def,o){if(!this.access())return null;const r=this.apply(()=>this.g.add(def,{...o,at:'car'}));if(r.partial)this.w.say(r.msg||'Save incomplete. Stay in the game and retry.',4000);return r.ok||r.partial?r.value:null;}
 dispose(){wipe(this.display);this.display=null;this.menu=false;if(this.model()?.trunk)this.model().trunk.target=0;}
}
