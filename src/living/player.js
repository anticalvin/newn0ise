/* Keeps one life going in a canvas: 60 moments a second whatever the screen does, touch, catching up after time away, and a still picture when motion is unwanted. */
import {step, touch, tell, remember} from './core.js'; import {PEN, DOT} from './rules/brushes.js';
export const TICKS = 60, AWAY = 6000;
export const awayTicks = seen => Math.max(0, Math.min(AWAY, Math.floor((Date.now() - seen) / 1000)));
export function createPlayer({canvas, skin, live, senses, onFrame = () => {}, budget = 11}) {
  const ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let out = new Float32Array(live.L.N * 4), raf = 0, last = 0, due = 0, owe = 0, dirty = true, left = 0;
  const P = {live, running: !calm.matches, cut: false, pen: {kind: 0, size: 9}, choose: null, onStroke: null, get owe() { return owe; }, calm: calm.matches,
    set(l) { P.live = l; out = new Float32Array(l.L.N * 4); due = owe = 0; dirty = true; P.fit(); keep(); },
    away(n) { owe = Math.min(AWAY, owe + n); }, wake() { dirty = true; }, play(on) { P.running = on; last = 0; },
    fit() { const b = canvas.parentElement.getBoundingClientRect(), {W, H} = P.live.L, k = Math.min(b.width / W, b.height / H), w = Math.max(1, W * k), h = Math.max(1, H * k); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; let d = Math.min(devicePixelRatio || 1, 3); d = Math.min(d, Math.sqrt(2.4e6 / (w * h))); const pw = Math.round(w * d), ph = Math.round(h * d); if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; } dirty = true; },
    paint() { P.live.L.rule.paint(P.live.L, out); return out; }, stop() { cancelAnimationFrame(raf); }};
  function keep() { const {L, M} = P.live; if (L.tick >= M.next) { L.rule.paint(L, out); remember(L, M, out); } }
  function frame(t) {
    raf = requestAnimationFrame(frame); const {L} = P.live, dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t; const t0 = performance.now();
    if (P.running) { due += dt * TICKS; if (senses) senses.tick(P.live.senses); while (due >= 1) { step(L); keep(); due--; dirty = true; if (performance.now() - t0 > budget) { due = Math.min(due, 1); break; } } }
    if (owe) while (owe > 0 && performance.now() - t0 < budget) { step(L); keep(); owe--; dirty = true; }
    if (dirty && canvas.width > 1) { P.paint(); ctx.drawImage(skin.draw(out, L.W, L.H, canvas.width, canvas.height, P.live.look), 0, 0); dirty = false; } onFrame(P);
  }
  const at = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * P.live.L.W, (e.clientY - b.top) / b.height * P.live.L.H]; }; const hold = new Map();
  const lim = (v, m) => Math.max(0, Math.min(m, v)) * 4, press = (e, x, y, first) => { const L = P.live.L; if (L.rule.pen && !P.cut) { if (first) { if (hold.size > 1) return; tell(L, PEN, P.pen.kind, P.pen.size); } tell(L, DOT, lim(x, L.W), lim(y, L.H)); if (!P.running) owe = Math.max(owe, 1); return; } if (P.live.senses.touch === false) return; touch(P.live.L, x, y, P.cut || e.altKey || e.button === 2 || e.buttons === 2); if (!P.running) { owe = Math.max(owe, 1); } };
  canvas.style.touchAction = 'none'; canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { const p = at(e); if (P.choose && P.live.L.rule.pen) { P.choose(p[0], p[1]); return; } hold.set(e.pointerId, p); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } press(e, ...p, true); });
  canvas.addEventListener('pointermove', e => { const a = hold.get(e.pointerId); if (!a) return; const b = at(e), d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 3) return; const n = Math.min(6, Math.ceil(d / 4)); for (let i = 1; i <= n; i++) press(e, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); hold.set(e.pointerId, b); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, e => { if (hold.delete(e.pointerId) && P.live.L.rule.pen && !P.cut && P.onStroke) P.onStroke(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else { if (left && P.running) P.away(awayTicks(left)); left = 0; last = 0; } });
  new ResizeObserver(() => P.fit()).observe(canvas.parentElement); P.fit(); keep(); raf = requestAnimationFrame(frame); return P;
}
