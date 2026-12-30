import {beginPresence,releaseBuild,validateMember,coreBundleTag} from './mzanzi-online-session.js';
/* Private MZANZI lobby and opt-in shared outdoor presence beta.
 * Backend is the only membership authority; the browser never grants access.
 * Names and character selections are untrusted and rendered as text only.
 */
export const MZANZI_CITIES = Object.freeze({'joburg':'Johannesburg','cape-town':'Cape Town','durban':'Durban'});
export const LOBBY_REFRESH_MS = 8000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function lobbyCharacter(selection) {
  const raw = selection?.character;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Choose a character first.');
  const city = String(selection.city || '').toLowerCase();
  if (!Object.hasOwn(MZANZI_CITIES, city)) throw Error('Choose a starting city.');
  const name = String(selection.name || '').trim();
  if (!name || Array.from(name).length > 40) throw Error('Enter a character name (1–40 characters).');
  const kind = raw.kind;
  if (!['sienna','male','custom'].includes(kind)) throw Error('Choose a character first.');
  // Lobby needs only the role label, not the full editable local character or uploaded images.
  const json = JSON.stringify({kind});
  if (new TextEncoder().encode(json).length > 4096) throw Error('Character selection is too large for this preview.');
  return {p_name:name,p_city:city,p_character:JSON.parse(json)};
}
export function invitationCode(input) {
  const code = String(input || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6,32}$/.test(code)) throw Error('Enter the invitation code.');
  return code;
}
function sessionId(id) {
  if (!UUID.test(id || '')) throw Error('Invalid lobby.');
  return id;
}
export function createLobbyApi(client) {
  if (!client || typeof client.rpc !== 'function') throw Error('Online service is unavailable.');
  async function call(method, params) {
    let response;
    try { response = await client.rpc(method, params); } catch (_) { throw Error('Online connection interrupted. Try again.'); }
    if (!response || response.error) {
      // Raw PostgreSQL errors may include backend internals; use user-facing messages.
      if (response?.error?.code === '42501' || response?.error?.code === 'PGRST301') { const e=Error('You can no longer access this lobby. Sign in or request a new invite.');e.code=response.error.code;throw e; }
      throw Error('Could not complete that request. Check your invitation or try again.');
    }
    return response.data;
  }
  return Object.freeze({
    host: (selection) => call('mzanzi_host',lobbyCharacter(selection)),
    join: (code, selection) => {
      const {p_name,p_character} = lobbyCharacter(selection);
      return call('mzanzi_join',{p_code:invitationCode(code),p_name,p_character});
    },
    lobby: (id) => call('mzanzi_lobby',{p_session:sessionId(id)}),
    heartbeat: (id) => call('mzanzi_heartbeat',{p_session:sessionId(id)}),
    leave: (id) => call('mzanzi_leave',{p_session:sessionId(id)})
  });
}
const palette = {
  surface:'#181818', ink:'#f5f1e9', muted:'#bcb7af', stroke:'#4b4743', accent:'#dfb277'
};
function element(doc, tag, message, attributes = {}) {
  const node = doc.createElement(tag);
  if (message != null) node.textContent = message;
  Object.assign(node,attributes);
  return node;
}
function makeButton(doc, label, action) {
  const b = element(doc,'button',label,{type:'button'});
  b.style.cssText='background:#262522;color:#f5f1e9;border:1px solid #625849;border-radius:8px;padding:12px 15px;font:inherit;font-weight:650;cursor:pointer;text-align:left;min-height:44px;';
  b.addEventListener('click',action);
  return b;
}
let activeDialog, opening=false;

/** Account integration intentionally lazy: offline clients don't import auth/network code until Online selected. */
export async function openMzanziOnline(selection, deps = {}) {
  if (activeDialog?.isConnected || opening) return;
  opening=true;
  try { return await openLobby(selection,deps); } finally { opening=false; }
}
async function openLobby(selection,deps) {
  const doc = deps.document || document;
  const auth = deps.auth || await import('./account.js');
  if (!(await auth.getAccountSession())) {
    await auth.openAccountDialog({mode:'signin'});
    if (!(await auth.getAccountSession())) return;
  }
  const client=deps.client||(!deps.api?await auth.getSupabaseClient():null);
  const api = deps.api || createLobbyApi(client);
  const user = (await auth.getAccountSession())?.user;
  if (!user) return;
  const selected = lobbyCharacter(selection); // validate before displaying or mutating anything.
  // This is an account label only. Character identity and Story saves keep the
  // player's independent selection. The database canonicalizes roster labels.
  let profile=await auth.getAccountProfile?.(user.id);
  if((await auth.getAccountSession())?.user?.id!==user.id)return;
  if(profile?.available&&!profile.username){
    await auth.openAccountDialog?.({showProfile:true});
    if((await auth.getAccountSession())?.user?.id!==user.id)return;
    profile=await auth.getAccountProfile?.(user.id);
  }

  const dlg = element(doc,'dialog');
  activeDialog = dlg;
  dlg.setAttribute('aria-label','Mzanzi Online private lobby');
  dlg.style.cssText='box-sizing:border-box;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;color:#f5f1e9;background:#181818;border:1px solid #4b4743;border-radius:15px;padding:24px;box-shadow:0 18px 80px #000b;font:16px/1.5 system-ui,sans-serif;';
  const heading = element(doc,'h2','MZANZI / ONLINE'); heading.style.margin='0';
  const intro = element(doc,'p','Private Online beta. Host launches first; friends then join the same city. Shared outdoor movement and Market Run missions. Combat, money and Story saves remain local.');
  intro.style.color=palette.muted; if(profile?.username)intro.textContent='Playing online as @'+profile.username+'. '+intro.textContent;else if(profile)intro.textContent+=' Your character name is a temporary lobby label until a shared username is saved.';
  const status = element(doc,'p','',{role:'status'}); status.setAttribute('aria-live','polite');
  const content = element(doc,'section'); content.style.cssText='display:grid;gap:10px;';
  const footer = makeButton(doc,'Back to the launcher',() => void close());
  footer.style.marginTop='18px';
  dlg.append(heading,intro,status,content,footer);
  doc.body.append(dlg);
  let id, timer, inFlight=false, closed=false, unsub, pending=false, lastRender, currentLobby;
  const setStatus = (text) => { status.textContent = text; status.style.color=palette.accent; };
  const stop = () => { if (timer) clearInterval(timer); timer=null; };
  async function close() {
    if (pending) return;
    closed=true; stop();
    if (typeof unsub === 'function') unsub(); else unsub?.unsubscribe?.();
    dlg.close(); dlg.remove();
    if (activeDialog===dlg) activeDialog=null;
    if (id) { try { await api.leave(id); } catch (_) {} }
  }
  dlg.addEventListener('cancel',e=>{e.preventDefault();void close();});
  const accountChanged = (session) => {
    if (session?.user?.id !== user.id) { closed=true; stop(); dlg.close();dlg.remove();if(activeDialog===dlg)activeDialog=null; if(typeof unsub==='function') unsub(); else unsub?.unsubscribe?.(); }
  };
  if (auth.onAccountChange) unsub=auth.onAccountChange(accountChanged);
  function render(lobby) {
    if (!lobby || lobby.id !== id || !Array.isArray(lobby.members)) throw Error('Lobby unavailable. Ask the host for another invitation.');
    currentLobby=lobby;
    const signature=JSON.stringify([lobby.city,lobby.invite_code,lobby.members.map(m=>[m.user_id,m.display_name]),lobby.host_id]);
    if(signature===lastRender)return;
    lastRender=signature;
    content.replaceChildren();
    const city = MZANZI_CITIES[lobby.city] || 'Unknown city';
    const summary = element(doc,'h3',city+' · '+lobby.members.length+' joined');
    summary.style.margin='0';
    content.append(summary);
    if (lobby.invite_code) {
      const code = element(doc,'input',null,{value:lobby.invite_code,readOnly:true});
      code.setAttribute('aria-label','Private invitation code');
      code.style.cssText='background:#252525;color:inherit;font:700 18px monospace;padding:10px;border:1px solid #625849;border-radius:8px;width:100%;box-sizing:border-box;';
      content.append(element(doc,'label','Invite code — share only with people you trust'),code);
      const copy = makeButton(doc,'Copy invite code',async () => {
        try { await navigator.clipboard.writeText(code.value); setStatus('Invitation copied.'); }
        catch (_) { code.select();setStatus('Select and copy the invitation code.'); }
      }); content.append(copy);
    }
    const list=element(doc,'ul');list.style.cssText='margin:0;padding:0 0 0 21px;';
    for (const m of lobby.members) {
      const item=element(doc,'li',String(m.display_name || 'Player') + (m.user_id===lobby.host_id?' · Host':'')+(m.user_id===user.id?' · You':''));
      list.append(item);
    }
    content.append(list);
    if(deps.onLaunch){
      const host=lobby.host_id===user.id;
      const launch=makeButton(doc,host?'Launch game':'Join game',()=>void launchWorld());
      launch.style.cssText+='background:#dfb277;color:#201a13;border-color:#dfb277;text-align:center;';
      launch.disabled=pending;
      content.append(launch,element(doc,'p',host?'Your friends can join once you launch.':'Ask your host to launch, then choose Join game.'));
    }
    footer.textContent='Leave lobby';
  }
  async function launchWorld(){
    if(pending||closed||!id||!currentLobby)return;
    pending=true;footer.disabled=true;for(const b of content.querySelectorAll('button'))b.disabled=true;
    setStatus('Checking private game…');
    try{
      const latest=await api.lobby(id),city=validateMember(latest,id,user.id);
      const [build,bundle]=await Promise.all([(deps.build||releaseBuild)(),(deps.bundle||coreBundleTag)()]);
      const seq=await (deps.begin||beginPresence)(client,{id,build});
      if(closed)return;
      await deps.onLaunch({id,user:user.id,city,build,bundle,seq});
      // Do not leave membership on navigation: Core revalidates it on entry.
      closed=true;stop();if(typeof unsub==='function')unsub();else unsub?.unsubscribe?.();
      dlg.close();dlg.remove();if(activeDialog===dlg)activeDialog=null;
    }catch(e){if(!closed)setStatus(e.message||'Could not launch the private game.');}
    finally{pending=false;footer.disabled=false;for(const b of content.querySelectorAll('button'))b.disabled=false;}
  }
  async function refresh() {
    if (!id || inFlight || closed || pending&&currentLobby) return;
    inFlight=true;
    try { await api.heartbeat(id); const current=await api.lobby(id); if (!closed && !(pending&&currentLobby)) { render(current); setStatus('Lobby connected.'); } }
    catch(e) { if (!closed) setStatus(e.message); }
    finally { inFlight=false; }
  }
  async function enter(kind, code) {
    if (pending || id || closed) return;
    pending=true; footer.disabled=true;
    for(const b of content.querySelectorAll('button')) b.disabled=true;
    setStatus(kind==='host'?'Creating private lobby…':'Joining private lobby…');
    try {
      const r=await (kind==='host'?api.host({name:selected.p_name,city:selected.p_city,character:selected.p_character}):api.join(code,{name:selected.p_name,city:selected.p_city,character:selected.p_character}));
      id=sessionId(r?.id);
      if (closed) return;
      await refresh();
      timer=setInterval(refresh,LOBBY_REFRESH_MS);
    } catch(e) { if(!closed)setStatus(e.message); }
    finally { pending=false; footer.disabled=false;for(const b of content.querySelectorAll('button'))b.disabled=false; }
  }
  const host=makeButton(doc,'Host a private lobby · '+MZANZI_CITIES[selected.p_city],()=>void enter('host'));
  const input=element(doc,'input',null,{placeholder:'Enter invite code',maxLength:32,autocomplete:'off',spellcheck:false});
  input.setAttribute('aria-label','Invitation code');
  input.style.cssText='background:#252525;color:inherit;font:inherit;padding:12px;border:1px solid #625849;border-radius:8px;box-sizing:border-box;width:100%;';
  const join=makeButton(doc,'Join a friend',()=>void enter('join',input.value));
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void enter('join',input.value);}});
  content.append(host,element(doc,'p','Or join with a private invitation:'),input,join);
  dlg.showModal();
  host.focus();
  return dlg;
}
