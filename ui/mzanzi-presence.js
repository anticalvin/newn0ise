/**
 * Transport-only Mzanzi private preview client. NOT an integrated game or an
 * authority for any gameplay. Inputs are virtual region metres, never device
 * location or GPU-local positions. Backend independently authenticates, bounds
 * and rate-limits every RPC.
 */
export const PRESENCE_INTERVAL_MS = 1000;
export const PRESENCE_STALE_MS = 5000;
export const PRESENCE_REQUEST_TIMEOUT_MS = 6000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const finite = n => typeof n === 'number' && Number.isFinite(n);
const coordinate = n => finite(n) && Math.abs(n) <= 1e7;
const safeSeq = n => Number.isSafeInteger(n) && n >= 0;
const validBuild = x => typeof x === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(x);
const roundHalf = n => Math.round(n * 2) / 2;
const angle = n => Math.round(Math.atan2(Math.sin(n),Math.cos(n))*100)/100;
function strictId(id) {
  if (typeof id !== 'string' || !UUID.test(id)) throw Error('Invalid presence session or member.');
  return id;
}
export function presencePayload(session,seq,build,position,visible = true) {
  if (!safeSeq(seq) || !validBuild(build) || !position || !coordinate(position.x) || !coordinate(position.z) || !finite(position.yaw)) throw Error('Invalid presence sample.');
  if (typeof visible !== 'boolean') throw Error('Invalid presence visibility.');
  return {p_session:strictId(session),p_seq:seq,p_x:roundHalf(position.x),p_z:roundHalf(position.z),p_yaw:angle(position.yaw),p_build:build,p_visible:visible};
}
function timestamp(value) {
  // PostgreSQL timestamps arrive as ISO strings. Numeric values, if used by
  // transport adapters, must be UNIX milliseconds (not client wall time).
  if (typeof value === 'string' && value.length <= 64) return Date.parse(value);
  return finite(value) ? value : NaN;
}
/** Project each peer into a viewer's CURRENT floating origin, not the sender's. */
export function projectPeer(peer,origin) {
  if (!coordinate(peer?.x)||!coordinate(peer?.z)||!coordinate(origin?.x)||!coordinate(origin?.z)) throw Error('Invalid region coordinates.');
  return {...peer,localX:peer.x-origin.x,localZ:peer.z-origin.z};
}
/** Validation also excludes ourselves, stale/future samples, duplicates and
 * oversized batches. Never retain arbitrary backend fields. */
function acceptPeers(response,user,receivedAt) {
  const server = timestamp(response?.server_time);
  if (!finite(server) || !Array.isArray(response?.peers) || response.peers.length > 4) throw Error('Invalid presence response.');
  const peers = new Map();
  for (const p of response.peers) {
    if (typeof p?.user_id !== 'string' || !UUID.test(p.user_id) || p.user_id.toLowerCase() === user.toLowerCase() ||
        !coordinate(p.x) || !coordinate(p.z) || !finite(p.yaw) || Math.abs(p.yaw) > Math.PI + .01 ||
        typeof p.display_name !== 'string' || Array.from(p.display_name).length > 40 || !safeSeq(p.seq)) continue;
    const updatedAt=timestamp(p.updated_at), age=server-updatedAt;
    if (!finite(age) || age < -500 || age >= PRESENCE_STALE_MS) continue;
    const key=p.user_id.toLowerCase(), existing=peers.get(key);
    if (existing && existing.seq >= p.seq) continue;
    peers.set(key,{user_id:key,display_name:p.display_name,x:p.x,z:p.z,yaw:p.yaw,seq:p.seq,age:Math.max(0,age),receivedAt});
  }
  if(peers.size>3) throw Error('Invalid presence response.');
  return peers;
}
const systemClock = () => performance.now();
const systemSchedule = (fn,ms) => setTimeout(fn,ms);
const systemCancel = handle => clearTimeout(handle);

/**
 * Create one polling client after authorization and city selection. No storage,
 * no URL state, no auth mutation. Caller must stop on logout/leave and pause
 * while loading or hidden. sample() supplies {x,z,yaw} in the selected city
 * frame, or null to hide. getPeers(origin) MUST be read each render so stale
 * samples disappear even during a hung request. Names are untrusted plain text.
 */
export function createMzanziPresence({
  client,sessionId,userId,build,sample,onError=()=>{},initialSeq=-1,
  now=systemClock,wallTime=()=>Date.now(),schedule=systemSchedule,cancel=systemCancel
}={}) {
  strictId(sessionId); strictId(userId);
  if (!validBuild(build) || typeof client?.rpc !== 'function' || typeof sample !== 'function') throw Error('Presence configuration invalid.');
  let state='idle',timer=null,flight=null,generation=0,seq=safeSeq(initialSeq)?initialSeq:-1,lastRequest=-Infinity,position=null,needsHidden=false;
  let peers=new Map(), acknowledged=null;
  const clearTimer=()=>{if(timer!==null)cancel(timer);timer=null;};
  const clearPeers=()=>{peers=new Map();acknowledged=null;};
  function report(message) { try { onError(message); } catch (_) {} }
  function nextSeq() {
    // Use timestamp-based base to recover cleanly on ordinary same-device
    // reconnects; server clock/connection policy is still authoritative.
    const wall=wallTime();
    if(!safeSeq(wall))throw Error('Invalid presence clock.');
    seq=Math.max(seq+1,wall); return seq;
  }
  function queue() {
    if (flight || timer!==null || (state!=='active' && !(state==='paused' && needsHidden))) return;
    timer=schedule(()=>{timer=null;void poll();},Math.max(0,PRESENCE_INTERVAL_MS-(now()-lastRequest)));
  }
  async function poll() {
    if (flight || (state!=='active' && !(state==='paused'&&needsHidden))) return;
    let visible=state==='active';
    if (visible) {
      try { const current=sample(); if(current) { presencePayload(sessionId,0,build,current,true); position={x:current.x,z:current.z,yaw:current.yaw}; } else visible=false; }
      catch (_) { visible=false;report('Presence sample invalid.'); }
    }
    if (!visible) clearPeers();
    if (!position) { needsHidden=false; // nothing was ever sent, so no hidden sample is needed.
      if(state==='active'){timer=schedule(()=>{timer=null;void poll();},PRESENCE_INTERVAL_MS);} return;
    }
    let params;
    try {params=presencePayload(sessionId,nextSeq(),build,position,visible);}catch(_){report('Presence sample invalid.');return;}
    const token=generation,controller=new AbortController();
    const pending={controller,timeout:null};flight=pending;lastRequest=now();
    if(!visible)needsHidden=false;
    try {
      let request=client.rpc('mzanzi_presence',params);
      if (request && typeof request.abortSignal==='function') request=request.abortSignal(controller.signal);
      pending.timeout=schedule(()=>controller.abort(),PRESENCE_REQUEST_TIMEOUT_MS);
      const result=await request;
      if (token!==generation || state!=='active' || !visible) return;
      if (['42501','PGRST301','PGRST302','PGRST303','401','403'].includes(String(result?.error?.code||result?.status))) {
        generation++;state='stopped';needsHidden=false;clearPeers();clearTimer();report('Presence access ended. Return to the lobby.');return;
      }
      if(controller.signal.aborted || !result || result.error) throw Error('Presence request failed.');
      const incoming=acceptPeers(result.data,userId,now());
      // Ignore delayed per-member values until their current sample expires.
      // Server normally guarantees ordering; this guards against regressions.
      for(const [id,p] of incoming){const previous=peers.get(id);if(previous&&previous.seq>p.seq&&previous.age+Math.max(0,now()-previous.receivedAt)<PRESENCE_STALE_MS)incoming.set(id,previous);}
      peers=incoming;acknowledged={x:params.p_x,z:params.p_z,sentAt:lastRequest};
    } catch (_) { if(token===generation && state==='active'){acknowledged=null;report('Presence connection interrupted.');} }
    finally {
      if(pending.timeout!==null)cancel(pending.timeout);
      if(flight===pending)flight=null;
      queue(); // No request overlaps. Hung adapters stall rather than accumulating requests.
    }
  }
  return Object.freeze({
    start() { if(state==='active')return; generation++;state='active';needsHidden=false;queue(); },
    pause() { if(state!=='active')return; generation++;state='paused';clearPeers();clearTimer();needsHidden=!!position;queue(); },
    stop() {
      if(state==='stopped')return;
      generation++;state='stopped';needsHidden=false;clearPeers();clearTimer();flight?.controller.abort();
      // Server expiry hides us for others within its stale window. The caller
      // also leaves membership; stop never sends another network request.
    },
    get state(){return state;},
    getAcknowledged(){if(state!=='active'||!acknowledged||now()-acknowledged.sentAt>=PRESENCE_STALE_MS)return null;return {x:acknowledged.x,z:acknowledged.z};},
    getPeers(origin) {
      if(state!=='active')return [];
      const current=now(),result=[];
      for(const [id,p] of peers) {
        const age=p.age+Math.max(0,current-p.receivedAt);
        if(age>=PRESENCE_STALE_MS){peers.delete(id);continue;}
        const {receivedAt,...clean}=p;
        result.push(projectPeer({...clean,age},origin));
      }
      return result;
    }
  });
}
