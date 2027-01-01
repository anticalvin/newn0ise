import {chapterHere} from './chapter-one.js';
// A small, independent story opening bound to real lobby/flat interactions.
// Save only the arrival phase; ordinary jobs and house access are untouched.
import { gameProfile } from '../../../ui/mzanzi-state.js';
import { HOMES, LOBBY, FLATS, toHome, toWorld } from './homeplan.js';
export const ARRIVALS = Object.freeze({
  sienna: Object.freeze({region:'johannesburg', title:'East of the Rain', host:'Sienna? Fifth floor. It’s almost time for the afternoon thunder. Take the lift, then look out at Braamfontein. Find your bearings before you run off again.', view:'Up here, the city almost sounds quiet. You have somewhere to start.'}),
  male: Object.freeze({region:'durban', title:'Salt on the Rail', host:'Jules. Seventh floor. You can hear the traffic even up there, but the veranda looks out towards the sea. Go on, put your feet down for a minute.', view:'Salt in the air. The sea looks different every time you stop and look.'}),
});
export function arrivalFor(p, region) { const d=p?.mode==='story' && Object.hasOwn(ARRIVALS,p?.kind) && ARRIVALS[p.kind]; return d && d.region===region ? {...d,key:p.kind} : null; }
export function arrivalPhase(me, key) { const a=me?.arrivals; if(a==null)return 0; if(a.v!==1 || !a.phases || typeof a.phases!=='object'||Array.isArray(a.phases))return null; const n=a.phases[key]; return n==null?0:Number.isInteger(n)&&n>=0&&n<=4?n:null; }
export function advanceArrival(life,key,next) { const me=life.data.me, old=me.arrivals, prev=arrivalPhase(me,key); if(!Object.hasOwn(ARRIVALS,key)||!((next===1&&prev===0)||(next===2&&prev===1)||(next===3&&(prev===1||prev===2))||(next===4&&[0,1,2].includes(prev))))return false; me.arrivals={v:1,phases:{...old?.phases,[key]:next}}; try{if(life.save())return true;}catch{} if(old===undefined)delete me.arrivals;else me.arrivals=old; return false; }
function at(w,h,spot){if(!spot||!h||Math.abs(w.walker.y-h.y)>.9)return false; const [u,v]=toHome(h,w.walker.x,w.walker.z);return Math.hypot(u-spot[0],v-spot[1])<=spot[2]+.03;}
export class HomeWelcome {
  constructor(homes){this.homes=homes;this.w=homes.w;this.pending=null;const p=gameProfile();this.definition=arrivalFor(p,ARRIVALS[p?.kind]?.region);}
  get def(){const w=this.w;return !chapterHere(w)&&!w.a.online&&!w.profile&&this.definition?.region===w.regionKey?this.definition:null;}
  phase(d=this.def){return d?arrivalPhase(this.w.life.data.me,d.key):null;}
  ownFlat(h=this.w.home){const d=this.def,L=this.homes.L;return !!d&&!!h&&h===this.w.home&&h.small&&!h.visit&&!h.parking&&L?.key===d.region&&L.h===HOMES[d.region]&&h.name===L.h.name;}
  brief(){const d=this.def,p=this.phase(d); if(!d||p===null)return null;const upstairs=this.ownFlat();return {name:d.title,text:p===0?'Speak to '+HOMES[d.region].host[0]+' at '+HOMES[d.region].name:(p===1||p===2)&&!upstairs?'Take the lift to your flat':p===1||p===2?'Walk over to the view':p===3?'Welcome home':'Welcome skipped',status:p===3?'Done':p===4?'Skipped':p===0?'Optional':'In progress'};}
  offer(){const w=this.w,d=this.def,L=this.homes.L,host=this.homes.host; if(!d||this.phase(d)!==0||!host||host.state==='dead'||w.home!==L||L.key!==d.region||!at(w,L,LOBBY.spots.find(s=>s[4]==='host')))return false; w.shell.talk(L.h.host[0], L.h.host[1], d.host, [['life:welcome:continue','Take the lift'],['life:welcome:skip','Skip welcome'],['close','Later']],d.title); this.pending={d,L,host}; w.talkcam.shot({ac:host,lobby:L},d.key==='male'?3:0);return true;}
  dismiss(){this.pending=null;}
  act(a){const w=this.w,p=this.pending,d=this.def,phase=this.phase(d); if(!d||phase===null)return false;
    if(a==='route'&&!w.home&&[0,1,2].includes(phase)&&w.frame){const door=toWorld(HOMES[d.region],0,1.3),ll=w.frame.toLatLon(door.x,door.z);w.shell.pause(false);void w.life.setNav({...ll,n:HOMES[d.region].name}).catch(()=>w.say('Could not find a route just now. Try again.',3000));return true;}
    if(a==='abandon'&&[0,1,2].includes(phase)){const ok=advanceArrival(w.life,d.key,4);if(ok)w.shell.page('missions');else w.say('Could not save the welcome. Try again.',3000);return ok;}
    if(!p||p.d.key!==d.key||w.play.panel!=='talk'||w.home!==p.L||this.homes.host!==p.host||!['continue','skip'].includes(a))return false;const ok=advanceArrival(w.life,d.key,a==='skip'?4:1); w.play.close(); if(ok&&a==='continue')w.shell.card(d.title,'Take the lift to your flat',true); else if(!ok)w.say('Could not save the welcome. Speak to reception to try again.',3000);return ok;}
  upstairs(h){const d=this.def;if(!d||!this.ownFlat(h)||this.phase(d)!==1)return false;if(!advanceArrival(this.w.life,d.key,2))return false;this.w.shell.card(d.title,'Walk over to the view',true);return true;}
  view(){const w=this.w,d=this.def,p=this.phase(d),h=w.home;if(!d||!(p===1||p===2)||!this.ownFlat(h)||!at(w,h,FLATS[HOMES[d.region].flat].spots.find(s=>s[4]==='view')))return false; if(!advanceArrival(w.life,d.key,3)){w.say('Could not save your welcome. Try the view again.',3000);return true;} w.say(d.view,4000);w.shell.card('Mission passed',d.title+' · Welcome home',true);return true;}
}
