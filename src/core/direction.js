// Scene Direction: editable previs. Roles keep a stable id while the asset behind them is swapped; anchors name places; shots hold a camera move between anchors; a recorded take bakes to sparse editable keys; the same keys hand over to play.
// Pure data + sampling (no rendering), so the UI, MCP and tests all drive the same model. Code is serialisable and sorted so a saved project reopens identically.
const r3 = v => Math.round(v * 1000) / 1000, lerp = (a, b, k) => a + (b - a) * k;
const ID = /^[a-z][a-z0-9_.-]{0,39}$/;
const need = (ok, msg, path) => { if (!ok) { const e = new Error(msg); e.path = path; throw e; } };
const angLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
export class Direction {
  constructor() { this.reset(); }
  reset() { this.roles = {}; this.anchors = {}; this.shots = []; this.tracks = {}; this.take = null; this.rev = 0; this.hand = null; }
  bump() { this.rev++; }
  // ---- roles: the id never changes, only the binding does ----
  role(id, o = {}) { need(ID.test(id), 'Role id "' + id + '" must be lowercase letters, digits, . _ - and start with a letter.', 'id'); const old = this.roles[id] ? { ...this.roles[id] } : null; this.roles[id] = { label: o.label || (old && old.label) || id, kind: o.kind || (old && old.kind) || 'prop', bind: o.bind !== undefined ? o.bind : old ? old.bind : null }; this.bump(); return old; }
  unrole(id, restore) { const old = this.roles[id]; if (restore) this.roles[id] = restore; else { need(old, 'No role "' + id + '".', 'id'); delete this.roles[id]; } this.bump(); return old; }
  swap(id, bind) { need(this.roles[id], 'No role "' + id + '". Add it first.', 'id'); const old = this.roles[id].bind; this.roles[id].bind = bind; this.bump(); return old; }
  // ---- anchors ----
  anchor(id, pos, yaw = 0) { need(ID.test(id), 'Anchor id "' + id + '" must be lowercase letters, digits, . _ - and start with a letter.', 'id'); need(Array.isArray(pos) && pos.length === 3 && pos.every(Number.isFinite), 'pos must be [x,y,z] numbers.', 'pos'); const old = this.anchors[id] || null; this.anchors[id] = { pos: pos.map(r3), yaw: r3(+yaw || 0) }; this.bump(); return old; }
  unanchor(id, restore) { if (restore) this.anchors[id] = restore; else { need(this.anchors[id], 'No anchor "' + id + '".', 'id'); delete this.anchors[id]; } this.bump(); }
  // ---- shots: a camera move from anchor to anchor, optionally looking at a role; the cut to the next shot is at the shot end ----
  shot(s, index) { need(s && ID.test(String(s.id || '')), 'Shot needs an id.', 'id'); need(s.dur > 0 && s.dur <= 60, 'Shot dur is seconds, more than 0 and at most 60.', 'dur'); need(this.anchors[s.from], 'Shot "from" anchor "' + s.from + '" does not exist.', 'from'); const to = s.to || s.from; need(this.anchors[to], 'Shot "to" anchor "' + to + '" does not exist.', 'to'); if (s.look != null) need(this.roles[s.look], 'Shot "look" role "' + s.look + '" does not exist.', 'look');
    const o = { id: s.id, dur: r3(s.dur), from: s.from, to, look: s.look == null ? null : s.look, fov: r3(s.fov || 50), ease: s.ease === 'linear' ? 'linear' : 'smooth' }, i = this.shots.findIndex(x => x.id === o.id), old = i >= 0 ? this.shots[i] : null;
    if (i >= 0) this.shots[i] = o; else if (index == null || index >= this.shots.length) this.shots.push(o); else this.shots.splice(Math.max(0, index), 0, o); this.bump(); return old; }
  unshot(id, restore, index) { const i = this.shots.findIndex(x => x.id === id); if (restore) { if (i >= 0) this.shots[i] = restore; else this.shots.splice(index == null ? this.shots.length : index, 0, restore); } else { need(i >= 0, 'No shot "' + id + '".', 'id'); this.shots.splice(i, 1); } this.bump(); return i; }
  get duration() { return r3(this.shots.reduce((t, s) => t + s.dur, 0)); }
  cuts() { let t = 0; return this.shots.slice(0, -1).map(s => r3(t += s.dur)); }
  shotAt(t) { let a = 0; for (const s of this.shots) { if (t < a + s.dur || s === this.shots[this.shots.length - 1]) return { shot: s, k: Math.min(1, Math.max(0, (t - a) / s.dur)), start: a }; a += s.dur; } return null; }
  // ---- takes: record role poses while a human plays, then bake to sparse editable keys ----
  startTake(roles) { need(!this.take, 'A take is already recording. Stop it first.'); for (const r of roles) need(this.roles[r], 'No role "' + r + '".', 'roles'); this.take = { roles: roles.slice(), rows: [] }; }
  sampleTake(t, poses) { if (!this.take) return; this.take.rows.push([t, poses]); }
  stopTake(eps = 0.05) { need(this.take, 'No take is recording.'); const tk = this.take; this.take = null; const out = {}; for (const r of tk.roles) { const seq = tk.rows.filter(x => x[1][r]).map(x => ({ t: x[0], pos: x[1][r].pos, yaw: x[1][r].yaw || 0 })); out[r] = bake(seq, eps); } const old = {}; for (const r of tk.roles) { old[r] = this.tracks[r] || null; this.tracks[r] = out[r]; } this.bump(); return { old, baked: out, raw: tk.rows.length }; }
  setTracks(map) { for (const r of Object.keys(map)) { if (map[r]) this.tracks[r] = map[r]; else delete this.tracks[r]; } this.bump(); }
  key(role, t, pos, yaw = 0) { need(this.roles[role], 'No role "' + role + '".', 'role'); const k = this.tracks[role] = (this.tracks[role] || []).slice(); const i = k.findIndex(x => Math.abs(x.t - t) < 1e-3), v = { t: r3(t), pos: pos.map(r3), yaw: r3(yaw) }; const old = this.tracks[role]; if (i >= 0) k[i] = v; else { k.push(v); k.sort((a, b) => a.t - b.t); } this.bump(); return old; }
  poseAt(role, t) { const k = this.tracks[role]; if (!k || !k.length) return null; if (t <= k[0].t) return { pos: k[0].pos.slice(), yaw: k[0].yaw }; const L = k[k.length - 1]; if (t >= L.t) return { pos: L.pos.slice(), yaw: L.yaw }; let i = 0; while (k[i + 1].t < t) i++; const A = k[i], B = k[i + 1], u = (t - A.t) / (B.t - A.t); return { pos: [lerp(A.pos[0], B.pos[0], u), lerp(A.pos[1], B.pos[1], u), lerp(A.pos[2], B.pos[2], u)], yaw: angLerp(A.yaw, B.yaw, u) }; }
  cameraAt(t) { const h = this.shotAt(t); if (!h) return null; const { shot: s, k } = h, e = s.ease === 'linear' ? k : k * k * (3 - 2 * k), A = this.anchors[s.from], B = this.anchors[s.to], pos = [0, 1, 2].map(i => lerp(A.pos[i], B.pos[i], e)); let yaw = angLerp(A.yaw, B.yaw, e); if (s.look) { const p = this.poseAt(s.look, t); if (p) yaw = Math.atan2(p.pos[0] - pos[0], p.pos[2] - pos[2]); } return { shot: s.id, pos, yaw, fov: s.fov }; }
  frame(t) { const roles = {}; for (const r of Object.keys(this.roles)) { const p = this.poseAt(r, t); if (p) roles[r] = p; } return { t, camera: this.cameraAt(t), roles }; }
  // ---- cinematic to play: poses and velocities at t, per role, so play starts exactly where the previs stopped ----
  handoff(t) { const dt = 1 / 30, a = this.frame(Math.max(0, t - dt)), b = this.frame(t), roles = {}; for (const r of Object.keys(b.roles)) { const p = b.roles[r], q = a.roles[r] || p; roles[r] = { bind: this.roles[r].bind, kind: this.roles[r].kind, pos: p.pos.map(r3), yaw: r3(p.yaw), vel: p.pos.map((v, i) => r3((v - q.pos[i]) / dt)) }; } this.hand = { t: r3(t), roles }; return this.hand; }
  // ---- export: the editable project is data only. Clay plate, preview clip, frames and camera data are separate outputs derived from it ----
  project() { return { v: 1, roles: this.roles, anchors: this.anchors, shots: this.shots, tracks: this.tracks }; }
  cameraData(fps = 30) { const n = Math.max(1, Math.round(this.duration * fps)), keys = []; for (let i = 0; i <= n; i++) { const c = this.cameraAt(i / fps); if (c) keys.push({ t: r3(i / fps), pos: c.pos.map(r3), yaw: r3(c.yaw), fov: c.fov }); } return { fps, keys }; }
  exportParts(fps = 30) { return { project: this.project(), camera: this.cameraData(fps), plate: { kind: 'clay', pending: 'rendered by the host from the project', roles: Object.keys(this.roles) }, preview: { kind: 'clip', pending: 'recorded by the host from the project', duration: this.duration, fps }, frames: { kind: 'frames', pending: 'rendered by the host from the project', count: Math.round(this.duration * fps) + 1 } }; }
  export() { return Object.keys(this.roles).length || this.shots.length || Object.keys(this.anchors).length ? JSON.parse(JSON.stringify(this.project())) : undefined; }
  import(d) { this.reset(); if (!d) return; this.roles = d.roles || {}; this.anchors = d.anchors || {}; this.shots = d.shots || []; this.tracks = d.tracks || {}; this.bump(); }
  check() { const p = []; for (const s of this.shots) { if (!this.anchors[s.from]) p.push('shot ' + s.id + ': anchor ' + s.from + ' missing'); if (!this.anchors[s.to]) p.push('shot ' + s.id + ': anchor ' + s.to + ' missing'); if (s.look && !this.roles[s.look]) p.push('shot ' + s.id + ': role ' + s.look + ' missing'); } for (const r of Object.keys(this.tracks)) if (!this.roles[r]) p.push('track for unknown role ' + r); return p; }
}
// Reduce a dense recording to the fewest keys that stay within eps metres of the path (Ramer-Douglas-Peucker on position over time).
export function bake(seq, eps = 0.05) {
  if (seq.length <= 2) return seq.map(s => ({ t: r3(s.t), pos: s.pos.map(r3), yaw: r3(s.yaw) }));
  const keep = new Uint8Array(seq.length); keep[0] = keep[seq.length - 1] = 1; const st = [[0, seq.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = -1, md = 0; for (let i = a + 1; i < b; i++) { const u = (seq[i].t - seq[a].t) / (seq[b].t - seq[a].t || 1); let d = 0; for (let j = 0; j < 3; j++) { const e = seq[i].pos[j] - lerp(seq[a].pos[j], seq[b].pos[j], u); d += e * e; } d = Math.sqrt(d); const yd = Math.abs(angLerp(seq[a].yaw, seq[b].yaw, u) - seq[i].yaw) * 0.5; d = Math.max(d, yd); if (d > md) { md = d; m = i; } } if (md > eps && m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  return seq.filter((_, i) => keep[i]).map(s => ({ t: r3(s.t), pos: s.pos.map(r3), yaw: r3(s.yaw) }));
}
export const DIRECTION = new Direction();
// Gateway: the one place UI and MCP call. Every edit validates first and is undoable through core.push.
export const DIRECTION_DOC = {
  'direction.state': '{} → roles (stable ids and what each is bound to), anchors, shots, cut times, tracks, duration and any problems.',
  'direction.role': '{id, label?, kind?:"actor"|"prop"|"vehicle"|"camera", bind?:assetOrEntityId} → add or change a role. The id stays; swap what it points at with direction.swap. Undoable.',
  'direction.swap': '{id, bind} → point a role at another asset or entity. Anchors, shots and tracks keep working because they use the role id. Undoable.',
  'direction.anchor': '{id, pos:[x,y,z], yaw?} → a named place cameras and roles can use. Undoable.',
  'direction.shot': '{id, dur, from:anchorId, to?:anchorId, look?:roleId, fov?, ease?:"smooth"|"linear", index?} → add or replace a shot. The cut to the next shot is at its end. Undoable.',
  'direction.remove': '{kind:"role"|"anchor"|"shot", id} → remove one. Undoable.',
  'direction.key': '{role, t, pos:[x,y,z], yaw?} → set one key on a role track. Undoable.',
  'direction.take': '{action:"start"|"sample"|"stop", roles?:[roleId], t?, poses?:{roleId:{pos,yaw}}, eps?} → record a human take, then "stop" bakes it to sparse editable keys (eps metres). Undoable.',
  'direction.frame': '{t} → camera and role poses at time t.',
  'direction.handoff': '{t, apply?:true} → poses and velocities at t so play starts exactly where the previs stopped; apply moves bound entities and the player role there.',
  'direction.export': '{fps?} → { project, camera, plate, preview, frames }. Only project is the editable file; the rest are separate outputs derived from it.',
  'direction.batch': '{label?, commands:[...direction.* commands]} → run several as one undoable step. If any is invalid nothing is applied.',
};
export function runDirection(core, c, D = DIRECTION, a = null) {
  const bad = (e, code) => ({ ok: false, code: code || 'direction.invalid', msg: e.message, path: e.path });
  const one = (c, quiet) => {   // returns {ok, undo, redo, msg, label, data}
    try {
      switch (c.cmd) {
        case 'direction.state': return { ok: true, msg: '', roles: D.roles, anchors: D.anchors, shots: D.shots, cuts: D.cuts(), duration: D.duration, tracks: Object.fromEntries(Object.entries(D.tracks).map(([k, v]) => [k, v.length])), problems: D.check() };
        case 'direction.role': { const id = String(c.id || ''), old = D.role(id, c); return { ok: true, msg: 'role ' + id, undo: () => old ? D.role(id, old) : D.unrole(id), redo: () => D.role(id, c), label: 'direction.role ' + id }; }
        case 'direction.swap': { const id = String(c.id || ''), old = D.swap(id, c.bind == null ? null : String(c.bind)), nb = c.bind == null ? null : String(c.bind); return { ok: true, msg: id + ' → ' + nb, undo: () => D.swap(id, old), redo: () => D.swap(id, nb), label: 'direction.swap ' + id }; }
        case 'direction.anchor': { const id = String(c.id || ''), old = D.anchor(id, c.pos, c.yaw); const nu = D.anchors[id]; return { ok: true, msg: 'anchor ' + id, undo: () => old ? (D.anchors[id] = old, D.bump()) : D.unanchor(id), redo: () => (D.anchors[id] = nu, D.bump()), label: 'direction.anchor ' + id }; }
        case 'direction.shot': { const idx = c.index, old = D.shot(c, idx), id = String(c.id), i = D.shots.findIndex(x => x.id === id), nu = D.shots[i]; return { ok: true, msg: 'shot ' + id, undo: () => old ? D.unshot(id, old) : D.unshot(id), redo: () => D.unshot(id, nu, i), label: 'direction.shot ' + id }; }
        case 'direction.remove': { const id = String(c.id || '');
          if (c.kind === 'role') { const old = D.unrole(id), tr = D.tracks[id]; delete D.tracks[id]; return { ok: true, msg: 'removed role ' + id, undo: () => { D.unrole(id, old); if (tr) D.tracks[id] = tr; D.bump(); }, redo: () => { D.unrole(id); delete D.tracks[id]; }, label: 'direction.remove role ' + id }; }
          if (c.kind === 'anchor') { const used = D.shots.find(s => s.from === id || s.to === id); if (used) throw Object.assign(new Error('Anchor "' + id + '" is used by shot "' + used.id + '". Change or remove that shot first.'), { path: 'id' }); const old = D.anchors[id]; D.unanchor(id); return { ok: true, msg: 'removed anchor ' + id, undo: () => D.unanchor(id, old), redo: () => D.unanchor(id), label: 'direction.remove anchor ' + id }; }
          if (c.kind === 'shot') { const old = D.shots.find(s => s.id === id), i = D.unshot(id); return { ok: true, msg: 'removed shot ' + id, undo: () => D.unshot(id, old, i), redo: () => D.unshot(id), label: 'direction.remove shot ' + id }; }
          throw Object.assign(new Error('kind is "role", "anchor" or "shot".'), { path: 'kind' }); }
        case 'direction.key': { const role = String(c.role || ''), old = D.key(role, +c.t, c.pos, c.yaw), nu = D.tracks[role]; return { ok: true, msg: 'key at ' + c.t, undo: () => { if (old) D.tracks[role] = old; else delete D.tracks[role]; D.bump(); }, redo: () => { D.tracks[role] = nu; D.bump(); }, label: 'direction.key ' + role }; }
        case 'direction.take': {
          if (c.action === 'start') { D.startTake(Array.isArray(c.roles) ? c.roles.map(String) : []); return { ok: true, msg: 'recording' }; }
          if (c.action === 'sample') { D.sampleTake(+c.t, c.poses || {}); return { ok: true, msg: '' }; }
          if (c.action === 'stop') { const r = D.stopTake(c.eps == null ? 0.05 : +c.eps), nu = r.baked; return { ok: true, msg: 'baked ' + r.raw + ' samples to ' + Object.values(nu).reduce((n, k) => n + k.length, 0) + ' keys', raw: r.raw, keys: Object.fromEntries(Object.entries(nu).map(([k, v]) => [k, v.length])), undo: () => D.setTracks(r.old), redo: () => D.setTracks(nu), label: 'direction.take' }; }
          throw Object.assign(new Error('action is "start", "sample" or "stop".'), { path: 'action' }); }
        case 'direction.frame': return { ok: true, msg: '', ...D.frame(+c.t || 0) };
        case 'direction.handoff': { const h = D.handoff(+c.t || 0); let moved = 0;
          if (c.apply !== false && a) for (const [r, p] of Object.entries(h.roles)) { if (r === 'player' && a.player) { a.player.pos.set(p.pos[0], p.pos[1], p.pos[2]); moved++; } else if (p.bind && a.entities && a.entities.get(p.bind)) { try { a.entities.set(p.bind, { position: p.pos, rotation: [0, p.yaw, 0] }); moved++; } catch (e) { /* entity kind has no transform */ } } }
          return { ok: true, msg: 'handoff at ' + h.t + 's', ...h, moved }; }
        case 'direction.export': return { ok: true, msg: '', ...D.exportParts(c.fps ? +c.fps : 30) };
        default: return { ok: false, code: 'direction.unknown', msg: 'Unknown direction command ' + c.cmd };
      }
    } catch (e) { return bad(e); }
  };
  if (c.cmd === 'direction.batch') {
    const cmds = Array.isArray(c.commands) ? c.commands : []; if (!cmds.length) return { ok: false, code: 'direction.invalid', msg: 'commands must be a non-empty list.', path: 'commands' };
    const snap = JSON.stringify(D.project()), done = [], results = [];
    for (let i = 0; i < cmds.length; i++) { const k = cmds[i]; if (!k || typeof k.cmd !== 'string' || !k.cmd.startsWith('direction.') || k.cmd === 'direction.batch' || k.cmd === 'direction.take') { const p = JSON.parse(snap); D.import(p); return { ok: false, code: 'direction.invalid', msg: 'Command ' + i + ' is not a batchable direction command. Nothing was applied.', path: 'commands[' + i + ']' }; }
      const r = one(k); if (!r.ok) { D.import(JSON.parse(snap)); return { ok: false, code: r.code, msg: 'Command ' + i + ' (' + k.cmd + '): ' + r.msg + ' Nothing was applied.', path: 'commands[' + i + '].' + (r.path || '') }; } results.push(r.msg); if (r.undo) done.push(r); }
    if (done.length) core.push({ label: c.label || 'direction.batch', undo: () => { for (const r of done.slice().reverse()) r.undo(); }, redo: () => { for (const r of done) r.redo(); } });
    return { ok: true, msg: done.length + ' edits applied', results };
  }
  const r = one(c); if (!r.ok) return r; if (r.undo) core.push({ label: r.label, undo: r.undo, redo: r.redo }); const { undo, redo, label, ...out } = r; return out;
}
