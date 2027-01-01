// Sequence runtime: plays a Direction project against a STAGE (the location it happens in). The scene is the location and its entities; the sequence is timing and actions in it.
// compile() is pure: from the project and where each performer stands now, it makes the camera, the role paths and the list of effects. Effects set STATE (a door is open, the street
// ambience is on, a line was said) so playing, skipping and replaying all land in the same outcome and nothing happens twice. A one-shot sound is not state: skipping drops it and says so.
import { sampleTake } from './direction.js';
const r3 = v => Math.round(v * 1000) / 1000, lerp = (a, b, k) => a + (b - a) * k;
const angLerp = (a, b, k) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
function keyAt(k, t) { if (t <= k[0].t) return { pos: k[0].pos.slice(), yaw: k[0].yaw }; const L = k[k.length - 1]; if (t >= L.t) return { pos: L.pos.slice(), yaw: L.yaw }; let i = 0; while (k[i + 1].t < t) i++; const A = k[i], B = k[i + 1], u = (t - A.t) / (B.t - A.t || 1); return { pos: [lerp(A.pos[0], B.pos[0], u), lerp(A.pos[1], B.pos[1], u), lerp(A.pos[2], B.pos[2], u)], yaw: angLerp(A.yaw, B.yaw, u) }; }

export function compile(D, init = {}) {
  const eff = [], keys = {}, pose0 = r => { const t = D.tracks[r]; return init[r] || (t && t[0] ? { pos: t[0].pos, yaw: t[0].yaw } : null); };
  for (const r of Object.keys(D.roles)) if (!(D.tracks[r] && D.tracks[r].length)) { const p = pose0(r); if (p) keys[r] = [{ t: 0, pos: p.pos.slice(), yaw: p.yaw || 0 }]; }
  let st = 0;
  for (const s of D.shots) {
    const end = st + s.dur;
    if (s.audio) eff.push({ id: s.id + ':audio', shot: s.id, t: r3(st + s.audio.at * s.dur), kind: 'audio', audio: s.audio.id, vol: s.audio.vol, mode: s.audio.mode });
    if (s.dialogue) eff.push({ id: s.id + ':dialogue', shot: s.id, t: r3(st + s.dialogue.at * s.dur), kind: 'dialogue', role: s.dialogue.role, text: s.dialogue.text });
    const a = s.action; if (a) {
      const t0 = r3(st + a.at * s.dur), k = keys[a.role], An = a.to && D.anchors[a.to];
      if (a.do === 'walk' && k && An) { const from = k[k.length - 1]; if (t0 > from.t) k.push({ t: t0, pos: from.pos, yaw: from.yaw }); const f2 = k[k.length - 1], yaw = An.yaw || Math.atan2(An.pos[0] - f2.pos[0], An.pos[2] - f2.pos[2]); k.push({ t: Math.max(r3(end), f2.t + 0.01), pos: [An.pos[0], f2.pos[1], An.pos[2]], yaw }); eff.push({ id: s.id + ':action', shot: s.id, t: t0, kind: 'walk', role: a.role, to: a.to }); }
      else if (a.do === 'face' && k && An) { const f = k[k.length - 1]; k.push({ t: Math.max(t0, f.t + 0.01), pos: f.pos, yaw: An.yaw || f.yaw }); eff.push({ id: s.id + ':action', shot: s.id, t: t0, kind: 'face', role: a.role, to: a.to }); }
      else if (a.do === 'door.open' || a.do === 'door.close') eff.push({ id: s.id + ':action', shot: s.id, t: t0, kind: 'door', role: a.role, target: a.target, open: a.do === 'door.open' });
      else eff.push({ id: s.id + ':action', shot: s.id, t: t0, kind: 'wait', role: a.role });
    }
    st = end;
  }
  for (const q of D.cues || []) eff.push({ ...q });   // a cutscene's captions and steps (cutdata.js)
  eff.sort((x, y) => x.t - y.t || x.id.localeCompare(y.id));
  const duration = r3(st), roleAt = (r, t) => keys[r] ? keyAt(keys[r], t) : D.poseAt(r, t);
  const doors = {}, amb = eff.filter(e => e.kind === 'audio' && e.mode === 'ambience').pop(); for (const e of eff) if (e.kind === 'door') doors[e.target] = e.open;
  const final = { roles: {}, doors, ambience: amb ? amb.audio : null, said: eff.filter(e => e.kind === 'dialogue').map(e => e.id) };
  for (const r of Object.keys(D.roles)) { const p = roleAt(r, duration); if (p) final.roles[r] = p; }
  const end = D.end && D.end.anchor ? D.anchors[D.end.anchor] : null; final.control = end ? { role: D.end.role || 'player', pos: end.pos.slice(), yaw: end.yaw } : null;
  return { duration, effects: eff, final, roleAt, camera: t => D.cameraAt(Math.min(t, Math.max(0, duration - 1e-6))), roles: Object.keys(D.roles), frame(t) { const roles = {}; for (const r of Object.keys(D.roles)) { const p = roleAt(r, t); if (p) roles[r] = p; } return { t: r3(t), camera: this.camera(t), roles }; } };
}

// The player. `stage` is the adapter for one location; it is the only thing that touches the world.
//   stage: { route, caps, poses(binds), place(role, bind, pos, yaw), camera({pos,yaw,pitch,fov}), effect(e, {live}), begin(), end(), control({role,bind,pos,yaw}), outcome() }
export class SequencePlayer {
  constructor(D, stage, opts = {}) { this.D = D; this.stage = stage; this.state = 'idle'; this.t = 0; this.fired = new Set(); this.dropped = []; this.opts = opts; this.log = []; }
  get active() { return this.state === 'playing'; }
  start() {
    if (this.state === 'playing') return { ok: false, code: 'sequence.busy', msg: 'A sequence is already playing.' };
    const probs = this.D.check(); if (probs.length) return { ok: false, code: 'sequence.invalid', msg: 'Fix this first: ' + probs[0] };
    if (!this.D.shots.length) return { ok: false, code: 'sequence.empty', msg: 'Add a shot first.' };
    const binds = Object.fromEntries(Object.entries(this.D.roles).map(([k, r]) => [k, r.bind])); this.plan = compile(this.D, this.stage.poses(binds));
    this.state = 'playing'; this.t = 0; this.fired = new Set(); this.dropped = []; this.log = []; this.stage.begin(this); this.apply(0); this.fire(0); return { ok: true, msg: 'Playing ' + this.plan.duration + ' s.', duration: this.plan.duration };
  }
  place(t) { for (const r of this.plan.roles) { const p = this.plan.roleAt(r, t); if (p) this.stage.place(r, this.D.roles[r].bind, p.pos, p.yaw); } }
  apply(t) { this.place(t); const c = this.plan.camera(t); if (c) this.stage.camera(c); }
  fire(t) { for (const e of this.plan.effects) { if (e.t > t + 1e-9) break; if (this.fired.has(e.id)) continue; this.fired.add(e.id); this.stage.effect(e, { live: true }); this.log.push(e.id); } }
  update(dt) { if (this.state !== 'playing') return; this.t = Math.min(this.plan.duration, this.t + dt); this.apply(this.t); this.fire(this.t); if (this.t >= this.plan.duration - 1e-9) this.finish('done'); }
  // skipping applies exactly what is left: state effects are applied (the same calls as live), one-shot cues are dropped, every role goes to its final pose, control returns the same way
  skip() { if (this.state !== 'playing') return { ok: false, code: 'sequence.idle', msg: 'Nothing is playing.' }; for (const e of this.plan.effects) { if (this.fired.has(e.id)) continue; this.fired.add(e.id); if (e.kind === 'audio' && e.mode === 'cue') { this.dropped.push(e.id); continue; } this.stage.effect(e, { live: false }); this.log.push(e.id); } this.t = this.plan.duration; this.finish('skipped'); return { ok: true, msg: 'Skipped. Same outcome, ' + this.dropped.length + ' one-shot sound(s) dropped.', dropped: this.dropped }; }
  finish(how) { this.place(this.plan.duration); const c = this.plan.final.control; if (c) this.stage.control({ role: c.role, bind: this.D.roles[c.role] && this.D.roles[c.role].bind, pos: c.pos, yaw: c.yaw }); this.state = how; this.stage.end(how); this.opts.onEnd && this.opts.onEnd(how, this); }
  stop() { if (this.state !== 'playing') return; this.state = 'stopped'; this.stage.end('stopped'); }
}
