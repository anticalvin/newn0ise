/* One clock. The tick, a whole number, 60 a second, is the only truth; seconds, beats and frames are ways of reading it.
   The adapters let the timelines that already exist (Effects, Studio, Core sequences: all keep seconds) sit on it without being rewritten. */
export const RATE = 60;
export const toTick = seconds => Math.round(seconds * RATE);
export const toSeconds = tick => tick / RATE;
export const toBeats = (tick, bpm = 120) => tick * bpm / (60 * RATE);
export const beatTick = (beat, bpm = 120) => Math.round(beat * 60 * RATE / bpm);
export const toFrame = (tick, fps) => Math.floor(tick * fps / RATE + 1e-9);
/* turns uneven screen frames into whole ticks. After a long pause it skips, it does not race to catch up */
export function createClock({most = 6} = {}) {
  let last = null, owed = 0; const c = {tick: 0, playing: true,
    advance(ms) { if (last === null || !c.playing) { last = ms; return 0; } owed += (ms - last) * RATE / 1000; last = ms; let n = Math.floor(owed + 1e-6); owed -= n; if (n > most) { n = most; owed = 0; } c.tick += n; return n; },
    seek(tick) { c.tick = Math.max(0, Math.round(tick)); owed = 0; }};
  return c;
}
/* a list of {t (seconds), v} keys, read by tick. ease: 'hold' | 'line' | 'smooth' */
export function readKeys(keys, tick, ease = 'smooth') {
  if (!keys || !keys.length) return 0; const s = tick / RATE; if (s <= keys[0].t) return keys[0].v; const e = keys[keys.length - 1]; if (s >= e.t) return e.v;
  let i = 1; while (keys[i].t < s) i++; const a = keys[i - 1], b = keys[i], k = keys[i].ease || ease; let u = (s - a.t) / ((b.t - a.t) || 1); if (s === b.t) return b.v; if (k === 'hold') return a.v; if (k === 'smooth') u = u * u * (3 - 2 * u); return a.v + (b.v - a.v) * u;
}
