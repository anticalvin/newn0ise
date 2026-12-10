// Scene Direction: editable previs. Roles keep a stable id while the asset behind them is swapped; anchors name places; shots hold a camera move between anchors; a recorded take bakes to sparse editable keys; the same keys hand over to play.
// Pure data + sampling (no rendering), so the UI, MCP and tests all drive the same model. Code is serialisable and sorted so a saved project reopens identically.
// v2 adds: takes (a recorded camera path, kept as the human played it), stills (a thumbnail plus a camera bookmark), per-shot dialogue / audio / one actor action / trim / cut type,
// the scene reference and the end handoff (where control returns), a revision counter and a change log so an agent draft can tell when a person edited underneath it.
const r3 = v => Math.round(v * 1000) / 1000, lerp = (a, b, k) => a + (b - a) * k;
const ID = /^[a-z][a-z0-9_.-]{0,39}$/;
export const ACTIONS = ['walk', 'face', 'door.open', 'door.close', 'wait'], CUTS = ['cut', 'dissolve'], AUDIO_MODES = ['cue', 'ambience'], MAX_DUR = 120, MAX_KEYS = 5400;
const need = (ok, msg, path) => { if (!ok) { const e = new Error(msg); e.path = path; throw e; } };
const angLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
export class Direction {
  constructor() { this.reset(); }
  reset() { this.roles = {}; this.anchors = {}; this.shots = []; this.tracks = {}; this.takes = {}; this.stills = {}; this.scene = null; this.end = null; this.trigger = null; this.take = null; this.rev = 0; this.epoch = (this.epoch || 0) + 1; this.log = []; this.hand = null; }
  bump(ids) { this.rev++; this.log.push({ rev: this.rev, ids: ids || [] }); if (this.log.length > 400) this.log.shift(); }
  // content = everything a person or agent edits (no revision, no live recording). Snapshots of it are how undo, drafts and diffs work.
  content() { return { v: 2, scene: this.scene, roles: this.roles, anchors: this.anchors, shots: this.shots, tracks: this.tracks, takes: this.takes, stills: this.stills, end: this.end, trigger: this.trigger }; }
  snap() { return JSON.stringify(this.content()); }
  mark() { return { c: this.snap(), rev: this.rev, n: this.log.length }; }
  rollback(m) { this.load(JSON.parse(m.c)); this.rev = m.rev; this.log.length = m.n; }
  tag(rev0, ids) { for (const e of this.log) if (e.rev > rev0 && !e.ids.length) e.ids = ids; }
  restore(c, ids) { this.load(typeof c === 'string' ? JSON.parse(c) : c); this.bump(ids || []); }
  changedSince(rev) { const s = new Set(); for (const e of this.log) if (e.rev > rev) e.ids.forEach(i => s.add(i)); return [...s]; }
  load(d) { this.roles = d.roles || {}; this.anchors = d.anchors || {}; this.shots = d.shots || []; this.tracks = d.tracks || {}; this.takes = d.takes || {}; this.stills = d.stills || {}; this.scene = d.scene || null; this.end = d.end || null; this.trigger = d.trigger || null; }
  // ---- roles: the id never changes, only the binding does ----
  role(id, o = {}) { need(ID.test(id), 'Role id "' + id + '" must be lowercase letters, digits, . _ - and start with a letter.', 'id'); const old = this.roles[id] ? { ...this.roles[id] } : null; this.roles[id] = { label: o.label || (old && old.label) || id, kind: o.kind || (old && old.kind) || 'prop', bind: o.bind !== undefined ? o.bind : old ? old.bind : null }; this.bump(); return old; }
  unrole(id, restore) { const old = this.roles[id]; if (restore) this.roles[id] = restore; else { need(old, 'No role "' + id + '".', 'id'); delete this.roles[id]; } this.bump(); return old; }
  swap(id, bind) { need(this.roles[id], 'No role "' + id + '". Add it first.', 'id'); const old = this.roles[id].bind; this.roles[id].bind = bind; this.bump(); return old; }
  // ---- anchors ----
  anchor(id, pos, yaw = 0) { need(ID.test(id), 'Anchor id "' + id + '" must be lowercase letters, digits, . _ - and start with a letter.', 'id'); need(Array.isArray(pos) && pos.length === 3 && pos.every(Number.isFinite), 'pos must be [x,y,z] numbers.', 'pos'); const old = this.anchors[id] || null; this.anchors[id] = { pos: pos.map(r3), yaw: r3(+yaw || 0) }; this.bump(); return old; }
  unanchor(id, restore) { if (restore) this.anchors[id] = restore; else { need(this.anchors[id], 'No anchor "' + id + '".', 'id'); delete this.anchors[id]; } this.bump(); }
  // ---- shots: a camera move from anchor to anchor, optionally looking at a role; the cut to the next shot is at the shot end ----
  shot(s, index) {
    need(s && ID.test(String(s.id || '')), 'Shot needs an id.', 'id');
    const tk = s.take == null ? null : this.takes[s.take]; if (s.take != null) need(tk, 'Shot "take" "' + s.take + '" does not exist.', 'take');
    let trim = null; if (s.trim != null) { need(tk, 'trim needs a take.', 'trim'); need(Array.isArray(s.trim) && s.trim.length === 2 && s.trim.every(Number.isFinite) && s.trim[0] >= 0 && s.trim[1] > s.trim[0] && s.trim[1] <= tk.dur + 1e-6, 'trim is [in, out] seconds inside the take (0 to ' + (tk ? tk.dur : 0) + ').', 'trim'); trim = [r3(s.trim[0]), r3(s.trim[1])]; }
    const dur = s.dur != null ? s.dur : tk ? (trim ? trim[1] - trim[0] : tk.dur) : undefined;
    need(dur > 0 && dur <= MAX_DUR, 'Shot dur is seconds, more than 0 and at most ' + MAX_DUR + '.', 'dur');
    if (!tk || s.from != null) need(this.anchors[s.from], 'Shot "from" anchor "' + s.from + '" does not exist.', 'from');
    const to = s.to || s.from; if (!tk || to != null) need(this.anchors[to], 'Shot "to" anchor "' + to + '" does not exist.', 'to');
    if (s.look != null) need(this.roles[s.look], 'Shot "look" role "' + s.look + '" does not exist.', 'look');
    const o = { id: s.id, dur: r3(dur), from: s.from == null ? null : s.from, to: to == null ? null : to, look: s.look == null ? null : s.look, fov: s.fov == null ? (tk ? null : 50) : r3(s.fov), ease: s.ease === 'linear' ? 'linear' : 'smooth' };
    if (s.cut != null) { need(CUTS.includes(s.cut), 'cut is "cut" or "dissolve".', 'cut'); if (s.cut !== 'cut') o.cut = s.cut; }
    if (tk) { o.take = s.take; if (trim) o.trim = trim; }
    if (s.dialogue != null) { const d = s.dialogue; need(d && typeof d === 'object' && this.roles[d.role] && typeof d.text === 'string' && d.text.trim() && d.text.length <= 240, 'dialogue is {role, text (1-240 chars), at?} with an existing role.', 'dialogue'); o.dialogue = { role: d.role, text: d.text.trim(), at: r3(Math.min(1, Math.max(0, +d.at || 0))) }; }
    if (s.audio != null) { const u = s.audio; need(u && typeof u === 'object' && ID.test(String(u.id || '')), 'audio is {id, at?, vol?, mode?:"cue"|"ambience"} with a lowercase id.', 'audio'); if (u.mode != null) need(AUDIO_MODES.includes(u.mode), 'audio mode is "cue" or "ambience".', 'audio'); o.audio = { id: u.id, at: r3(Math.min(1, Math.max(0, +u.at || 0))), vol: r3(Math.min(1, Math.max(0, u.vol == null ? 1 : +u.vol))), mode: u.mode || 'cue' }; }
    if (s.action != null) { const a = s.action; need(a && typeof a === 'object' && this.roles[a.role] && ACTIONS.includes(a.do), 'action is {role, do:' + ACTIONS.join('|') + ', to?, target?, at?} with an existing role.', 'action'); if (a.do === 'walk' || a.do === 'face') need(this.anchors[a.to], 'action "to" anchor "' + a.to + '" does not exist.', 'action.to'); if (a.do.startsWith('door.')) need(typeof a.target === 'string' && a.target, 'door actions need a target entity id.', 'action.target'); o.action = { role: a.role, do: a.do, ...(a.to ? { to: a.to } : {}), ...(a.target ? { target: String(a.target) } : {}), at: r3(Math.min(1, Math.max(0, +a.at || 0))) }; }
    const i = this.shots.findIndex(x => x.id === o.id), old = i >= 0 ? this.shots[i] : null;
    if (i >= 0) this.shots[i] = o; else if (index == null || index >= this.shots.length) this.shots.push(o); else this.shots.splice(Math.max(0, index), 0, o); this.bump(['shot:' + o.id]); return old; }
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
  cameraAt(t) { const h = this.shotAt(t); if (!h) return null; const { shot: s, k } = h;
    if (s.take) { const tk = this.takes[s.take]; if (!tk) return null; const c = sampleTake(tk, (s.trim ? s.trim[0] : 0) + k * s.dur); return { shot: s.id, pos: c.pos, yaw: c.yaw, pitch: c.pitch, fov: s.fov == null ? c.fov : s.fov }; }
    const e = s.ease === 'linear' ? k : k * k * (3 - 2 * k), A = this.anchors[s.from], B = this.anchors[s.to], pos = [0, 1, 2].map(i => lerp(A.pos[i], B.pos[i], e)); let yaw = angLerp(A.yaw, B.yaw, e), pitch = 0; if (s.look) { const p = this.poseAt(s.look, t); if (p) { yaw = Math.atan2(p.pos[0] - pos[0], p.pos[2] - pos[2]); pitch = Math.atan2(p.pos[1] + 1.4 - pos[1], Math.hypot(p.pos[0] - pos[0], p.pos[2] - pos[2])); } } return { shot: s.id, pos, yaw, pitch, fov: s.fov }; }
  frame(t) { const roles = {}; for (const r of Object.keys(this.roles)) { const p = this.poseAt(r, t); if (p) roles[r] = p; } return { t, camera: this.cameraAt(t), roles }; }
  // ---- cinematic to play: poses and velocities at t, per role, so play starts exactly where the previs stopped ----
  handoff(t) { const dt = 1 / 30, a = this.frame(Math.max(0, t - dt)), b = this.frame(t), roles = {}; for (const r of Object.keys(b.roles)) { const p = b.roles[r], q = a.roles[r] || p; roles[r] = { bind: this.roles[r].bind, kind: this.roles[r].kind, pos: p.pos.map(r3), yaw: r3(p.yaw), vel: p.pos.map((v, i) => r3((v - q.pos[i]) / dt)) }; } this.hand = { t: r3(t), roles }; return this.hand; }
  // ---- export: the editable project is data only. Clay plate, preview clip, frames and camera data are separate outputs derived from it ----
  project() { return { ...this.content(), rev: this.rev }; }
  cameraData(fps = 30) { const n = Math.max(1, Math.round(this.duration * fps)), keys = []; for (let i = 0; i <= n; i++) { const c = this.cameraAt(i / fps); if (c) keys.push({ t: r3(i / fps), pos: c.pos.map(r3), yaw: r3(c.yaw), pitch: r3(c.pitch || 0), fov: c.fov }); } return { fps, keys }; }
  exportParts(fps = 30) { return { project: this.project(), camera: this.cameraData(fps), plate: { kind: 'clay', pending: 'rendered by the host from the project', roles: Object.keys(this.roles) }, preview: { kind: 'clip', pending: 'recorded by the host from the project', duration: this.duration, fps }, frames: { kind: 'frames', pending: 'rendered by the host from the project', count: Math.round(this.duration * fps) + 1 } }; }
  export() { return Object.keys(this.roles).length || this.shots.length || Object.keys(this.anchors).length || Object.keys(this.takes).length || Object.keys(this.stills).length ? JSON.parse(JSON.stringify(this.project())) : undefined; }
  import(d) { this.reset(); if (!d) return; this.load(d); this.rev = Math.max(0, +d.rev || 0); }
  // what this sequence depends on: the location, the assets the roles are bound to, the takes and stills it uses
  deps() { const used = new Set(this.shots.map(s => s.take).filter(Boolean)); return { scene: this.scene, assets: [...new Set(Object.values(this.roles).map(r => r.bind).filter(Boolean))].sort(), takes: Object.keys(this.takes).sort().map(id => ({ id, used: used.has(id) })), stills: Object.keys(this.stills).sort(), anchors: Object.keys(this.anchors).sort() }; }
  // problems: references that are broken now. warnings: things that may not resolve at play time (assets, a different location)
  check() { const p = []; for (const s of this.shots) { if (s.from && !this.anchors[s.from]) p.push('shot ' + s.id + ': anchor ' + s.from + ' missing'); if (s.to && !this.anchors[s.to]) p.push('shot ' + s.id + ': anchor ' + s.to + ' missing'); if (s.look && !this.roles[s.look]) p.push('shot ' + s.id + ': role ' + s.look + ' missing'); if (s.take && !this.takes[s.take]) p.push('shot ' + s.id + ': take ' + s.take + ' missing'); if (s.dialogue && !this.roles[s.dialogue.role]) p.push('shot ' + s.id + ': dialogue role ' + s.dialogue.role + ' missing'); if (s.action) { if (!this.roles[s.action.role]) p.push('shot ' + s.id + ': action role ' + s.action.role + ' missing'); if (s.action.to && !this.anchors[s.action.to]) p.push('shot ' + s.id + ': action anchor ' + s.action.to + ' missing'); } } for (const r of Object.keys(this.tracks)) if (!this.roles[r]) p.push('track for unknown role ' + r); if (this.end && this.end.anchor && !this.anchors[this.end.anchor]) p.push('end anchor ' + this.end.anchor + ' missing'); return p; }
  warnings(resolve, here) { const w = []; for (const [id, r] of Object.entries(this.roles)) { if (!r.bind) w.push('role ' + id + ' is not bound to anything'); else if (resolve && !resolve(r.bind)) w.push('role ' + id + ': "' + r.bind + '" is not in this scene or the asset library'); } if (here && this.scene && this.scene.route && here !== this.scene.route) w.push('authored for "' + this.scene.route + '", you are in "' + here + '": anchors may not line up'); return w; }
}
// a take stores keys as [t, x, y, z, yaw, pitch, fov]; the raw human path is kept. Stabilisation is a moving average applied when sampling and can be switched off.
function rawAt(k, t) { if (t <= k[0][0]) return k[0]; const L = k[k.length - 1]; if (t >= L[0]) return L; let lo = 0, hi = k.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (k[m][0] <= t) lo = m; else hi = m; } const A = k[lo], B = k[hi], u = (t - A[0]) / (B[0] - A[0] || 1); return [t, lerp(A[1], B[1], u), lerp(A[2], B[2], u), lerp(A[3], B[3], u), angLerp(A[4], B[4], u), lerp(A[5], B[5], u), lerp(A[6], B[6], u)]; }
export function sampleTake(tk, t) {
  const w = tk.stab && tk.stab.amount > 0 ? tk.stab.amount : 0, ss = w ? [-1, -0.5, 0, 0.5, 1] : [0]; let x = 0, y = 0, z = 0, sx = 0, sy = 0, pt = 0, fv = 0;
  for (const o of ss) { const a = rawAt(tk.keys, Math.min(tk.dur, Math.max(0, t + o * w / 2))); x += a[1]; y += a[2]; z += a[3]; sx += Math.sin(a[4]); sy += Math.cos(a[4]); pt += a[5]; fv += a[6]; }
  const n = ss.length; return { pos: [x / n, y / n, z / n], yaw: Math.atan2(sx, sy), pitch: pt / n, fov: fv / n };
}
// pure change description between two content snapshots: ids touched and a short readable diff
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function diffIds(a, b) {
  const ids = []; for (const kind of ['roles', 'anchors', 'tracks', 'takes', 'stills']) { const A = a[kind] || {}, B = b[kind] || {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (!same(A[k], B[k])) ids.push((kind === 'roles' ? 'role' : kind === 'anchors' ? 'anchor' : kind === 'tracks' ? 'track' : kind === 'takes' ? 'take' : 'still') + ':' + k); }
  const A = new Map((a.shots || []).map(s => [s.id, s])), B = new Map((b.shots || []).map(s => [s.id, s])); for (const k of new Set([...A.keys(), ...B.keys()])) if (!same(A.get(k), B.get(k))) ids.push('shot:' + k);
  if (!same((a.shots || []).map(s => s.id), (b.shots || []).map(s => s.id)) && ![...A.keys()].some(k => !B.has(k)) && ![...B.keys()].some(k => !A.has(k))) ids.push('shots:order');
  if (!same(a.scene, b.scene)) ids.push('scene'); if (!same(a.end, b.end)) ids.push('end'); if (!same(a.trigger, b.trigger)) ids.push('trigger'); return ids;
}
const short = v => { const t = v === undefined ? 'none' : typeof v === 'string' ? '"' + v + '"' : JSON.stringify(v); return t.length > 70 ? t.slice(0, 67) + '...' : t; };
export function diffLines(a, b, cap = 14) {
  const L = [], add = x => L.push(x);
  for (const [kind, nm] of [['roles', 'role'], ['anchors', 'anchor'], ['takes', 'take'], ['stills', 'still']]) { const A = a[kind] || {}, B = b[kind] || {}; for (const k of Object.keys(B)) if (!A[k]) add('+ ' + nm + ' ' + k); for (const k of Object.keys(A)) if (!B[k]) add('- ' + nm + ' ' + k); for (const k of Object.keys(B)) if (A[k] && !same(A[k], B[k])) { const f = [...new Set([...Object.keys(A[k]), ...Object.keys(B[k])])].filter(x => !same(A[k][x], B[k][x])); add('~ ' + nm + ' ' + k + ': ' + f.map(x => x === 'keys' ? 'keys changed' : x + ' ' + short(A[k][x]) + ' → ' + short(B[k][x])).join(', ')); } }
  for (const k of new Set([...Object.keys(a.tracks || {}), ...Object.keys(b.tracks || {})])) if (!same((a.tracks || {})[k], (b.tracks || {})[k])) add('~ track ' + k + ': ' + ((a.tracks || {})[k] || []).length + ' → ' + ((b.tracks || {})[k] || []).length + ' keys');
  const A = new Map((a.shots || []).map(s => [s.id, s])), B = new Map((b.shots || []).map(s => [s.id, s]));
  for (const [k, s] of B) { if (!A.has(k)) add('+ shot ' + k + ' (' + s.dur + 's)'); else if (!same(A.get(k), s)) { const o = A.get(k), f = [...new Set([...Object.keys(o), ...Object.keys(s)])].filter(x => !same(o[x], s[x])); for (const x of f) add('~ shot ' + k + ' ' + x + ': ' + short(o[x]) + ' → ' + short(s[x])); } }
  for (const k of A.keys()) if (!B.has(k)) add('- shot ' + k);
  if (diffIds(a, b).includes('shots:order')) add('~ shot order: ' + (a.shots || []).map(s => s.id).join(',') + ' → ' + (b.shots || []).map(s => s.id).join(','));
  if (!same(a.scene, b.scene)) add('~ scene: ' + short(a.scene) + ' → ' + short(b.scene)); if (!same(a.end, b.end)) add('~ end: ' + short(a.end) + ' → ' + short(b.end)); if (!same(a.trigger, b.trigger)) add('~ trigger: ' + short(a.trigger) + ' → ' + short(b.trigger));
  return L.length > cap ? [...L.slice(0, cap), '... and ' + (L.length - cap) + ' more'] : L;
}
// Reduce a dense recording to the fewest keys that stay within eps metres of the path (Ramer-Douglas-Peucker on position over time).
export function bake(seq, eps = 0.05) {
  if (seq.length <= 2) return seq.map(s => ({ t: r3(s.t), pos: s.pos.map(r3), yaw: r3(s.yaw) }));
  const keep = new Uint8Array(seq.length); keep[0] = keep[seq.length - 1] = 1; const st = [[0, seq.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = -1, md = 0; for (let i = a + 1; i < b; i++) { const u = (seq[i].t - seq[a].t) / (seq[b].t - seq[a].t || 1); let d = 0; for (let j = 0; j < 3; j++) { const e = seq[i].pos[j] - lerp(seq[a].pos[j], seq[b].pos[j], u); d += e * e; } d = Math.sqrt(d); const yd = Math.abs(angLerp(seq[a].yaw, seq[b].yaw, u) - seq[i].yaw) * 0.5; d = Math.max(d, yd); if (d > md) { md = d; m = i; } } if (md > eps && m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  return seq.filter((_, i) => keep[i]).map(s => ({ t: r3(s.t), pos: s.pos.map(r3), yaw: r3(s.yaw) }));
}
export const DIRECTION = new Direction();
// Gateway: the one place UI, MCP and tests call. Every edit validates first; every accepted edit is ONE undo step (snapshot of the project content), and the change log records which ids it touched.
export const DIRECTION_DOC = {
  'direction.state': '{} → roles (stable ids and what each is bound to), anchors, shots, cut times, takes, stills, tracks, duration, rev, problems and warnings.',
  'direction.role': '{id, label?, kind?:"actor"|"prop"|"vehicle"|"camera", bind?:assetOrEntityId} → add or change a role. The id stays; swap what it points at with direction.swap. Undoable.',
  'direction.swap': '{id, bind} → point a role at another asset or entity. Anchors, shots and tracks keep working because they use the role id. Undoable.',
  'direction.anchor': '{id, pos:[x,y,z], yaw?} → a named place cameras and roles can use. Undoable.',
  'direction.shot': '{id, dur?, from?:anchorId, to?:anchorId, look?:roleId, fov?, ease?, cut?:"cut"|"dissolve", take?:takeId, trim?:[in,out], dialogue?:{role,text,at?}, audio?:{id,at?,vol?,mode?}, action?:{role,do:"walk"|"face"|"door.open"|"door.close"|"wait",to?,target?,at?}, index?} → add or replace a whole shot. A take shot needs no anchor. Undoable.',
  'direction.patch': '{kind:"shot"|"take"|"role"|"scene", id?, set:{...}} → change only the fields given (null removes an optional field). Shots take any direction.shot field; takes take label and stab:{amount:seconds}|null. Undoable.',
  'direction.reorder': '{id, index} → move a shot to a new position. Undoable.',
  'direction.remove': '{kind:"role"|"anchor"|"shot"|"take"|"still", id} → remove one. A role, anchor or take a shot uses cannot be removed. Undoable.',
  'direction.key': '{role, t, pos:[x,y,z], yaw?} → set one key on a role track. Undoable.',
  'direction.take': '{action:"start"|"sample"|"stop", roles?:[roleId], t?, poses?:{roleId:{pos,yaw}}, eps?} → record role poses, then "stop" bakes them to sparse editable keys (eps metres). For a camera walk take use direction.takeadd. Undoable.',
  'direction.takeadd': '{id, label?, keys:[[t,x,y,z,yaw,pitch,fov],...], markers?:[{t,label}], fps?, src?} → store a recorded camera take exactly as played (resolved camera transform and lens, never raw input). Camera path only unless it has authored actions. Undoable.',
  'direction.mark': '{take, t, label?, remove?:true} → add (or remove) a marker on a take. Undoable.',
  'direction.stillput': '{id, label?, thumb?:dataUrl, mark:{pos,yaw,pitch?,fov?}} → store a still: a small thumbnail plus a camera bookmark you can return to. Undoable.',
  'direction.shotfrom': '{id, still?:id | take?:id,in?,out? | pose?:{pos,yaw,pitch?,fov?}, dur?, look?, index?} → Add Shot From Here: a shot from a still or a take segment or the current camera pose. Undoable.',
  'direction.scene': '{ref?, route?, fixture?, name?} → what location this sequence belongs to. A scene is the location and its entities; a sequence is timing and actions in it. Undoable.',
  'direction.load': '{project} → replace the sequence with a project file (what direction.export returns), after checking its references. One undo step.',
  'direction.end': '{anchor?, role?} → where control returns when the sequence ends or is skipped. Undoable.',
  'direction.trigger': '{label?, at?:[x,z], radius?, key?, once?} or {clear:true} → where and how a player starts this sequence in Play: stand within radius of the point and press the key (or tap the prompt). Undoable.',
  'direction.deps': '{} → what this sequence needs: scene, assets, takes, stills, anchors, plus problems and warnings.',
  'direction.find': '{q?, kind?:"role"|"anchor"|"shot"|"take"|"still"|"marker"|"entity"} → compact matches by id or label, including scene entities. Read-only.',
  'direction.read': '{shot?:id, from?, to?, step?} → one shot, or the shots, markers and camera samples between two times. Read-only.',
  'direction.frame': '{t} → camera and role poses at time t.',
  'direction.handoff': '{t, apply?:true} → poses and velocities at t so play starts exactly where the previs stopped; apply moves bound entities and the player role there.',
  'direction.export': '{fps?} → { project, camera, plate, preview, frames }. Only project is the editable file; the rest are separate outputs derived from it.',
  'direction.batch': '{label?, commands:[...direction.* commands]} → run several as one undoable step. If any is invalid nothing is applied.',
  'direction.propose': '{label?, commands:[...direction.* edits], by?} → check a bounded edit against a copy and keep it as a draft. Nothing changes until direction.apply. Returns draft id, changed ids and a short diff.',
  'direction.drafts': '{} → open drafts: id, label, base rev, changed ids, whether stale.',
  'direction.preview': '{draft?:id, times?:[t...], shot?:id, render?:true} → camera and role poses at chosen times (of the draft if given), plus rendered stills when the host can.',
  'direction.apply': '{draft} → apply a draft as one undoable step. A draft made before someone else edited stops with direction.stale and the ids both sides touched; nothing is overwritten.',
  'direction.rebase': '{draft} → move a stale draft onto the current revision when it touches none of the ids that changed. It still needs a second direction.apply.',
  'direction.discard': '{draft} → drop a draft.',
};
const READONLY = new Set(['direction.state', 'direction.frame', 'direction.export', 'direction.deps', 'direction.find', 'direction.read', 'direction.handoff']);
const bad = (e, code) => ({ ok: false, code: code || 'direction.invalid', msg: e.message, path: e.path });
const fail = (msg, path) => { throw Object.assign(new Error(msg), { path }); };
// the mutation of one command; throws {message, path} when invalid. Returns the extra result fields.
function mutate(c, D, a) {
  const str = v => v == null ? null : String(v);
  switch (c.cmd) {
    case 'direction.role': { const id = String(c.id || ''); D.role(id, c); return { msg: 'role ' + id }; }
    case 'direction.swap': { const id = String(c.id || '');  D.swap(id, str(c.bind)); return { msg: id + ' → ' + str(c.bind) }; }
    case 'direction.anchor': { D.anchor(String(c.id || ''), c.pos, c.yaw); return { msg: 'anchor ' + c.id }; }
    case 'direction.shot': { D.shot(c, c.index); return { msg: 'shot ' + c.id }; }
    case 'direction.patch': {
      const set = c.set; if (!set || typeof set !== 'object') fail('set must be an object of fields to change.', 'set');
      if (c.kind === 'shot') { const o = D.shots.find(x => x.id === c.id); if (!o) fail('No shot "' + c.id + '".', 'id'); const m = { ...o }; for (const [k, v] of Object.entries(set)) { if (k === 'id') fail('A shot id never changes.', 'set.id'); if (v === null) delete m[k]; else m[k] = v; } if (set.take === null) delete m.trim; if (set.dur === undefined && (set.trim !== undefined || set.take !== undefined) && m.take) delete m.dur; D.shot(m, D.shots.indexOf(o)); return { msg: 'shot ' + c.id + ': ' + Object.keys(set).join(', ') }; }
      if (c.kind === 'take') { const t = D.takes[c.id]; if (!t) fail('No take "' + c.id + '".', 'id'); const n = { ...t }; for (const [k, v] of Object.entries(set)) { if (!['label', 'stab'].includes(k)) fail('A take only changes label and stab. The recorded path is kept as played.', 'set.' + k); if (k === 'stab' && v != null) { if (!(v.amount >= 0 && v.amount <= 2)) fail('stab.amount is seconds of smoothing, 0 to 2.', 'set.stab'); n.stab = { amount: r3(v.amount) }; } else if (v === null) delete n[k]; else n[k] = String(v).slice(0, 60); } D.takes[c.id] = n; D.bump(); return { msg: 'take ' + c.id }; }
      if (c.kind === 'role') { const id = String(c.id || ''); if (!D.roles[id]) fail('No role "' + id + '".', 'id'); D.role(id, set); return { msg: 'role ' + id }; }
      if (c.kind === 'scene') { D.scene = { ...(D.scene || {}), ...set }; for (const k of Object.keys(D.scene)) if (D.scene[k] == null) delete D.scene[k]; if (!Object.keys(D.scene).length) D.scene = null; D.bump(); return { msg: 'scene' }; }
      fail('kind is "shot", "take", "role" or "scene".', 'kind'); break; }
    case 'direction.reorder': { const i = D.shots.findIndex(x => x.id === c.id); if (i < 0) fail('No shot "' + c.id + '".', 'id'); const to = Math.round(+c.index); if (!(to >= 0 && to < D.shots.length)) fail('index is 0 to ' + (D.shots.length - 1) + '.', 'index'); const [x] = D.shots.splice(i, 1); D.shots.splice(to, 0, x); D.bump(); return { msg: 'shot ' + c.id + ' → ' + to }; }
    case 'direction.remove': { const id = String(c.id || '');
      if (c.kind === 'role') { const use = D.shots.find(s => s.look === id || (s.dialogue && s.dialogue.role === id) || (s.action && s.action.role === id)); if (use) fail('Role "' + id + '" is used by shot "' + use.id + '". Change or remove that shot first.', 'id'); D.unrole(id); delete D.tracks[id]; D.bump(); return { msg: 'removed role ' + id }; }
      if (c.kind === 'anchor') { const used = D.shots.find(s => s.from === id || s.to === id || (s.action && s.action.to === id)); if (used) fail('Anchor "' + id + '" is used by shot "' + used.id + '". Change or remove that shot first.', 'id'); if (D.end && D.end.anchor === id) fail('Anchor "' + id + '" is where control returns. Change direction.end first.', 'id'); D.unanchor(id); return { msg: 'removed anchor ' + id }; }
      if (c.kind === 'shot') { D.unshot(id); return { msg: 'removed shot ' + id }; }
      if (c.kind === 'take') { const used = D.shots.find(s => s.take === id); if (!D.takes[id]) fail('No take "' + id + '".', 'id'); if (used) fail('Take "' + id + '" is used by shot "' + used.id + '". Change or remove that shot first.', 'id'); delete D.takes[id]; D.bump(); return { msg: 'removed take ' + id }; }
      if (c.kind === 'still') { if (!D.stills[id]) fail('No still "' + id + '".', 'id'); delete D.stills[id]; D.bump(); return { msg: 'removed still ' + id }; }
      fail('kind is "role", "anchor", "shot", "take" or "still".', 'kind'); break; }
    case 'direction.key': { D.key(String(c.role || ''), +c.t, c.pos, c.yaw); return { msg: 'key at ' + c.t }; }
    case 'direction.takeadd': {
      const id = String(c.id || ''); if (!ID.test(id)) fail('Take id must be lowercase letters, digits, . _ - and start with a letter.', 'id');
      const k = c.keys; if (!Array.isArray(k) || k.length < 2 || k.length > MAX_KEYS) fail('keys is a list of 2 to ' + MAX_KEYS + ' rows [t,x,y,z,yaw,pitch,fov].', 'keys');
      const keys = k.map((r, i) => { if (!Array.isArray(r) || r.length !== 7 || !r.every(Number.isFinite)) fail('keys[' + i + '] must be 7 finite numbers [t,x,y,z,yaw,pitch,fov].', 'keys[' + i + ']'); return r.map(r3); });
      for (let i = 1; i < keys.length; i++) if (!(keys[i][0] > keys[i - 1][0])) fail('keys must be in increasing time order (row ' + i + ').', 'keys[' + i + ']');
      const t0 = keys[0][0]; const kk = t0 ? keys.map(r => [r3(r[0] - t0), ...r.slice(1)]) : keys, dur = kk[kk.length - 1][0];
      const mk = (c.markers || []).map((m, i) => { if (!(m && m.t >= 0 && m.t <= dur + 1e-6)) fail('markers[' + i + '].t must be inside the take (0 to ' + dur + ').', 'markers[' + i + ']'); return { t: r3(m.t), label: String(m.label || 'mark').slice(0, 40) }; });
      D.takes[id] = { id, label: String(c.label || id).slice(0, 60), src: String(c.src || 'phone'), fps: +c.fps || 30, dur, keys: kk, markers: mk, actions: [], stab: null }; D.bump(); return { msg: 'take ' + id + ' (' + dur + 's, ' + kk.length + ' keys)', id }; }
    case 'direction.mark': { const t = D.takes[c.take]; if (!t) fail('No take "' + c.take + '".', 'take'); if (c.remove) { const n = t.markers.length; t.markers = t.markers.filter(m => Math.abs(m.t - c.t) > 1e-3); if (t.markers.length === n) fail('No marker at ' + c.t + '.', 't'); } else { if (!(c.t >= 0 && c.t <= t.dur)) fail('t must be inside the take (0 to ' + t.dur + ').', 't'); t.markers = [...t.markers.filter(m => Math.abs(m.t - c.t) > 1e-3), { t: r3(c.t), label: String(c.label || 'mark').slice(0, 40) }].sort((x, y) => x.t - y.t); } D.bump(); return { msg: 'markers on ' + c.take + ': ' + t.markers.length }; }
    case 'direction.stillput': {
      const id = String(c.id || ''); if (!ID.test(id)) fail('Still id must be lowercase letters, digits, . _ - and start with a letter.', 'id'); const m = c.mark; if (!m || !Array.isArray(m.pos) || m.pos.length !== 3 || !m.pos.every(Number.isFinite) || !Number.isFinite(+m.yaw)) fail('mark is {pos:[x,y,z], yaw, pitch?, fov?}.', 'mark');
      if (c.thumb != null && (typeof c.thumb !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(c.thumb) || c.thumb.length > 60000)) fail('thumb is an image data URL under 60 KB.', 'thumb');
      D.stills[id] = { id, label: String(c.label || id).slice(0, 60), thumb: c.thumb || null, mark: { pos: m.pos.map(r3), yaw: r3(+m.yaw), pitch: r3(+m.pitch || 0), fov: r3(+m.fov || 50) } }; D.bump(); return { msg: 'still ' + id, id }; }
    case 'direction.shotfrom': {
      const id = String(c.id || ''); if (!ID.test(id)) fail('Shot id must be lowercase letters, digits, . _ - and start with a letter.', 'id');
      if (c.take) { const t = D.takes[c.take]; if (!t) fail('No take "' + c.take + '".', 'take'); const i0 = c.in == null ? 0 : +c.in, o0 = c.out == null ? t.dur : +c.out; D.shot({ id, take: c.take, trim: [i0, o0], ...(c.dur ? { dur: c.dur } : {}), ...(c.look ? { look: c.look } : {}) }, c.index); return { msg: 'shot ' + id + ' from take ' + c.take, id }; }
      const mk = c.still ? (D.stills[c.still] || fail('No still "' + c.still + '".', 'still')).mark : c.pose; if (!mk || !Array.isArray(mk.pos)) fail('Give still, take or pose.', 'still');
      const an = 'a.' + id; D.anchor(an, mk.pos, mk.yaw); D.shot({ id, dur: c.dur || 3, from: an, to: an, fov: mk.fov || 50, ...(c.look ? { look: c.look } : {}) }, c.index); return { msg: 'shot ' + id + ' from here', id }; }
    case 'direction.scene': { const n = { ...(D.scene || {}) }; for (const k of ['ref', 'route', 'fixture', 'name']) if (c[k] !== undefined) { if (c[k] === null) delete n[k]; else n[k] = String(c[k]).slice(0, 80); } D.scene = Object.keys(n).length ? n : null; D.bump(); return { msg: 'scene ' + JSON.stringify(D.scene) }; }
    case 'direction.load': { const p = c.project; if (!p || typeof p !== 'object' || Array.isArray(p)) fail('project is the object direction.export returns.', 'project'); const t = new Direction(); t.import(p); const bad = t.check(); if (bad.length) fail('The project has a broken reference: ' + bad[0], 'project'); D.load(JSON.parse(JSON.stringify(t.content()))); D.bump(); return { msg: 'loaded ' + t.shots.length + ' shots, ' + Object.keys(t.takes).length + ' takes' }; }
    case 'direction.trigger': { if (c.clear) { D.trigger = null; D.bump(); return { msg: 'trigger cleared' }; } const o = { ...(D.trigger || {}) }; if (c.label !== undefined) o.label = String(c.label).slice(0, 40); if (c.at !== undefined) { if (!Array.isArray(c.at) || c.at.length !== 2 || !c.at.every(Number.isFinite)) fail('at is [x, z] in metres.', 'at'); o.at = c.at.map(r3); } if (c.radius !== undefined) { if (!(c.radius > 0 && c.radius <= 60)) fail('radius is metres, more than 0 and at most 60.', 'radius'); o.radius = r3(c.radius); } if (c.key !== undefined) { if (!/^[a-z0-9]$/.test(String(c.key))) fail('key is one lowercase letter or digit.', 'key'); o.key = String(c.key); } if (c.once !== undefined) o.once = !!c.once; if (!o.at) fail('A trigger needs at:[x,z].', 'at'); D.trigger = { label: o.label || 'Play', at: o.at, radius: o.radius || 3, key: o.key || 'k', once: o.once !== false }; D.bump(); return { msg: 'trigger at ' + D.trigger.at.join(',') }; }
    case 'direction.end': { if (c.anchor != null && !D.anchors[c.anchor]) fail('End anchor "' + c.anchor + '" does not exist.', 'anchor'); if (c.role != null && !D.roles[c.role]) fail('End role "' + c.role + '" does not exist.', 'role'); const n = { ...(D.end || {}) }; if (c.anchor !== undefined) c.anchor === null ? delete n.anchor : n.anchor = c.anchor; if (c.role !== undefined) c.role === null ? delete n.role : n.role = c.role; D.end = Object.keys(n).length ? n : null; D.bump(); return { msg: 'control returns at ' + (D.end && D.end.anchor || 'the end pose') }; }
    default: return null;
  }
}
const q = (D, c, a) => {
  const need_ = (v, m, p) => { if (!v) fail(m, p); };
  switch (c.cmd) {
    case 'direction.state': return { ok: true, msg: '', rev: D.rev, scene: D.scene, roles: D.roles, anchors: D.anchors, shots: D.shots, cuts: D.cuts(), duration: D.duration, end: D.end, tracks: Object.fromEntries(Object.entries(D.tracks).map(([k, v]) => [k, v.length])), takes: Object.values(D.takes).map(t => ({ id: t.id, label: t.label, dur: t.dur, keys: t.keys.length, markers: t.markers.length, kind: t.actions && t.actions.length ? 'camera+actions' : 'camera', stab: t.stab })), stills: Object.values(D.stills).map(s => ({ id: s.id, label: s.label, mark: s.mark, thumb: !!s.thumb })), problems: D.check(), warnings: D.warnings(a && a.resolveBind, a && a.route) };
    case 'direction.frame': return { ok: true, msg: '', ...(a && a.initPoses && a.compile ? a.compile(D, a.initPoses(D)).frame(+c.t || 0) : D.frame(+c.t || 0)) };
    case 'direction.export': return { ok: true, msg: '', ...D.exportParts(c.fps ? +c.fps : 30) };
    case 'direction.deps': return { ok: true, msg: '', ...D.deps(), problems: D.check(), warnings: D.warnings(a && a.resolveBind, a && a.route) };
    case 'direction.find': { const s = String(c.q || '').toLowerCase(), want = c.kind, out = [], hit = (kind, id, label, extra) => { if ((!want || want === kind) && (!s || id.toLowerCase().includes(s) || String(label || '').toLowerCase().includes(s))) out.push({ kind, id, label, ...extra }); };
      for (const [id, r] of Object.entries(D.roles)) hit('role', id, r.label, { bind: r.bind }); for (const [id, x] of Object.entries(D.anchors)) hit('anchor', id, id, { pos: x.pos }); D.shots.forEach((x, i) => hit('shot', x.id, x.dialogue ? x.dialogue.text : x.id, { index: i, dur: x.dur }));
      for (const t of Object.values(D.takes)) { hit('take', t.id, t.label, { dur: t.dur }); for (const m of t.markers) hit('marker', t.id + '@' + m.t, m.label, { take: t.id, t: m.t }); } for (const t of Object.values(D.stills)) hit('still', t.id, t.label, { mark: t.mark });
      if (a && a.listEntities && (!want || want === 'entity')) for (const e of a.listEntities().slice(0, 400)) hit('entity', e.id, e.prefab || e.name, { pos: e.pos }); return { ok: true, msg: '', matches: out.slice(0, 40), total: out.length }; }
    case 'direction.read': { if (c.shot) { const i = D.shots.findIndex(x => x.id === c.shot); need_(i >= 0, 'No shot "' + c.shot + '".', 'shot'); let st = 0; for (let j = 0; j < i; j++) st += D.shots[j].dur; return { ok: true, msg: '', shot: D.shots[i], index: i, start: r3(st), end: r3(st + D.shots[i].dur), take: D.shots[i].take ? { ...D.takes[D.shots[i].take], keys: undefined, keyCount: D.takes[D.shots[i].take].keys.length } : null }; }
      const t0 = Math.max(0, +c.from || 0), t1 = Math.min(D.duration, c.to == null ? D.duration : +c.to), step = Math.max(0.1, +c.step || 0.5), frames = []; for (let t = t0; t <= t1 + 1e-6 && frames.length < 60; t += step) { const f = D.frame(t); frames.push({ t: r3(t), shot: f.camera && f.camera.shot, camera: f.camera && { pos: f.camera.pos.map(r3), yaw: r3(f.camera.yaw), fov: f.camera.fov } }); }
      let st = 0; const shots = D.shots.filter(s => { const a0 = st; st += s.dur; return a0 < t1 && st > t0; }).map(s => ({ id: s.id, dur: s.dur, take: s.take || null, dialogue: s.dialogue || null, audio: s.audio || null, action: s.action || null, cut: s.cut || 'cut' })); const markers = []; for (const t of Object.values(D.takes)) for (const m of t.markers) markers.push({ take: t.id, t: m.t, label: m.label }); return { ok: true, msg: '', rev: D.rev, from: t0, to: t1, shots, markers, frames }; }
    case 'direction.handoff': { const h = D.handoff(+c.t || 0); let moved = 0;
      if (c.apply !== false && a) for (const [r, p] of Object.entries(h.roles)) { if (r === 'player' && a.player) { a.player.pos.set(p.pos[0], p.pos[1], p.pos[2]); moved++; } else if (p.bind && a.entities && a.entities.get(p.bind)) { try { a.entities.set(p.bind, { position: p.pos, rotation: [0, p.yaw, 0] }); moved++; } catch (e) { /* entity kind has no transform */ } } }
      return { ok: true, msg: 'handoff at ' + h.t + 's', ...h, moved }; }
  }
  return null;
};
export const BATCHABLE = c => c && typeof c.cmd === 'string' && c.cmd.startsWith('direction.') && !['direction.batch', 'direction.take', 'direction.propose', 'direction.apply', 'direction.rebase', 'direction.discard', 'direction.drafts', 'direction.preview', 'direction.handoff'].includes(c.cmd) && !READONLY.has(c.cmd);
// run one command on D without touching the undo stack. Returns {ok, msg, ...} or {ok:false, code, msg, path}
export function runOne(c, D = DIRECTION, a = null) {
  try {
    const r = q(D, c, a); if (r) return r;
    if (c.cmd === 'direction.take') {
      if (c.action === 'start') { D.startTake(Array.isArray(c.roles) ? c.roles.map(String) : []); return { ok: true, msg: 'recording' }; }
      if (c.action === 'sample') { D.sampleTake(+c.t, c.poses || {}); return { ok: true, msg: '' }; }
      if (c.action === 'stop') { const r2 = D.stopTake(c.eps == null ? 0.05 : +c.eps); return { ok: true, msg: 'baked ' + r2.raw + ' samples to ' + Object.values(r2.baked).reduce((n, k) => n + k.length, 0) + ' keys', raw: r2.raw, keys: Object.fromEntries(Object.entries(r2.baked).map(([k, v]) => [k, v.length])) }; }
      fail('action is "start", "sample" or "stop".', 'action');
    }
    const m = mutate(c, D, a); if (!m) return { ok: false, code: 'direction.unknown', msg: 'Unknown direction command ' + c.cmd };
    return { ok: true, ...m };
  } catch (e) { return bad(e); }
}
// one tracked edit: run, tag the change log with the ids it touched, return an undo entry (snapshot restore)
function tracked(D, fn) { const m = D.mark(); const r = fn(); if (!r.ok) { D.rollback(m); return { r }; } const after = D.snap(), ids = diffIds(JSON.parse(m.c), JSON.parse(after)); D.tag(m.rev, ids); if (D.rev === m.rev) return { r }; return { r, ids, before: m.c, after }; }
export function runDirection(core, c, D = DIRECTION, a = null) {
  if (c.cmd === 'direction.batch') {
    const cmds = Array.isArray(c.commands) ? c.commands : []; if (!cmds.length) return { ok: false, code: 'direction.invalid', msg: 'commands must be a non-empty list.', path: 'commands' };
    let failed = null; const results = []; const t = tracked(D, () => { for (let i = 0; i < cmds.length; i++) { const k = cmds[i]; if (!BATCHABLE(k)) { failed = { ok: false, code: 'direction.invalid', msg: 'Command ' + i + ' is not a batchable direction command. Nothing was applied.', path: 'commands[' + i + ']' }; return { ok: false }; } const r = runOne(k, D, a); if (!r.ok) { failed = { ok: false, code: r.code, msg: 'Command ' + i + ' (' + k.cmd + '): ' + r.msg + ' Nothing was applied.', path: 'commands[' + i + '].' + (r.path || '') }; return { ok: false }; } results.push(r.msg); } return { ok: true }; });
    if (failed) return failed; if (t.before) core.push({ label: c.label || 'direction.batch', undo: () => D.restore(t.before, t.ids), redo: () => D.restore(t.after, t.ids) });
    return { ok: true, msg: results.length + ' edits applied', results, changed: t.ids || [], rev: D.rev };
  }
  if (READONLY.has(c.cmd) || (c.cmd === 'direction.take' && c.action !== 'stop')) return runOne(c, D, a);
  const t = tracked(D, () => runOne(c, D, a)); if (!t.r.ok) return t.r;
  if (t.before) core.push({ label: c.cmd + (c.id ? ' ' + c.id : ''), undo: () => D.restore(t.before, t.ids), redo: () => D.restore(t.after, t.ids) });
  return { ...t.r, changed: t.ids || [], rev: D.rev };
}
