// Peak challenge: the Table Mountain hike's rules generalised to every other place in South Africa. No rendering, so node can test it (tools/summit-test.mjs).
// From wherever you stand, plan() picks the highest ground within a few kilometres (the DEM is the only input) and lays a designed guide line to it with three
// checkpoints. The line is a game aid between two surveyed heights, not a surveyed path. Medals scale with the distance and the climb.
import { clamp } from './summitlogic.js';

/* highest point on rings around (x, z). heightAt(x, z) in metres. Returns null if the ground is flat (gain < minGain) or all water. */
export function planPeak(heightAt, x, z, { rMin = 350, rMax = 3200, rings = 7, dirs = 24, minGain = 12, lowGain = 3 } = {}) {
  const h0 = heightAt(x, z); let best = null;
  for (let i = 0; i < rings; i++) {
    const r = rMin + (rMax - rMin) * (i / (rings - 1)) ** 1.3;
    for (let k = 0; k < dirs; k++) {
      const a = k / dirs * Math.PI * 2, px = x + Math.sin(a) * r, pz = z - Math.cos(a) * r, h = heightAt(px, pz);
      if (!(h > 2)) continue; const score = h - r * 0.012;           // a mild preference for the nearer of two similar summits
      if (!best || score > best.score) best = { x: px, z: pz, h, r, score };
    }
  }
  if (!best || best.h - h0 < Math.min(minGain, lowGain)) return null;   // low country (an island, a coastal plain): any rise of a few metres is the objective
  return { x: best.x, z: best.z, h: best.h, gain: best.h - h0, dist: best.r, start: { x, z, h: h0 } };
}
/* guide line from start to peak, points every ~step metres (region metres) and the three checkpoints along it */
export function routeTo(start, peak, step = 20) {
  const L = Math.hypot(peak.x - start.x, peak.z - start.z), n = Math.max(2, Math.ceil(L / step)), pts = [];
  for (let i = 0; i <= n; i++) pts.push([start.x + (peak.x - start.x) * i / n, start.z + (peak.z - start.z) * i / n]);
  return { pts, length: L, stations: [{ id: 'c1', name: 'First rise', s: L * 0.25 }, { id: 'c2', name: 'Halfway', s: L * 0.5 }, { id: 'c3', name: 'Last climb', s: L * 0.75 }, { id: 'top', name: 'Summit', s: L }] };
}
/* medals: par pace is a steady 1.6 m/s on the flat plus 0.1 s per metre climbed */
export function peakPar(length, gain) { return length / 1.6 + gain * 3; }
export function peakMedal(length, gain, secs) { const p = peakPar(length, gain); return secs <= p * 0.8 ? 'gold' : secs <= p * 1.1 ? 'silver' : secs <= p * 1.6 ? 'bronze' : 'finisher'; }
/* the checkpoint reached by standing at (x, z): the next unreached one inside 40 m, in order */
export function nextHit(stations, pointAt, reached, x, z, r = 40) {
  const st = stations.find(s => !reached.has(s.id)); if (!st) return null; const q = pointAt(st.s); return Math.hypot(q.x - x, q.z - z) < r ? st : null;
}
export const blankPeaks = () => ({ v: 1, peaks: 0, best: null, photos: 0, score: 0, places: [] });
export { clamp };
