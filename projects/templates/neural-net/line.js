// The shared network. The place, its residents and the ring run here in the page; who else is here, what they say, whose door is open and who may be hit are decided by one function in
// the site's database (supabase/migrations/*_neural_net_shared_network.sql). The page asks it a few times a second and adds the answer to what its own room says, so the game sees one room.
// Nobody learns anybody's address this way, and nothing somebody else's page claims is believed: the function hands out ids, checks doors, counts words and lands punches.
import { createRoom, cleanText, publicId } from './room.js';
import { AVATARS, LIMITS, world } from './data.js';
import { Contacts } from './contacts.js';
import { FriendMessages } from './friend-messages.js';
import { Activities } from './activities.js';
import { PartyChat } from './party-chat.js';
export const NETWORK = { url: 'https://ugifsvvtvfarubqniqnz.supabase.co/rest/v1/rpc/neural_beat', key: 'sb_publishable_BzFzEY0I4bRmeYgh9fQQ7g_wZ3uBbNj' };
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/, r2 = v => Math.round(v * 100) / 100, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** The address of the network, or null. A page served from this machine stays off the public one unless it is told where to go, so tests never walk in on people. */
export function networkAt(asked) { if (asked) { try { const u = new URL(asked); return u.protocol === 'https:' || LOCAL.test(u.hostname) ? { url: u.href, key: NETWORK.key } : null; } catch { return null; } } return /^https?:$/.test(location.protocol) && !LOCAL.test(location.hostname) && NETWORK.url ? NETWORK : null; }
/** How many people are inside, asked before joining. null when the network does not answer. */
export async function inside(net) { try { const r = await fetch(net.url, { method: 'POST', headers: { 'content-type': 'application/json', apikey: net.key }, body: '{"p":{"peek":1}}', signal: AbortSignal.timeout(6000) }); const n = r.ok ? (await r.json()).inside : null; return Number.isFinite(n) ? n : null; } catch { return null; } }
const REMOTE = new Set(['block', 'unblock', 'report', 'invite', 'fight', 'accept', 'no', 'quit', 'hit', 'guard']), SIMS = new Set(['hold', 'job', 'trace']);

export class Line {
  constructor({ net, hello, me, on, status, store, account }) {
    Object.assign(this, { net, hello, me, status, hearing: on, online: true, live: false, people: new Map(), homes: new Map(), looks: new Map(), out: [], since: undefined, mark: undefined, party: null, tries: 0, last: 0, moved: 0, q: [], roster: [], dead: false, open_: undefined });
    this.account=account;this.contacts = new Contacts(this);this.friendMessages=new FriendMessages(this); this.partyChat=new PartyChat(this);this.activities=new Activities(this); this.admission = null;this.accountOff=account?.watch?.(s=>{if(s?.user?.id!==account.uid){this.accountLost=true;this.needInvite();this.status('Account signed out or changed. Reconnect to continue.', 'account-changed');}});
    // rooms made before the network had names for people are kept under their old one
    const old = 'h:' + publicId(me.key), get = k => store.get(k) ?? (!this.account && this.id && k === 'h:' + this.id ? store.get(old) : null); this.store = { get, set: store.set };
    this.onBye = () => this.bye(); addEventListener('pagehide', this.onBye); this.onSee = () => { if (!document.hidden) this.soon(0); }; document.addEventListener('visibilitychange', this.onSee);
  }
  async open() {
    const r = await this.call({ s: 'street', x: 0, y: 0, z: 27 }).catch(() => null); if (this.dead) return; if (r?.admission === 'invite') this.needInvite(); else if (r?.twin) this.status('You are already here in another tab, so this one is alone.', 'alone'); else if (r?.full) this.status('The network is full. You are alone in here until there is space.', 'alone'); else if (!r?.id) this.status('The network did not answer. You are alone in here until it does.', 'down');
    this.id = r?.id; this.room = createRoom({ store: this.store, every: 1 / 60, pid: this.id, mayEnter: id => { const p = this.people.get(id); return !!p && (p.open || (!!p.party && p.party === this.party)); }, homeOf: id => (id === this.id ? null : this.homes.get(id) || (this.people.has(id) ? { things: [], door: null, open: true, name: this.people.get(id).name } : null)) });
    this.mine = this.room.join(m => this.q.push(m), this.hello()); if (r?.id) this.take(r); this.soon(r?.twin ? 15000 : 400);
  }
  principal(){return this.account?{account:true}:{key:this.me.key};}
  async requestHeaders(){const h={'content-type':'application/json',apikey:this.net.key};if(this.account){if(this.accountLost||this.net.url!==NETWORK.url)throw Error('Account unavailable');const s=await this.account.get();if(s?.user?.id!==this.account.uid||!s.access_token)throw Error('Account changed');h.Authorization='Bearer '+s.access_token;}return h;}
  get here() { return this.room?.players.get(this.mine); }
  needInvite() { const changed = this.admission !== 'invite'; this.admission = 'invite'; this.live = false; this.party = null; this.out.length = 0; this.homes.clear(); this.looks.clear(); this.sim = null; this.drop(); if (changed) this.status('Private alpha. Explore alone or open Dial → People to enter an invitation code.', 'alone'); }
  async activate(code) {
    if (this.dead || this.admissionBusy || this.admission !== 'invite' || !/^[A-Za-z0-9_-]{32,96}$/.test(code)) { this.admissionNote = 'Enter a valid private invitation code.'; return false; }
    this.admissionBusy = true; this.admissionNote = 'Checking invitation…';
    const c = new AbortController(), t = setTimeout(()=>c.abort(),7000);
    try {
      const r = await fetch(this.net.url,{method:'POST',headers:await this.requestHeaders(),body:JSON.stringify({p:{...this.principal(),invite:code}}),signal:c.signal});
      if(this.dead)return false;
      const d=r.ok?await r.json():null;
      if(d?.admission==='accepted'){this.admission=null;this.admissionNote='Invitation accepted. Joining…';this.soon(0);return true;}
      this.admissionNote='Invitation unavailable or expired. Ask the owner for a new code.';
    } catch { this.admissionNote='Could not confirm the invitation. You can continue alone and retry later.'; }
    finally {clearTimeout(t);this.admissionBusy=false;}
    return false;
  }
  soon(ms) { if (this.dead) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.beat(), Math.max(ms, 140 - (performance.now() - this.last))); }
  async call(more) { const h = this.hello(), body = { ...this.principal(), ...(this.account&&!this.accountHomeLoaded?{ownHome:true}:{}), tab: this.me.tab, name: h.name, avatar: h.avatar, tint: h.tint, since: this.since, mark: this.mark, traceMark: this.traceMark, ...more }, c = new AbortController(), t = setTimeout(() => c.abort(), 7000); this.last = performance.now(); try { const r = await fetch(this.net.url, { method: 'POST', headers: await this.requestHeaders(), body: JSON.stringify({ p: body }), signal: c.signal, keepalive: !!more.bye }); if (!r.ok) throw Error('The network answered ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
  async beat() {
    if(this.accountLost)return;
    const p = this.here; if (this.dead || !p || this.busy) return; this.busy = true; const out = this.out.splice(0, 6), want = [...this.people.values()].filter(q => q.sector === p.sector && q.avatar === 'mine' && q.look && this.looks.get(q.id) !== q.look).slice(0, 4).map(q => q.id), more = { s: p.sector, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), v: r2(p.v), bits: (p.air ? 1 : 0) | (p.hold ? 2 : 0) | (p.u ? 4 : 0) | (p.seat ? 8 : 0) | (this.sim?.job?.got ? 16 : 0), avatar: p.avatar, tint: p.tint };
    if (out.length) more.out = out; if (want.length) more.want = want; const lk = p.avatar === 'mine' ? JSON.stringify(p.look) : ''; if (lk !== this.sentLook && (lk || this.sentLook)) more.look = lk ? p.look : null; const own = this.store.get('h:' + this.id), hm = JSON.stringify(own?.things || []); if ((!this.account||this.accountHomeLoaded) && own && hm !== this.sentHome) more.home = { things: own.things }; if ((!this.account||this.accountHomeLoaded) && own && own.open !== this.open_) more.open = !!own.open; const theirs = p.sector.startsWith('home:') && this.homes.get(p.sector.slice(5)); if (theirs) more.homeMark = theirs.mark;
    let wait = 0; try { const r = await this.call(more); if (this.dead) return; if (r.wait) { this.out.unshift(...out); wait = r.wait; } else if (r.id) { if (more.look !== undefined) this.sentLook = lk; if (more.home) this.sentHome = hm; if (more.open !== undefined) this.open_ = more.open; if (!this.live && this.tries) this.status('Connected. Other people can see you again.', 'up'); else if (!this.live) this.status(null, 'up'); this.live = true; this.tries = 0; if (out.some(e => e.k === 'block' || e.k === 'report')) this.contacts.next = 0; this.take(r, p.sector); } else if (r.admission === 'invite') { this.needInvite(); wait = 15000; } else if (r.twin) wait = 15000; else wait = 8000; }
    catch { this.out.unshift(...out.filter(e => e.k === 'say')); if (++this.tries === 3 && this.live) { this.live = false; this.drop(); this.status('The network stopped answering. You are alone in here until it does.', 'down'); } wait = Math.min(12000, 600 * 1.6 ** this.tries); }
    finally { this.busy = false; } const near = [...this.people.values()].some(q => q.sector === this.here?.sector); this.soon(wait || (this.out.length ? 0 : document.hidden ? 4000 : this.duel ? 220 : near ? 300 : 1400));
  }
  drop() { this.friendMessages.disconnect();this.partyChat.clear(); this.contacts.disconnect(); this.activities.disconnect(); this.people.clear(); this.mark = undefined; this.since = undefined; this.lists(); }
  take(r, sector) {
    const now = performance.now(), sec = sector || 'street'; this.live = true; if (!this.id && r.id) { this.id = r.id; if (this.here) this.here.pid = r.id; } if(this.account&&r.ownHome&&Array.isArray(r.ownHome.things)){this.store.set('h:'+this.id,{things:r.ownHome.things,open:!!r.ownHome.open,name:r.ownHome.name,door:null});this.accountHomeLoaded=true;this.sentHome=JSON.stringify(r.ownHome.things);this.open_=!!r.ownHome.open;this.room?.refresh(this.id);} this.since = r.n; this.mark = r.mark; this.party = r.party || null; if (r.sim) { const t = r.sim.traces ? (this.traceMark = r.sim.traceMark, r.sim.traces) : this.sim?.traces || []; this.sim = { k: 'sim', far: true, job: null, ...r.sim, traces: t }; if (this.here) this.here.sim.job = this.sim.job; this.q.push(this.sim); } this.nameNow = r.name; if (r.open !== undefined && r.open !== this.open_) { this.open_ = r.open; const h = this.store.get('h:' + this.id); if (h && h.open !== r.open) { this.room?.message(this.mine, { k: 'rooms', open: r.open }); } }
    if (r.roster) { const was = this.people; this.people = new Map(); for (const q of r.roster) { const o = was.get(q.id) || { buf: [] }, from = o.sector; Object.assign(o, { id: q.id, name: cleanText(q.name, LIMITS.name) || 'Visitor', avatar: AVATARS[q.avatar] ? q.avatar : 'casual', tint: q.tint, party: q.party || null, open: !!q.open, rep: q.rep || 0, look: q.look || null, sector: q.sector || null }); this.people.set(q.id, o); if (o.party && o.party === this.party && from && from === sec && o.sector && o.sector !== from) this.follow(o); } for (const [id, o] of was) if (!this.people.has(id) && o.sector === sec) this.q.push({ k: 'gone', ids: [id], link: null }); }
    const seen = new Set(); for (const [id, x, y, z, yaw, v, bits, age] of r.peers || []) { const o = this.people.get(id); if (!o) { this.mark = undefined; continue; } seen.add(id); o.sector = sec; const at = now - age * 1000, l = o.buf.at(-1); if (l && at - l.t < 60) continue; if (l && Math.hypot(l.x - x, l.z - z) > 14) o.buf.length = 0; o.buf.push({ t: at, x, y, z, yaw, v, bits }); if (o.buf.length > 12) o.buf.shift(); } for (const o of this.people.values()) if (o.sector === sec && !seen.has(o.id)) { o.sector = null; o.buf.length = 0; this.mark = undefined; }
    for (const [id, look] of Object.entries(r.looks || {})) { const o = this.people.get(id); if (o) { this.looks.set(id, o.look); this.q.push({ k: 'look', id, look }); } }
    if (r.home) { this.homes.set(r.home.id, { things: r.home.things, door: null, open: true, name: r.home.owner, mark: r.home.mark }); this.room?.refresh(r.home.id); } if (r.locked && this.room) { this.q.push({ k: 'note', text: 'That door is locked. Its owner can open it or bring you in.' }); this.room.message(this.mine, { k: 'home' }); }
    for (const t of r.notes || []) this.q.push({ k: 'note', text: t }); for (const e of r.ev || []) { if (e.k === 'pay') e.net = true; if (e.k === 'duel') { if (e.op === 'start' && [e.a, e.b].includes(this.id)) this.duel = e; if (e.op === 'over' && this.duel && e.a === this.duel.a) this.duel = null; } this.q.push(e); } this.lists(); this.contacts.tick(); this.partyChat.tick(); this.activities.tick();
  }
  // whoever you travel with has gone somewhere: go too, unless you have just gone somewhere yourself or said you would rather stay
  follow(o) { const p = this.here; if (!p || p.stay || performance.now() - this.moved < 5000 || !world(o.sector)) return; this.q.push({ k: 'note', text: 'Travelling with ' + o.name + '.' }); this.room.message(this.mine, { k: 'dial', to: o.sector }); }
  lists() { if (this.base) this.q.push({ k: 'roster', players: this.merge(this.base) }); }
  merge(list) { const seen = [...this.people.values()].map(o => ({ id: o.id, name: o.name, avatar: o.avatar, tint: o.tint, sector: o.sector, party: o.party, open: o.open, rep: o.rep, wins: 0, far: true })); return [...list.map(p => (p.id === this.mine ? { ...p, name: this.nameNow || p.name, party: this.party } : p)), ...seen]; }
  // where somebody was a moment ago: far enough back that there is nearly always a place on either side of it
  at(o, now) { const b = o.buf, t = now - 620; if (!b.length) return null; let i = b.length - 1; while (i > 0 && b[i - 1].t > t) i--; const n = b[i], a = b[i - 1]; if (!a || t >= n.t) { const l = b.at(-1); return { ...l, v: t > l.t + 500 ? 0 : l.v }; } const k = Math.max(0, Math.min(1, (t - a.t) / Math.max(1, n.t - a.t))); return { x: a.x + (n.x - a.x) * k, y: a.y + (n.y - a.y) * k, z: a.z + (n.z - a.z) * k, yaw: turn(a.yaw, n.yaw, k), v: Math.hypot(n.x - a.x, n.z - a.z) / Math.max(0.05, (n.t - a.t) / 1000), bits: n.bits }; }
  send = m => {
    if (!this.room) return; if (m.k==='party-say') { if(!this.partyChat.send(m.text))this.q.push({k:'note',text:'Private party chat is unavailable.'}); return; } if (REMOTE.has(m.k)) { if (!this.live) return m.k !== 'hit' && m.k !== 'guard' && this.q.push({ k: 'note', text: 'The network is not answering, so that cannot be done now.' }); this.out.push(m); return this.soon(0); }
    if (SIMS.has(m.k) && this.live) { this.out.push(m); return this.soon(0); }
    if (m.k === 'party') { if (m.op === 'stay') { const p = this.here; if (p) p.stay = !!m.on; return; } if (this.live) { this.out.push({ k: m.op, id: m.id }); this.soon(0); } return; }
    if (m.k === 'forget') { this.friendMessages.close();this.partyChat.close(); this.accountOff?.(); this.contacts.close(); this.activities.close(); this.call({ forget: 1 }).catch(() => {}); this.dead = true; } if (this.live && (m.k === 'say' || m.k === 'emote' || m.k === 'sip')) { this.out.push(m.k === 'sip' ? { k: 'emote', e: 'sip' } : m); this.soon(0); }
    if (m.k === 'rooms' || m.k === 'be' || m.k === 'look') this.soon(300); this.room.message(this.mine, m);
  };
  step(dt) {
    if (!this.room) return; this.room.step(dt); const now = performance.now(); for (let n = 0; this.q.length && n < 400; n++) { const m = this.q.shift(); if (m.k === 'roster' && !m.players.some(p => p.far)) { this.base = m.players; m.players = this.merge(m.players); } if (this.live && !m.far && (m.k === 'sim' || m.k === 'pay' && !m.net)) continue; if (m.k === 'travel') { this.moved = now; this.soon(0); }
      if (m.k === 'snap') for (const o of this.people.values()) if (o.sector === m.s) { const a = this.at(o, now); if (a) m.p.push([o.id, r2(a.x), r2(a.y), r2(a.z), r2(a.yaw), r2(a.v), 0, a.bits & 1, a.bits & 2 ? 1 : 0, a.bits & 4 ? 1 : 0, a.bits & 8 ? 1 : 0, a.bits & 16 ? 1 : 0]); } this.hearing(m); }
  }
  count() { return this.live ? this.people.size + 1 : 0; }
  bye() { if (this.live && !this.dead) this.call({ bye: 1 }).catch(() => {}); }
  close() { this.friendMessages.close();this.accountOff?.(); this.partyChat.close(); this.contacts.close(); this.activities.close(); this.bye(); this.dead = true; clearTimeout(this.timer); removeEventListener('pagehide', this.onBye); document.removeEventListener('visibilitychange', this.onSee); this.room?.leave(this.mine); }
}
