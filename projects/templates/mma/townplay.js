// TownPlay: runs the town leg on top of Core's own Play (entities, player, car, doors, physics are all Core's). This file only adds the loop's rules: zones with a use
// prompt, deliberate fades between places, the street encounter (Core's encounter Runtime with a host of our own), and persistence into Core's game save (key `mma`).
import * as THREE from 'three';
import { Character } from '../../../src/core/character.js';
import { EncounterSet, Runtime } from '../../../src/core/encounters.js';
import { TOWN, townCommands } from './town.js';
import { recordDrill } from './training.js';
import { normalise, freshLoop, startBout, finishBout, claimPayout, rest, choose, memoryLine, purseFor } from './loop.js';

export const ENCOUNTERS = [{
  id: 'enc.stalled-van', name: 'Stalled delivery van', rev: 1, place: { kind: 'street', x: -1.5, z: 18.2 }, start: { mode: 'player', radius: 9, prompt: 'Check on the driver', weight: 1 },
  when: { time: null, weather: 'any', vehicle: 'any', mission: null, facts: [] }, actors: [{ role: 'driver', ref: null, spawn: { x: -2.6, z: 17.0, color: '#b5832f', skin: '#8a5a40' } }],
  repeat: { mode: 'once', cooldown: 60, max: 0 }, timeout: { seconds: 90, outcome: 'o2' }, leave: { radius: 40, outcome: null },
  beats: [{ id: 'b1', role: 'driver', text: 'Battery is gone and I have forty crates for the market at six. Any chance of a jump?', variants: [],
    choices: [{ id: 'c1', label: 'Pull up and jump it.', outcome: 'o1' }, { id: 'c2', label: 'Sorry, I cannot stop.', outcome: 'o2' }] }],
  outcomes: [
    { id: 'o1', label: 'Helped', set: { delivery: 'helped' }, moves: [], line: { role: 'driver', text: 'You are a lifesaver. She is turning over.' }, emit: null },
    { id: 'o2', label: 'Passed', set: { delivery: 'passed' }, moves: [], line: { role: 'driver', text: 'No, fine. I will wait for the tow.' }, emit: null }] }];
const KEY = 'n0ise.encounters.mma.v1';
const store = () => { try { const ls = globalThis.localStorage; return { get: () => { const r = ls.getItem(KEY); return r ? JSON.parse(r) : null; }, put: d => ls.setItem(KEY, JSON.stringify(d)) }; } catch (e) { return null; } };
const CSS = `.t-root{position:fixed;inset:0;z-index:31;pointer-events:none;font:600 14px/1.35 system-ui,-apple-system,sans-serif;color:#f2f2f0}
.t-prompt{position:absolute;left:50%;bottom:calc(120px + env(safe-area-inset-bottom));transform:translateX(-50%);min-height:48px;padding:0 20px;border-radius:24px;background:rgba(18,18,20,.7);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.28);color:#fff;font:inherit;pointer-events:auto;display:none;cursor:pointer}.t-prompt.on{display:block}.t-prompt:focus-visible{outline:3px solid #9fb8d8;outline-offset:2px}
.t-msg{position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);max-width:min(92vw,520px);padding:10px 16px;border-radius:18px;background:rgba(18,18,20,.72);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.22);opacity:0;transition:opacity .25s;text-align:center}.t-msg.on{opacity:1}
.t-dlg{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(94vw,480px);padding:16px;border-radius:22px;background:rgba(18,18,20,.78);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.24);box-shadow:inset 0 1px 0 rgba(255,255,255,.25);pointer-events:auto;display:none}.t-dlg.on{display:block}
.t-dlg small{letter-spacing:.14em;text-transform:uppercase;opacity:.7;font-size:11px}.t-dlg p{margin:6px 0 12px;font-weight:500;font-size:15px}.t-dlg button{display:block;width:100%;min-height:48px;margin-top:8px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font:inherit;text-align:left;padding:0 14px;cursor:pointer}.t-dlg button:focus-visible{outline:3px solid #9fb8d8}
.t-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s;display:flex;align-items:center;justify-content:center;font-size:18px;letter-spacing:.12em;text-transform:uppercase;pointer-events:none}.t-fade.on{opacity:1;pointer-events:auto}
.t-day{position:absolute;right:max(14px,env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));padding:6px 12px;border-radius:999px;background:rgba(18,18,20,.6);border:1px solid rgba(255,255,255,.2);font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.t-fade,.t-msg{transition:none}}`;

export class TownPlay {
  constructor(app, o = {}) {
    this.a = app; this.o = o; this.active = false; this.zone = null; this.busy = false; this.peds = new Map(); this.state = null; this.fadeMs = o.fadeMs ?? 350; this.log = []; this.t = 0;
    this.set = new EncounterSet({ defaults: ENCOUNTERS, store: o.noStore ? null : store(), ctx: { bounds: { minX: -118, maxX: 118, minZ: -118, maxZ: 118 }, hasActor: () => false } });
    this.rt = new Runtime(this.set, this.host());
  }
  // ---- persistence: Core's game save, key `mma` ----
  load() { const s = normalise(this.a.save.get('mma')); this.state = s; return s; }
  // the car's spot is mirrored into the game save about once a second while the town runs, so any save (slot, autosave, export) carries it
  trackCar() { const c = this.carNow(); if (c && this.state) { Object.assign(this.state.car, c); this.a.save.set('mma', this.state); } }
  save() { if (this.active) { const c = this.carNow(); if (c) Object.assign(this.state.car, c); } this.a.save.set('mma', this.state); return this.a.save.commit(); }
  // ---- the encounter host: how the runtime sees this world ----
  host() {
    const A = this.a, me = this;
    return {
      facts: () => { const d = A.driving, p = d ? d.pos : A.player.pos; return { x: p.x, z: p.z, time: 22.5, rain: 0, mission: 'none', inVehicle: !!d }; },
      actor: ref => { const p = me.peds.get(ref); return p ? { x: p.pos.x, z: p.pos.z, arrived: true } : null; },
      spawn: (id, s) => { if (me.peds.has(id)) return; const c = new Character(A.shared, { jacket: new THREE.Color(s.color || '#6b7f73').getHex(), skin: new THREE.Color(s.skin || '#bd8764').getHex() }); c.root.position.set(s.x, 0, s.z); A.scene.add(c.root); me.peds.set(id, { c, pos: c.root.position, id }); },
      despawn: id => { const p = me.peds.get(id); if (!p) return; A.scene.remove(p.c.root); p.c.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); me.peds.delete(id); },
      hold: (id, face) => { const p = me.peds.get(id); if (p && face) p.c.root.rotation.y = Math.atan2(face.x - p.pos.x, face.z - p.pos.z); },
      release: () => {}, move: (id, to) => { const p = me.peds.get(id); if (p) { p.pos.x = to.x; p.pos.z = to.z; } },
      say: (actor, text, meta) => { me.paintDialogue(); },
      emit: (type, data) => { me.log.push({ type, data }); if (type === 'encounter.outcome') me.onEncounterFinished(data); },
    };
  }
  onEncounterFinished(d) {
    const o = d && (d.outcome || d.id), facts = this.rt.progress.facts, v = facts.delivery; if (v && this.state) { choose(this.state, 'delivery', v); this.state.messages.push({ day: this.state.day, from: 'Dispatch', text: v === 'helped' ? 'Driver on Lime Road: "Thanks for the jump."' : 'Dispatch: van on Lime Road still dead.' }); this.save(); this.msg(v === 'helped' ? 'You got the van going.' : 'You drove on.'); } void o;
    this.paintDialogue();
  }
  // ---- building and entering the town ----
  async enter(place = 'venue') {
    const a = this.a, n0 = window.n0, s = this.load(); this.mount(); await this.fade(true, place === 'venue' ? 'Marrow Street' : 'Linden Court');
    if (a.mode === 'explore') a.setMode('edit'); const have = n0.exec({ cmd: 'entity.inspect', id: TOWN.ids.car }).ok && n0.exec({ cmd: 'entity.inspect', id: TOWN.ids.hall }).ok;   // a loaded save already holds the town: do not rebuild it
    if (!have) for (const c of townCommands()) { const r = await n0.exec(c); if (r && r.ok === false) throw new Error(c.id + ': ' + r.msg); }
    // put the car and the player where the save says before Play builds them
    n0.exec({ cmd: 'entity.set', id: TOWN.ids.car, position: [s.car.x, 0, s.car.z], rotation: [0, s.car.yaw, 0] });
    const sp = place === 'venue' ? [TOWN.venue.x, 0, 12] : [TOWN.room.x, 0, TOWN.room.z + 1.2]; n0.exec({ cmd: 'entity.set', id: TOWN.ids.spawn, position: sp });
    await n0.exec({ cmd: 'level.play' }); await new Promise(r => setTimeout(r, 250)); this.paintLook(); this.rt.restore(this.a.save.get('mma.enc') || null); this.rt.worldReset();
    if (place === 'home') this.teleport(sp[0], sp[2]); s.place = place; this.active = true; this.save(); this.paintDay(); await this.fade(false); const m = memoryLine(s); if (m && place === 'venue') this.msg(m, 6000);
    return { ok: true };
  }
  paintLook() { const L = this.state.look, p = this.a.player && this.a.player.character; if (!p || !p.mats) return; const [jacket, pants, skin, hair, shoe] = p.mats; jacket.color.setHex(L.top); pants.color.setHex(L.shorts); skin.color.setHex(L.skin); hair.color.setHex(L.hair); shoe.color.setHex(L.shoe); }
  teleport(x, z) { window.n0.exec({ cmd: 'player.teleport', x, z }); }
  // remember where the car is, then leave Play
  carNow() { const rt = this.a.lv && this.a.lv.rt, c = rt && rt.cars.find(x => x.fromEntity === TOWN.ids.car); if (!c) return null; const q = c.body && c.body.rotation ? c.body.rotation() : c.mesh.quaternion, yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); const p = c.body && c.body.translation ? c.body.translation() : c.pos; return { x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +yaw.toFixed(3) }; }
  async leave(why) {
    const s = this.state; const car = this.carNow(); if (car) Object.assign(s.car, car); s.enc = undefined; this.a.save.set('mma.enc', this.rt.snapshot()); this.save(); this.active = false;
    if (this.a.driving) this.a.lv.exitCar && this.a.lv.exitCar(); await window.n0.exec({ cmd: 'level.stop' }); void why;
  }
  // ---- per frame (called by the module tick while a town is active) ----
  update(dt) {
    if (!this.active || this.busy) return; this.t += dt; if ((this.carT = (this.carT || 0) + dt) > 1) { this.carT = 0; this.trackCar(); } this.rt.tick(dt); const A = this.a, d = A.driving, p = d ? d.pos : A.player.pos;
    let z = null; if (!d) for (const q of TOWN.zones) if (Math.hypot(p.x - q.x, p.z - q.z) < q.r && this.zoneOk(q)) { z = q; break; }
    const offer = this.rt.dialogue ? null : (this.rt.available()[0] || null); const want = offer ? { id: offer.id, label: offer.label, enc: true } : z ? { id: z.id, label: z.label, zone: z } : null;
    if ((want && want.id) !== (this.zone && this.zone.id)) { this.zone = want; this.paintPrompt(); }
    for (const [, q] of this.peds) q.c.update(dt, { speed: 0, vf: 0, vs: 0, onGround: true, vy: 0, depth: 0, leanF: 0, leanR: 0, stance: 0, act: null, actT: 0, actHold: false, blocking: false, landT: 0 });
    this.keyUse();
  }
  zoneOk(q) { const s = this.state; if (q.act === 'rest' || q.act === 'home-out') return s.place === 'home'; if (q.act === 'home-in' || q.act === 'venue' || q.act === 'training') return s.place !== 'home'; return true; }
  keyUse() { if (this.keyBound) return; this.keyBound = true; this.kd = e => { if (!this.active || e.repeat) return; const k = e.key.toLowerCase(); if (k === 'f' || k === 'enter') { if (this.rt.dialogue) return; this.use(); } else if (this.rt.dialogue && /^[1-9]$/.test(k)) this.choose(+k); }; addEventListener('keydown', this.kd); }
  use() { const w = this.zone; if (!w || this.busy) return; if (w.enc) { const r = this.rt.start(w.id); if (!r.ok) this.msg(r.msg); this.paintDialogue(); return; } this.act(w.zone.act); }
  choose(i) { const r = this.rt.choose(i); if (!r.ok) this.msg(r.msg); this.paintDialogue(); }
  async act(a) {
    const s = this.state; this.busy = true; this.zone = null; this.paintPrompt();
    try {
      if (a === 'venue' || a === 'training') { await this.fade(true, a === 'training' ? 'Training Camp' : 'Marrow Street Hall'); await this.leave('venue'); this.busy = false; this.o.onVenue && await this.o.onVenue(a === 'training'); return; }
      if (a === 'home-in') { await this.fade(true, 'Linden Court'); this.teleport(TOWN.room.x, TOWN.room.z + 1.2); s.place = 'home'; this.save(); await this.fade(false); }
      else if (a === 'home-out') { await this.fade(true, 'Linden Court'); this.teleport(TOWN.flat.door[0], TOWN.flat.door[1] + 2.4); s.place = 'street'; this.save(); await this.fade(false); }
      else if (a === 'rest') { await this.fade(true, 'Sleeping'); rest(s); this.save(); this.paintDay(); await new Promise(r => setTimeout(r, this.fadeMs + 200)); await this.fade(false, 'Day ' + s.day); this.msg('Day ' + s.day + '. The hall opens at nine.', 4200); }
    } finally { this.busy = false; }
  }
  // ---- small UI ----
  mount() { if (this.root) return; const r = this.root = document.createElement('div'); r.className = 't-root'; r.innerHTML = `<style>${CSS}</style><div class="t-day"></div><div class="t-msg"></div><button class="t-prompt"></button><div class="t-dlg"></div><div class="t-fade"></div>`; document.body.appendChild(r); this.q = s => r.querySelector(s); this.q('.t-prompt').onclick = () => this.use(); }
  paintPrompt() { const e = this.q('.t-prompt'); if (this.zone) { e.textContent = this.zone.label + '  ·  F'; e.classList.add('on'); } else e.classList.remove('on'); }
  paintDay() { const e = this.q('.t-day'); e.textContent = 'Day ' + this.state.day + ' · purse ' + (this.a.save.get('wallet') | 0); }
  msg(t, ms = 3200) { const e = this.q('.t-msg'); e.textContent = t; e.classList.add('on'); clearTimeout(this.mt); this.mt = setTimeout(() => e.classList.remove('on'), ms); }
  paintDialogue() {
    const d = this.rt.dialogue, el = this.q('.t-dlg'); if (!d || !this.rt.active) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.classList.add('on'); el.innerHTML = `<small>${d.name}</small><p>${d.text}</p>` + d.choices.map((c, i) => `<button data-c="${c.id}">${i + 1}. ${c.label}</button>`).join(''); for (const b of el.querySelectorAll('button')) b.onclick = () => this.choose(b.dataset.c);
  }
  fade(on, caption = '') { const e = this.q('.t-fade'); if (on) e.textContent = caption; e.classList.toggle('on', on); return new Promise(r => setTimeout(r, on ? this.fadeMs + 150 : this.fadeMs)); }
  // ---- results of a round (called from the cage when the round is over) ----
  recordRound(seed, over) { const s = this.state || this.load(); const id = startBout(s, seed); finishBout(s, id, over); this.save(); return id; }
  trainingResult(result) { const s = this.state || this.load(); s.camp = recordDrill(s.camp, result); this.save(); return s.camp; }
  payout(id) { const s = this.state || this.load(); const r = claimPayout(s, id, n => this.a.save.add('wallet', n)); this.save(); return r; }
  dispose() { this.active = false; removeEventListener('keydown', this.kd); this.keyBound = false; for (const id of [...this.peds.keys()]) this.rt.host.despawn(id); this.rt.dispose(); this.root && this.root.remove(); this.root = null; }
}
export { freshLoop, purseFor };
