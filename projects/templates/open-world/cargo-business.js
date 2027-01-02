// Own an ordinary local consignment operation, not another wallet or an
// online business. A deed supplies the depot, one protected Goods record
// supplies the parcel, and a real mapped shop supplies the delivery point.
import {gameStorage,isEphemeralGame} from '../../../src/core/game-storage.js';
const finite=v=>Number.isFinite(v),keyOk=k=>typeof k==='string'&&k.length<=80&&/^(capetown|johannesburg|durban):[0-9]+$/.test(k),n=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const label=(v,max=80)=>typeof v==='string'?v.slice(0,max):'',point=p=>p&&finite(p.x)&&finite(p.z)&&Math.abs(p.x)<2e6&&Math.abs(p.z)<2e6;
const result=(ok,msg)=>({ok,msg});
export const BUSINESS_DEF='businessparcel';
export const businessLedger=v=>{const serial=n(v?.serial),paid=Math.min(serial,n(v?.paid));return {serial,paid,done:Math.min(paid,n(v?.done)),earned:n(v?.earned)};};
export const consignmentFee=d=>Math.max(180,Math.min(720,Math.round((180+Math.max(0,Math.min(1400,d))*.38)/10)*10));
const openStage=s=>s==='stored'||s==='carried';
const clone=o=>JSON.parse(JSON.stringify(o));
function validRun(r){
 return r&&Number.isSafeInteger(r.serial)&&r.serial>0&&keyOk(r.depot)&&point(r.origin)&&point(r.to)&&typeof r.to.id==='string'&&r.to.id.length<=100&&Number.isSafeInteger(r.item)&&r.item>0&&Number.isSafeInteger(r.fee)&&r.fee>=180&&r.fee<=720&&['stored','carried','complete','cancelled'].includes(r.stage);
}
export class CargoBusiness{
 constructor(life){this.l=life;this.w=life.w;}
 get goods(){return this.l.daily.goods;}
 get data(){const m=this.l.data.me;let d=m.cargoBusiness;if(!d||d.v!==1)d=m.cargoBusiness={v:1,depot:null,run:null};if(!keyOk(d.depot))d.depot=null;if(d.run&&!validRun(d.run))d.run=null;return d;}
 get run(){return this.data.run;}
 get record(){return this.w.play.record;}
 get ledger(){return businessLedger(this.record?.business);}
 get enabled(){const w=this.w;return !!(w.active&&w.ready&&!w.loading&&!w.switching&&!w.startupPending&&w.mode==='play'&&!w.god&&!w.profile&&!w.a?.online&&!isEphemeralGame()&&w.regionKey&&this.record);}
 owned(){const d=this.l.data.me.deeds;return (Array.isArray(d)?d:[]).filter(d=>keyOk(d?.k)&&point(d));}
 uses(key){return this.run?.depot===key&&openStage(this.run.stage);}
 contractKey(r=this.run){return r?'business:'+r.serial:null;}
 storageAt(r=this.run){return r?'contract-storage:'+r.depot:null;}
 item(r=this.run){const it=r&&this.goods.get(r.item);return it?.def===BUSINESS_DEF&&it.contract===this.contractKey(r)?it:null;}
 active(){
  const r=this.run;
  // A payout receipt is in the same serialized record as the wallet. When
  // a previous save ended between wallet and Goods writes, never pay twice.
  if(this.enabled&&r&&openStage(r.stage)&&r.serial<=this.ledger.paid){if(this.item(r))this.goods.releaseContract?.(r.item,this.contractKey(r));r.stage='complete';}
  return this.run&&openStage(this.run.stage)?this.run:null;
 }
 // Reject a stale competing local tab before changing the balance or parcel.
 currentLedger(){
  try{const s=this.w.play.saveEntry();if(!s)return false;const raw=gameStorage.getItem(s.key);if(!raw)return this.ledger.serial===0;const saved=businessLedger(JSON.parse(raw)?.business);return JSON.stringify(saved)===JSON.stringify(this.ledger);}catch{return false;}
 }
 checkpoint(edit){
  if(!this.enabled||!this.currentLedger())return result(false,'Local progress changed. Reopen your game before continuing.');
  const d=this.data,g=this.goods,record=this.record,before=clone(d),items=clone(g.d.items),next=g.d.n,oldLedger=record.business?clone(record.business):null,credits=record.credits;
  const restore=()=>{Object.assign(d,before);g.d.items=items;g.d.n=next;record.credits=credits;if(oldLedger)record.business=oldLedger;else delete record.business;};
  let r;
  try{r=edit();if(!r?.ok){restore();return r||result(false,'The consignment could not be updated.');}
   const save=this.w.manualSave();
   if(save?.ok){this.w.play.refresh?.();return r;}
   // No successful payout is shown on a partial local multi-key save.
   // Preserve the receipt in memory (so retry cannot pay again), but a
   // verified clean rollback restores the whole edit.
   if(save?.partial){this.partial=true;return result(false,'Save was incomplete. Use Save Game or reopen before another consignment.');}
   restore();return result(false,save?.msg||'Could not save the consignment. Nothing changed.');
  }catch{restore();return result(false,'Could not save the consignment. Nothing changed.');}
 }
 choose(key){
  if(!this.enabled||this.partial||this.active())return result(false,'Finish your current consignment first.');
  const d=this.owned().find(x=>x.k===key);if(!d)return result(false,'Choose a property you actually own.');
  if(!key.startsWith(this.w.regionKey+':'))return result(false,'Travel to this property’s city first.');
  return this.checkpoint(()=>{this.data.depot=key;return result(true,'Storage registered at '+label(d.n)+'.');});
 }
 destination(depot){
  const w=this.w,stalls=this.l.stalls;
  const candidates=[];
  for(const s of stalls.all()){
   if(!['spaza','resale','garage'].includes(s.kind)||!point(s)||s.id==null)continue;
   const f=stalls.front(s,s.kind==='garage'?4:undefined),d=Math.hypot(f.x-depot.x,f.z-depot.z);
   if(!point(f)||d<120||d>1400||w.tilePending?.(f.x,f.z)||w.bi?.inside?.(f.x,f.z))continue;
   candidates.push({...f,id:String(s.id),n:label(s.name)||'Local shop',d});
  }
  candidates.sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id));
  // Booking only uses an actually connected local road approach; the
  // user still walks the final few metres to the real shop entrance.
  return candidates.slice(0,16).find(c=>w.graph?.route?.(depot,c,{walk:true,maxNodes:8000})?.length>1)||null;
 }
 book(){
  if(!this.enabled||this.partial||this.active())return result(false,'Finish or cancel your current consignment.');
  if(this.l.quest||this.l.work?.on||this.w.play.job)return result(false,'Finish your other active job before booking.');
  if(this.orphans().length)return result(false,'Return the incomplete saved parcels first.');
  const depot=this.owned().find(d=>d.k===this.data.depot);
  if(!depot||!depot.k.startsWith(this.w.regionKey+':'))return result(false,'Register an owned property in this city first.');
  const to=this.destination(depot);if(!to)return result(false,'No connected nearby shop is loaded. Visit your depot area and try again.');
  if(!this.goods.claimContract||!this.goods.transferContract||!this.goods.releaseContract)return result(false,'Parcel inventory is not ready.');
  return this.checkpoint(()=>{
   const serial=this.ledger.serial+1,r={serial,depot:depot.k,stage:'stored',origin:{x:depot.x,z:depot.z,n:label(depot.n)},to:{x:to.x,z:to.z,id:to.id,n:to.n},fee:consignmentFee(to.d)};
   const it=this.goods.claimContract(BUSINESS_DEF,this.contractKey(r),{at:this.storageAt(r),by:'consignment',place:r.origin.n});
   if(!it)return result(false,'Storage could not accept the parcel.');
   r.item=it.id;this.data.run=r;this.record.business={...this.ledger,serial};
   return result(true,'Parcel booked. Collect it at your owned depot.');
  });
 }
 target(){
  if(!this.enabled)return null;const r=this.active();if(!r||!r.depot.startsWith(this.w.regionKey+':'))return null;
  if(!this.owned().some(d=>d.k===r.depot)||!this.item(r))return null;
  const p=r.stage==='stored'?r.origin:r.to;
  return {x:p.x,z:p.z,region:this.w.regionKey,def:BUSINESS_DEF,phase:r.stage==='stored'?'collect':'deliver',itemId:r.item,contractKey:this.contractKey(r),label:r.stage==='stored'?'Collect sealed parcel':'Hand over sealed parcel'};
 }
 near(){
  const t=this.target(),w=this.w,p=w.walker;if(!t||w.home||w.driving||w.tour?.mode||w.skate?.active||w.storeActive||!point(p)||!finite(p.y)||p.swimming||p.c||p.m||w.tilePending?.(t.x,t.z))return null;
  if(Math.hypot(p.x-t.x,p.z-t.z)>2.5)return null;
  const raw=w.heightAt?.(t.x,t.z),h=w.groundAt?.(t.x,t.z,raw+.25);if(!finite(raw)||!finite(h)||Math.abs(p.y-h)>.65)return null;
  return t;
 }
 aim(){const t=this.near();return t?{kind:'business-contract',text:t.label}:null;}
 collect(){
  const t=this.near(),r=this.active(),it=this.item(r);if(!t||t.phase!=='collect'||!it||it.at!==this.storageAt(r)||this.partial)return result(false,'Go to the owned depot and collect the parcel.');
  return this.checkpoint(()=>{
   if(!this.goods.transferContract(it.id,this.contractKey(r),'bag'))return result(false,'Your bag is full or the parcel was moved.');
   r.stage='carried';return result(true,'Parcel collected. Take it to '+r.to.n+'.');
  });
 }
 deliver(){
  const t=this.near(),r=this.active(),it=this.item(r);
  if(!t||t.phase!=='deliver'||!it||!['bag','hand'].includes(it.at)||this.partial)return result(false,'Bring the parcel to the marked shop on foot.');
  const current=[...this.l.stalls.all()].find(s=>String(s.id)===r.to.id&&['spaza','resale','garage'].includes(s.kind));
  if(!current)return result(false,'The recipient is not loaded. Wait for the shop to appear.');
  if(this.ledger.paid>=r.serial)return result(false,'This consignment was already paid.');
  if(!Number.isFinite(this.record.credits)||this.record.credits<0)return result(false,'Your local wallet is unavailable.');
  return this.checkpoint(()=>{
   if(!this.goods.releaseContract(it.id,this.contractKey(r)))return result(false,'The parcel could not be reconciled.');
   r.stage='complete';const L=this.ledger;this.record.credits+=r.fee;this.record.business={serial:L.serial,paid:r.serial,done:L.done+1,earned:L.earned+r.fee};
   return result(true,'Consignment delivered · R '+r.fee+' paid.');
  });
 }
 orphans(){return this.goods.items.filter(it=>it.def===BUSINESS_DEF&&/^business:[0-9]+$/.test(it.contract||'')&&(!this.run||it.id!==this.run.item||!openStage(this.run.stage)));}
 repair(){if(!this.enabled||this.active()||!this.orphans().length||this.partial)return result(false,'No incomplete parcel to return.');return this.checkpoint(()=>{for(const it of this.orphans())if(!this.goods.releaseContract(it.id,it.contract))return result(false,'Could not return incomplete parcel.');return result(true,'Incomplete parcel returned. No payout.');});}
 cancel(){
  const r=this.active();if(!r||this.partial)return result(false,'No active consignment.');
  return this.checkpoint(()=>{const it=this.item(r);if(it&&!this.goods.releaseContract(it.id,this.contractKey(r)))return result(false,'The parcel could not be returned.');r.stage='cancelled';return result(true,'Consignment returned. No payment.');});
 }
 route(){
  const t=this.target();if(!t)return result(false,'No current destination in this city.');
  const ll=this.w.frame?.toLatLon(t.x,t.z);if(!ll)return result(false,'Map is not ready.');
  Promise.resolve(this.l.setNav({...ll,n:t.label})).catch(()=>this.w.say?.('Route unavailable · try the map pin again.',2500));return result(true,t.label+' marked on your map.');
 }
 use(){const t=this.near(),r=t?.phase==='collect'?this.collect():this.deliver();this.w.say?.(r.msg,3500);if(r.ok&&t?.phase==='collect')this.route();return r;}
 act(a){
  this.w.play.close?.();
  const r=a==='book'?this.book():a==='route'?this.route():a==='cancel'?this.cancel():a==='repair'?this.repair():a.startsWith('depot:')?this.choose(a.slice(6)):result(false,'Unknown consignment action.');
  this.w.say?.(r.msg,3500);if(r.ok&&a==='book')this.route();return r;
 }
 rows(row){
  if(!this.enabled)return '';
  const d=this.data,L=this.ledger,r=this.active(),own=this.owned();
  let html='<h4>Depot dispatch · Local</h4>'+row('Consignments',L.done+' delivered · R '+L.earned+' earned','Local save');
  if(r)return html+row(r.stage==='stored'?'Collect sealed parcel':'Deliver sealed parcel',r.stage==='stored'?r.origin.n:r.to.n,'R '+r.fee,'life:business:route')+row('Return consignment','Cancel and return the parcel','No payout','life:business:cancel');
  if(this.orphans().length)html+=row('Return incomplete saved parcel','Repair incomplete local contract custody without a payout.','Recovery','life:business:repair');
  if(!own.some(o=>o.k.startsWith(this.w.regionKey+':')))return html+row('Own a storage property','Buy a house in this city through the existing property system.','No deed');
  for(const o of own)if(o.k.startsWith(this.w.regionKey+':'))html+=row(o.n,o.k===d.depot?'Registered depot':'Register this owned depot',o.k===d.depot?'Selected':'Owned',o.k===d.depot?null:'life:business:depot:'+o.k);
  if(own.some(o=>o.k===d.depot&&o.k.startsWith(this.w.regionKey+':')))html+=row('Book a trade parcel','Collect at the depot and hand it over to a nearby shop.','New job','life:business:book');
  return html;
 }
}
