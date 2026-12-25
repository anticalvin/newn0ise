// The weapon wheel. Tap Q to open it and click, press a number, or hold Q, point and let go. The pictures are your own guns with their parts and wraps (gunsmith.js).
import { WEAPONS, PRICES, names } from './dispatch.js';
import { MODS } from './gunkit.js';
const HAND = '<path d="M13 30V17.5a2.5 2.5 0 0 1 5 0V13a2.5 2.5 0 0 1 5 0v-1a2.5 2.5 0 0 1 5 0v2a2.5 2.5 0 0 1 5 0v13c0 7-4 11-10 11-5 0-8-3-10-8z"/><path d="M18 17v6M23 13v9M28 14v8"/>', CAN = '<path d="M15 18h16v20H15zM18 18v-4h10v4M21 14V9h4v5M31 9h1M35 6h1M35 12h1"/>';
export const RING = [...WEAPONS, 'spray'];
/* which slot a direction from the middle points at; the first is straight up, clockwise. null inside the dead zone. */
export function slotAt(dx, dy, n = RING.length, dead = 46) { if (Math.hypot(dx, dy) < dead) return null; const a = Math.atan2(dx, -dy), k = Math.round(a / (Math.PI * 2) * n); return ((k % n) + n) % n; }
const arc = (i, n, r0, r1) => { const g = .022, a = (i - .5) / n * Math.PI * 2 + g, b = (i + .5) / n * Math.PI * 2 - g, p = (r, t) => `${(Math.sin(t) * r).toFixed(1)} ${(-Math.cos(t) * r).toFixed(1)}`; return `M${p(r0, a + g)}L${p(r1, a)}A${r1} ${r1} 0 0 1 ${p(r1, b)}L${p(r0, b - g)}A${r0} ${r0} 0 0 0 ${p(r0, a + g)}Z`; };
export const CSS = `#za-play .w-wheel{position:relative;width:min(560px,88vmin);aspect-ratio:1;animation:w-in .28s cubic-bezier(.2,1.3,.4,1)}@keyframes w-in{from{transform:scale(.92);opacity:0}}@media(prefers-reduced-motion:reduce){#za-play .w-wheel{animation:none}}
#za-play .w-wheel>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}#za-play .w-wheel path.s{fill:#0e0f10c4;stroke:#ffffff26;stroke-width:1;transition:fill .12s}#za-play .w-wheel path.s.on{fill:#ffffffeb}
#za-play .w-slot{position:absolute;width:29%;height:21%;transform:translate(-50%,-50%);background:none;border:0;padding:0;display:grid;place-items:center;align-content:center;color:#fff;border-radius:18px;transition:color .12s}#za-play .w-slot.on{color:#0c0d0e}#za-play .w-slot:focus-visible{outline:2px solid #fff;outline-offset:2px}
#za-play .w-slot img{width:100%;height:66%;object-fit:contain;filter:drop-shadow(0 2px 5px #0008)}#za-play .w-slot.no img{opacity:.35}#za-play .w-slot svg{width:42px;height:42px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#za-play .w-slot span{font:600 13px/1.2 var(--f-ui,system-ui);font-variant-numeric:tabular-nums}
#za-play .w-mid{position:absolute;inset:33%;display:grid;align-content:center;justify-items:center;text-align:center;pointer-events:none}#za-play .w-mid b{font:700 26px/1.05 var(--f-ui,system-ui);letter-spacing:-.03em}#za-play .w-mid span{font-size:14px;line-height:1.35;opacity:.75;margin-top:6px;max-width:132px}
#za-play .w-foot{position:absolute;left:50%;top:calc(100% + 10px);transform:translateX(-50%);display:flex;gap:8px;white-space:nowrap}#za-play .w-foot button{min-height:44px;padding:0 18px;border-radius:999px;background:#ffffff1a;border:1px solid #ffffff30}`;

export class Wheel {
  constructor(play) { this.p = play; this.hot = null; addEventListener('pointermove', e => { if (play.panel !== 'wheel' || !this.el) return; const r = this.el.getBoundingClientRect(), i = slotAt(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, RING.length, r.width * .16); if (i !== null) this.point(i); }); }
  /* what a slot says in the middle */
  about(id) { const w = this.p.w, A = w.brawl.arsenal; if (id === 'fists') return ['Hands', 'Punch, block and roll']; if (id === 'spray') return ['Spray can', 'Hold click at a wall']; const n = names[WEAPONS.indexOf(id)]; if (!A.has(id)) return [n, 'Not yours yet · R ' + PRICES[WEAPONS.indexOf(id)]]; const s = A.ammo[id], on = Object.values(w.life.smith.kit(id).on).map(m => MODS[m].name); return [n, `${s.mag} loaded · ${s.reserve} spare` + (on.length ? ' · ' + on.length + (on.length > 1 ? ' parts' : ' part') : '')]; }
  open() {
    const p = this.p, w = p.w, A = w.brawl.arsenal, n = RING.length, cur = RING.indexOf(w.brawl.weapon); this.hot = null; this.t = performance.now();
    p.modal.innerHTML = `<style>${CSS}</style><div class="w-wheel" role="group" aria-label="Weapons"><svg viewBox="-280 -280 560 560" aria-hidden="true">${RING.map((_, i) => `<path class="s" d="${arc(i, n, 104, 276)}"/>`).join('')}</svg>${RING.map((id, i) => { const a = i / n * Math.PI * 2, has = id === 'fists' || id === 'spray' || A.has(id), s = A.ammo[id]; return `<button type="button" class="w-slot${has ? '' : ' no'}" data-slot="${i}" data-act="equip:${id === 'fists' ? 'hands' : id}" aria-label="${this.about(id).join(', ')}" style="left:${(50 + Math.sin(a) * 34.5).toFixed(2)}%;top:${(50 - Math.cos(a) * 34.5).toFixed(2)}%">${id === 'fists' || id === 'spray' ? `<svg viewBox="0 0 46 46" aria-hidden="true">${id === 'fists' ? HAND : CAN}</svg>` : '<img alt="" hidden>'}<span>${i + 1} · ${id === 'fists' ? 'Hands' : id === 'spray' ? 'Spray' : s ? s.mag + ' / ' + s.reserve : 'R ' + PRICES[i]}</span></button>`; }).join('')}<div class="w-mid" aria-live="polite"><b></b><span></span></div><div class="w-foot"><button data-do="map">Map</button><button data-do="jobs">Dispatch</button></div></div>`;
    const el = this.el = p.modal.querySelector('.w-wheel'); for (const b of el.querySelectorAll('.w-slot')) { b.addEventListener('focus', () => this.point(+b.dataset.slot)); const id = RING[+b.dataset.slot], im = b.querySelector('img'); if (im) w.life.smith.picture(id).then(u => { if (u && im.isConnected) { im.src = u; im.hidden = false; } }); }
    this.point(Math.max(0, cur)); this.moved = false;
  }
  point(i) { if (i === this.hot) return; const el = this.el; if (!el) return; this.hot = i; this.moved = true; el.querySelectorAll('path.s').forEach((s, k) => s.classList.toggle('on', k === i)); el.querySelectorAll('.w-slot').forEach((s, k) => s.classList.toggle('on', k === i)); const [a, b] = this.about(RING[i]); el.querySelector('.w-mid b').textContent = a; el.querySelector('.w-mid span').textContent = b; this.p.w.a.hap?.(); }
  /* the slot a stick points at */
  slot(x, y) { return slotAt(x, y, RING.length, .5); }
  /* arrow keys walk round the ring */
  step(d) { this.point(((this.hot ?? 0) + d + RING.length) % RING.length); }
  take(i = this.hot) { const id = RING[i]; if (id) this.p.select(id === 'fists' ? 'hands' : id); }
  /* Q let go: a held key chooses what you point at, a tap leaves the wheel open */
  release() { if (this.p.panel === 'wheel' && performance.now() - this.t > 260 && this.moved) this.take(); }
}
