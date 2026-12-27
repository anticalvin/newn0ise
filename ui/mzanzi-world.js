// Loaded natively, not bundled into Core: account.js resolves its own SDK URL
// from ui/. No access tokens, invite codes or custom appearance data are sent.
import {createLobbyApi, LOBBY_REFRESH_MS} from './mzanzi-online.js';
import {ONLINE_TICKET, ONLINE_ERROR, onlineTicket, validateMember, releaseBuild, loadedCoreTag, beginPresence, SHARED_REGIONS, inSharedArea} from './mzanzi-online-session.js';
import {CITIES, PROFILE, read, validProfile} from './mzanzi-state.js';
import {createMzanziPresence} from './mzanzi-presence.js';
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
  const city=validateMember(await api.lobby(ticket.id),ticket.id,ticket.user);
  if(city!==ticket.city)throw Error('The private lobby city changed. Rejoin the lobby.');
  ticket.seq=await beginPresence(client,ticket);
  storage.setItem(ONLINE_TICKET,JSON.stringify(ticket));
  let world, panel, label, transport, destroyed=false, leaving=false, interval, unsubscribe, busy=false, fault='', peers=[];
  const document=deps.document||env.document;
  const result={...ticket, coords:CITIES[city], region:SHARED_REGIONS[city].region};
  function setStatus(s){fault=s;if(label)label.textContent=s;}
  const sample=()=>{
    const w=world?.walker;
    if(!world?.active||!world.ready||world.loading||world.switching||world.regionKey!==result.region||
      world.mode!=='play'||world.god||world.driving||world.tour?.mode||world.launch?.root?.visible||world.home||world.storeActive||
      world.knocked||w?.swimming||w?.c||w?.m||document.hidden||!inSharedArea(city,w?.x,w?.z)||world.tilePending(w.x,w.z))return null;
    // No height or interior state is transmitted. Ground-level outdoors only.
    const h=world.groundAt(w.x,w.z);
    if(!Number.isFinite(h)||Math.abs(w.y-h)>2)return null;
    return {x:w.x,z:w.z,yaw:w.yaw};
  };
  function destroy(){
    if(destroyed)return;destroyed=true;transport?.stop();clearInterval(interval);unsubscribe?.();peers=[];
    result.onDestroy?.();panel?.remove();document.removeEventListener('visibilitychange',visibility);env.removeEventListener('pagehide',pagehide);env.removeEventListener('pageshow',pageshow);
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
  function visibility(){if(destroyed||!transport)return;if(document.hidden)transport.pause();else transport.start();}
  function pagehide(){transport?.stop();peers=[];clearInterval(interval);}
  function pageshow(e){if(e.persisted)env.location.reload();}
  interval=setInterval(heartbeat,LOBBY_REFRESH_MS);
  unsubscribe=auth.onAccountChange?.(s=>{if(s?.user?.id!==ticket.user)ended('Your account changed. Sign in and rejoin the private game.');});
  document.addEventListener('visibilitychange',visibility);env.addEventListener('pagehide',pagehide);env.addEventListener('pageshow',pageshow);
  result.attach=w=>{
    if(destroyed)return;world=w;
    transport=createMzanziPresence({client,sessionId:ticket.id,userId:ticket.user,build:ticket.build,sample,initialSeq:ticket.seq,
      onError:m=>{if(m.includes('access ended'))ended('Private game ended. Ask your friend to reopen the lobby.');else setStatus('Connection interrupted · retrying');}});
    panel=document.createElement('aside');panel.id='mzanzi-online-status';panel.setAttribute('aria-label','Private online game');
    panel.style.cssText='position:fixed;z-index:22;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:calc(100vw - 20px);padding:7px 10px;background:#161616e8;color:#f5f1e9;border:1px solid #766146;border-radius:9px;font:12px/1.3 system-ui;pointer-events:auto';
    label=document.createElement('span');label.setAttribute('role','status');label.textContent='Online · loading '+CITIES[city].label;
    const button=document.createElement('button');button.type='button';button.textContent='Leave';button.style.cssText='font:inherit;color:inherit;background:#392d20;border:1px solid #776044;border-radius:5px;padding:5px 9px';button.onclick=leave;
    panel.append(label,button);document.body.append(panel);visibility();
  };
  result.update=()=>{
    if(destroyed||!transport||!world?.active)return [];
    if(transport.state==='idle'&&!document.hidden)transport.start();
    const p=sample();peers=p?transport.getPeers(world.origin):[];
    const words=!world.ready?'Loading '+CITIES[city].label:!p?'Shared outdoors on foot · return to the city centre':peers.length+' friend'+(peers.length===1?'':'s')+' sharing this area';
    const line='Online beta · '+(fault||words)+' · local gameplay';
    if(label&&label.textContent!==line)label.textContent=line;
    return peers;
  };
  result.leave=leave;result.destroy=destroy;result.sample=sample;
  return result;
}
