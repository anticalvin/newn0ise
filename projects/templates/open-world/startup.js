import { HOMES } from './homeplan.js';
import { validProfile } from '../../../ui/mzanzi-state.js';
// Home ownership is the authored local safehouse in the saved city, never a
// rented hotel, stranger's house, online lobby or invented cross-region home.
export function resumeApartment(options, profile, saved, manifest) {
  const local=validProfile(profile);
  if(!options.homeResume||options.mzanziArrival||options.profile||!local||local.mode==='online'||!saved||!Object.hasOwn(HOMES,saved.region))return null;
  const home=HOMES[saved.region],region=manifest?.regions?.[saved.region];
  return region?.tiles?.[home.tile]?{region:saved.region,home}:null;
}
export const STARTUP_LIMIT=25000;
export const LOCAL_ACTORS=3;
function localPeople(app) {
  const p=app.player?.pos,C=app.bchars;if(!p||!C?.on)return [];
  return (app.combat?.actors||[]).filter(a=>!a.isPlayer&&a.character&&a.root?.visible!==false&&a.pos&&Math.abs(a.pos.y-p.y)<3.5&&Math.hypot(a.pos.x-p.x,a.pos.z-p.z)<Math.min(24,C.range||24))
    .sort((a,b)=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z)-Math.hypot(b.pos.x-p.x,b.pos.z-p.z)).slice(0,Math.max(LOCAL_ACTORS,C.max||18));
}
export const criticalPeople=app=>localPeople(app).slice(0,LOCAL_ACTORS);
export function startupStatus(app, home, started, now) {
  const C=app.bchars,player=app.player,disabled=!C?.on,basic=app.creatorBody?.mode==='basic';
  const nearby=localPeople(app),people=nearby.slice(0,LOCAL_ACTORS),waiting=people.filter(a=>!a.modelAsset),fallbackWaiting=nearby.filter(a=>!a.modelAsset);
  const human=disabled||basic||!!player?.modelAsset;
  const failed=!!C?.userFailed||!!(C?.failed&&!C?.h&&!C?.busy),expired=now-started>=STARTUP_LIMIT;
  return {home,human,waiting,fallbackWaiting,people,failed,expired,ready:home&&(disabled||human&&!waiting.length||failed)&&now-started>=400};
}
