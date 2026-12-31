// Enabled ONLY in the native room by the host's secure random and owner hash.
// Private hosted Line and solo rooms have no ranked authority. The board is a
// consented pseudonym and best completed score, not a public user/profile list.
import {ArcadeReplay,RANK_VERSION,RANK_HZ,RANK_MAX_TICKS,RANK_MAX_CHUNK,rankedGame,validInput} from './arcade-replay.js';
import {LIMITS} from './data.js';
const KEY='ranked-arcade:v'+RANK_VERSION,MAX=20,GRACE=90,MAX_MS=RANK_MAX_TICKS/RANK_HZ*1000+15000;
const sort=(a,b)=>b.score-a.score||a.at-b.at||a.owner.localeCompare(b.owner);
export function createRankedArcade({clock,store,random,ownerOf,resolve,tell,all,safeName}){
 const enabled=typeof random==='function'&&typeof ownerOf==='function';
 const raw=enabled?store.get(KEY):null,boards=raw&&typeof raw==='object'?raw:{};
 const runs=new Map(), rankAt=new Map(), boardAt=new Map();
 const rows=game=>(Array.isArray(boards[game])?boards[game]:[]).filter(r=>r&&typeof r.owner==='string'&&typeof r.alias==='string'&&Number.isSafeInteger(r.score)&&r.score>=0&&Number.isFinite(r.at)).sort(sort).slice(0,MAX);
 const view=game=>({k:'arcade',op:'board',game,rows:rows(game).map(({alias,score})=>({alias,score}))});
 const publish=game=>all(view(game),'arcade');
 const persist=()=>store.set(KEY,boards);
 const cabinet=(p,id)=>{
  if(p.sector!=='arcade'||typeof id!=='string')return null;const things=resolve('arcade')?.things;
  if(!things||!Object.hasOwn(things,id))return null;const t=things[id];
  return t.act==='play'&&rankedGame(t.game)&&Math.hypot(p.x-t.at[0],p.z-t.at[1])<=(t.reach||LIMITS.reach)&&Math.abs(p.y)<2.25?t:null;
 };
 const reject=(p,why,game,token)=>tell(p,{k:'arcade',op:'error',why,game,token});
 const cancel=(p,why,notify=true)=>{const run=runs.get(p.id);runs.delete(p.id);if(run&&notify)reject(p,why,run.game,run.token);};
 const valid=(p,run)=>p.key&&p.epoch===run.epoch&&!!cabinet(p,run.cabinet)&&clock()-run.started<=MAX_MS;
 function message(p,m){
  if(!enabled)return;
  const now=clock();
  if(m.op==='board'){const cab=cabinet(p,m.cabinet);if(!cab||now-(boardAt.get(p.id)??-1e9)<250)return;boardAt.set(p.id,now);return tell(p,view(cab.game));}
  if(m.op==='start'){
    const cab=cabinet(p,m.cabinet);
    if(!p.key||!cab||m.consent!==true||typeof m.request!=='string'||!/^[a-z0-9-]{1,48}$/.test(m.request))return reject(p,'Visit the cabinet on a remembered native connection and consent to publish a ranked score.',cab?.game);
    const alias=safeName(p.name),owner=ownerOf(p.key);
    if(!alias||runs.has(p.id)||now-(rankAt.get(owner)??-1e9)<5000)return reject(p,'A ranked start is unavailable. Wait five seconds.',cab.game);
    rankAt.delete(owner);rankAt.set(owner,now);while(rankAt.size>256)rankAt.delete(rankAt.keys().next().value);
    let issued;try{issued=random();}catch{return reject(p,'Ranked seed unavailable.',cab.game);}
    if(!issued||typeof issued.token!=='string'||!/^[a-f0-9]{32}$/.test(issued.token))return reject(p,'Ranked seed unavailable.',cab.game);
    let replay;try{replay=new ArcadeReplay(cab.game,issued.seed);}catch{return reject(p,'Ranked seed unavailable.',cab.game);}
    const run={...issued,request:m.request,replay,game:cab.game,cabinet:m.cabinet,epoch:p.epoch,started:now,owner,alias};
    runs.set(p.id,run);
    return tell(p,{k:'arcade',op:'start',game:run.game,cabinet:run.cabinet,seed:run.seed,token:run.token,request:run.request,maxTicks:RANK_MAX_TICKS,alias,version:RANK_VERSION});
  }
  if(m.op==='cancel'){const r=runs.get(p.id);if(r&&(m.token===r.token||m.request===r.request))cancel(p,'Ranked run cancelled.',false);return;}
  if(m.op!=='input')return;
  const run=runs.get(p.id);
  // An old/replayed token cannot cancel someone else's current attempt.
  if(!run||m.token!==run.token)return reject(p,'No matching ranked attempt.',undefined,m.token);
  if(!valid(p,run))return cancel(p,'Ranked run expired or you left the cabinet.');
  if(Object.hasOwn(m,'score')||!Number.isInteger(m.tick)||m.tick!==run.replay.tick||!Array.isArray(m.frames)||m.frames.length<1||m.frames.length>RANK_MAX_CHUNK||!m.frames.every(validInput))return cancel(p,'Invalid ranked input.');
  const end=m.tick+m.frames.length;
  if(end>RANK_MAX_TICKS||end>Math.floor((now-run.started)*RANK_HZ/1000)+GRACE)return cancel(p,'Ranked timing limit exceeded.');
  for(let i=0;i<m.frames.length;i++){
    if(!run.replay.step(m.frames[i]))return cancel(p,'Invalid ranked input.');
    if(run.replay.over&&i!==m.frames.length-1)return cancel(p,'Input after the end of the ranked game.');
  }
  if(!run.replay.over){
    if(run.replay.tick>=RANK_MAX_TICKS)cancel(p,'Ranked time cap reached. This game counts as local only.');
    return;
  }
  const score=run.replay.score;runs.delete(p.id);
  if(score===null)return reject(p,'Invalid ranked result.',run.game,run.token);
  const old=rows(run.game),prev=old.find(x=>x.owner===run.owner);
  const next=prev&&prev.score>=score?old:old.filter(x=>x.owner!==run.owner).concat({owner:run.owner,alias:run.alias,score,at:now}).sort(sort).slice(0,MAX);
  try{boards[run.game]=next;persist();}catch{boards[run.game]=old;return reject(p,'Ranked score could not be stored.',run.game,run.token);}
  const rank=next.findIndex(x=>x.owner===run.owner)+1;
  tell(p,{k:'arcade',op:'result',game:run.game,token:run.token,score,rank:rank||null,saved:rank>0&&next[rank-1].score===score});
  publish(run.game);
 }
 function forget(p){
  if(!enabled||!p.key)return;
  cancel(p,'Forgotten.',false);const owner=ownerOf(p.key),games=[];rankAt.delete(owner);
  for(const game of Object.keys(boards)){if(!rankedGame(game))continue;const before=rows(game),after=before.filter(x=>x.owner!==owner);if(before.length!==after.length){boards[game]=after;games.push(game);}}
  if(games.length){persist();for(const game of games)publish(game);}
 }
 function leave(p){cancel(p,'Disconnected.',false);boardAt.delete(p.id);}
 function tick(players){if(!enabled||!runs.size)return;for(const p of players){const run=runs.get(p.id);if(run&&!valid(p,run))cancel(p,'Ranked run expired or you left the cabinet.');}}
 return {enabled,message,forget,leave,tick,cancel};
}
