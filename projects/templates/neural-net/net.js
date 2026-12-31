// How the page reaches a room. The same messages either cross a WebSocket to tools/neural-net/server.mjs or are handed to a room running here, for playing alone.
import { PROTOCOL } from './data.js';
import { createRoom } from './room.js';
import { Line, networkAt } from './line.js';
import { gameStorage } from '../../../src/core/game-storage.js';

// A full-rate server, once one is hosted (wss://...): tools/neural-net/server.mjs. Empty means: ask the site the page came from, then the shared network in line.js, and otherwise play alone.
export const SERVER = '';
const KEY = 'n0.neural-net.v1', read = () => { try { return JSON.parse(gameStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = v => { try { gameStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage is full or off: this visit is not remembered */ } };
export const memory = { get: k => read()[k] ?? null, set: (k, v) => { const m = read(); if (v === null) delete m[k]; else m[k] = v; write(m); }, wipe: () => { try { gameStorage.removeItem(KEY); sessionStorage.removeItem('n0.nn.tab'); } catch { /* nothing kept */ } } };
const rnd = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, b => b.toString(36).padStart(2, '0')).join('').slice(0, 32); };
export function whoami() { let key = memory.get('key'); if (!key) memory.set('key', key = rnd()); let tab = null; try { tab = sessionStorage.getItem('n0.nn.tab'); if (!tab) sessionStorage.setItem('n0.nn.tab', tab = rnd()); } catch { tab = rnd(); } return { key, tab }; }

/** Where is the shared room? A ws(s) address, or null when there is none to be found. */
export async function findServer(asked) {
  const ok = u => { try { const x = new URL(u); return x.protocol === 'wss:' || (x.protocol === 'ws:' && location.protocol === 'http:') ? x.href : null; } catch { return null; } };
  if (asked) return ok(asked); if (SERVER) return ok(SERVER); if (!/^http/.test(location.protocol)) return null;
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), 1500), r = await fetch(new URL('/neural-net/health', location.origin), { signal: c.signal, cache: 'no-store' }); clearTimeout(t); if (r.ok && (await r.json()).ok) return location.origin.replace(/^http/, 'ws') + '/neural-net/ws'; } catch { /* a plain web host: no room here */ }
  return null;
}
/** Everything there is to join: {url} for a server, {net} for the shared network, or null. */
export async function findNetwork(asked, network) { const url = network && !asked ? null : await findServer(asked); if (url) return { url }; const net = networkAt(network); return net ? { net } : null; }
/** connect({url, net, hello, on(message), status(text|null, kind)}) -> {send, close, step(dt), online, room} */
export function connect({ url, net, hello, on, status, privateStart, account }) {
  // No server discovery, visitor key, shared identity or progress writes for a private preview.
  if (privateStart) { const room = createRoom({privateStart, every:1/60}), q=[]; let id=null, closed=false; return {
    online:false, room, open(){id=room.join(m=>q.push(m),{k:'hello',v:PROTOCOL,...hello()});},
    send(m){if(!closed&&['move','emote','be','stand',...(privateStart.startsWith('private:residence:')?['use']:[])].includes(m.k))room.message(id,m);},
    step(dt){if(closed)return;room.step(dt);while(q.length&&!closed)on(q.shift());},
    close(){closed=true;room.leave(id);q.length=0;}
  }; }
  if (!url && net) { const me=whoami(),prefix=account?'account:'+account.uid+':':'solo:';return new Line({ net, account, me, hello: () => ({ k: 'hello', v: PROTOCOL, ...hello(), ...me }), on, status, store: { get: k => memory.get(prefix + k), set: (k, v) => memory.set(prefix + k, v) } }); }
  const hi = () => ({ k: 'hello', v: PROTOCOL, ...hello(), ...whoami() });
  if (!url) { const room = createRoom({ store: { get: k => memory.get('solo:' + k), set: (k, v) => memory.set('solo:' + k, v) }, every: 1 / 60 }); let id = null; const q = []; return { online: false, room, open() { id = room.join(m => q.push(m), hi()); }, send: m => room.message(id, m), step(dt) { room.step(dt); while (q.length) on(q.shift()); }, close() { room.leave(id); } }; }
  let ws = null, dead = false, tries = 0, timer = 0, up = false; let native;
  const dial = () => {
    ws = new WebSocket(url); ws.onopen = () => { ws.send(JSON.stringify(hi())); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.k === 'welcome') { up = true; tries = 0; status(null, 'up'); } if (m.k === 'full' || m.k === 'old') { dead = true; status(m.k === 'full' ? 'This room is full. Try again in a minute, or enter alone.' : 'The game was updated. Reload the page.', 'refused'); return; } on(m); };
    ws.onclose = () => { up = false; if(native)native.rankedArcade=false; if (dead) return; if (++tries > 7) { dead = true; return status('The line is dead. Reload the page to dial again.', 'lost'); } status('Line dropped. Redialling…', 'down'); timer = setTimeout(dial, Math.min(6000, 350 * 1.7 ** tries)); };
  };
  return native = { online: true, rankedArcade:false, room: null, open: dial, send: m => { if (up && ws.readyState === 1) ws.send(JSON.stringify(m)); }, step() {}, close() { dead = true; clearTimeout(timer); if (ws) ws.close(); }, drop() { if (ws) ws.close(); } };
}
