// A cutscene as data: shots in order, and things that happen at a time. Pure, so the editor, Play, commands and tests read the same file.
// It is played by the sequence player (sequence.js): toDirection() turns it into an ordinary Direction, where every shot is a recorded camera path.
//   { shots: [{ id, dur, a: view, b?: view, ease?, look?: ref, shake?, cut?: 'cut'|'fade' }], cues: [{ id, t, text, by? } | { id, t, do: storyAction }] }
//   view: { pos:[x,y,z], yaw, pitch, fov }   `look` keeps something in the middle of the frame. `by` and `look` are story references (an entity id, player).
import { Direction } from './direction.js';
import { MORE_ACT, ease } from './storydata.js';
export const CUT_LIMITS = { shots: 80, cues: 160, shot: 60, total: 600, text: 240 };
export const MOVES = { smooth: 'Smooth', steady: 'Steady', 'slow start': 'Slow start', 'slow end': 'Slow end' };
// steps that make no sense while a film is running (they wait, or start something else)
const NOT_HERE = new Set(['wait', 'talk', 'cutscene', 'start', 'give', 'respawn']);
export const canCue = key => !!MORE_ACT[key] && !NOT_HERE.has(key);
const num = Number.isFinite, r3 = v => Math.round(v * 1000) / 1000;
const goodView = v => v && Array.isArray(v.pos) && v.pos.length === 3 && v.pos.every(num) && num(v.yaw) && num(v.pitch) && num(v.fov) && v.fov >= 8 && v.fov <= 110;
export const viewOf = p => ({ pos: p.pos.map(r3), yaw: r3(p.yaw), pitch: r3(p.pitch || 0), fov: Math.min(110, Math.max(8, Math.round((p.fov || 50) * 10) / 10)) });

export function parseCut(text) {
  if (typeof text !== 'string') return text || { shots: [], cues: [] }; let d; try { d = JSON.parse(text || '{}'); } catch (e) { throw Error('The cutscene is not valid JSON: ' + e.message); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw Error('A cutscene is an object with "shots" and "cues"'); return { shots: d.shots || [], cues: d.cues || [] };
}
export function checkCut(c) {
  const out = [], ids = new Set(), id = (x, what) => { if (typeof x.id !== 'string' || !/^[a-z][a-z0-9_.-]{0,39}$/.test(x.id)) out.push(what + ' needs an id of lowercase letters and digits'); else if (ids.has(x.id)) out.push(`the id "${x.id}" is used twice`); ids.add(x.id); };
  if (!Array.isArray(c.shots) || !Array.isArray(c.cues)) return ['"shots" and "cues" must be lists']; if (c.shots.length > CUT_LIMITS.shots) out.push(`a cutscene holds at most ${CUT_LIMITS.shots} shots`); if (c.cues.length > CUT_LIMITS.cues) out.push(`a cutscene holds at most ${CUT_LIMITS.cues} cues`);
  for (const [i, s] of c.shots.entries()) { const n = 'shot ' + (i + 1); if (!s || typeof s !== 'object') { out.push(n + ' is not a shot'); continue; } id(s, n); if (!num(s.dur) || s.dur < .1 || s.dur > CUT_LIMITS.shot) out.push(`${n}: length must be 0.1 to ${CUT_LIMITS.shot} seconds`); if (!goodView(s.a)) out.push(n + ' needs a start view {pos, yaw, pitch, fov}'); if (s.b !== undefined && !goodView(s.b)) out.push(n + ': the end view is not valid'); if (s.ease !== undefined && !MOVES[s.ease]) out.push(`${n}: unknown movement "${s.ease}"`); if (s.cut !== undefined && !['cut', 'fade'].includes(s.cut)) out.push(`${n}: cut must be "cut" or "fade"`); if (s.shake !== undefined && !(num(s.shake) && s.shake >= 0 && s.shake <= 1)) out.push(n + ': shake must be 0 to 1'); if (s.look !== undefined && (typeof s.look !== 'string' || !s.look)) out.push(n + ': look needs something to look at'); }
  for (const [i, q] of c.cues.entries()) {
    const n = 'cue ' + (i + 1); if (!q || typeof q !== 'object') { out.push(n + ' is not a cue'); continue; } id(q, n); if (!num(q.t) || q.t < 0 || q.t > CUT_LIMITS.total) out.push(n + ' needs a time in seconds');
    if (typeof q.text === 'string') { if (!q.text.trim() || q.text.length > CUT_LIMITS.text) out.push(`${n}: a caption is 1 to ${CUT_LIMITS.text} characters`); continue; }
    const k = q.do && Object.keys(q.do).find(k => Object.hasOwn(MORE_ACT, k)); if (!k || !canCue(k)) out.push(`${n}: that step cannot run inside a cutscene`); else { const e = MORE_ACT[k](q.do); if (e) out.push(`${n}: ${e}`); }
  }
  if (length(c) > CUT_LIMITS.total) out.push(`a cutscene lasts at most ${CUT_LIMITS.total} seconds`); return out;
}
export const length = c => r3(c.shots.reduce((t, s) => t + (+s.dur || 0), 0));
export const startOf = (c, i) => r3(c.shots.slice(0, i).reduce((t, s) => t + s.dur, 0));
export function shotAt(c, t) { let a = 0; for (const [i, s] of c.shots.entries()) { if (t < a + s.dur || i === c.shots.length - 1) return { shot: s, i, start: a, k: Math.min(1, Math.max(0, (t - a) / s.dur)) }; a += s.dur; } return null; }
export const freeId = (c, base) => { let n = 1; while ([...c.shots, ...c.cues].some(x => x.id === base + n)) n++; return base + n; };

// each shot becomes a camera take sampled 30 times a second with its easing baked in; captions and steps become timed effects
export function toDirection(c, name = r => r) {
  const D = new Direction(), takes = {}, roles = {}, shots = [], near = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b));
  for (const s of c.shots) {
    const A = s.a, B = s.b || s.a, n = s.b ? Math.min(1800, Math.max(2, Math.round(s.dur * 30))) : 1, yawB = near(B.yaw, A.yaw), keys = [];
    for (let i = 0; i <= n; i++) { const k = i / n, e = ease(s.ease || 'smooth', k), L = (p, q) => p + (q - p) * e; keys.push([r3(k * s.dur), L(A.pos[0], B.pos[0]), L(A.pos[1], B.pos[1]), L(A.pos[2], B.pos[2]), L(A.yaw, yawB), L(A.pitch, B.pitch), L(A.fov, B.fov)]); }
    takes[s.id] = { id: s.id, dur: s.dur, keys }; shots.push({ id: s.id, dur: s.dur, from: null, to: null, look: null, fov: null, ease: 'linear', take: s.id });
  }
  D.load({ takes, roles, shots, anchors: {}, tracks: {}, stills: {} }); D.cues = c.cues.map(q => ({ id: q.id, t: q.t, kind: q.do ? 'story' : 'caption', ...(q.do ? { do: q.do } : { text: q.text, by: q.by ? name(q.by) : '' }) })); return D;
}
// change the shots and keep every cue with the shot it belongs to, however the shots are trimmed, moved or removed
export function reshape(cut, fn) {
  const c = structuredClone(cut), tail = length(c), own = new Map(c.cues.map(q => { const h = q.t <= tail ? shotAt(c, q.t) : null; return [q.id, h ? { shot: h.shot.id, off: q.t - h.start } : null]; })); fn(c);
  c.cues = c.cues.filter(q => { const o = own.get(q.id); if (!o) return true; const i = c.shots.findIndex(s => s.id === o.shot); if (i < 0) return false; q.t = r3(startOf(c, i) + Math.min(o.off, c.shots[i].dur)); return true; }).sort((a, b) => a.t - b.t); return c;
}
