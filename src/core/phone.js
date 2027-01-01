// The smartphone: one Device (device.js, the mesh in the hand and the close camera) running RotOS (phone/os.js) with twelve apps that read the REAL game: contacts are the people in the world,
// Maps shows you, them, cars and the next checkpoint, Camera saves in-world stills to Photos, Messages and the call log persist in the game save (gamesave.js), the status bar uses the world clock
// and a battery that drains while you use it and tops up in a car. This file is the adapter between the world and the phone UI; the phone modules never import the game.
// Core commands: phone.open, phone.close, phone.state, phone.message, phone.call.
import { Device } from './device.js';
import { PhoneOS } from './phone/os.js';
import { createStore, hh } from './phone/store.js';
import { Music, cue, ringtone } from './phone/music.js';
import { commsApps } from './phone/apps-comms.js';
import { worldApps } from './phone/apps-world.js';
import { mediaApps } from './phone/apps-media.js';
import { systemApps } from './phone/apps-system.js';
import { VEHICLES } from './carmodel.js';
import { personLook } from './phone/kit.js';

const PRICES = { compact: 400, utility: 900 };
const rainWord = r => r < 0.05 ? 'Dry' : r < 0.3 ? 'Light rain' : r < 0.65 ? 'Rain' : 'Heavy rain';
const GENERIC = /^(dummy|brawler|heavy|enemy|npc|actor|player|target|bot|zombie|civilian)/i;
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createPhone(app) {
  const S = app.save, ev = app.events, st = createStore(app), music = new Music(app); let os = null, call = null, epoch = 0, bat = st.battery(), batShown = Math.round(bat), nextRing = 0, meetT = 0, lowAt = 100;
  const tx = (what, amount) => S.push('phone.tx', { what, amount, n: Date.now() }, 40);
  if (!st.messages().length) st.say('Ines', 'Rain is meant to ease around midnight. Race at the harbour circuit when you are ready. First prize is 600.', { silent: false });
  ev.on('race.reward', e => { st.say('Harbour circuit', 'Payout received: ' + e.cash + '.'); tx('Race prize', e.cash); });
  ev.on('race.results', e => st.say('Harbour circuit', e.total != null ? 'You finished ' + e.place + ' of ' + e.of + ' in ' + (e.total / 60 | 0) + ':' + (e.total % 60).toFixed(1).padStart(4, '0') + '.' : 'Race over.'));
  ev.on('time.advanced', e => { st.say('Ines', 'Good morning. You slept ' + e.hours + ' hours. It is ' + hh(e.time) + '.'); bat = Math.min(100, bat + 45); });
  // ---- the world, as the phone needs it ----
  const player = () => app.player, car = () => app.driving;
  const actors = () => (app.combat && app.combat.actors || []).filter(p => !p.isPlayer && p.alive && p.name && !GENERIC.test(p.name));
  const actorNamed = name => actors().find(p => p.name === name) || null;
  const here = () => { const c = car(), P = player(); const p = c ? c.cp : P ? P.pos : { x: 0, z: 0 }; return { x: p.x, z: p.z }; };
  const yaw = () => { const c = car(), P = player(); return c ? c.yaw() : P ? P.ryaw : 0; };
  const pinPos = (w = st.waypoint()) => { if (!w) return null; if (w.actor) { const a = actorNamed(w.actor); return a ? { x: a.pos.x, z: a.pos.z } : (w.x != null ? w : null); } return { x: w.x, z: w.z }; };
  // in South Africa the phone reads the world itself: its money, its car, the name of where you are
  const world = () => { const G = app.geo; return G && G.active && G.play && G.play.record && G.shell ? G : null; }; let cashWas = null;
  const watchCash = () => { const G = world(); if (!G) { cashWas = null; return; } const c = Math.round(G.play.record.credits), d0 = cashWas == null ? 0 : c - cashWas; cashWas = c; if (d0) S.push('phone.txWorld', { what: G.shell.place(), amount: d0, n: Date.now() }, 40); };
  const host = {
    money: () => world() ? world().play.record.credits : S.get('wallet'), activity: () => S.get(world() ? 'phone.txWorld' : 'phone.tx') || [], cash: n => (world() ? 'R ' : '') + Math.round(n).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' '),
    a: app, store: st, music, get os() { return os; },
    hap(p) { if (!st.settings().haptics) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } },
    cue(kind, vol = 1) { if (os) os.cues = (os.cues || 0) + 1; if (st.settings().sound) cue(music, kind, vol); },
    close() { return d.close(); },
    battery: () => bat, charging: () => !!car(),
    signal() { const r = app.weather ? app.weather.rain : 0; return r > 0.7 ? 2 : r > 0.4 ? 3 : 4; },
    env() { const e = app.env ? app.env.p : { time: 12, cloud: 0, wind: 0 }; return { time: e.time, cloud: e.cloud || 0, wind: e.wind || 0, day: app.env && app.env.day != null ? app.env.day : (e.time > 6 && e.time < 19 ? 1 : 0) }; },
    weather() { const W = app.weather, rain = W ? W.rain : 0, wet = W ? W.wet : 0, e = host.env(), night = app.lightpool ? app.lightpool.night > 0.5 : (e.time >= 19 || e.time < 6); return { rain, wet, night, icon: rain > 0.15 ? 'rain' : night ? 'moon' : e.cloud > 0.6 ? 'weather' : 'sun', label: rain > 0.05 ? rainWord(rain) : night ? 'Clear night' : e.cloud > 0.6 ? 'Cloudy' : 'Clear', sub: (night ? 'Night' : 'Day') + ' · wind ' + Math.round(e.wind * 12) + ' m/s' }; },
    world, here, yaw, placeName() { if (world()) return app.geo.shell.place(); const h = here(); return 'grid ' + Math.round(h.x / 100) + ', ' + Math.round(h.z / 100); },
    pinPos, distTo(w) { const p = pinPos(w); return p ? dist2(here(), p) : null; },
    pinInfo() { const w = st.waypoint(), p = pinPos(w); if (!p) return null; const d0 = dist2(here(), p), mins = m => m < 1 ? '<1 min' : Math.round(m) + ' min'; return { name: w.name || 'Pin', dist: d0, walk: mins(d0 / 1.4 / 60), drive: d0 > 350 ? mins(d0 / 14 / 60) : null }; },
    setPin(p) { const G = world(); if (G && !p.actor && G.life) { const l = G.frame.toLatLon(p.x, p.z); G.life.setNav({ lat: l.lat, lon: l.lon, n: p.name || 'Pin' }); } st.setWaypoint(p.actor ? { actor: p.actor, name: p.name || p.actor, x: p.x, z: p.z } : { x: p.x, z: p.z, name: p.name || 'Pin' }); host.cue('pin'); os && os.toast('Pin set · ' + (p.name || 'Pin')); },
    clearPin() { st.setWaypoint(null); world()?.life?.setNav(null); },
    around() { const G = world(); if (!G?.life?.around) return []; const now = performance.now(); if (now - (host.aroundT || -1e9) > 1000) { host.aroundT = now; host.aroundL = G.life.around(); } return host.aroundL; },
    lifts() { const R = world()?.life?.rides; return R ? R.list = R.offers() : []; },
    lift(i) { const G = world(), R = G?.life.rides, p = R?.list[i]; if (!p) return 'No drivers from here'; if (G.driving || G.tour.mode) return 'Get out first'; if (G.home) return 'Go outside first'; if (G.police?.stars) return 'Nobody stops while the police are after you'; if (G.play.record.credits < p.fare) return 'Not enough money'; R.from = null; d.close(); R.go(i); return ''; },
    radio() { const G = world(), r = G?.radio; if (!r || !G.shell?.phoneRadio) return null; return { list: G.shell.stations(), now: r.has() && (r.liveFrame||r.liveAudio) && r.liveChoice ? 'live:' + r.liveChoice.id : '' }; },
    tuneRadio(id) { const G = world(); if (!G) return; d.close(); if(world()!==G||G.shell.phoneRadio(id))return; let n = 0; const go = () => { if (world() !== G || G.shell.phoneRadio(id) || ++n > 25) return; setTimeout(go, 100); }; setTimeout(go, 60); },
    bringCar() { const G = world(); return G ? G.life.valet(120) : 'Opens in South Africa'; },
    log() { return world()?.life?.log?.() || null; },
    people() { const h = here(), out = []; for (const c of st.contacts()) { const a = actorNamed(c.name); out.push({ name: c.name, role: c.role, dist: a ? dist2(h, a.pos) : null, reachable: !!a || ['Ines', 'Kai', 'Dealer'].includes(c.name) }); } for (const a of actors()) if (!out.some(o => o.name === a.name) && a.pos && dist2(h, a.pos) < 60) out.push({ name: a.name, role: 'Nearby', dist: dist2(h, a.pos), reachable: true }); return out; },
    callable(name) { return host.people().some(p => p.name === name && p.reachable); },
    nearestCar() { if (world()) { const c = app.geo.car; return c ? { x: c.x, z: c.z, name: 'Your car' } : null; } const R = app.lv && app.lv.rt, h = here(); let best = null, bd = 1e9; for (const v of R && R.cars || []) { if (v === car()) continue; const dd = dist2(h, v.cp); if (dd < bd) { bd = dd; best = { x: v.cp.x, z: v.cp.z, name: 'Nearest car' }; } } return best; },
    places() { const h = here(), out = [], R = app.lv && app.lv.rt; for (const a of actors()) if (a.pos) out.push({ id: 'a-' + a.name, name: a.name, sub: 'Person', actor: a.name, x: a.pos.x, z: a.pos.z, dist: dist2(h, a.pos) }); const race = R && R.race; if (race && race.gates.length) { const g = race.gates[race.player ? race.player.p % race.N : 0]; out.push({ id: 'gate', name: 'Next checkpoint', sub: 'Race', x: g.x, z: g.z, dist: dist2(h, g) }); } const nc = host.nearestCar(); if (nc) out.push({ id: 'car', name: 'Nearest car', sub: 'Vehicle', x: nc.x, z: nc.z, dist: dist2(h, nc) }); return out.sort((p, q) => p.dist - q.dist).slice(0, 8); },
    mapData(cx, cz, R) {
      const roads = [], dots = [], G = app.geo, rt = app.lv && app.lv.rt;
      if (G && G.active) { const cells = G.graph && G.graph.cells; if (cells) { const seen = new Set(), cs = 128, n = Math.ceil(R / cs) + 1, ix = Math.floor(cx / cs), iz = Math.floor(cz / cs); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = cells.get((ix + i) + ',' + (iz + j)); if (!c) continue; for (const e of c) { if (seen.has(e) || !e.cls || !e.cls.car) continue; seen.add(e); roads.push([e.a.x, e.a.z, e.b.x, e.b.z, Math.max(3, e.cls.w * 0.7)]); } } } else if (G.roadsNear) for (const r of G.roadsNear(cx, cz, R) || []) roads.push(r); }
      for (const a of actors()) if (a.pos) dots.push({ x: a.pos.x, z: a.pos.z, c: personLook(a.name)[0], label: a.name[0].toUpperCase() });
      for (const v of rt && rt.cars || []) if (v !== car()) dots.push({ x: v.cp.x, z: v.cp.z, c: v.ai ? '#f0b86a' : '#6fa9ff', r: 4 });
      const race = rt && rt.race; let route = null; if (race && race.gates.length) { route = race.gates.map(q => [q.x, q.z]); route.push(route[0]); const g = race.gates[race.player ? race.player.p % race.N : 0]; dots.push({ x: g.x, z: g.z, c: '#f0b86a', r: 6 }); }
      return { roads, dots, route };
    },
    market: () => app.geo && app.geo.active && app.geo.life && app.geo.life.daily.own.phone() || null,
    vehicles: () => VEHICLES,
    buy(id) { const owned = S.get('vehicles.owned') || [], price = PRICES[id]; if (!VEHICLES[id] || owned.includes(id)) return false; if (S.get('wallet') < price) { host.cue('no'); os && os.toast('Not enough money'); return false; } host.cue('pay'); S.add('wallet', -price); S.push('vehicles.owned', id, 20); tx(VEHICLES[id].name, -price); st.say('Dealer', 'Your ' + VEHICLES[id].name + ' is registered to you.'); ev.emit('vehicle.bought', { model: id, price }); host.hap([10, 40, 18]); host.cue('ding'); return true; },
    volume: () => S.get('phone.volume') ?? 0.6, setVolume(v) { music.vol(v); os && os.invalidate(); },
    // ---- messages: you write, they answer in their own time, and it all persists ----
    send(name, text) { st.say(name, text, { out: true }); host.replyLater(name, text); },
    replyLater(name, text) { if (!host.callable(name)) return; const my = epoch, wait = 1200 + Math.random() * 1600; setTimeout(() => { if (my !== epoch) return; const t = String(text), a = actorNamed(name), reply = t === 'location' ? 'Got it. I can see where you are.' : /where/i.test(t) ? (a ? 'I am about ' + Math.round(dist2(here(), a.pos)) + ' m away.' : 'Near the harbour. Come find me.') : /way|omw/i.test(t) ? 'See you soon.' : /thank/i.test(t) ? 'Anytime.' : /later/i.test(t) ? 'Sure. Take care.' : ['Okay.', 'Got it.', 'Sounds good.', 'Let me think about that.'][(t.length + name.length) % 4]; st.say(name, reply); }, wait); },
    // ---- calls ----
    callState: () => call,
    startCall(name) { if (call) { os.toast('A call is already active'); return; } call = { name, phase: 'dialing', t0: os.t, incoming: false, ok: host.callable(name) }; nextRing = 0; host.hap(10); os.push('call', name); },
    incoming(name, offer = null) {
      if (call) return false;
      call = { name, phase: 'incoming', t0: os.t, incoming: true, ok: true, born: performance.now(), offer };
      nextRing = 0;
      const n = st.notify(name, 'Incoming call', 'calls', name);
      if (d.open) { if (!os.locked && os.pageId !== 'call') os.push('call', name); }
      else if (!offer) banner(n, true);  // hot calls draw their own incoming card
      return true;
    },
    // Offer token identity is the authority. Either UI may resolve it, but the
    // call log and the game's existing accept/decline callback happen once.
    resolveOffer(token, kind, notify = false) {
      if (!call?.offer || call.offer.token !== token) return false;
      const c = call; call = null;
      host.cue(kind === 'Incoming' ? 'pickup' : 'hangup');
      st.logCall(c.name, kind); st.readNotes(c.name); host.hap(10);
      if (os.pageId === 'call') os.back();
      if (kind === 'Incoming' && d.open) d.close();
      if (notify) { if (kind === 'Incoming') c.offer.answer(); else c.offer.decline(kind === 'Declined'); }
      return true;
    },
    answer() { if (!call || call.phase !== 'incoming') return; if (call.offer) return host.resolveOffer(call.offer.token, 'Incoming', true); call.phase = 'connected'; call.t0 = os.t; host.cue('pickup'); host.hap(12); os.dirty = true; },
    endCall(decline) { if (!call) return; if (call.offer) return host.resolveOffer(call.offer.token, decline ? 'Declined' : 'Missed', true); const c = call; call = null; host.cue('hangup'); st.logCall(c.name, c.incoming ? (c.phase === 'incoming' ? (decline ? 'Declined' : 'Missed') : 'Incoming') : 'Outgoing'); if (c.incoming && c.phase === 'incoming' && !decline) st.notify('Missed call', c.name, 'calls', c.name); host.hap(10); if (os && os.pageId === 'call') os.back(); },
    openCamera: () => camOpen(),
  };
  const apps = [...commsApps(host), ...worldApps(host), ...mediaApps(host), ...systemApps(host)];
  const d = new Device(app, { name: 'n0ise' }); os = new PhoneOS(host, apps); d.os = os; os.fresh = true;
  const tickCall = () => {
    if (!call) return; const t = os.t - call.t0; if (call.phase === 'dialing' && performance.now() >= nextRing) { host.cue('dial'); nextRing = performance.now() + 2400; }
    if (call.phase === 'dialing' && t > 1.8) { if (!call.ok) { call.phase = 'unavailable'; call.t0 = os.t; } else { call.phase = 'connected'; call.t0 = os.t; host.cue('pickup'); const a = actorNamed(call.name); st.say(call.name, a ? 'I’m ' + Math.round(dist2(here(), a.pos)) + ' m away. ' + (a.fall ? 'Give me a second.' : 'See you here.') : 'Hey. I can talk for a minute.', { silent: true }); ev.emit('phone.call', { actor: a ? a.id : call.name, distance: a ? Math.round(dist2(here(), a.pos)) : null }); } os.dirty = true; }
    else if (call.phase === 'unavailable' && t > 1.8) { const c = call; call = null; st.logCall(c.name, 'Unavailable'); if (os.pageId === 'call') os.back(); }
    else if (call.phase === 'incoming') { const now = performance.now(); if (now >= nextRing) { if(st.settings().sound && app.fx?.sound!==false && app.geo?.shell?.score?.vol?.master!==0)ringtone(music, st.settings().tone); host.hap([200, 120, 200]); nextRing = now + 2600; } if (!call.offer && now - call.born > 20000) host.endCall(false); }
  };
  // ---- DOM banner: one pooled glass pill for what arrives while the phone is down ----
  let bn = null, bt = 0;
  const banner = (n, isCall) => {
    if (!st.settings().notifications || !d.playing() || (app.ui && app.ui.startOpen)) return; host.cue(isCall ? 'receive' : n.app === 'messages' ? 'receive' : 'ding'); host.hap(isCall ? [200, 120, 200] : 14);
    if (!bn) { bn = document.createElement('button'); bn.type = 'button'; bn.className = 'glass'; bn.style.cssText = 'position:fixed;z-index:60;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translate(-50%,-140%);width:min(92vw,380px);min-height:56px;text-align:left;padding:10px 16px;border-radius:22px;border:1px solid rgba(255,255,255,.18);background:rgba(24,28,36,.82);backdrop-filter:blur(22px) saturate(1.4);-webkit-backdrop-filter:blur(22px) saturate(1.4);color:#f3f4f6;font:500 13px/1.35 -apple-system,system-ui,sans-serif;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 10px 30px rgba(0,0,0,.35);transition:transform .35s cubic-bezier(.2,.9,.25,1.1);cursor:pointer'; bn.onclick = () => { bn.style.transform = 'translate(-50%,-140%)'; const n0 = bn._n; if (n0 && d.playing()) { const r = d.show(); if (r.ok || d.open) { os.locked = false; os.lockY.snap(0); os.openNote(n0); } } }; document.body.appendChild(bn); }
    bn._n = n; bn.innerHTML = '<b style="font-weight:700;display:block">' + esc(n.title) + '</b><span style="opacity:.8">' + esc(n.text) + '</span>' + (isCall ? '<span style="float:right;color:#5fd39a;font-weight:700">Tap to answer</span>' : ''); requestAnimationFrame(() => { bn.style.transform = 'translate(-50%,0)'; }); clearTimeout(bt); bt = setTimeout(() => { bn.style.transform = 'translate(-50%,-140%)'; }, isCall ? 9000 : 4200);
  };
  ev.on('phone.notify', n => { if (n.app === 'calls' && call && call.phase === 'incoming') return; if (d.open) { if (!os.locked) os.showBanner(n); else { host.cue('ding'); os.dirty = true; } } else banner(n, false); });
  // ---- camera: the phone steps aside, the world returns with a viewfinder, stills go to Photos ----
  const CSS = '.n0-cam{position:fixed;inset:0;z-index:48;pointer-events:none;font:600 13px -apple-system,system-ui,sans-serif;color:#f3f4f6}.n0-cam .pill{pointer-events:auto;min-width:48px;min-height:44px;padding:0 14px;border-radius:22px;border:1px solid rgba(255,255,255,.2);background:rgba(20,24,30,.5);backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3);color:inherit;font:inherit;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}.n0-cam .pill:focus-visible,.n0-cam #cam-shot:focus-visible{outline:2px solid #fff;outline-offset:3px}.n0-cam .pill.on{background:rgba(243,244,246,.92);color:#111}.n0-cam #cam-shot{pointer-events:auto;position:absolute;left:50%;bottom:calc(30px + env(safe-area-inset-bottom));width:74px;height:74px;margin-left:-37px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.88);cursor:pointer;box-shadow:0 0 0 4px rgba(0,0,0,.25);transition:transform .12s}.n0-cam #cam-shot:active{transform:scale(.9)}.n0-cam #cam-thumb{pointer-events:auto;position:absolute;left:22px;bottom:calc(36px + env(safe-area-inset-bottom));width:56px;height:56px;border-radius:14px;border:2px solid rgba(255,255,255,.8);background:#222 center/cover;cursor:pointer}@media (prefers-reduced-motion:reduce){.n0-cam #cam-shot{transition:none}}';
  const endFull0 = d.endFull.bind(d); d.endFull = () => { if (app.capture && app.capture.recording) app.capture.stop(); endFull0(); };   // closing the camera any way saves a running take
  function camOpen() {
    if (!document.getElementById('n0-cam-css')) { const s = document.createElement('style'); s.id = 'n0-cam-css'; s.textContent = CSS; document.head.appendChild(s); }
    const el = document.createElement('div'); el.className = 'n0-cam'; const last = st.photos()[0];
    el.innerHTML = '<div style="position:absolute;inset:max(14px,env(safe-area-inset-top)) 14px 14px 14px;border:2px solid rgba(255,255,255,.5);border-radius:26px"></div><div style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border:1px solid rgba(255,255,255,.6);border-radius:4px"></div><button id="cam-thumb" aria-label="Open photos"' + (last ? ' style="background-image:url(' + last.url + ')"' : '') + '></button><button id="cam-shot" aria-label="Take photo"></button><button class="pill" id="cam-done" style="position:absolute;right:20px;bottom:calc(44px + env(safe-area-inset-bottom))">Done</button><button class="pill" id="cam-flip" aria-label="Switch camera" style="position:absolute;right:20px;bottom:calc(100px + env(safe-area-inset-bottom))">Selfie</button><div id="cam-zoom" style="pointer-events:auto;position:absolute;left:50%;bottom:calc(120px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px">' + [1, 2, 4].map(z => '<button class="pill" data-z="' + z + '">' + z + '×</button>').join('') + '</div><div id="cam-flash" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s"></div>';
    d.beginFull(el); el.querySelector('#cam-shot').onclick = () => { d.want = true; app.capture.still(); };
    const done = toGallery => { if (app.capture.recording) app.capture.stop(); app.capture.release(row); removeEventListener('keydown', esc, true); d.selfie = false; d.zoom = 1; d.endFull(); if (toGallery) { os.stack = [os.stack[0]]; os.push('gallery'); } else os.home(); }, row = app.capture.controls(el), esc = e => { if (d.full !== el) { removeEventListener('keydown', esc, true); return; } if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(); } };   // Rec and Mark sit above the shutter; Escape closes the viewfinder, not Play
    addEventListener('keydown', esc, true); el.querySelector('#cam-done').onclick = () => done(); el.querySelector('#cam-thumb').onclick = () => done(true); d.camDone = done; d.camEl = el; d.selfie = false; d.zoom = 1;
    const flip = el.querySelector('#cam-flip'); flip.onclick = () => { d.selfie = !d.selfie; flip.textContent = d.selfie ? 'Back' : 'Selfie'; flip.classList.toggle('on', d.selfie); };
    const zs = [...el.querySelectorAll('[data-z]')], mark = () => zs.forEach(b => b.classList.toggle('on', +b.dataset.z === d.zoom)); zs.forEach(b => { b.onclick = () => { d.zoom = +b.dataset.z; mark(); }; }); mark();
  }
  d.afterRender = () => {
    if (!d.want) return; d.want = false;
    try {
      const src = app.renderer.domElement, w = 480, h = Math.round(w * src.height / src.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
      st.addPhoto({ id: 'p' + Date.now().toString(36), t: st.time(), place: host.placeName(), selfie: !!d.selfie, url: c.toDataURL('image/jpeg', 0.72) }); ev.emit('phone.photo', { count: S.get('phone.photos') }); if (app.geo?.life) app.geo.life.event = 'photo';
      const f = d.camEl && d.camEl.querySelector('#cam-flash'); if (f) { f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = 0; }); } const th = d.camEl && d.camEl.querySelector('#cam-thumb'); if (th) th.style.backgroundImage = 'url(' + st.photos()[0].url + ')';
      host.cue('shutter'); host.hap(18);
    } catch (e) { app.ui && app.ui.toast('Could not save the photo: ' + (e.message || e)); }
  };
  const show0 = d.show.bind(d); d.show = id => { const r = show0(id); if (bn && (r.ok || d.open)) bn.style.transform = 'translate(-50%,-140%)'; return r; };
  d.music = music; d.say = (from, text) => st.say(from, text); d.buy = host.buy; d.store = st; d.host = host; d.photos = { get length() { return st.photos().length; } };
  d.incoming = (name, offer) => host.incoming(name, offer); d.resolveOffer = (token, kind) => host.resolveOffer(token, kind);
  // a button for touch screens (the O key does the same on a keyboard; Tab stays lock-on)
  const b = document.createElement('button'); b.id = 'phone-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Phone'); b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 18.5h3"/></svg><i style="position:absolute;top:6px;right:6px;width:10px;height:10px;border-radius:5px;background:#ff3b30;display:none"></i>'; b.style.cssText = 'position:fixed;z-index:24;right:max(14px,env(safe-area-inset-right));top:calc(104px + env(safe-area-inset-top));width:48px;height:48px;border-radius:16px;border:1px solid rgba(255,255,255,.2);background:rgba(18,18,20,.5);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#f4efe6;box-shadow:inset 0 1px 0 rgba(255,255,255,.22);cursor:pointer;display:none;align-items:center;justify-content:center'; b.onclick = () => { const r = d.toggle(); if (!r.ok) app.ui && app.ui.toast(r.msg); host.hap(8); }; (document.getElementById('ui') || document.body).appendChild(b); d.btnEl = b;
  const key = e => { if ((e.key === 'o' || e.key === 'O') && !e.ctrlKey && !e.metaKey && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName) && !(app.ui && app.ui.modalOpen()) && app.session.owner() !== 'mma' && d.playing()) { e.preventDefault(); const r = d.toggle(); if (!r.ok) app.ui && app.ui.toast(r.msg); } }; addEventListener('keydown', key);
  ev.on('phone.meet', e => { if (e?.name && st.contacts().length < 60) st.meet(e.name, e.role || 'Local'); });   // people are met by talking to them, not by going past
  // ---- per frame: the phone's own clock (battery, calls, meeting people) runs whether or not it is in your hand ----
  const upd = d.update.bind(d);
  d.update = dt => {
    upd(dt); if (!d.open) os.t += dt; const lit = d.open && !os.locked; bat = Math.max(1, Math.min(100, bat + (car() ? 1 / 30 : lit ? -1 / 80 : -1 / 420) * dt)); const r = Math.round(bat); if (r !== batShown) { batShown = r; st.setBattery(r); if (r <= 20 && lowAt > 20) host.cue('low'), st.notify('Battery low', '20% left. A car charges the phone.', 'settings'); else if (r <= 10 && lowAt > 10) host.cue('low'), st.notify('Battery very low', '10% left.', 'settings'); lowAt = r; if (d.open) os.dirty = true; }
    tickCall(); world()?.life?.hot?.syncCard?.(); if ((meetT += dt) > 1) { meetT = 0; watchCash(); }
    const ok = !d.open && d.playing() && !(app.ui && (app.ui.startOpen || app.ui.modalOpen())) && !app.cinematic; b.style.display = ok ? 'flex' : 'none'; const dot = b.lastChild; if (dot) dot.style.display = st.unread() + st.unreadNotes() > 0 ? 'block' : 'none';
  };
  const disp = d.dispose.bind(d); d.dispose = () => { epoch++; removeEventListener('keydown', key); b.remove(); if (bn) bn.remove(); music.pause(); disp(); };
  return d;
}
