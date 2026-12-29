/* Living pictures on a board. A picture saved from the Living page carries its whole life; here it goes on, and two that touch trade colour and movement
   through their own logs, so each stays a life that can be replayed. Where they are is kept on this device, not in the board file. */
import { unpack, fromPNG, pack } from '../living/file.js'; import { step, touch, remember, snapshot } from '../living/core.js'; import { createSkin, PALETTES } from '../living/skin.js';
export const livesIn = b => b && b[0] === 0x89 && !!fromPNG(b);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), str = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
/* where two boxes meet: the side of a that faces b and the stretch they share, in board units. null when they are apart */
export function edge(a, b, near) {
  const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w), y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h), gx = x0 - x1, gy = y0 - y1; if (gx > near || gy > near || a.r || b.r) return null;
  if (gx > gy) return y1 - y0 < 4 ? null : { across: true, at: (x0 + x1) / 2, from: y0, to: y1, dir: a.x + a.w / 2 < b.x + b.w / 2 ? 1 : -1 }; return x1 - x0 < 4 ? null : { across: false, at: (y0 + y1) / 2, from: x0, to: x1, dir: a.y + a.h / 2 < b.y + b.h / 2 ? 1 : -1 };
}
/* the first full place on the way in from the edge, and how much is there */
export function reach(L, out, o, e, along, sign) { const p = e.from + (e.to - e.from) * along; let u = e.across ? (e.at - o.x) / o.w : (p - o.x) / o.w, v = e.across ? (p - o.y) / o.h : (e.at - o.y) / o.h; const k = 1.5 / (e.across ? L.W : L.H); for (let n = 0; n < 90; n++) { const x = Math.floor(u * L.W), y = Math.floor(v * L.H); if (x > 0 && y > 0 && x < L.W - 1 && y < L.H - 1 && L.mask[y * L.W + x]) return { x: x + .5, y: y + .5, d: out[(y * L.W + x) * 4] }; if (e.across) u += k * sign; else v += k * sign; } return null; }
const store = async (mode, fn) => { const db = await (store.p ||= new Promise((ok, no) => { const q = indexedDB.open('n0ise-board-lives', 1); q.onupgradeneeded = () => q.result.createObjectStore('l'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); })), t = db.transaction('l', mode), r = fn(t.objectStore('l')); return new Promise((ok, no) => { t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
export function createAlive({ now, said }) {
  const lives = new Map(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let skin = null, raf = 0, last = 0, tick = 0, told = false, due = 0;
  const api = { running: !calm, count: () => lives.size, picture: h => { const l = lives.get(h); return l && l.cv; }, meet, lives,
    async wake(h, bytes) { if (lives.has(h)) return; lives.set(h, { cv: null }); try { let kept = null; try { kept = await store('readonly', s => s.get(h)); } catch (e) { /* private window */ } let l; try { l = await unpack(kept || fromPNG(bytes)); } catch (e) { l = await unpack(fromPNG(bytes)); }
      skin ||= createSkin(); if (!skin.ok) { lives.delete(h); return; } const { W, H } = l.L, k = 720 / Math.max(W, H); const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); const o = { ...l, out: new Float32Array(l.L.N * 4), cv, g: cv.getContext('2d'), owe: calm ? 0 : Math.min(6000, Math.floor((Date.now() - l.seen) / 1000)) }; lives.set(h, o); draw(o); const c = now(); if (c) c.view.invalidate(); if (!raf) raf = requestAnimationFrame(frame); } catch (e) { lives.delete(h); } },
    async keep() { for (const [h, l] of lives) if (l.L) try { const b = await pack(l); await store('readwrite', s => s.put(b, h)); } catch (e) { /* not kept */ } } };
  const draw = l => { l.L.rule.paint(l.L, l.out); l.g.drawImage(skin.draw(l.out, l.L.W, l.L.H, l.cv.width, l.cv.height, l.look), 0, 0); };
  function meet(A, B, a, b) { const e = edge(a, b, Math.min(a.w, a.h, b.w, b.h) * .06); if (!e) return false; const along = ((tick * 0.381966) % 1 + 1) % 1, p = reach(A.L, A.out, a, e, along, -e.dir), q = reach(B.L, B.out, b, e, along, e.dir); if (!p || !q) return true; if (p.d > .3) touch(B.L, q.x, q.y); if (q.d > .3) touch(A.L, p.x, p.y);
    const pal = l => ({ ...PALETTES.bone, ...(PALETTES[l.look.palette] || {}), ...(l.look.colours || {}) }), pa = pal(A), pb = pal(B); for (const [me, mine, theirs] of [[A, pa, pb], [B, pb, pa]]) { const c = { ...(me.look.colours || {}) }; me.start ||= mine; for (const k of ['mid', 'high', 'spark']) { const m = hex(mine[k]), t = hex(theirs[k]), s = hex(me.start[k]); c[k] = str(m.map((v, i) => { const n = v + (t[i] - v) * .03, d = n - s[i], lim = Math.abs(t[i] - s[i]) * .5 + 1; return Math.max(0, Math.min(255, s[i] + Math.max(-lim, Math.min(lim, d)))); })); } me.look.colours = c; }
    if (!told) { told = true; said('They touch. Colour and movement cross over.'); } return true; }
  function frame(t) {
    raf = requestAnimationFrame(frame); const c = now(); if (!c || document.hidden || !api.running || !lives.size) { last = t; return; } if (t - last < 30) return; due = Math.min(4, due + (t - last) * .06); last = t; tick++; const seen = [], T = performance.now(); for (const id of c.view.visible || []) { const o = c.board.objects[id], l = o && o.type === 'image' && lives.get(o.asset); if (l && l.L) seen.push([l, o]); } if (!seen.length) return;
    const each = new Set(seen.map(s => s[0])), n = Math.floor(due); due -= n; for (const l of each) { for (let i = 0; i < n + (l.owe > 0 ? 3 : 0) && performance.now() - T < 14; i++) { step(l.L); if (i >= n) l.owe--; if (l.L.tick >= l.M.next) { l.L.rule.paint(l.L, l.out); remember(l.L, l.M, l.out); } } }
    if (tick % 8 === 0) for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) if (seen[i][0] !== seen[j][0]) meet(seen[i][0], seen[j][0], seen[i][1], seen[j][1]);
    for (const l of each) draw(l); c.view.invalidate();
  }
  addEventListener('pagehide', () => api.keep()); document.addEventListener('visibilitychange', () => { if (document.hidden) api.keep(); }); return api;
}
