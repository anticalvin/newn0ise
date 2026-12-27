// One shared, server-authoritative outdoor mission. No local money, item,
// combat or story state changes; no supplied coordinates are sent to the RPC.
import {inSharedArea} from './mzanzi-online-session.js';
export const MISSION_KIND='market-run', MISSION_INTERVAL=1000, MISSION_FRESH=5000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUILD=/^[0-9a-f]{10}$/;
const bounded=(s,n)=>typeof s==='string'&&s.length>0&&Array.from(s).length<=n;
const states=['active','complete','cancelled'];
export function missionState(raw,city,hostId){
  if(raw?.run===null)return {run:null};
  const {run,kind,status,stage,stages,revision,objective,roster,host_id}=raw||{};
  if(!UUID.test(run||'')||kind!==MISSION_KIND||!states.includes(status)||stages!==3||!Number.isInteger(stage)||stage<1||stage>3||
    !Number.isSafeInteger(revision)||revision<1||!UUID.test(host_id||'')||hostId!==host_id||!Array.isArray(roster)||roster.length<2||roster.length>4)throw Error('Invalid mission state.');
  if(status==='active'){
    if(!bounded(objective?.label,100)||!inSharedArea(city,objective.x,objective.z)||!Number.isFinite(objective.radius)||objective.radius<1||objective.radius>30)throw Error('Invalid mission waypoint.');
  }else if(objective!==null||status==='complete'&&stage!==3)throw Error('Invalid terminal mission.');
  const seen=new Set(), clean=roster.map(member=>{
    if(!UUID.test(member?.user_id||'')||seen.has(member.user_id)||!bounded(member.display_name,40)||typeof member.checked!=='boolean')throw Error('Invalid mission roster.');
    seen.add(member.user_id);return {user_id:member.user_id,display_name:member.display_name,checked:member.checked};
  });
  if(!seen.has(host_id))throw Error('Invalid mission host.');
  return {run,kind,status,stage,stages,revision,objective:status==='active'?{label:objective.label,x:objective.x,z:objective.z,radius:objective.radius}:null,roster:clean,host_id};
}
const inside=(p,o)=>!!p&&!!o&&Math.hypot(p.x-o.x,p.z-o.z)<=o.radius;
function failure(error){
  const code=String(error?.code||''), message=String(error?.message||'').toLowerCase();
  if(message.includes('mission roster only'))return {text:'This run started before you joined. Wait for the next one.'};
  if(['42501','PGRST301','PGRST302','PGRST303','401','403'].includes(code))return {fatal:true,text:'Mission access ended. Rejoin the private game.'};
  if(code==='22023')return {fatal:true,text:'Game versions differ. Refresh everyone and rejoin.'};
  if(code==='PGRST202'||code==='42883')return {text:'Shared missions are not available on this server yet.'};
  if(message.includes('requires 2-4 ready'))return {text:'Wait until all 2–4 players are outdoors on foot and connected.'};
  if(message.includes('waypoint not reached'))return {text:'Reach the waypoint and wait for your location to sync.'};
  if(message.includes('stale run or revision'))return {text:'The mission changed. Syncing the crew…'};
  if(message.includes('not active'))return {text:'That run has ended. Syncing the crew…'};
  if(message.includes('host only'))return {text:'Only the host can start or end a run.'};
  if(message.includes('roster expired'))return {text:'A crew member disconnected. Syncing the run…'};
  return {text:'Mission connection interrupted · retrying'};
}
export function createMzanziMission({client,sessionId,userId,hostId,city,build,sample,acknowledged,canInteract,readyPeers=()=>0,
  now=()=>performance.now(),schedule=(f,ms)=>setTimeout(f,ms),cancel=clearTimeout,onFatal=()=>{}}){
  if(!UUID.test(sessionId)||!UUID.test(userId)||!UUID.test(hostId)||!BUILD.test(build)||typeof client?.rpc!=='function')throw Error('Invalid mission session.');
  let running=false,dead=false,timer=null,flight=null,queued=null,generation=0,lastRequest=-Infinity,updated=-Infinity,state=null,notice='',noticeUntil=0;
  const clearTimer=()=>{if(timer!==null)cancel(timer);timer=null;};
  const fresh=()=>!!state&&now()-updated<MISSION_FRESH;
  const active=()=>fresh()&&state.status==='active';
  const tell=text=>{notice=text;noticeUntil=now()+5000;};
  const here=()=>canInteract()&&sample();
  function view(){
    const current=here(), confirmed=acknowledged(), s=fresh()?state:null, on=s?.status==='active', mine=on?s.roster.find(p=>p.user_id===userId):null;
    const host=userId===hostId, distance=on&&current?Math.hypot(current.x-s.objective.x,current.z-s.objective.z):null;
    const near=on&&inside(current,s.objective), synced=on&&inside(confirmed,s.objective);
    let primary=null;
    if(on&&mine&&!mine.checked&&near&&synced)primary='checkin';
    else if(s&&!on&&host&&current&&readyPeers()>0)primary='start';
    const busy=!!queued||!!flight&&flight.action!=='state';
    return {state:s,active:!!on,host,mine,distance,near:!!near,synced:!!synced,primary:!busy&&running?primary:null,busy,connected:!!s,online:running,
      message:now()<noticeUntil?notice:''};
  }
  function queue(){
    if(!running||dead||flight||timer!==null)return;
    timer=schedule(()=>{timer=null;void dispatch();},Math.max(0,MISSION_INTERVAL-(now()-lastRequest)));
  }
  function actionValid(command){
    if(!fresh()||!here())return false;
    if(command.run!==(state.run??null)||command.revision!==(state.revision??null))return false;
    if(command.action==='start')return userId===hostId&&state.status!=='active'&&readyPeers()>0;
    if(command.action==='cancel')return userId===hostId&&state.status==='active';
    return state.status==='active'&&state.roster.some(p=>p.user_id===userId&&!p.checked)&&inside(here(),state.objective)&&inside(acknowledged(),state.objective);
  }
  async function dispatch(){
    if(!running||dead||flight)return;
    let command=queued;queued=null;
    if(command&&!actionValid(command)){tell('Mission changed or you moved away. Try again.');command=null;}
    const action=command?.action||'state';
    const params={p_session:sessionId,p_build:build,p_action:action,p_run:command?.run??null,p_revision:command?.revision??null,p_kind:action==='start'?MISSION_KIND:null};
    const controller=new AbortController(), token=generation, request={action,controller};flight=request;lastRequest=now();
    const timeout=schedule(()=>controller.abort(),6000);
    try{
      let pending=client.rpc('mzanzi_mission',params);
      if(typeof pending?.abortSignal==='function')pending=pending.abortSignal(controller.signal);
      const response=await pending;
      if(dead||token!==generation||!running)return;
      if(controller.signal.aborted||!response)throw Error('Mission request failed');
      if(response.error){
        const f=failure(response.error);tell(f.text);
        if(f.fatal){stop();onFatal(f.text);}
        return;
      }
      const incoming=missionState(response.data,city,hostId);
      // The single in-flight request keeps responses ordered. A stale same-run
      // revision is still rejected defensively; terminal runs never rewind.
      if(state?.run&&incoming.run===state.run&&incoming.revision<state.revision)throw Error('Stale mission state');
      if(state?.run&&incoming.run===null)throw Error('Missing mission state');
      state=incoming;updated=now();
      if(action!=='state')noticeUntil=0;
    }catch{if(!dead&&running&&token===generation)tell('Mission connection interrupted · retrying');}
    finally{cancel(timeout);if(flight===request)flight=null;queue();}
  }
  function act(action){
    const v=view();if(!v.online||v.busy||!fresh()||!here())return false;
    if(action==='cancel'){if(!v.host||!v.active)return false;}
    else if(v.primary!==action)return false;
    queued={action,run:state.run??null,revision:state.revision??null};clearTimer();queue();return true;
  }
  function pause(){if(dead)return;running=false;generation++;queued=null;clearTimer();flight?.controller.abort();updated=-Infinity;}
  function stop(){if(dead)return;pause();dead=true;state=null;}
  return Object.freeze({start(){if(dead||running)return;running=true;generation++;queue();},pause,stop,view,act,
    primary(){const a=view().primary;return a?act(a):false;},
    // The marker stays visible to an observing late joiner and to checked-in
    // teammates, but no stale/revoked state can produce a new action.
    target(){return active()?state.objective:null;}
  });
}
