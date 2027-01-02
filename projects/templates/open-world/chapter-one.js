// Original fictional MZANZI story, using real map geometry but invented residents.
// Existing local progress is never reset or repurposed when selecting Story.
import {gameProfile} from '../../../ui/mzanzi-state.js';
import {gameStorage} from '../../../src/core/game-storage.js';
import {writeCheckpoint} from './local-checkpoint.js';
import {CRAFT} from './crafts.js';
import {migrate} from './goods.js';
import {dispatchActive,dispatchOffer,dispatchTalk,dispatchAction,dispatchBrief,dispatchMenu,cancelDispatch} from './chapter-dispatch.js';

export const CHAPTER_HOME=Object.freeze({region:'johannesburg',tile:'-3_-6',id:642334005,x:-2320.5,z:-5892.575});
const KEYS=['n0ise.world.save.v1','n0ise.za.life.v1','n0ise.za.dispatch.v1'];
export function canStartChapter(profile,o,saved,storage=gameStorage){
  // A refresh before the first checkpoint is still a fresh Story. Any
  // existing world/life/dispatch record remains a hard migration boundary.
  if(profile?.mode!=='story'||(!o.mzanziArrival&&!o.homeResume)||saved||o.profile)return false;
  try{return KEYS.every(k=>storage.getItem(k)===null);}catch{return false;}
}
export function chapterData(life) {
  const c=life?.data?.me?.chapterOne;
  return c?.v===1&&c.house===CHAPTER_HOME.id&&Number.isInteger(c.phase)&&c.phase>=0&&c.phase<=3?c:null;
}
export function chapterHere(w){
  return gameProfile()?.mode==='story'&&!w.a.online&&!w.profile&&w.regionKey===CHAPTER_HOME.region?chapterData(w.life):null;
}
// Authored fictional opening, not a real neighborhood crime rating. The
// threat loop is local, bounded, and absent from other modes/chapters.
export function chapterStreet(w){
  const c=chapterHere(w),p=w.walker;
  return !!(c&&c.phase<3&&p&&w.inTown&&!w.home&&!w.startupPending&&Math.hypot(p.x-CHAPTER_HOME.x,p.z-CHAPTER_HOME.z)<420);
}
export function ownedStoryHouse(w) {
  const rec=w.bi?.byTile?.get(CHAPTER_HOME.tile)?.find(r=>r.b?.id===CHAPTER_HOME.id);
  const I=rec&&w.indoors?.info(rec);
  return I?.kind==='house'&&!I.honest&&!I.den&&!I.room?I:null;
}
export function storyStart(w){
  const I=ownedStoryHouse(w);if(!canStartChapter(gameProfile(),{mzanziArrival:true},null)||!I||!w.life?.data?.me||!w.play?.record)return false;
  const me=w.life.data.me,r=w.play.record,old={credits:r.credits,bank:r.bank,deeds:me.deeds,visible:w.car.root.visible};
  if(chapterData(w.life)||me.deeds?.length)return false;
  const goods=w.life.daily?.goods||migrate(me),oldGoods=structuredClone(goods.d);
  if(!goods.items.some(i=>i.def==='board')&&!goods.add('board',{cond:0,by:'starter'}))return false;
  goods.d.starterSkate=true;
  me.chapterOne={v:1,house:I.id,phase:0,food:false,outfit:false,cut:false,rode:false};
  // Family home, not a purchase or cash reward. No real address in dialogue.
  me.deeds=[{k:w.indoors.deeds.key(I),n:'Family home',x:I.f.x,z:I.f.z,p:0}];
  r.credits=120;r.bank=0;w.car.root.visible=false;w.driving=false;
  Object.assign(w.walker,{x:I.f.x+I.f.nx*.8,z:I.f.z+I.f.nz*.8,y:w.groundAt(I.f.x+I.f.nx*.8,I.f.z+I.f.nz*.8),yaw:I.f.yaw,vx:0,vy:0,vz:0});
  let ok=false;try{ok=writeCheckpoint([w.play.saveEntry(),w.life.saveEntry(),w.saveEntry()],gameStorage).ok;}catch{}
  if(!ok){for(const k of Object.keys(goods.d))delete goods.d[k];Object.assign(goods.d,oldGoods);delete me.chapterOne;if(old.deeds===undefined)delete me.deeds;else me.deeds=old.deeds;r.credits=old.credits;r.bank=old.bank;w.car.root.visible=old.visible;return false;}
  return true;
}
export function chapterEvent(w,key){
  const c=chapterHere(w);if(!c||c.phase!==0||!['food','outfit','cut','rode'].includes(key)||c[key])return false;
  const old={...c};c[key]=true;
  if(c.food&&c.outfit&&c.rode)c.phase=1;
  if(!w.life.save()){Object.assign(c,old);return false;}
  if(c.phase===1)w.say('Nandi is waiting nearby. Look for her on the map.',3800);
  return true;
}
function contact(w,phase){
  const c=chapterHere(w);if(!c||phase<1||phase>2)return null;
  const k=phase===1?'friend':'contact';if(!c[k]){
    const o=CHAPTER_HOME,r=w.graph?.nearest(o.x+(phase===1?-130:-280),o.z+(phase===1?40:150),180,true);
    if(!r)return null;
    const p=w.life.aside(r); if(!p||w.bi.inside(p.x,p.z)||!w.graph.clearOfRoads(p.x,p.z,.35))return null;
    c[k]={x:p.x,z:p.z,yaw:p.yaw};if(!w.life.save()){delete c[k];return null;}
  }
  return {...c[k],id:'chapter-one:'+k,where:'chapter-one',name:phase===1?'Nandi':'Mr Maseko',phase};
}
export function chapterStaff(w){const c=chapterHere(w);const p=contact(w,c?.phase===3&&w.life.samples?2:c?.phase);return p?[p]:[];}
export const chapterDispatchActive=w=>dispatchActive(w,chapterHere(w));
export const chapterDispatchBrief=w=>dispatchBrief(w,chapterHere(w));
export const chapterDispatchMenu=(w,row)=>dispatchMenu(w,chapterHere(w),row);
export const chapterDispatchKnockdown=w=>cancelDispatch(w,chapterHere(w),'You went down');
export function chapterOffer(w,o){const c=chapterHere(w);if(c?.phase===3&&o.id==='chapter-one:contact')return dispatchOffer(w,c);return c&&c.phase===o.phase?{name:c.phase===1?'Meet Nandi':'Meet Mr Maseko',pay:0}:null;}
export function chapterTalk(w,o){
  const c=chapterHere(w);if(c?.phase===3&&o.id==='chapter-one:contact')return dispatchTalk(w,c,o);
  if(!chapterOffer(w,o))return;
  w.chapterSpeaker=o;
  const l=o.phase===1?'I heard you were back. You still have that bicycle? Mr Maseko runs a repair shop nearby. He needs someone reliable, not someone with a fancy car. Tell him I sent you.':'Nandi told me you are looking for work. Start with the small jobs. Earn your own money, then decide where you want to go. No promises, only a fair day’s pay.';
  w.shell.talk(o.name,o.phase===1?'Old friend':'Repair shop contact',l,[['life:chapter-one:continue',o.phase===1?'I will go and see him':'I will start with the work'],['close','Later']],'Chapter one');
}
export function chapterAct(w,id){
  const c=chapterHere(w),o=w.chapterSpeaker;if(id.startsWith('dispatch-'))return dispatchAction(w,c,id.slice(9),o,CHAPTER_HOME);if(id==='route'){const p=contact(w,c?.phase);if(p){w.shell.pause(false);void w.life.setNav({...w.frame.toLatLon(p.x,p.z),n:p.name});}return;}
  if(id!=='continue'||!c||c.phase>=3||!o||!chapterOffer(w,o)||w.play.panel!=='talk'||!o.ac||o.ac.state==='dead'||Math.hypot(o.ac.pos.x+w.origin.x-w.walker.x,o.ac.pos.z+w.origin.z-w.walker.z)>5)return;
  const old=c.phase;c.phase++;if(!w.life.save()){c.phase=old;return w.say('Could not save the conversation. Try again.',3600);}
  w.chapterSpeaker=null;w.play.close();w.shell.card(old===1?'An introduction':'A beginning',old===1?'Meet Mr Maseko':'Work contacts are available in Dispatch and Nearby. Earn and save at your own pace.',true);
}
export function chapterBrief(w){
  const c=chapterHere(w);if(!c)return null;
  const text=c.phase===0?[!c.food?'Buy something to eat':'',!c.outfit?'Choose an outfit at home':'',!c.rode?'Take the bicycle or skateboard around the neighbourhood':''].filter(Boolean).join(' · '):c.phase===1?'Meet Nandi':c.phase===2?'Meet Mr Maseko':w.life.samples?'Talk to Mr Maseko for Red Line dispatch jobs':'Find paid work in Nearby or Dispatch';
  const p=c.phase>=1&&c.phase<=2?c[c.phase===1?'friend':'contact']:null;
  return {name:'Chapter one · Small beginnings',text,status:c.phase>=3?'Done':'In progress',d:p?Math.hypot(p.x-w.walker.x,p.z-w.walker.z):null};
}
// A separate normal bicycle item in the existing venue/vehicle system, not a
// new controller. Only materialize when the actual starter frontage is loaded.
export function chapterCycle(w){
  const c=chapterHere(w);if(!c||!w.venues?.items||w.venues.items.some(o=>o.chapterOne))return;
  const I=ownedStoryHouse(w);if(!I||!w.indoors.deeds.owns(I))return;
  const p={x:I.f.x+I.f.nx*1.1-I.f.nz*2,z:I.f.z+I.f.nz*1.1+I.f.nx*2};
  if(w.bi.inside(p.x,p.z))return;
  const o={...p,y:w.groundAt(p.x,p.z),yaw:I.f.yaw,c:CRAFT.cycle,id:'cycle',paint:0,chapterOne:true};
  o.home={x:o.x,y:o.y,z:o.z,yaw:o.yaw};w.venues.items.push(o);
}
