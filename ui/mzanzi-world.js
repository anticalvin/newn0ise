// Loaded natively, not bundled into Core: account.js resolves its own SDK URL
// from ui/. No access tokens, invite codes or custom appearance data are sent.
import {createLobbyApi, LOBBY_REFRESH_MS} from './mzanzi-online.js';
import {ONLINE_TICKET, ONLINE_ERROR, onlineTicket, validateMember, releaseBuild, loadedCoreTag, beginPresence, SHARED_REGIONS, inSharedArea} from './mzanzi-online-session.js';
import {CITIES, PROFILE, read, validProfile} from './mzanzi-state.js';
import {createMzanziPresence} from './mzanzi-presence.js';
import {createMzanziMission} from './mzanzi-mission.js';
export function backToLauncher(message, env=globalThis){
  try {env.sessionStorage.removeItem(ONLINE_TICKET);env.sessionStorage.setItem(ONLINE_ERROR,message);}catch{}
  env.location.replace('mzanzi.html');
}
export async function authorizeOnlineWorld(deps={}){
  const env=deps.env||globalThis, storage=env.sessionStorage;
  const ticket=onlineTicket(read(storage,ONLINE_TICKET));
  const local=validProfile(read(storage,PROFILE));
  if(!ticket || local?.mode!=='online' || local.city!==ticket.city)throw Error('Open Online and join a private lobby first.');
  const auth=deps.auth||await import('./account.js'), session=await auth.getAccountSession();
  if(session?.user?.id!==ticket.user)throw Error('Sign in with the account that joined this lobby.');
  const client=deps.client||await auth.getSupabaseClient(), api=deps.api||createLobbyApi(client);
  const build=await (deps.build||releaseBuild)();
  if(build!==ticket.build || (deps.loadedBundle||loadedCoreTag)()!==ticket.bundle)throw Error('The game has updated. Refresh both players and rejoin.');
  const lobby=await api.lobby(ticket.id), city=validateMember(lobby,ticket.id,ticket.user);
  const hostId=lobby.host_id;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hostId||'')||!lobby.members.some(m=>m?.user_id===hostId))throw Error('Private game host is unavailable. Rejoin the lobby.');
  if(city!==ticket.city)throw Error('The private lobby city changed. Rejoin the lobby.');
  ticket.seq=await beginPresence(client,ticket);
  storage.setItem(ONLINE_TICKET,JSON.stringify(ticket));
  let world, panel, label, transport, mission, missionUI, destroyed=false, leaving=false, interval, unsubscribe, busy=false, fault='', peers=[];
  const document=deps.document||env.document;
  const result={...ticket, coords:CITIES[city], region:SHARED_REGIONS[city].region};
  function setStatus(s){fault=s;if(label)label.textContent=s;}
  const sample=()=>{
    const w=world?.walker;
    if(!world?.active||!world.ready||world.loading||world.switching||world.regionKey!==result.region||
      world.mode!=='play'||world.god||world.driving||world.tour?.mode||world.launch?.root?.visible||world.home||world.storeActive||
      world.knocked||world.ko?.down||w?.swimming||w?.c||w?.m||document.hidden||!inSharedArea(city,w?.x,w?.z)||world.tilePending(w.x,w.z))return null;
    // No height or interior state is transmitted. Ground-level outdoors only.
    const h=world.groundAt(w.x,w.z);
    if(!Number.isFinite(h)||Math.abs(w.y-h)>2)return null;
    return {x:w.x,z:w.z,yaw:w.yaw};
  };
  const canInteract=()=>!destroyed&&!document.hidden&&!!world?.active&&!!world.ready&&!world.loading&&!world.switching&&
    !world.prompting&&!world.ko?.down&&!world.play?.panel&&!world.shell?.paused&&!world.shell?.computer?.opened&&!world.shell?.radioPicker&&
    !world.shell?.tv?.seated&&!world.a?.map?.el?.classList.contains('on')&&!world.a?.phone?.open&&!world.a?.ui?.modalOpen?.()&&
    !world.life?.daily?.law?.struggle&&!world.law?.theft?.job&&!world.life?.gyms?.job;
  const onKey=e=>{
    if(e.key?.toLowerCase()!=='u'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
    if(mission?.primary()){e.preventDefault();e.stopImmediatePropagation();}
  };
  function destroy(){
    if(destroyed)return;destroyed=true;transport?.stop();mission?.stop();clearInterval(interval);unsubscribe?.();peers=[];
    result.onDestroy?.();panel?.remove();document.removeEventListener('visibilitychange',visibility);env.removeEventListener('pagehide',pagehide);env.removeEventListener('pageshow',pageshow);env.removeEventListener('keydown',onKey,true);
  }
  function ended(message){if(leaving||destroyed)return;destroy();backToLauncher(message,env);}
  async function leave(){
    if(leaving)return;leaving=true;destroy();
    // The host ending the private session closes it for guests as on the lobby screen.
    try{await Promise.race([api.leave(ticket.id),new Promise(r=>setTimeout(r,2000))]);}catch{}
    backToLauncher('Left the private game.',env);
  }
  async function heartbeat(){
    if(busy||destroyed)return;busy=true;
    try{
      await api.heartbeat(ticket.id);
      validateMember(await api.lobby(ticket.id),ticket.id,ticket.user);
      if(fault==='Connection interrupted · retrying')setStatus('');
    }catch(e){if(e?.code==='42501'||e?.code==='PGRST301'||/not in that private lobby/.test(e?.message||''))ended('Private game ended. Return to Online to join again.');else setStatus('Connection interrupted · retrying');}
    finally{busy=false;}
  }
  function visibility(){if(destroyed||!transport)return;if(document.hidden){transport.pause();mission?.pause();}else{transport.start();if(world?.ready)mission?.start();}}
  function pagehide(){transport?.stop();mission?.stop();peers=[];clearInterval(interval);}
  function pageshow(e){if(e.persisted)env.location.reload();}
  interval=setInterval(heartbeat,LOBBY_REFRESH_MS);
  unsubscribe=auth.onAccountChange?.(s=>{if(s?.user?.id!==ticket.user)ended('Your account changed. Sign in and rejoin the private game.');});
  document.addEventListener('visibilitychange',visibility);env.addEventListener('pagehide',pagehide);env.addEventListener('pageshow',pageshow);env.addEventListener('keydown',onKey,true);
  result.attach=w=>{
    if(destroyed)return;world=w;
    transport=createMzanziPresence({client,sessionId:ticket.id,userId:ticket.user,build:ticket.build,sample,initialSeq:ticket.seq,
      onError:m=>{if(m.includes('access ended'))ended('Private game ended. Ask your friend to reopen the lobby.');else setStatus('Connection interrupted · retrying');}});
    mission=createMzanziMission({client,sessionId:ticket.id,userId:ticket.user,hostId,city,build:ticket.build,sample,
      acknowledged:()=>transport.getAcknowledged(),canInteract,readyPeers:()=>peers.length,onFatal:message=>ended(message)});
    panel=document.createElement('aside');panel.id='mzanzi-online-status';panel.setAttribute('aria-label','Private online game');
    panel.style.cssText='position:fixed;z-index:22;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 58px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:stretch;gap:5px;width:min(310px,calc(100vw - 28px));max-width:calc(100vw - 20px);padding:7px 10px;background:#161616e8;color:#f5f1e9;border:1px solid #766146;border-radius:9px;font:12px/1.3 system-ui;pointer-events:auto';
    label=document.createElement('span');label.setAttribute('role','status');label.textContent='Online · loading '+CITIES[city].label;
    const button=document.createElement('button');button.type='button';button.textContent='Leave';button.style.cssText='font:inherit;color:inherit;background:#392d20;border:1px solid #776044;border-radius:5px;padding:5px 9px';button.onclick=leave;
    const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px';
    header.append(label,button);panel.append(header);
    missionUI=createMissionPanel(document,mission,()=>world.a?.map?.toggle(true),()=>{
      if(world.a?.map?.el?.classList.contains('on'))world.a.map.draw?.();
    });
    panel.append(missionUI.el);document.body.append(panel);visibility();
  };
  result.update=()=>{
    if(destroyed||!transport||!world?.active)return [];
    if(transport.state==='idle'&&!document.hidden)transport.start();
    const p=sample();peers=p?transport.getPeers(world.origin):[];
    const words=!world.ready?'Loading '+CITIES[city].label:!p?'Shared outdoors on foot · return to the city centre':peers.length+' friend'+(peers.length===1?'':'s')+' sharing this area';
    if(world.ready&&!document.hidden)mission?.start();
    const line='Online beta · '+(fault||words);
    missionUI?.update();
    if(label&&label.textContent!==line)label.textContent=line;
    return peers;
  };
  result.missionTarget=()=>mission?.target()||null;
  result.missionShortcut=modifier=>{
    const v=mission?.view();
    if(v?.active&&v.near&&v.mine&&!v.mine.checked&&canInteract()){mission.primary();return true;}
    if(modifier&&(v?.primary==='start'||v?.host&&!v.active&&v.busy)&&canInteract()){mission.primary();return true;}
    return false;
  };
  result.leave=leave;result.destroy=destroy;result.sample=sample;
  return result;
}

// Compact, keyboard-focusable and touchable HUD; no HTML interpolation of
// player names. Same buttons and state drive keyboard/gamepad shortcuts.
export function createMissionPanel(document,mission,openMap,onStageChange=()=>{}){
  const el=document.createElement('section');el.id='mzanzi-mission';el.setAttribute('aria-label','Shared mission');
  el.style.cssText='border-top:1px solid #665640;padding-top:6px;display:grid;gap:5px';
  const title=document.createElement('strong'), status=document.createElement('span'), roster=document.createElement('span'), help=document.createElement('small');
  title.style.cssText='color:#f4c579;letter-spacing:.03em;font-size:12px';
  status.setAttribute('role','status');roster.style.cssText='white-space:normal;overflow-wrap:anywhere;color:#d7cdbd';help.style.cssText='color:#a99e8e';
  const row=document.createElement('div');row.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>fn();b.style.cssText='font:inherit;min-height:32px;color:inherit;background:#392d20;border:1px solid #776044;border-radius:5px;padding:5px 10px;touch-action:manipulation';return b;};
  const primary=button('Start mission',()=>mission.primary());primary.style.cssText+=';background:#dfb277;color:#211a12;border-color:#dfb277;font-weight:700';
  const map=button('Map',openMap);
  let confirmCancel=false;
  const end=button('End run',()=>{if(!confirmCancel){confirmCancel=true;end.textContent='Confirm end run';return;}confirmCancel=false;mission.act('cancel');end.textContent='End run';});
  row.append(primary,map,end);el.append(title,status,roster,help,row);
  const set=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  let stageKey='';
  return {el,update(){
    const v=mission.view(), s=v.state, active=v.active;
    const key=s?.run?(s.run+':'+s.revision):'none';if(key!==stageKey){stageKey=key;confirmCancel=false;set(end,'End run');onStageChange();}
    set(title,active?'MARKET RUN · '+s.stage+' / '+s.stages:s?.status==='complete'?'MARKET RUN · COMPLETE':s?.status==='cancelled'?'MARKET RUN · ENDED':'SHARED MISSIONS');
    let line;
    if(active){
      const count=s.roster.filter(p=>p.checked).length;
      line=s.objective.label+' · '+count+'/'+s.roster.length+' confirmed';
      if(v.distance!==null)line+=' · '+Math.round(v.distance)+' m';
      if(!v.mine)line+=' · Join next run';
      else if(v.mine.checked)line+=' · Waiting for crew';
      else if(v.near&&!v.synced)line+=' · Syncing location';
      else if(v.primary==='checkin')line+=' · Ready';
    }else if(!v.connected)line='Connecting to shared missions…';
    else if(s?.status==='complete')line='Every crew member completed the delivery.';
    else if(s?.status==='cancelled')line='Run ended. Gather the crew to begin again.';
    else line=v.host?'Gather 2–4 players outdoors to begin.':'Waiting for the host to start Market Run.';
    if(v.message)line+=' · '+v.message;
    set(status,line);
    set(roster,active?s.roster.map(p=>(p.checked?'✓ ':'○ ')+Array.from(p.display_name).slice(0,12).join('')).join(' · '):'');
    const full=active?s.roster.map(p=>p.display_name+(p.checked?' confirmed':' waiting')).join('; '):'';if(roster.getAttribute?.('aria-label')!==full)roster.setAttribute('aria-label',full);
    set(help,active?'Walk to the gold marker · U / □ (X) to confirm.':'Host: U or L3 + □ (LS + X). Progress shared; other gameplay is local.');
    set(primary,active?'Check in':s?.run?'Play again':'Start mission');
    primary.hidden=active?!v.mine||v.mine.checked:!v.host;
    primary.disabled=v.busy||!v.primary;
    map.hidden=!active;map.disabled=!active;
    end.hidden=!active||!v.host;end.disabled=v.busy||!v.connected;
  }};
}
