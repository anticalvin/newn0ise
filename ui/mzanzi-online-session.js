// A private invitation is not a world authorization. Re-check membership and
// the pinned release on every entry; the tab stores no invitation or auth token.
import { CITIES, validProfile } from './mzanzi-state.js';
export const ONLINE_TICKET = 'n0.mzanzi.online.v1';
export const ONLINE_ERROR = 'n0.mzanzi.online.error.v1';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUILD = /^[0-9a-f]{10}$/;
const BUNDLE = /^[0-9a-f]{8}$/;
export const SHARED_REGIONS = Object.freeze({
  'cape-town': {region:'capetown',x:-1204.351651,z:4342.550338},
  joburg: {region:'johannesburg',x:1633.143344,z:-290.758856},
  durban: {region:'durban',x:-81.807521,z:771.026322}
});
export function inSharedArea(city,x,z){
  const c=SHARED_REGIONS[city];
  return !!c && Number.isFinite(x) && Number.isFinite(z) && Math.abs(x-c.x)<=1500 && Math.abs(z-c.z)<=1500 && Math.abs(Math.round(x*2)/2-c.x)<=1500 && Math.abs(Math.round(z*2)/2-c.z)<=1500;
}
export function validateMember(lobby,id,user){
  if(!UUID.test(id||'') || !UUID.test(user||'') || lobby?.id!==id ||
    !Object.hasOwn(CITIES,lobby.city) || !Array.isArray(lobby.members) ||
    !lobby.members.some(m=>m?.user_id===user)) throw Error('You are not in that private lobby. Ask your friend for a new invite.');
  return lobby.city;
}
export async function releaseBuild(fetcher=fetch){
  const response=await fetcher(new URL('version.json',document.baseURI), {cache:'no-store'});
  if(!response.ok) throw Error('Could not check the current game version. Refresh and try again.');
  const {v}=await response.json();
  if(!BUILD.test(v||'')) throw Error('Could not check the current game version. Refresh and try again.');
  return v;
}
export async function coreBundleTag(fetcher=fetch){
  const url=new URL('core.html',document.baseURI);
  const r=await fetcher(url,{cache:'no-store'});if(!r.ok)throw Error('Could not check the game download.');
  const core=(await r.text()).match(/assets\/core\.js\?v=([0-9a-f]{8})(?=["'])/)?.[1];
  if(!BUNDLE.test(core||''))throw Error('Could not check the game download. Refresh and try again.');
  return core;
}
export function loadedCoreTag(doc=document){
  return [...doc.querySelectorAll('script[src]')].map(s=>s.getAttribute('src')?.match(/(?:^|\/)assets\/core\.js\?v=([0-9a-f]{8})$/)?.[1]).find(Boolean)||null;
}
export function onlineTicket(value){
  const {id,user,city,build,bundle,seq}=value||{};
  if(!UUID.test(id||'') || !UUID.test(user||'') || !Object.hasOwn(CITIES,city) || !BUILD.test(build||'') || !BUNDLE.test(bundle||'') ||
    !Number.isSafeInteger(seq) || seq<0) return null;
  return {id,user,city,build,bundle,seq};
}
export async function beginPresence(client,{id,build,seq=0},clock=Date.now){
  // An invisible sample pins the release (host only initially); this also
  // refreshes membership without revealing a position before the world is ready.
  const next=Math.max(clock(),seq+1);
  if(!UUID.test(id||'')||!BUILD.test(build||'')||!Number.isSafeInteger(next))throw Error('Invalid private game launch.');
  let r;
  try {
    const request=client.rpc('mzanzi_presence',{p_session:id,p_build:build,p_seq:next,p_x:null,p_z:null,p_yaw:null,p_visible:false});
    const signal=AbortSignal.timeout?.(10000);r=await (signal&&typeof request?.abortSignal==='function'?request.abortSignal(signal):request);
  } catch {throw Error('Online connection interrupted. Try entering again.');}
  if(r?.error){
    if(String(r.error.code)==='42501')throw Error('Host must launch the game first, or your lobby has expired.');
    if(String(r.error.code)==='22023')throw Error('Game versions differ or this account is already in the game. Refresh both players and rejoin.');
    throw Error('Could not enter the private game. Try again.');
  }
  if(!r?.data || !Array.isArray(r.data.peers))throw Error('Could not confirm the private game.');
  return next;
}
export function onlineWorldURL(profile){
  if(validProfile(profile)?.mode!=='online')throw Error('Choose an Online character.');
  return 'core.html?start=mzanzi-online&mzanzi=1&online=1';
}
