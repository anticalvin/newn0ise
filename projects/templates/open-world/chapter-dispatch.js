// Original fictional chapter jobs. The route/custody system moves abstract
// exhibition samples, not real contraband or operational criminal methods.
import {gameProfile} from '../../../ui/mzanzi-state.js';
import {gameStorage} from '../../../src/core/game-storage.js';
import {writeCheckpoint} from './local-checkpoint.js';

const step = (id,title,role,intro,pay,defs,pick,drop) => Object.freeze({id,title,role,intro,pay,defs:Object.freeze(defs),pick:Object.freeze(pick),drop:Object.freeze(drop)});
export const CHAPTER_DISPATCH=Object.freeze([
  step('chapter-dispatch-01','First favour','Runner','Mr Maseko knows the fictional Red Line Circle. They want two sealed exhibition samples moved. Keep the receipt and I will pay you for your time.',180,['sampleparcel','sampleparcel'],[-110,99],[-270,241]),
  step('chapter-dispatch-02','The ledger','Courier','The Circle thinks everybody is a number on a ledger. Bring these three prop vouchers to our contact. Decide for yourself if you want another job after this.',260,['samplevoucher','samplevoucher','sampleparcel'],[-248,206],[-95,365]),
  step('chapter-dispatch-03','A little shine','Trusted runner','Nandi says you should keep your own dreams, not somebody else’s. Three exhibition pieces need returning to their display contact. Nothing else is part of this job.',400,['samplegem','samplegem','samplevoucher'],[96,288],[-295,425]),
  step('chapter-dispatch-04','Different roads','Independent runner','The Circle offers more promises than it keeps. Deliver four sealed game samples, then take your pay. Where you go next is your decision.',620,['sampleparcel','samplevoucher','samplegem','sampleparcel'],[-260,535],[-49,506])
]);
const ID=new Set(CHAPTER_DISPATCH.map(q=>q.id)),PLAY_KEY='n0ise.za.dispatch.v1',LINK='life:chapter-one:dispatch-';
export const dispatchReceiptIds=value=>Array.isArray(value)?[...new Set(value.filter(k=>ID.has(k)))].slice(0,CHAPTER_DISPATCH.length):[];
const itemId=(q,i)=>q.id+'-item-'+(i+1);
const ids=q=>q.defs.map((_,i)=>itemId(q,i));
const point=p=>Number.isFinite(p?.lat)&&Number.isFinite(p.lon)&&p.lat>=-27&&p.lat<=-25&&p.lon>=27&&p.lon<=29;
const full=(set,want)=>Array.isArray(set)&&set.length===want.length&&new Set(set).size===want.length&&want.every(k=>set.includes(k));
// Only exact physical custody proof, never an event-name alone or UI click.
export function delivered(q,s){
  const expected=ids(q);return !!(s?.id===q.id&&s.region==='johannesburg'&&s.total===expected.length&&s.done===true&&full(s.collected,expected)&&full(s.deposited,expected));
}
function eligible(w,c){
  return !!(c?.phase===3&&w.life?.data?.me?.chapterOne===c&&w.regionKey==='johannesburg'&&gameProfile()?.mode==='story'&&!w.a?.online&&!w.profile&&!w.god&&w.life.samples);
}
export function dispatchState(c){
  const d=c?.dispatch;if(d==null)return {v:1,next:0,active:null};
  if(d?.v!==1||!Number.isInteger(d.next)||d.next<0||d.next>CHAPTER_DISPATCH.length)return null;
  const a=d.active,q=CHAPTER_DISPATCH[d.next];
  if(a!=null&&(!q||a.id!==q.id||a.region!=='johannesburg'||!point(a.destination)||!Array.isArray(a.items)||a.items.length!==q.defs.length||!a.items.every((p,i)=>point(p)&&p.id===itemId(q,i)&&p.def===q.defs[i])))return null;
  return d;
}
export function dispatchActive(w,c){return !!(eligible(w,c)&&dispatchState(c)?.active);}
function validSite(w,p,used){
  return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&!w.tilePending(p.x,p.z)&&(!w.tileAt||w.tileAt(p.x,p.z)?.state==='ready')&&!w.bi.inside(p.x,p.z)&&w.graph.clearOfRoads(p.x,p.z,.48)&&used.every(u=>Math.hypot(p.x-u.x,p.z-u.z)>1.5);
}
// Stable offsets around an existing story tile, snapped to loaded real sidewalk
// geometry. No invented drivable routes or real street addresses in dialogue.
function site(w,x,z,used){
  for(const [u,v] of [[0,0],[-15,0],[15,0],[0,15],[0,-15],[-25,25],[25,25]]){
    const n=w.graph?.nearest(x+u,z+v,160,true),e=n?.edge;
    if(!e?.cls?.car||/^(motorway|trunk|primary)/.test(e.c)||e.r.deck||e.r.bridge||e.r.tunnel)continue;
    for(const t of [0,.035,-.035,.1,-.1,.18,-.18,.28,-.28])for(const side of [1,-1]){
      const p=w.life.spot(e,Math.max(.05,Math.min(.95,n.t+t)),side,1.9);
      if(validSite(w,p,used))return p;
    }
  }
  return null;
}
export function planDispatch(w,home,q){
  const used=[],items=[];
  for(let i=0;i<q.defs.length;i++){const p=site(w,home.x+q.pick[0]+i*4,home.z+q.pick[1]+i*2,used);if(!p)return null;used.push(p);const ll=w.frame.toLatLon(p.x,p.z);if(!point(ll))return null;items.push({id:itemId(q,i),def:q.defs[i],lat:ll.lat,lon:ll.lon});}
  const p=site(w,home.x+q.drop[0],home.z+q.drop[1],used);if(!p||used.some(u=>Math.hypot(p.x-u.x,p.z-u.z)<35))return null;
  const ll=w.frame.toLatLon(p.x,p.z);if(!point(ll))return null;
  return {id:q.id,label:q.title,region:'johannesburg',items,destination:{lat:ll.lat,lon:ll.lon,label:'Maseko’s receiving contact'}};
}
function atContact(w,c,o){
  return eligible(w,c)&&!!o&&w.chapterSpeaker===o&&o.id==='chapter-one:contact'&&o.where==='chapter-one'&&w.play.panel==='talk'&&!w.driving&&!w.home&&!w.knocked&&!w.tour?.mode&&o.ac?.state!=='dead'&&o.ac?.pos&&Math.hypot(o.ac.pos.x+w.origin.x-w.walker.x,o.ac.pos.z+w.origin.z-w.walker.z)<=5;
}
const status=(w,q)=>w.life.samples.status(q.id);
function readReceipts(w){
  try{
    const raw=JSON.parse(gameStorage.getItem(PLAY_KEY)||'null'),stored=dispatchReceiptIds(raw?.chapterDispatchPaid),live=dispatchReceiptIds(w.play.record?.chapterDispatchPaid);
    if(!raw||!Number.isFinite(raw.credits)||raw.credits!==w.play.record?.credits||raw.completed!==w.play.record?.completed||!full(live,stored))return null;
    return live;
  }catch{return null;}
}
function payCheckpoint(w,d,{add,advance}){
  const r=w.play.record,old={credits:r.credits,completed:r.completed,receipts:r.chapterDispatchPaid,next:d.next,active:d.active},receipts=readReceipts(w);
  if(!receipts||!Number.isFinite(r.credits)||!Number.isInteger(r.completed))return {ok:false,msg:'Could not verify your local receipt. Reload your saved game before claiming.'};
  const missing=add.filter(q=>!receipts.includes(q.id));r.chapterDispatchPaid=[...receipts,...missing.map(q=>q.id)];r.credits+=missing.reduce((n,q)=>n+q.pay,0);r.completed+=missing.length;
  if(advance){d.next++;d.active=null;}
  let result={ok:false};try{result=writeCheckpoint([w.play.saveEntry(),w.life.saveEntry()],gameStorage);}catch{}
  if(!result.ok){
    r.credits=old.credits;r.completed=old.completed;if(old.receipts===undefined)delete r.chapterDispatchPaid;else r.chapterDispatchPaid=old.receipts;d.next=old.next;d.active=old.active;
    return {ok:false,msg:result.partial?'Payout could not be verified. Reload your local save to reconcile the receipt.':'Payout not recorded. Try again; your delivery is still complete.'};
  }
  w.play.refresh?.();return {ok:true,paid:missing.reduce((n,q)=>n+q.pay,0)};
}
function needRepair(w,d,verify=false){
  // HUD and NPC offers run frequently; verify browser storage only on
  // physical contact/action, never every rendering frame.
  const receipt=verify?readReceipts(w):dispatchReceiptIds(w.play.record?.chapterDispatchPaid);return receipt==null?null:CHAPTER_DISPATCH.slice(0,d.next).filter(q=>!receipt.includes(q.id));
}
export function dispatchOffer(w,c){
  if(!eligible(w,c))return null;const d=dispatchState(c),q=d&&CHAPTER_DISPATCH[d.next];
  return q?{name:q.title,pay:q.pay}:d&&needRepair(w,d)?.length?{name:'Reconcile dispatch receipts',pay:0}:null;
}
function nextPoint(w,c,d,q){
  const a=d.active,s=status(w,q);if(!a||!s||delivered(q,s))return c.contact&&{...w.frame.toLatLon(c.contact.x,c.contact.z),label:'Mr Maseko'};
  return a.items.find(p=>!s.collected?.includes(p.id))||a.destination;
}
export function dispatchBrief(w,c){
  if(!eligible(w,c))return null;const d=dispatchState(c);if(!d)return null;const q=CHAPTER_DISPATCH[d.next],repair=needRepair(w,d);
  if(repair?.length)return {name:'Red Line · Dispatch',text:'Return to Mr Maseko to reconcile saved delivery receipts.',status:'Receipt check',d:c.contact?Math.hypot(c.contact.x-w.walker.x,c.contact.z-w.walker.z):null};
  if(!q)return {name:'Red Line · Dispatch',text:'All four jobs complete. Your next step is yours.',status:'Done',d:null};
  const s=d.active&&status(w,q),p=nextPoint(w,c,d,q),local=p&&w.frame.toLocal(p.lat,p.lon),distance=local?Math.hypot(local.x-w.walker.x,local.z-w.walker.z):null;
  if(!d.active)return {name:q.title,text:'Talk to Mr Maseko to take the job.',status:'Available',d:distance};
  if(delivered(q,s))return {name:q.title,text:'Delivery complete. Return to Mr Maseko to claim pay.',status:'Ready to claim',d:distance};
  if(!s||!s.active)return {name:q.title,text:'Return to Mr Maseko to reset this job.',status:'Retry',d:distance};
  const n=q.defs.length,col=ids(q).filter(k=>s.collected?.includes(k)).length,dep=ids(q).filter(k=>s.deposited?.includes(k)).length;
  return {name:q.title,text:col<n?'Collect the individual game samples · '+col+' / '+n:'Deliver each sample at the receiving point · '+dep+' / '+n,status:'In progress',d:distance};
}
export function dispatchMenu(w,c,row){
  const b=dispatchBrief(w,c),d=dispatchState(c);if(!b||!d)return '';
  return '<h4>Red Line · Dispatch</h4>'+row(b.name,b.text,b.status,!w.home&&b.d!=null?LINK+'route':null)+CHAPTER_DISPATCH.map((q,i)=>row(i<=d.next?q.title:'Locked dispatch',i<=d.next?q.role:'Finish the prior job',i<d.next?'Done':i===d.next?'R '+q.pay:'Locked')).join('');
}
export function dispatchTalk(w,c,o){
  if(!eligible(w,c))return;
  w.chapterSpeaker=o;
  const d=dispatchState(c),q=d&&CHAPTER_DISPATCH[d.next],b=dispatchBrief(w,c),repair=d&&needRepair(w,d,true);
  const talk=(text,actions)=>w.shell.talk(o.name,'Repair shop contact',text,[...actions,['close','Later']],'Red Line · Dispatch');
  if(!d||repair==null)return talk('We could not verify the saved dispatch. Reload your local game before continuing.',[]);
  if(repair.length)return talk('There is a missing local payment receipt. We can check the completed deliveries against it.',[[LINK+'repair','Reconcile receipt']]);
  if(!q)return talk('All four jobs are passed. The Circle does not own your future. Keep what you earned.',[]);
  if(!d.active)return talk(q.intro,[[LINK+'accept','Take the job','R '+q.pay]]);
  if(b.status==='Ready to claim')return talk('All the samples made it. Here is the money we agreed.',[[LINK+'claim','Claim pay','R '+q.pay]]);
  if(b.status==='Retry')return talk('This dispatch is no longer open. Reset just this job to try again.',[[LINK+'cancel','Reset this job']]);
  return talk(b.text,[[LINK+'route','Show the way'],[LINK+'cancel','Drop this job']]);
}
function close(w){w.chapterSpeaker=null;w.play.close();}
// Cancel and reset the same physical contract, not the broader chapter.
export function cancelDispatch(w,c,reason=null){
  if(!eligible(w,c))return false;const d=dispatchState(c),q=d&&CHAPTER_DISPATCH[d.next];if(!d?.active||!q)return false;
  const s=status(w,q);if(delivered(q,s))return false;
  const old=d.active;d.active=null;
  let ok=false,why;
  if(s?.active){const r=w.life.samples.cancel(old.id);ok=!!r?.ok;why=r?.msg;}
  else ok=w.life.save();
  if(!ok){d.active=old;if(reason)w.say(why||'Could not reset dispatch. Try again at Mr Maseko.',3600);return false;}
  if(reason)w.shell.card('Dispatch paused',reason+' · Return to Mr Maseko to retry.',true);
  return true;
}
export function dispatchAction(w,c,action,o,home){
  if(!eligible(w,c))return false;const d=dispatchState(c),q=d&&CHAPTER_DISPATCH[d.next];if(!d)return false;
  if(action==='route'){
    if(w.home)return false;const p=q?nextPoint(w,c,d,q):c.contact&&{...w.frame.toLatLon(c.contact.x,c.contact.z),label:'Mr Maseko'};
    if(!p)return false;if(w.play.panel==='talk')close(w);w.shell.pause(false);void w.life.setNav({...p,n:p.label||q?.title||'Dispatch'});return true;
  }
  if(!atContact(w,c,o))return false;
  const repair=needRepair(w,d,true);
  if(action==='repair'){
    if(!repair?.length||!repair.every(job=>delivered(job,status(w,job))))return w.say('Delivery records are unavailable. No payout was added.',3600),false;
    const r=payCheckpoint(w,d,{add:repair,advance:false});if(!r.ok)return w.say(r.msg,3600),false;close(w);w.shell.card('Receipts reconciled','R '+r.paid,true);return true;
  }
  if(!q||repair==null||repair.length)return false;
  if(action==='accept'){
    if(d.active||w.life.quest||w.life.work?.on||w.play.job)return w.say('Finish your current job first.',2600),false;
    const spec=planDispatch(w,home,q);if(!spec)return w.say('The receiving places are not ready yet. Try again in a moment.',3400),false;
    const previous=c.dispatch;c.dispatch={...d,active:spec};
    // Samples.start writes the same Life record as this chapter's active spec.
    const result=w.life.samples.start(spec);
    if(!result?.ok){if(previous===undefined)delete c.dispatch;else c.dispatch=previous;return w.say(result?.msg||'Dispatch could not be prepared. Try again.',3400),false;}
    close(w);w.shell.card(q.title,'Collect each individual game sample.',true);void w.life.setNav({...spec.items[0],n:q.title});return true;
  }
  if(action==='cancel'){if(!cancelDispatch(w,c))return w.say('This dispatch could not be dropped. Check the current delivery.',3200),false;close(w);return true;}
  if(action==='claim'){
    if(!d.active||!delivered(q,status(w,q)))return w.say('The complete delivery has not been recorded.',3200),false;
    const r=payCheckpoint(w,d,{add:[q],advance:true});if(!r.ok)return w.say(r.msg,3600),false;
    close(w);w.shell.card('Dispatch passed',q.title+(r.paid?' · R '+r.paid:' · Receipt already recorded'),true);return true;
  }
  return false;
}
