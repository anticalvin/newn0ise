// Seeded random streams. Every system draws from its own named Mulberry32 stream (bit-compatible with util.js mulberry32
// and n0-math), so sims, saves and replays are reproducible: reseed(worldSeed) resets every stream to seed ^ hash(name).
// Math.random() is not used in src/core or the templates (only crypto, for ids that must differ between tabs).
const streams = new Map();
let base = 0x6e30697a;
const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
function make(name) {
  let a = (base ^ hash(name)) | 0;
  const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.reset = () => { a = (base ^ hash(name)) | 0; };
  f.state = (v) => (v === undefined ? a : (a = v | 0));
  return f;
}
/** A named stream: a function returning [0, 1), like Math.random. */
export function stream(name) { let f = streams.get(name); if (!f) streams.set(name, f = make(name)); return f; }
/** Reset every stream from one seed (world seed, replay seed). */
export function reseed(seed) { base = seed >>> 0; for (const f of streams.values()) f.reset(); }
/** Snapshot/restore all stream states, for saves and replays. */
export function snapshot() { const o = { base }; for (const [k, f] of streams) o[k] = f.state(); return o; }
export function restore(o) { base = o.base >>> 0; for (const k in o) if (k !== 'base') stream(k).state(o[k]); }
/** Entropy for things that must differ between tabs/sessions (tab ids, a brand-new island seed). Not for simulation. */
export const entropy = () => crypto.getRandomValues(new Uint32Array(1))[0];
