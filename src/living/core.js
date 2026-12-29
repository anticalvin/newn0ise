/* Living files, the engine. State = f(genome, log, tick): nothing here reads a clock, Math.random, the GPU or the page.
   Only + - * / and sqrt on Float32Array / Int32Array, so a phone, a laptop and Node reach the same state, bit for bit.
   The world outside enters through the log, a list of [tick, kind, a, b] whole numbers.
   RUNTIME 1 is released: never change the maths below or in rules/ for it. A new behaviour is a new rule or a new runtime. */
import {RULES} from './rules/index.js';
export {RULES};
export const RUNTIME = 1, MAX_CELLS = 48000, MAX_LOG = 200000;
export const TOUCH = 1, CUT = 2, SOUND = 3, TILT = 4, DAY = 5;

/* ---------- body: runs of 0s and 1s, row by row, starting with 0s ---------- */
export function maskText(mask) { const out = []; let v = 0, n = 0; for (const m of mask) { const b = m ? 1 : 0; if (b === v) n++; else { out.push(n.toString(36)); v = b; n = 1; } } out.push(n.toString(36)); return out.join(' '); }
export function maskOf(text, cells) { const m = new Uint8Array(cells); let v = 0, p = 0; for (const r of String(text).split(' ')) { const n = parseInt(r, 36); if (!(n >= 0) || p + n > cells) throw new Error('The body in this file is damaged.'); if (v) m.fill(1, p, p + n); p += n; v ^= 1; } return m; }

/* ---------- hashes: two 32-bit lanes over whole words ---------- */
function lane(words, h1, h2) { for (let i = 0; i < words.length; i++) { const w = words[i]; h1 = Math.imul(h1 ^ w, 0x01000193); h1 = (h1 << 13) | (h1 >>> 19); h2 = Math.imul(h2 ^ w, 0x5bd1e995); h2 ^= h2 >>> 15; } return [h1, h2]; }
const hex = ([a, b]) => (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
const stable = v => Array.isArray(v) ? '[' + v.map(stable).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join() + '}' : JSON.stringify(v);
export function textHash(v) { const s = stable(v), w = new Uint32Array(s.length); for (let i = 0; i < s.length; i++) w[i] = s.charCodeAt(i); return hex(lane(w, 0x811c9dc5, 0x9747b28c)); }

/* ---------- genome: what it is. Changing it makes another life, never an older one ---------- */
export function genome(g) {
  const rule = RULES[g && g.rule]; if (!rule) throw new Error('This file uses a kind of life this version does not know (' + String(g && g.rule).slice(0, 30) + '). Update n0ise and open it again.');
  const w = g.body && g.body.w | 0, h = g.body && g.body.h | 0; if (w < 16 || h < 16 || w > 640 || h > 640 || w * h > MAX_CELLS) throw new Error('The body in this file has a size that cannot live here.');
  const params = {}; for (const [k, [def, lo, hi]] of Object.entries(rule.params)) { const v = +((g.params || {})[k] ?? def); params[k] = Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : def)); }
  return {seed: g.seed >>> 0, rule: g.rule, params, body: {w, h, mask: String(g.body.mask), ...(g.body.text ? {text: String(g.body.text).slice(0, 80)} : {})}};
}
/* the words are a label; what lives is the shape */
export const lifeId = g => textHash({seed: g.seed, rule: g.rule, params: g.params, w: g.body.w, h: g.body.h, mask: g.body.mask, runtime: RUNTIME});

/* mean over a square, twice, in time that does not depend on the radius */
export function blur(src, dst, tmp, W, H, r) {
  const k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { const o = y * W; let s = 0; for (let x = 0; x <= r && x < W; x++) s += src[o + x]; for (let x = 0; x < W; x++) { tmp[o + x] = s * k; if (x + r + 1 < W) s += src[o + x + r + 1]; if (x - r >= 0) s -= src[o + x - r]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = 0; y <= r && y < H; y++) s += tmp[y * W + x]; for (let y = 0; y < H; y++) { dst[y * W + x] = s * k; if (y + r + 1 < H) s += tmp[(y + r + 1) * W + x]; if (y - r >= 0) s -= tmp[(y - r) * W + x]; } }
}

export function birth(g0, log = []) {
  const g = genome(g0), W = g.body.w, H = g.body.h, N = W * H, mask = maskOf(g.body.mask, N), rule = RULES[g.rule];
  for (let x = 0; x < W; x++) mask[x] = mask[N - 1 - x] = 0; for (let y = 0; y < H; y++) mask[y * W] = mask[y * W + W - 1] = 0;   // a rim, so no rule has to test the edge
  const cells = []; for (let i = 0; i < N; i++) if (mask[i]) cells.push(i); if (cells.length < 40) throw new Error('This body is too small to live in. Use a bigger word or picture.');
  const soft = new Float32Array(N), t = new Float32Array(N); for (let i = 0; i < N; i++) soft[i] = mask[i]; blur(soft, soft, t, W, H, 2); blur(soft, soft, t, W, H, 2);
  const L = {g, id: lifeId(g), rule, p: g.params, W, H, N, mask, cells: Int32Array.from(cells), soft, tmp: t, tick: 0, cursor: 0, log: log.slice(),
    s: {rng: Uint32Array.of(g.seed ^ 0x9e3779b9), world: Float32Array.of(0, 0, 0, 1)},   // s holds everything that changes: sound, tilt x, tilt y, daylight
    rand() { const r = L.s.rng; r[0] = r[0] + 0x6d2b79f5; let a = r[0]; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; },
    spot() { return L.cells[Math.floor(L.rand() * L.cells.length)]; }};
  rule.init(L); return L;
}

export function step(L) {
  while (L.cursor < L.log.length && L.log[L.cursor][0] <= L.tick) {
    const [, kind, a, b] = L.log[L.cursor++], w = L.s.world;
    if (kind === TOUCH || kind === CUT) L.rule.touch(L, a / 4, b / 4, kind === CUT);
    else if (kind === SOUND) w[0] = a / 15; else if (kind === TILT) { w[1] = a / 15; w[2] = b / 15; } else if (kind === DAY) w[3] = a / 15; else if (L.rule.event) L.rule.event(L, kind, a, b);
  }
  L.rule.step(L); L.tick++;
}
/* adds something from outside; it lands before the next step */
export function tell(L, kind, a = 0, b = 0) {
  if (L.log.length >= MAX_LOG) return false; a = Math.round(a); b = Math.round(b);
  L.log.push([L.tick, kind, a, b]); return true;
}
export const touch = (L, x, y, cut = false) => tell(L, cut ? CUT : TOUCH, Math.max(0, Math.min(L.W, x)) * 4, Math.max(0, Math.min(L.H, y)) * 4);

export function stateHash(L) { let h = lane(Uint32Array.of(L.tick, L.cursor), 0x811c9dc5, 0x9747b28c); for (const k of Object.keys(L.s).sort()) { const a = L.s[k]; h = lane(new Uint32Array(a.buffer, a.byteOffset, a.length), ...h); } return hex(h); }
export function replay(g, log, tick) { const L = birth(g, log); while (L.tick < tick) step(L); return L; }

/* ---------- snapshot: every changing array in one block ---------- */
export function snapshot(L) {
  const plan = Object.keys(L.s).sort().map(k => [k, L.s[k].length]), out = new Uint8Array(plan.reduce((n, [, l]) => n + l * 4, 0)); let p = 0;
  for (const [k, l] of plan) { const a = L.s[k]; out.set(new Uint8Array(a.buffer, a.byteOffset, l * 4), p); p += l * 4; } return {plan, bytes: out, tick: L.tick, cursor: L.cursor, hash: stateHash(L)};
}
/* puts a snapshot into a newborn. false when it does not fit or was altered, and then the caller replays */
export function restore(L, snap) {
  try {
    const keys = Object.keys(L.s).sort(); if (snap.plan.length !== keys.length || keys.some((k, i) => snap.plan[i][0] !== k || snap.plan[i][1] !== L.s[k].length)) return false;
    let p = 0; for (const k of keys) { const a = L.s[k], n = a.length * 4; new Uint8Array(a.buffer, a.byteOffset, n).set(snap.bytes.subarray(p, p + n)); p += n; }
    if (p !== snap.bytes.length) return false; L.tick = snap.tick; L.cursor = snap.cursor; return stateHash(L) === snap.hash;
  } catch (e) { return false; }
}

/* ---------- memories: a small picture of the density now and then, so its whole past can be stacked or filmed at once ---------- */
export const MEMORIES = 64;
export function remember(L, M, painted) {
  if (L.tick < M.next) return; const d = new Uint8Array(L.N); for (let i = 0; i < L.N; i++) { const v = painted[i * 4]; d[i] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 15) * 17; }
  M.at.push(L.tick); M.d.push(d); if (M.at.length > MEMORIES) { const keep = (_, i) => i % 2 === 0; M.at = M.at.filter(keep); M.d = M.d.filter(keep); M.every *= 2; } M.next = L.tick + M.every;
}
export const noMemories = () => ({every: 12, next: 0, at: [], d: []});
