/* Draw a shape: an outline drawn by hand becomes a solid, either spun round an axis (a vase, a wheel, a chess piece) or pushed out (a sign, a gear, an arch).
   The result is an ordinary generated object: its sliders stay editable, and the drawing itself can be opened again and changed. */
const COMMON = `
function read(data) {
  if (!data || !data.length) throw new Error("Draw an outline first.");
  let text = ""; for (let i = 0; i < data.length; i++) text += String.fromCharCode(data[i]);
  const doc = JSON.parse(text), f = doc.p || [], pts = []; for (let i = 0; i + 1 < f.length; i += 2) pts.push([f[i], f[i + 1]]);
  if (pts.length < 2) throw new Error("The outline needs at least 2 points."); return { pts, closed: !!doc.closed };
}
function smooth(pts, closed, n) {
  if (n < 1 || pts.length < 3) return pts; const out = [], N = pts.length, at = i => closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))], segs = closed ? N : N - 1, steps = 1 << n;
  for (let i = 0; i < segs; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let s = 0; s < steps; s++) { const t = s / steps, q = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([q(0), q(1)]); } }
  if (!closed) out.push(pts[N - 1]); return out;
}
function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
function clip(poly) {
  const id = poly.map((_, i) => i), out = [], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (area(poly) < 0) id.reverse();
  let guard = poly.length * poly.length + 10;
  while (id.length > 3 && guard-- > 0) { let cut = false; for (let i = 0; i < id.length; i++) { const l = id.length, A = poly[id[(i + l - 1) % l]], B = poly[id[i]], C = poly[id[(i + 1) % l]], t = turn(A, B, C); if (t < 0) continue; if (t > 1e-12) { let inside = false; for (const k of id) { const P = poly[k]; if (P === A || P === B || P === C) continue; if (turn(A, B, P) >= 0 && turn(B, C, P) >= 0 && turn(C, A, P) >= 0) { inside = true; break; } } if (inside) continue; out.push([id[(i + l - 1) % l], id[i], id[(i + 1) % l]]); } id.splice(i, 1); cut = true; break; } if (!cut) break; }
  if (id.length === 3) out.push([id[0], id[1], id[2]]); return out;
}
function builder() {
  const V = [], N = [], U = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const tri = (a, b, c, na, nb, nc, ua, ub, uc) => { if (len(cross(sub(b, a), sub(c, a))) < 1e-12) return; V.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); U.push(...ua, ...ub, ...uc); };
  return {
    sheet(rows, wrapRow, wrapCol) {
      const R = rows.length, C = rows[0].length, fr = wrapRow ? R : R - 1, fc = wrapCol ? C : C - 1, F = [];
      for (let r = 0; r < fr; r++) for (let c = 0; c < fc; c++) { const a = rows[r][c], b = rows[r][(c + 1) % C], d = rows[(r + 1) % R][c], e = rows[(r + 1) % R][(c + 1) % C]; F.push(unit(cross(sub(e, a), sub(d, b)))); }
      const nor = (r, c, dr, dc) => { const me = F[r * fc + c], s = [0, 0, 0]; for (const y of [0, dr]) for (const x of [0, dc]) { let q = r + y, w = c + x; if (wrapRow) q = (q + fr) % fr; if (wrapCol) w = (w + fc) % fc; if (q < 0 || w < 0 || q >= fr || w >= fc) continue; const f = F[q * fc + w]; if (me[0] * f[0] + me[1] * f[1] + me[2] * f[2] > 0.77) { s[0] += f[0]; s[1] += f[1]; s[2] += f[2]; } } return unit(s); };
      for (let r = 0; r < fr; r++) for (let c = 0; c < fc; c++) { const a = rows[r][c], b = rows[r][(c + 1) % C], d = rows[(r + 1) % R][c], e = rows[(r + 1) % R][(c + 1) % C], na = nor(r, c, -1, -1), nb = nor(r, c, -1, 1), nd = nor(r, c, 1, -1), ne = nor(r, c, 1, 1), ua = [c / fc, r / fr], ub = [(c + 1) / fc, r / fr], ud = [c / fc, (r + 1) / fr], ue = [(c + 1) / fc, (r + 1) / fr]; tri(a, b, e, na, nb, ne, ua, ub, ue); tri(a, e, d, na, ne, nd, ua, ue, ud); }
    },
    cap(flat, pts, flip) { for (const t of clip(flat)) { const q = flip ? [t[0], t[2], t[1]] : t, a = pts[q[0]], b = pts[q[1]], c = pts[q[2]], n = unit(cross(sub(b, a), sub(c, a))); tri(a, b, c, n, n, n, flat[q[0]], flat[q[1]], flat[q[2]]); } },
    done(g) { let v = 0; for (let i = 0; i < V.length; i += 9) v += V[i] * (V[i + 4] * V[i + 8] - V[i + 5] * V[i + 7]) + V[i + 1] * (V[i + 5] * V[i + 6] - V[i + 3] * V[i + 8]) + V[i + 2] * (V[i + 3] * V[i + 7] - V[i + 4] * V[i + 6]); if (!V.length) throw new Error("That outline makes no surface. Draw it wider."); if (v < 0) for (let i = 0; i < V.length; i += 9) for (const A of [V, N]) for (let k = 0; k < 3; k++) { const t = A[i + 3 + k]; A[i + 3 + k] = A[i + 6 + k]; A[i + 6 + k] = t; } if (v < 0) for (let i = 0; i < U.length; i += 6) for (let k = 0; k < 2; k++) { const t = U[i + 2 + k]; U[i + 2 + k] = U[i + 4 + k]; U[i + 4 + k] = t; } if (v < 0) for (let i = 0; i < N.length; i++) N[i] = -N[i]; g.mesh({ vertices: V, normals: N, uvs: U, material: "drawn" }); }
  };
}
`;
const P = (k, label, min, max, def, step) => ({k, label, t: 'r', min, max, def, step}), code = list => 'export const params = ' + JSON.stringify(list.map(({t, ...p}) => p)) + ';\n';
const SPIN = [P('angle', 'Turn °', 10, 360, 360, 1), P('steps', 'Smoothness around', 3, 128, 64, 1), P('soft', 'Smooth outline', 0, 3, 2, 1), P('twist', 'Twist °', -360, 360, 0, 1), P('flutes', 'Flutes', 0, 40, 0, 1), P('depth', 'Flute depth', 0, .3, .08, .01)];
const PUSH = [P('thick', 'Thickness', .02, 4, .4, .01), P('bevel', 'Rounded edge', 0, .2, .03, .005), P('soft', 'Smooth outline', 0, 3, 0, 1), P('twist', 'Twist °', -360, 360, 0, 1), P('taper', 'End size', .05, 2, 1, .01), P('bend', 'Bend °', -180, 180, 0, 1)];
const SPIN_CODE = code(SPIN) + COMMON + `
export default function create({ geometry, params, data }) {
  const doc = read(data), prof = smooth(doc.pts, doc.closed, params.soft | 0).map(p => [Math.max(0, p[0]), p[1]]), full = params.angle >= 359.5, n = Math.max(3, Math.round(params.steps)), b = builder(), rows = [];
  const lo = Math.min(...prof.map(p => p[1])), hi = Math.max(...prof.map(p => p[1])), tall = hi - lo || 1;
  const put = (p, t) => { const a = t * params.angle * Math.PI / 180 + (p[1] - lo) / tall * params.twist * Math.PI / 180, r = p[0] * (params.flutes ? 1 - params.depth * (0.5 + 0.5 * Math.cos(t * params.angle * Math.PI / 180 * Math.round(params.flutes))) : 1); return [Math.cos(a) * r, p[1] - lo, Math.sin(a) * r]; };
  const count = params.flutes ? Math.max(n, Math.round(params.flutes) * 8) : n;
  for (let i = 0; i < (full ? count : count + 1); i++) rows.push(prof.map(p => put(p, i / count)));
  b.sheet(rows, full, doc.closed);
  if (!full) { const flat = doc.closed ? prof : [...prof, [0, prof[prof.length - 1][1]], [0, prof[0][1]]], wind = area(flat) < 0; b.cap(flat, flat.map(p => put(p, 0)), wind !== true); b.cap(flat, flat.map(p => put(p, 1)), wind === true); }
  const g = geometry.group("Drawn shape"); b.done(g); return g;
}`;
const PUSH_CODE = code(PUSH) + COMMON + `
export default function create({ geometry, params, data }) {
  const doc = read(data); let out = smooth(doc.pts, true, params.soft | 0); if (out.length < 3) throw new Error("The outline needs at least 3 points."); if (area(out) < 0) out = out.slice().reverse();
  const N = out.length, xs = out.map(p => p[0]), ys = out.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, lo = Math.min(...ys), cy = (lo + Math.max(...ys)) / 2, T = params.thick, bv = Math.min(params.bevel, T * 0.45);
  const inset = d => out.map((p, i) => { const a = out[(i + N - 1) % N], c = out[(i + 1) % N], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1, n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv], k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) / k * d, p[1] + (n1[1] + n2[1]) / k * d]; });
  const levels = []; if (bv > 0.001) for (const q of [0, 0.5, 1]) levels.push([bv * (1 - Math.sin(q * Math.PI / 2)), bv * (1 - Math.cos(q * Math.PI / 2))]); else levels.push([0, 0]);
  const mid = Math.max(1, Math.min(48, Math.ceil(Math.max(Math.abs(params.twist) / 8, Math.abs(params.bend) / 8, 1)))), from = levels[levels.length - 1][1]; for (let i = 1; i <= mid; i++) levels.push([0, from + (T - 2 * from) * i / mid]); for (let i = levels.length - mid - 2; i >= 0; i--) levels.push([levels[i][0], T - levels[i][1]]);
  const bend = params.bend * Math.PI / 180, place = (p, z) => { const t = z / T, a = params.twist * Math.PI / 180 * t, s = 1 + (params.taper - 1) * t; let x = (p[0] - cx) * s, y = (p[1] - cy) * s; const X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a); let Z = z - T / 2, W = X; if (Math.abs(bend) > 0.01) { const R = T / bend, q = (t - 0.5) * bend; W = R - (R - X) * Math.cos(q); Z = (R - X) * Math.sin(q); } return [W, Y + cy - lo, Z]; };
  const b = builder(), rows = levels.map(l => inset(l[0]).map(p => place(p, l[1]))); b.sheet(rows, false, true);
  b.cap(out, rows[0], true); b.cap(out, rows[rows.length - 1], false);
  const g = geometry.group("Drawn shape"); b.done(g); return g;
}`;
const star = (n, a, b) => Array.from({length: n * 2}, (_, i) => { const r = i % 2 ? b : a, t = i / (n * 2) * Math.PI * 2 + Math.PI / 2; return [Math.cos(t) * r, 1 + Math.sin(t) * r]; });
export const READY = {
  spin: {Vase: [[0, 0], [.42, 0], [.62, .5], [.55, 1.05], [.26, 1.5], [.4, 1.8], [.34, 1.8], [.2, 1.5], [.48, 1.02], [.54, .5], [.36, .08], [0, .08]], Goblet: [[0, 0], [.5, 0], [.48, .06], [.08, .14], [.07, .8], [.34, .98], [.5, 1.4], [.44, 1.85], [.4, 1.85], [.45, 1.4], [.3, 1.06], [0, .95]], 'Chess pawn': [[0, 0], [.45, 0], [.45, .16], [.34, .24], [.2, .45], [.14, .9], [.3, 1], [.16, 1.08], [.3, 1.3], [.22, 1.55], [0, 1.64]], Wheel: [[.45, .7], [.95, .7], [1, .8], [1, 1.2], [.95, 1.3], [.45, 1.3]], Lampshade: [[.35, 1.5], [.7, .5], [.67, .5], [.32, 1.5]]},
  push: {Star: star(5, .95, .4), Heart: Array.from({length: 40}, (_, i) => { const t = i / 40 * Math.PI * 2; return [Math.sin(t) ** 3 * .9, 1.05 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18]; }), Arch: [[-.9, .1], [-.55, .1], [-.55, 1], [-.4, 1.35], [0, 1.52], [.4, 1.35], [.55, 1], [.55, .1], [.9, .1], [.9, 1.1], [.62, 1.65], [0, 1.9], [-.62, 1.65], [-.9, 1.1]], Bolt: [[.2, 1.95], [-.55, .9], [-.08, .9], [-.25, .05], [.55, 1.15], [.08, 1.15]], Arrow: [[-.9, .75], [.1, .75], [.1, .35], [.95, 1], [.1, 1.65], [.1, 1.25], [-.9, 1.25]], Gear: Array.from({length: 48}, (_, i) => { const r = i % 4 < 2 ? .95 : .72, t = i / 48 * Math.PI * 2; return [Math.cos(t) * r, 1 + Math.sin(t) * r]; })}
};
const num = v => +(+v).toFixed(4);
/* points are [x, y] in metres, y up; for a spin, x is the distance from the axis */
export function shapeDoc(kind, points, {closed = false, name} = {}) {
  if (kind !== 'spin' && kind !== 'push') throw Error('A drawn shape is "spin" or "push".');
  if (!Array.isArray(points) || points.length < (kind === 'spin' ? 2 : 3) || points.length > 300) throw Error('An outline needs ' + (kind === 'spin' ? 2 : 3) + ' to 300 points.');
  const flat = points.flatMap(p => [num(p[0]), num(p[1])]); if (!flat.every(Number.isFinite)) throw Error('Every point needs two numbers.');
  return {n0form: 1, id: 'me.drawn-' + kind, name: name || (kind === 'spin' ? 'Spun shape' : 'Pushed shape'), version: '1.0.0', apiVersion: 1, author: 'me', licence: 'CC0-1.0', seed: 1, params: kind === 'spin' ? SPIN : PUSH, code: kind === 'spin' ? SPIN_CODE : PUSH_CODE, data: btoa(JSON.stringify({p: flat, closed: kind === 'push' || !!closed}))};
}
export function readShape(recipe) { const m = /^me\.drawn-(spin|push)$/.exec(recipe?.id || ''); if (!m || !recipe.data) return null; try { const d = JSON.parse(atob(typeof recipe.data === 'string' ? recipe.data : String.fromCharCode(...recipe.data))), points = []; for (let i = 0; i + 1 < d.p.length; i += 2) points.push([d.p[i], d.p[i + 1]]); return {kind: m[1], points, closed: !!d.closed}; } catch (e) { return null; } }

/* the drawing sheet. make(doc) adds an object, change(doc) updates the one that was opened; both resolve to true when it worked */
export function openDrawSheet({make, change, start, toast}) {
  document.querySelector('dialog.draw-sheet')?.remove();
  let kind = start?.kind || 'spin', pts = start ? start.points.map(p => [...p]) : READY.spin.Vase.map(p => [...p]), closed = !!start?.closed && kind === 'spin', drag = -1, moved = false; const past = [];
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }, b = (text, fn) => { const e = h('button', '', text); e.type = 'button'; e.addEventListener('click', fn); return e; };
  const d = h('dialog', 'draw-sheet'); d.setAttribute('aria-label', 'Draw a shape'); const head = h('div', 'draw-row'), how = h('div', 'draw-row'), ready = h('div', 'draw-row draw-ready'), pad = h('canvas', 'draw-pad'), note = h('p', 'draw-note'), foot = h('div', 'draw-row draw-foot');
  pad.tabIndex = 0; pad.setAttribute('role', 'application');
  const keep = () => { past.push(JSON.stringify([kind, closed, pts])); if (past.length > 60) past.shift(); };
  const spin = b('Spin it', () => pick('spin')), push = b('Push it out', () => pick('push')), loop = b('Close the loop', () => { keep(); closed = !closed; paint(); }), back = b('Undo', () => { const s = past.pop(); if (s) { [kind, closed, pts] = JSON.parse(s); buttons(); paint(); } }), clear = b('Clear', () => { keep(); pts = []; paint(); });
  const go = b(start ? 'Update shape' : 'Add to scene', async () => { let doc; try { doc = shapeDoc(kind, pts, {closed}); } catch (e) { note.textContent = e.message; return; } go.disabled = true; const done = await (start && start.kind === kind ? change : make)(doc); go.disabled = false; if (done) d.close(); else note.textContent = 'That outline could not be built. Check that its lines do not cross.'; }); go.className = 'primary';
  head.append(spin, push); how.append(loop, back, clear); foot.append(b('Cancel', () => d.close()), go); d.append(head, ready, pad, note, how, foot); document.body.append(d);
  function pick(k) { if (k === kind) return; keep(); kind = k; closed = false; pts = Object.values(READY[k])[0].map(p => [...p]); buttons(); paint(); }
  function buttons() { spin.setAttribute('aria-pressed', kind === 'spin'); push.setAttribute('aria-pressed', kind === 'push'); loop.hidden = kind !== 'spin'; ready.replaceChildren(...Object.entries(READY[kind]).map(([n, p]) => b(n, () => { keep(); pts = p.map(q => [...q]); closed = n === 'Wheel' || n === 'Lampshade'; paint(); }))); }
  /* 2.2 m high; the axis is in the middle */
  const box = () => { const r = pad.getBoundingClientRect(), s = Math.min(r.width / 2.4, r.height / 2.2); return {r, s, x: r.width / 2, y: r.height - .1 * s}; }, to = p => { const q = box(); return [q.x + p[0] * q.s, q.y - p[1] * q.s]; }, from = e => { const q = box(); let x = (e.clientX - q.r.left - q.x) / q.s, y = (q.y - (e.clientY - q.r.top)) / q.s; if (kind === 'spin') { x = Math.abs(x) < .05 ? 0 : Math.max(0, x); } return [num(Math.max(-1.2, Math.min(1.2, x))), num(Math.max(0, Math.min(2.1, y)))]; };
  function paint() {
    const {r} = box(), k = Math.min(2, devicePixelRatio || 1); if (!r.width) return; pad.width = r.width * k; pad.height = r.height * k; const g = pad.getContext('2d'); g.scale(k, k); g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, r.width, r.height); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.07)'; g.beginPath(); for (let i = -12; i <= 12; i++) { const [x] = to([i / 10, 0]); g.moveTo(x, 0); g.lineTo(x, r.height); } for (let i = 0; i <= 21; i++) { const [, y] = to([0, i / 10]); g.moveTo(0, y); g.lineTo(r.width, y); } g.stroke();
    if (kind === 'spin') { g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([6, 6]); g.beginPath(); const [x] = to([0, 0]); g.moveTo(x, 0); g.lineTo(x, r.height); g.stroke(); g.setLineDash([]); }
    const line = m => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = to([p[0] * m, p[1]]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (kind === 'push' || closed) g.closePath(); };
    if (pts.length > 1) { if (kind === 'spin') { line(-1); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.stroke(); } line(1); if (kind === 'push') { g.fillStyle = 'rgba(255,255,255,.1)'; g.fill(); } g.strokeStyle = '#f2efe9'; g.lineWidth = 2.5; g.stroke(); }
    pts.forEach((p, i) => { const [x, y] = to(p); g.beginPath(); g.arc(x, y, i === drag ? 9 : 6, 0, 7); g.fillStyle = i === drag ? '#ffb27a' : '#f2efe9'; g.fill(); g.strokeStyle = '#0c0c0c'; g.lineWidth = 2; g.stroke(); });
    loop.setAttribute('aria-pressed', closed); back.disabled = !past.length; go.disabled = pts.length < (kind === 'spin' ? 2 : 3);
    note.textContent = pts.length ? 'Tap to add a point, drag to move one, tap a point to remove it.' : 'Tap to place the first point.'; pad.setAttribute('aria-label', `Outline with ${pts.length} points`);
  }
  const near = e => { const {r} = box(); let best = -1, m = 22; pts.forEach((p, i) => { const [x, y] = to(p), q = Math.hypot(x - (e.clientX - r.left), y - (e.clientY - r.top)); if (q < m) { m = q; best = i; } }); return best; };
  /* a tap on a line puts the point into that line; anywhere else it continues the outline */
  const add = (e, p) => { const {r} = box(), X = e.clientX - r.left, Y = e.clientY - r.top, n = pts.length, loops = kind === 'push' || closed; let at = n, m = 14; for (let i = 0; i < (loops ? n : n - 1); i++) { const [ax, ay] = to(pts[i]), [bx, by] = to(pts[(i + 1) % n]), l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / l)), q = Math.hypot(ax + t * (bx - ax) - X, ay + t * (by - ay) - Y); if (q < m) { m = q; at = i + 1; } } pts.splice(at, 0, p); return at; };
  let fresh = false; pad.addEventListener('pointerdown', e => { e.preventDefault(); keep(); pad.setPointerCapture(e.pointerId); drag = near(e); moved = false; fresh = drag < 0; if (fresh) { if (pts.length >= 300) { drag = -1; return; } drag = add(e, from(e)); } paint(); });
  pad.addEventListener('pointermove', e => { if (drag < 0) return; const p = from(e); if (!moved && Math.hypot(p[0] - pts[drag][0], p[1] - pts[drag][1]) < .03) return; moved = true; pts[drag] = p; paint(); });
  const up = () => { if (drag >= 0 && !moved && !fresh) pts.splice(drag, 1); drag = -1; paint(); }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', () => { drag = -1; paint(); });
  const ro = new ResizeObserver(paint); ro.observe(pad); d.addEventListener('close', () => { ro.disconnect(); d.remove(); }); buttons(); d.showModal(); paint();
  return {get points() { return pts; }, get kind() { return kind; }, el: d};
}
