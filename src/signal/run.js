/* Works out what every node gives at a tick. Same document + same log + same tick = same answer.
   A node is worked out again only when its settings or what feeds it changed. A node that fails says so and gives nothing; the rest carry on. */
import {split} from './doc.js';
import {CONVERT} from './convert.js';
import {toSeconds, toBeats, readKeys} from './clock.js';
import {clamp} from './types.js';
const wave = (s, p) => { p -= Math.floor(p); return s === 'square' ? (p < .5 ? 1 : 0) : s === 'saw' ? p : s === 'tri' ? 1 - Math.abs(p * 2 - 1) : .5 + .5 * Math.sin(p * Math.PI * 2); };
export const LIVE = ['level', 'bass', 'mid', 'treble', 'beat', 'x', 'y', 'press', 'tiltx', 'tilty', 'hour'];
const num = {out: 'number'};
export const OPS = {
  value: {label: 'Number', in: {}, out: num, p: {v: .5}, run: ({p}) => ({out: +p.v || 0})},
  live: {label: 'Live', in: {}, out: Object.fromEntries(LIVE.map(k => [k, 'number'])), p: {}, moving: true, run: ({heard}) => ({...heard})},
  wave: {label: 'Wave', in: {speed: 'number'}, out: num, p: {shape: 'sine', hz: .5, phase: 0}, moving: true, run: ({p, tick, input}) => ({out: wave(p.shape, toSeconds(tick) * (input.speed ?? p.hz) + p.phase)})},
  pulse: {label: 'Beats', in: {}, out: num, p: {bpm: 120, every: 1, fall: 6}, moving: true, run: ({p, tick}) => { const b = toBeats(tick, p.bpm) / p.every, f = b - Math.floor(b), k = 1 - f; return {out: Math.pow(k, p.fall)}; }},
  keys: {label: 'Keys', in: {}, out: num, p: {keys: []}, moving: true, run: ({p, tick}) => ({out: readKeys(p.keys, tick)})},
  scale: {label: 'Range', in: {in: 'number'}, out: num, p: {lo: 0, hi: 1}, run: ({p, input}) => ({out: p.lo + (p.hi - p.lo) * clamp(input.in ?? 0)})},
  math: {label: 'Combine', in: {a: 'number', b: 'number'}, out: num, p: {how: 'times'}, run: ({p, input}) => { const a = input.a ?? 0, b = input.b ?? 0; return {out: p.how === 'add' ? a + b : p.how === 'most' ? Math.max(a, b) : p.how === 'less' ? a - b : a * b}; }},
  drive: {label: 'Drives', in: {in: 'number'}, out: {}, p: {view: 'effects', target: '', lo: 0, hi: 1}, run: ({p, input}) => ({drive: input.in === undefined ? null : p.lo + (p.hi - p.lo) * clamp(input.in)})},
  asset: {label: 'Material', in: {}, out: {field: 'field', volume: 'volume', curve: 'curve', mesh: 'mesh', sound: 'sound', points: 'points'}, p: {asset: ''}, run: ({p, assets}) => { const v = assets[p.asset]; if (!v) throw new Error('This material is not on this device.'); return {[v.t]: v}; }}
};
for (const [id, c] of Object.entries(CONVERT)) OPS['to.' + id] = {label: c.label, in: {in: c.from}, out: {out: c.to}, p: c.p || {}, run: ({p, input}) => input.in === undefined ? {} : {out: c.run(input.in, {...c.p, ...p})}};

/* live values come from the log, [tick, name, 0..255], so a take can be played again exactly */
export function heardAt(log, tick) { const h = Object.fromEntries(LIVE.map(k => [k, 0])); let i = 0; for (; i < log.length && log[i][0] <= tick; i++) if (log[i][1] in h) h[log[i][1]] = log[i][2] / 255; return h; }
export function record(log, tick, values) { const h = record.last && record.last.log === log ? record.last.h : (record.last = {log, h: {}}).h; for (const k of LIVE) if (k in values) { const v = Math.round(clamp(values[k]) * 255); if (h[k] !== v) { log.push([tick, k, v]); h[k] = v; } } }

export function runner(ops = OPS) {
  const kept = new Map(); let count = 0;
  return function run(d, tick, {heard = heardAt(d.log, tick), assets = {}} = {}) {
    const into = new Map(), out = new Map(), errors = {}, drives = {}; for (const [a, b] of d.wires) { const [id, port] = split(b); if (!into.has(id)) into.set(id, []); into.get(id).push([port, a]); }
    const visit = (id, trail) => {
      if (out.has(id)) return out.get(id); const n = d.nodes.find(n => n.id === id), op = n && ops[n.op]; if (!op || trail.includes(id)) return {v: 0, o: {}};
      const input = {}; let key = n.op + JSON.stringify(n.p); for (const [port, from] of into.get(id) || []) { const [f, fp] = split(from), r = visit(f, [...trail, id]); if (r.o[fp] !== undefined) input[port] = r.o[fp]; key += '|' + port + r.v; }
      if (op.moving) key += '@' + tick; const old = kept.get(id); let r = old && old.key === key ? old : null;
      if (!r) { r = {key, v: ++count, o: {}}; try { r.o = op.run({p: {...op.p, ...n.p}, input, tick, heard, assets, seed: d.seed}) || {}; } catch (e) { r.error = e.message; } if (!op.moving || !r.error) kept.set(id, r); }
      if (r.error) errors[id] = r.error; out.set(id, r); return r;
    };
    for (const n of d.nodes) { const r = visit(n.id, []); if (n.op === 'drive' && r.o.drive !== null && r.o.drive !== undefined) (drives[n.p.view || 'effects'] ||= {})[n.p.target] = r.o.drive; }
    for (const id of kept.keys()) if (!d.nodes.some(n => n.id === id)) kept.delete(id);
    return {drives, errors, get: end => { const [id, port] = split(end); return out.get(id)?.o[port]; }};
  };
}
