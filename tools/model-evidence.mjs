// Scale evidence on the kitchen example: one change to a shared definition updates every instance, a local material override survives,
// and what the instancing and the model cache save. Prints a table; exits non-zero if a claim fails.
//   node tools/model-evidence.mjs
import { EXAMPLES } from '../src/model/examples.js';
import { evaluate } from '../src/model/eval.js';
import { toGLB } from '../src/model/export.js';
import { model, cacheStats } from '../src/model/agent.js';

const src = EXAMPLES.find(e => e.id === 'kitchen').script;
const ms = f => { const t = performance.now(); const r = f(); return [performance.now() - t, r]; };
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const fails = []; const check = (c, m) => { if (!c) fails.push(m); };
const frame = (r, n) => r.parts.find(p => p.name.endsWith(n + '.frame'));

const cold = [], r0 = (() => { let r; for (let i = 0; i < 7; i++) { const [t, x] = ms(() => evaluate(src)); cold.push(t); r = x; } return r; })();
check(r0.ok, 'kitchen builds');
const uniq = new Set(r0.parts.map(p => p.local || p.mesh)).size;
const tris = r0.parts.reduce((t, p) => t + p.mesh.idx.length / 3, 0);

// 1. one linked change: the chair's leg thickness, defined once
const changed = src.replace('assembly chair(width = 0.44, leg = 0.04', 'assembly chair(width = 0.44, leg = 0.07');
check(changed !== src, 'edit applied');
const upd = [], r1 = (() => { let r; for (let i = 0; i < 7; i++) { const [t, x] = ms(() => evaluate(changed)); upd.push(t); r = x; } return r; })();
const vol = m => { let v = 0; for (let i = 0; i < m.idx.length; i += 3) { const a = m.idx[i] * 3, b = m.idx[i + 1] * 3, c = m.idx[i + 2] * 3, P = m.pos; v += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6; } return v; };
const wid = (r, n) => +(Math.abs(vol(frame(r, n).mesh)) * 1000).toFixed(3);
const before = [1, 2, 3, 4].map(i => wid(r0, 'chair_' + i)), after = [1, 2, 3, 4].map(i => wid(r1, 'chair_' + i));
check(after.every((a, i) => a > before[i] * 1.5), 'all four chairs got thicker legs from the one edit');

// 2. a local override on one instance survives the linked change
const withOverride = s => s + '\nchair_2 = chair_2 | mat("red chair", "#a33")\n';
const o0 = evaluate(withOverride(src)), o1 = evaluate(withOverride(changed));
const mats = (r, n) => new Set(r.parts.filter(p => p.name.includes(n + '.')).flatMap(p => p.materials || [])).size;
const named = (r, n) => r.parts.filter(p => p.name.includes(n + '.')).map(p => (r.materials[p.mesh.mat[0]] || {}).name).join(',');
check(o0.ok && o1.ok, 'override builds before and after');
const redBefore = /red chair/.test(named(o0, 'chair_2')), redAfter = /red chair/.test(named(o1, 'chair_2')), othersKeep = !/red chair/.test(named(o1, 'chair_1'));
check(redBefore && redAfter && othersKeep, 'override survives the linked change and stays on chair_2 only');
check(o1.parts.length === o0.parts.length, 'same parts after the change');

// 3. what sharing saves: the same kitchen with every chair and stool made slightly different, so nothing can be shared
let unshared = src; for (let i = 1; i <= 4; i++) unshared = unshared.replace(`chair_${i} = chair()`, `chair_${i} = chair(width = ${0.44 + i * 0.001})`);
unshared = unshared.replace('stools = map(range(3), place_stool)', 'stools = map(range(3), place_stool)').replace('fn place_stool(i) = stool()', 'fn place_stool(i) = stool(h = 0.66 + i * 0.001)');
const uns = [], ru = (() => { let r; for (let i = 0; i < 7; i++) { const [t, x] = ms(() => evaluate(unshared)); uns.push(t); r = x; } return r; })();
const uniqU = new Set(ru.parts.map(p => p.local || p.mesh)).size;
// 4. cache and export
const m1 = ms(() => model(src))[0], m2 = ms(() => model(src))[0];
const [gT, glb] = ms(() => toGLB(r0));
const rows = [['Same kitchen, nothing shared (median of 7)', median(uns)], ['Cold build (median of 7)', median(cold)], ['Linked change, rebuild (median of 7)', median(upd)], ['Same script again, agent cache', m2], ['First agent build', m1], ['GLB export', gT]];
console.log('kitchen example, node ' + process.version + ', ' + process.platform + ' ' + process.arch + ' (timings on this machine only)');
for (const [k, v] of rows) console.log(k.padEnd(42), v.toFixed(1).padStart(8), 'ms');
console.log('parts', r0.parts.length, '| unique meshes built', uniq, '(' + uniqU + ' when nothing is shared)', '| triangles', tris.toLocaleString(), '| GLB', (glb.byteLength || glb.length).toLocaleString(), 'bytes');
console.log('chair frame volume (litres) before', before.join(' '), '-> after', after.join(' '));
console.log('override survives:', redBefore && redAfter && othersKeep, '| cache', JSON.stringify(cacheStats));
check(uniq < uniqU, 'sharing builds fewer meshes'); check(uniq < r0.parts.length, 'instances share geometry');
if (fails.length) { console.error('FAILED:', fails.join('; ')); process.exit(1); }
