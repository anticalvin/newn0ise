// Table Mountain hike: the rules of the game, with no rendering. Pure functions and small state machines so node can test them
// (tools/summit-test.mjs). The trail polyline comes from data/world/za/capetown/summit.json (OSM ways, ODbL). Everything else here
// (stations, viewpoints, scrambles, weather, wildlife, medals) is game design placed on that trail: designed objects, not survey data.
import { mulberry } from '../../../src/core/charmotion.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export { clamp, sm };

/* ---------- the trail ---------- */
export class Trail {
  /* pts: [[x,z],...] region metres. Builds cumulative distance s. */
  constructor(pts) {
    this.p = pts.map(q => ({ x: q[0], z: q[1], s: 0 }));
    for (let i = 1; i < this.p.length; i++) this.p[i].s = this.p[i - 1].s + Math.hypot(this.p[i].x - this.p[i - 1].x, this.p[i].z - this.p[i - 1].z);
    this.length = this.p.length ? this.p[this.p.length - 1].s : 0;
  }
  /* point and heading at distance s along the trail */
  at(s) {
    const p = this.p; s = clamp(s, 0, this.length); let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].s <= s) lo = m; else hi = m; }
    const a = p[lo], b = p[Math.min(lo + 1, p.length - 1)], d = b.s - a.s || 1, t = clamp((s - a.s) / d, 0, 1);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s, yaw: Math.atan2(b.x - a.x, b.z - a.z), i: lo };
  }
  /* closest point on the trail to (x, z): distance d, distance along s, tangent yaw */
  nearest(x, z) {
    const p = this.p; let best = { d: Infinity, s: 0, x: 0, z: 0, i: 0, yaw: 0 };
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L2, 0, 1), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, s: a.s + (b.s - a.s) * t, x: px, z: pz, i: i - 1, yaw: Math.atan2(dx, dz) };
    }
    return best;
  }
  /* largest gap between neighbouring vertices: a continuity check */
  maxGap() { let g = 0; for (let i = 1; i < this.p.length; i++) g = Math.max(g, this.p[i].s - this.p[i - 1].s); return g; }
}

/* ---------- stations, viewpoints, landmarks ---------- */
export const STATIONS = [
  { id: 'trailhead', s: 0, name: 'Trailhead', blurb: 'Platteklip Gorge starts here, above Tafelberg Road.', water: false },
  { id: 'lower', s: 650, name: 'Lower slope', blurb: 'The path turns steep. Pace yourself.', water: true },
  { id: 'gorge', s: 1250, name: 'Gorge', blurb: 'Cliffs close in on both sides.', water: true },
  { id: 'upper', s: 1770, name: 'Upper gorge', blurb: 'Loose steps and scrambles. Nearly there.', water: false },
  { id: 'plateau', s: 'end', name: 'Plateau', blurb: 'The top of the gorge. The table is flat from here.', water: true },
];
/* Landmarks used for photo spots: real places, given as lat/lon so they stay right whatever the frame. */
export const LANDMARKS = {
  lionshead: { name: "Lion's Head", lat: -33.9355, lon: 18.3897 },
  signal: { name: 'Signal Hill', lat: -33.9167, lon: 18.3995 },
  robben: { name: 'Robben Island', lat: -33.8076, lon: 18.3664 },
  bowl: { name: 'City Bowl', lat: -33.9249, lon: 18.4241 },
  devils: { name: "Devil's Peak", lat: -33.9515, lon: 18.4560 },
  campsbay: { name: 'Camps Bay', lat: -33.9500, lon: 18.3775 },
  hout: { name: 'Hout Bay', lat: -34.0450, lon: 18.3560 },
};
/* Photo spots: stand within `r` metres of the point (trail distance s, or the plateau), face the landmark within `cone`, press P. */
export const VIEWPOINTS = [
  { id: 'v-mouth', s: 140, side: 0, look: 'bowl', title: 'City Bowl from the gorge mouth' },
  { id: 'v-signal', s: 480, side: 6, look: 'signal', title: 'Signal Hill' },
  { id: 'v-lion', s: 820, side: -6, look: 'lionshead', title: "Lion's Head" },
  { id: 'v-bay', s: 1180, side: 7, look: 'robben', title: 'Robben Island across Table Bay' },
  { id: 'v-cleft', s: 1500, side: 0, look: 'campsbay', title: 'Camps Bay through the cleft' },
  { id: 'v-edge', s: 2054, side: 10, look: 'bowl', title: 'The city from the table edge' },
  { id: 'v-hout', plateau: [-1460, 1700], look: 'hout', title: 'Hout Bay from the plateau' },
  { id: 'v-devil', plateau: [-1130, 1820], look: 'devils', title: "Devil's Peak across the saddle" },
];
export const SUMMIT = { id: 'beacon', name: "Maclear's Beacon", note: 'Highest point of the DEM on the table (the real beacon is within a few metres; the route across the plateau is not a surveyed path).' };

/* resolve landmark and viewpoint positions in a frame ({toLocal(lat,lon)}); returns plain objects */
export function resolveViewpoints(trail, frame) {
  const lm = {}; for (const [k, v] of Object.entries(LANDMARKS)) { const q = frame.toLocal(v.lat, v.lon); lm[k] = { ...v, x: q.x, z: q.z }; }
  const vps = VIEWPOINTS.map(v => {
    let x, z; if (v.plateau) { x = v.plateau[0]; z = v.plateau[1]; } else { const q = trail.at(v.s), nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw); x = q.x + nx * v.side; z = q.z + nz * v.side; }
    const L = lm[v.look]; return { ...v, x, z, target: { x: L.x, z: L.z, name: L.name }, bearing: Math.atan2(L.x - x, L.z - z), r: 14 };
  });
  return { landmarks: lm, viewpoints: vps };
}
/* did a photo taken at (x,z) facing `yaw` capture this viewpoint? */
export function photoHit(vp, x, z, yaw, cone = 0.62) {
  if (Math.hypot(x - vp.x, z - vp.z) > vp.r) return { ok: false, why: 'too far' };
  let d = Math.abs(((yaw - vp.bearing + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
  return d <= cone ? { ok: true } : { ok: false, why: 'face ' + vp.target.name };
}

/* ---------- scrambles: the steepest short stretches become ladder and chain sections ---------- */
export function findScrambles(trail, heightAt, n = 3, len = 36, minGrade = 0.38) {
  const cand = []; for (let s = 0; s + len <= trail.length; s += 6) { const a = trail.at(s), b = trail.at(s + len); cand.push({ s0: s, s1: s + len, grade: (heightAt(b.x, b.z) - heightAt(a.x, a.z)) / len }); }
  cand.sort((a, b) => b.grade - a.grade); const out = [];
  for (const c of cand) { if (c.grade < minGrade || out.length >= n) break; if (out.every(o => c.s0 >= o.s1 + 80 || c.s1 <= o.s0 - 80)) out.push(c); }
  out.sort((a, b) => a.s0 - b.s0); return out.map((o, i) => ({ id: 'scramble-' + (i + 1), ...o, kind: i % 2 ? 'chain' : 'ladder' }));
}

/* ---------- stamina ---------- */
export const STAM = { max: 100, walkUp: 7, runBase: 5, runUp: 11, restore: 9, restoreMove: 2.5, exhaustAt: 0, recoverAt: 25, scramble: 6, waterRefill: 60, waterCooldown: 90 };
export class Stamina {
  constructor() { this.v = STAM.max; this.exhausted = false; this.refilled = new Map(); }
  /* grade = rise/run in the direction of travel; speed m/s; env from weatherAt (wind 0..1, cold 0..1) */
  tick(dt, { speed = 0, grade = 0, run = false, scrambling = false, env = null } = {}) {
    const wind = env ? env.wind : 0, cold = env ? env.cold : 0; let d = 0;
    if (scrambling) d -= STAM.scramble;
    else if (speed > 0.3) { const up = Math.max(0, grade); d -= (run ? STAM.runBase + up * STAM.runUp * 3 : up * STAM.walkUp * 3); if (!run && grade < -0.1) d += STAM.restoreMove; else if (!run && grade <= 0.05) d += STAM.restoreMove * 0.6; }
    else d += STAM.restore * (1 - cold * 0.5);
    if (d < 0) d *= 1 + wind * 0.35 + cold * 0.15;
    this.v = clamp(this.v + d * dt, 0, STAM.max);
    if (this.v <= STAM.exhaustAt) this.exhausted = true; else if (this.exhausted && this.v >= STAM.recoverAt) this.exhausted = false;
    return this.v;
  }
  /* speed multiplier: a tired walker crawls */
  speedMul() { return this.exhausted ? 0.45 : 1; }
  canRun() { return !this.exhausted && this.v > 4; }
  drink(id, now) { const last = this.refilled.get(id); if (last != null && now - last < STAM.waterCooldown) return false; this.refilled.set(id, now); this.v = Math.min(STAM.max, this.v + STAM.waterRefill); this.exhausted = this.v < STAM.recoverAt ? this.exhausted : false; return true; }
  snatch(amount = 25) { this.v = Math.max(0, this.v - amount); if (this.v <= 0) this.exhausted = true; }
}

/* ---------- weather: a seeded cycle. The tablecloth is the cloud that spills over the table's edge ---------- */
export const WEATHER = {
  clear: { wind: 0.12, vis: 1, rain: 0, cold: 0, cloudBase: 1500 },
  breezy: { wind: 0.5, vis: 1, rain: 0, cold: 0.1, cloudBase: 1300 },
  tablecloth: { wind: 0.65, vis: 0.35, rain: 0, cold: 0.45, cloudBase: 800 },
  rain: { wind: 0.85, vis: 0.5, rain: 0.7, cold: 0.7, cloudBase: 700 },
};
const NEXT = { clear: ['clear', 'breezy', 'breezy', 'tablecloth'], breezy: ['clear', 'tablecloth', 'tablecloth', 'rain'], tablecloth: ['breezy', 'tablecloth', 'rain', 'clear'], rain: ['breezy', 'tablecloth', 'clear'] };
export class WeatherCycle {
  constructor(seed = 1, start = 'clear') { this.r = mulberry(seed); this.state = start; this.t = 0; this.left = this.dur(); this.blend = 1; this.prev = start; this.gust = 0; this.gustT = 0; }
  dur() { return 70 + this.r() * 90; }
  force(state) { if (!WEATHER[state]) return false; this.prev = this.state; this.state = state; this.left = this.dur(); this.blend = 0; return true; }
  tick(dt) {
    this.t += dt; this.left -= dt; this.blend = Math.min(1, this.blend + dt / 12);
    if (this.left <= 0) { const o = NEXT[this.state]; this.force(o[Math.floor(this.r() * o.length)]); }
    this.gustT -= dt; if (this.gustT <= 0) { this.gustT = 3 + this.r() * 6; this.gust = this.r() < 0.35 * WEATHER[this.state].wind * 2 ? 0.6 + this.r() * 0.4 : 0; }
  }
  /* conditions at elevation h (metres): the tablecloth only exists above its cloud base; rain and wind everywhere, stronger up high */
  at(h) {
    const a = WEATHER[this.prev], b = WEATHER[this.state], k = sm(0, 1, this.blend), mix = f => a[f] + (b[f] - a[f]) * k;
    const base = mix('cloudBase'), inCloud = h > base, up = sm(300, 1050, h);
    const wind = clamp(mix('wind') * (0.6 + 0.7 * up) + this.gust * 0.3 * up, 0, 1);
    return { state: this.state, wind, gust: this.gust, vis: inCloud ? mix('vis') : (1 - (1 - mix('vis')) * 0.15), rain: mix('rain'), cold: mix('cold') * (0.5 + 0.5 * up), cloudBase: base, inCloud };
  }
}

/* ---------- wildlife ---------- */
/* Rock hyrax (dassie): sunbathes on a rock, goes alert when you come close, bolts for cover, returns when it is calm. */
export class Dassie {
  constructor(id, x, z, seed) { this.id = id; this.home = { x, z }; this.x = x; this.z = z; this.state = 'sun'; this.t = 0; this.r = mulberry(seed); this.yaw = this.r() * 6.28; this.hidden = false; this.photographed = false; }
  tick(dt, px, pz, speed) {
    const d = Math.hypot(px - this.x, pz - this.z), fear = speed > 3 ? 14 : 7; this.t += dt;
    if (this.state === 'sun') { if (d < fear) { this.state = 'alert'; this.t = 0; } else if (this.t > 6 + this.r() * 6) { this.t = 0; this.yaw += (this.r() - 0.5) * 1.5; } }
    else if (this.state === 'alert') { if (d > fear * 1.6) { this.state = 'sun'; this.t = 0; } else if (d < fear * 0.55 || this.t > 2.5) { this.state = 'flee'; this.t = 0; this.yaw = Math.atan2(this.home.x - px, this.home.z - pz); } }
    else if (this.state === 'flee') { this.x += Math.sin(this.yaw) * 3.2 * dt; this.z += Math.cos(this.yaw) * 3.2 * dt; if (this.t > 1.6) { this.state = 'hide'; this.hidden = true; this.t = 0; } }
    else if (this.state === 'hide') { if (this.t > 9 && d > 12) { this.state = 'sun'; this.hidden = false; this.x = this.home.x; this.z = this.home.z; this.t = 0; } }
    return this.state;
  }
  /* a dassie can be photographed when visible, awake and within range */
  photographable(px, pz) { return !this.hidden && (this.state === 'sun' || this.state === 'alert') && Math.hypot(px - this.x, pz - this.z) < 16; }
}
/* Baboon troop: forages in a loose group, grows curious and then bold if you carry food (you always do), steals a snack at close range, then runs. Charge at it to scare it off. */
export class Baboon {
  constructor(id, x, z, seed) { this.id = id; this.home = { x, z }; this.x = x; this.z = z; this.state = 'forage'; this.t = 0; this.r = mulberry(seed); this.yaw = this.r() * 6.28; this.cool = 0; this.target = null; }
  tick(dt, px, pz, speed, facingMe) {
    const d = Math.hypot(px - this.x, pz - this.z); this.t += dt; this.cool = Math.max(0, this.cool - dt); let event = null;
    const step = v => { this.x += Math.sin(this.yaw) * v * dt; this.z += Math.cos(this.yaw) * v * dt; };
    switch (this.state) {
      case 'forage':
        if (this.t > 4) { this.t = 0; this.yaw = this.r() * 6.28; this.target = null; }
        if (d < 40) step(0.5); else { const hx = this.home.x - this.x, hz = this.home.z - this.z; if (Math.hypot(hx, hz) > 25) { this.yaw = Math.atan2(hx, hz); step(1); } else step(0.5); }
        if (d < 22 && this.cool <= 0) { this.state = 'curious'; this.t = 0; }
        break;
      case 'curious': this.yaw = Math.atan2(px - this.x, pz - this.z); step(1.0);
        if (d > 34) { this.state = 'forage'; this.t = 0; } else if (d < 11) { this.state = 'bold'; this.t = 0; } else if (speed > 4 && facingMe && d < 16) { this.state = 'flee'; this.t = 0; event = 'scared'; }
        break;
      case 'bold': this.yaw = Math.atan2(px - this.x, pz - this.z); step(2.6);
        if (speed > 4 && facingMe && d < 9) { this.state = 'flee'; this.t = 0; event = 'scared'; }
        else if (d < 1.6) { this.state = 'flee'; this.t = 0; this.cool = 70; event = 'steal'; }
        else if (d > 30) { this.state = 'forage'; this.t = 0; }
        break;
      case 'flee': this.yaw = Math.atan2(this.x - px, this.z - pz); step(4.4); if (this.t > 4 || d > 45) { this.state = 'forage'; this.t = 0; this.cool = Math.max(this.cool, 25); }
        break;
    }
    return event;
  }
}
/* Birds: a thermal circle; purely visual. */
export function birdPos(b, t) { const a = b.phase + t * b.w; return { x: b.cx + Math.cos(a) * b.r, z: b.cz + Math.sin(a) * b.r, y: b.cy + Math.sin(a * 0.5) * 8, yaw: a + Math.PI / 2 }; }

/* ---------- the run: timer, medals, progression ---------- */
export const MEDALS = [{ id: 'gold', secs: 22 * 60 }, { id: 'silver', secs: 32 * 60 }, { id: 'bronze', secs: 48 * 60 }];
export function medalFor(secs) { for (const m of MEDALS) if (secs <= m.secs) return m.id; return 'finisher'; }
export const TITLES = [
  { id: 'walker', name: 'Day walker', need: () => true },
  { id: 'climber', name: 'Gorge climber', need: p => p.summits >= 1 },
  { id: 'photo', name: 'Photographer', need: p => p.viewpoints.length >= VIEWPOINTS.length },
  { id: 'cloud', name: 'Tablecloth walker', need: p => !!p.cloudSummit },
  { id: 'dawn', name: 'Dawn patrol', need: p => !!p.dawnSummit },
  { id: 'purist', name: 'On foot', need: p => !!p.bestSecs && p.bestSecs <= MEDALS[1].secs },
];
export const blankProgress = () => ({ v: 1, summits: 0, bestSecs: null, bestMedal: null, viewpoints: [], dassies: 0, stations: [], cloudSummit: false, dawnSummit: false, score: 0, runs: 0 });
export function titlesFor(p) { return TITLES.filter(t => t.need(p)); }

export class Run {
  constructor(trail, stations, progress = blankProgress()) {
    this.trail = trail; this.stations = stations; this.p = progress; this.reset();
  }
  reset() { this.phase = 'idle'; this.t = 0; this.splits = {}; this.reached = new Set(); this.maxS = 0; this.cable = false; this.photos = new Set(); this.dassies = new Set(); this.score = 0; this.falls = 0; this.snacks = 0; this.log = []; }
  start() { this.reset(); this.phase = 'ascent'; this.log.push('start'); return true; }
  /* position update: called every frame with (x, z) and the walker's trail progress */
  tick(dt, x, z) {
    const n = this.trail.nearest(x, z);
    if (this.phase === 'ascent') this.t += dt;
    if (n.d < 40) this.maxS = Math.max(this.maxS, n.s);
    for (const st of this.stations) {
      const s = st.s === 'end' ? this.trail.length : st.s; if (this.reached.has(st.id)) continue;
      if (n.d < 30 && Math.abs(n.s - s) < 30) { this.reached.add(st.id); this.splits[st.id] = this.t; this.score += 20; if (!this.p.stations.includes(st.id)) this.p.stations.push(st.id); this.log.push('station:' + st.id); }
    }
    return n;
  }
  /* proof the climb was on the mapped route: every earlier station reached before this one, none skipped */
  onFoot() { return !this.cable && this.stations.every(st => this.reached.has(st.id)); }
  summit(env, hour) {
    if (this.phase !== 'ascent') return null; this.phase = 'summit'; const secs = this.t, foot = this.onFoot(), medal = foot ? medalFor(secs) : 'ride';
    this.score += 200 + (foot ? { gold: 400, silver: 250, bronze: 120, finisher: 40 }[medal] : 0);
    const p = this.p; p.summits++; p.runs++; if (foot && (p.bestSecs == null || secs < p.bestSecs)) { p.bestSecs = secs; p.bestMedal = medal; }
    if (env && env.inCloud) p.cloudSummit = true; if (hour != null && hour < 7.5) p.dawnSummit = true;
    p.score += this.score; this.log.push('summit:' + medal); return { secs, medal, foot, score: this.score };
  }
  collectViewpoint(id) { if (this.photos.has(id)) return false; this.photos.add(id); this.score += 50; if (!this.p.viewpoints.includes(id)) this.p.viewpoints.push(id); return true; }
  photoDassie(id) { if (this.dassies.has(id)) return false; this.dassies.add(id); this.score += 30; this.p.dassies = Math.max(this.p.dassies, this.dassies.size); return true; }
  useCable() { this.cable = true; this.log.push('cable'); }
}
export const fmtTime = secs => { secs = Math.max(0, Math.round(secs)); return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'); };

/* compass: degrees clockwise from north for a heading yaw (our -z is north) */
export const compassDeg = yaw => (((Math.atan2(Math.sin(yaw), -Math.cos(yaw)) * 180 / Math.PI) % 360) + 360) % 360;
export const compassName = deg => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];

/* vegetation rule: nothing grows on the tread or its verge, nor on near-vertical rock */
export function plantAllowed(trail, x, z, slope, clear = 2.4) { return slope < 0.9 && trail.nearest(x, z).d > clear; }
