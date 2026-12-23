// Stand floating buildings on the ground, and give towers mapped without their podium the podium back. Some mapped buildings only describe their upper storeys (building:part with min_height) and nothing below; drawn as mapped they hang in the sky.
// A piece with nothing under most of it is brought down to whatever is below it, or to the ground. A thin slab with nothing below becomes a canopy on posts. Pieces that bridge a road or a path are left alone: those are real.
//   node tools/world/stand_buildings.mjs [--region X] [--check]     run after clear_roads.mjs; running it again changes nothing.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { inside } from './clear_roads.mjs';
const LOW = 1.2, THIN = 1.7;
function samples(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } const out = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = a + (c - a) * (i + .5) / 9, z = b + (d - b) * (j + .5) / 9; if (inside(p, x, z)) out.push([x, z]); } return out; }
export function crossed(p, roads) { for (const r of roads) { if (r.tunnel === 'yes') continue; const q = r.p; for (let i = 0; i + 3 < q.length; i += 2) { const L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), n = Math.max(1, Math.ceil(L / 15)); for (let k = 0; k <= n; k++) if (inside(p, q[i] + (q[i + 2] - q[i]) * k / n, q[i + 1] + (q[i + 3] - q[i + 1]) * k / n)) return true; } } return false; }
/* returns the new building, or the same object when nothing hangs */
export function stand(b, roads, others = []) {
  if (b.k === 'roof') return b; const parts = b.parts?.length ? b.parts : b.mh > LOW ? [b] : null; if (!parts || !parts.some(q => (q.mh || 0) > LOW)) return b;
  let changed = false; const done = [];
  for (const q of [...parts].sort((u, v) => (u.mh || 0) - (v.mh || 0))) {
    const mh = q.mh || 0; if (mh <= LOW) { done.push(q); continue; } const S = samples(q.p), under = S.map(([x, z]) => { let h = 0; for (const o of [...done, ...others]) if (inside(o.p, x, z)) h = Math.max(h, Math.min(mh, o.h)); return h; });
    if (!S.length || under.filter(h => h >= mh - 1.5).length >= S.length * .35 || crossed(q.p, roads)) { done.push(q); continue; }
    changed = true; const down = [...under].sort((u, v) => u - v)[Math.floor(S.length * .6)];   // the level under most of it, not under one corner
    if (q.h - mh <= THIN && q.h <= 12 && !down) { if (parts.length === 1) { const { mh: _, parts: __, ...o } = { ...b, h: q.h, k: 'roof', p: q.p }; return o; } continue; }
    const o = { ...q }; if (down > LOW) o.mh = Math.floor(down * 10) / 10; else delete o.mh; done.push(o);
  }
  if (!changed) return b; if (!b.parts?.length) return done[0] || b; if (!done.length) { const { parts: _, mh: __, ...o } = b; return { ...o, k: 'roof' }; }
  return { ...b, parts: done };
}
const CAR = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|road)(_link)?$/, ring = p => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(a) / 200; };
/* Only the pieces of a building are drawn. Where the map gives a tower but not the mall it stands on, the outline itself becomes the missing body. Not for roofs, and not for stations (their outline is mostly platforms) or where a street runs through: that is a yard, not a building. */
export function body(b, roads = []) {
  if (!b.parts?.length || b.k === 'roof' || b.k === 'train_station' || b.parts.some(q => q.body)) return b; const A = ring(b.p); if (A < 150) return b;
  const S = samples(b.p), low = b.parts.filter(q => !(q.mh > LOW)), bare = S.filter(([x, z]) => !low.some(q => inside(q.p, x, z))).length / (S.length || 1); if (bare < .5 || bare * A < 150) return b;
  if (crossed(b.p, roads.filter(r => CAR.test(r.c) && !r.tunnel))) return b;
  const top = Math.max(...b.parts.map(q => q.h)), feet = b.parts.map(q => q.mh || 0).filter(m => m > LOW), tops = b.parts.map(q => q.h); let h = !low.length && feet.length ? Math.min(...feet) : Math.min(12, b.h < top - 1 ? b.h : 12, ...tops, ...feet); h = Math.max(3.5, h);   // pieces that all start in the air rest on it; a crown on a tower says nothing about the podium
  if (tops.some(t => Math.abs(t - h) < .15)) h = +(h - .3).toFixed(1);   // two roofs at one height would flicker
  return { ...b, parts: [...b.parts, { id: b.id, h, hs: 'inferred', p: b.p, body: 1 }] };
}
/* a piece brought down can leave another without support, so repeat until nothing hangs */
export function standTile(t) { let n = 0; for (let i = 0; i < 6; i++) { const k = pass(t); if (!k) break; n += k; } return n; }
function pass(t) {
  let n = 0; const box = b => { let a = 1e9, c = -1e9, z = 1e9, d = -1e9; for (let i = 0; i < b.p.length; i += 2) { a = Math.min(a, b.p[i]); c = Math.max(c, b.p[i]); z = Math.min(z, b.p[i + 1]); d = Math.max(d, b.p[i + 1]); } return [a, z, c, d]; }, solid = q => q.parts?.length ? q.parts.filter(p => !(p.mh > LOW)) : q.mh > LOW ? [] : [q];
  t.buildings = (t.buildings || []).map(b => { const o = body(b, t.roads); if (o !== b) n++; return o; });   // bodies first: a tower then has something to stand on
  t.buildings = (t.buildings || []).map(b => { if (!(b.mh > LOW) && !b.parts?.some(q => q.mh > LOW)) return b; const m = box(b), near = t.buildings.filter(o => { if (o === b) return false; const q = box(o); return q[0] < m[2] && q[2] > m[0] && q[1] < m[3] && q[3] > m[1]; }).flatMap(solid), o = stand(b, t.roads || [], near); if (o !== b) n++; return o; }); return n;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), mp = path.join(root, 'data/world/za/manifest.json'), man = JSON.parse(fs.readFileSync(mp)), check = process.argv.includes('--check'), i = process.argv.indexOf('--region'); let left = 0;
  for (const region of i < 0 ? ['capetown', 'durban', 'johannesburg'] : [process.argv[i + 1]]) { let n = 0; for (const e of Object.values(man.regions[region].tiles)) { const f = path.join(root, 'data/world/za', e.file), t = JSON.parse(fs.readFileSync(f)), k = standTile(t); if (!k) continue; n += k; if (!check) { const s = JSON.stringify(t); fs.writeFileSync(f, s); e.sha256 = crypto.createHash('sha256').update(s).digest('hex'); if (e.bytes) e.bytes = Buffer.byteLength(s); } } left += n; console.log(region, n, check ? 'buildings hang in the air or miss their body' : 'buildings mended'); }
  if (check) process.exit(left ? 1 : 0); fs.writeFileSync(mp, JSON.stringify(man, null, 1));
}
