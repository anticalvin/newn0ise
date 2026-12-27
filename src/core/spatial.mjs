// Moving about a menu with four arrows: the next thing in the direction you push, not the next one in the list. Pure (tools/spatial-test.mjs) but for `move`, which reads the page.
/* from, list: { x, y, w, h } on the screen. dir: 'up' | 'down' | 'left' | 'right'. The index of the best one, or -1 */
export function nearest(from, list, dir) {
  const flat = dir === 'left' || dir === 'right', sg = dir === 'right' || dir === 'down' ? 1 : -1, A = flat ? 'x' : 'y', B = flat ? 'y' : 'x', a = flat ? 'w' : 'h', b = flat ? 'h' : 'w'; let best = -1, bs = Infinity;
  list.forEach((q, i) => { const gap = sg > 0 ? q[A] - (from[A] + from[a]) : from[A] - (q[A] + q[a]), mid = ((q[A] + q[a] / 2) - (from[A] + from[a] / 2)) * sg; if (mid < 2 || gap < -Math.min(from[a], q[a]) * .5) return; const off = Math.max(0, Math.max(q[B] - (from[B] + from[b]), from[B] - (q[B] + q[b]))), side = Math.abs((q[B] + q[b] / 2) - (from[B] + from[b] / 2)); if (flat && off > from[b] * 1.5) return; const s = Math.max(0, gap) + off * 2.4 + side * .12; if (s < bs) { bs = s; best = i; } }); return best;
}
/* focus the next control inside el. True if something is picked */
export function move(el, dir, sel = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled)') {
  if (!el) return false; const l = [...el.querySelectorAll(sel)].filter(b => !b.hidden && b.tabIndex >= 0 && b.getClientRects().length); if (!l.length) return false;
  const box = b => { const r = b.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, cur = l.indexOf(document.activeElement); let to = cur < 0 ? l[0] : null;
  if (!to) { const R = l.map(box), i = nearest(R[cur], R.map((r, k) => k === cur ? { x: -1e6, y: -1e6, w: 0, h: 0 } : r), dir); to = l[i]; if (!to && (dir === 'up' || dir === 'down')) to = l[(cur + (dir === 'up' ? -1 : 1) + l.length) % l.length]; }   /* off the end of a list: round to the other end */
  if (!to || to === l[cur]) return false; to.focus({ preventScroll: true, focusVisible: true }); to.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); return true;
}
export const ARROW = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }, DPAD = { 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
