// Who is about to hurt you, and from where. A ring round the middle of the screen: a pale arc closes on the side somebody out of your view is taking aim from, before the shot, and a red one stays where you were hit from.
// Above it, a mark for everybody in the fight, so you can see how it is going. bearing(), arcs() and tally() are pure (tools/threat-test.mjs).
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), R = 118, MOST = 6;
/* the way to (x, z) seen from a camera turned by `yaw`: 0 straight ahead, positive to the right */
export const bearing = (x, z, yaw) => wrap(yaw + Math.PI - Math.atan2(x, z));
/* list: [{ id, x, z, aim: 0..1 (taking aim), hit, miss (seconds left), d }]. In view (within `see` radians) only a hit is drawn: the rest you can see for yourself. The worst first. */
export function arcs(list, yaw, see = .62) {
  const out = []; for (const s of list) { const a = bearing(s.x, s.z, yaw), off = Math.abs(a) > see; if (s.hit > 0) out.push({ id: s.id, a, kind: 'hit', k: Math.min(1, s.hit * 1.6), w: 3 }); else if (s.miss > 0 && off) out.push({ id: s.id, a, kind: 'miss', k: Math.min(1, s.miss * 3), w: 2 }); else if (s.aim > 0 && off) out.push({ id: s.id, a, kind: 'aim', k: .35 + .65 * Math.min(1, s.aim), n: Math.min(1, s.aim), w: 1 }); } return out.sort((p, q) => q.w - p.w || q.k - p.k).slice(0, MOST);
}
/* one mark for each: up or down. Nothing for a single opponent; that one you know about */
export const tally = men => men.length < 2 || !men.some(m => !m.out) ? '' : men.slice(0, 12).map(m => m.out ? '○' : '●').join('');
const arc = half => { const p = q => [R * Math.sin(q), -R * Math.cos(q)].map(v => v.toFixed(1)).join(' '); return `M${p(-half)}A${R} ${R} 0 0 1 ${p(half)}`; };
export const THREAT_CSS = `#za-shell .z-threat{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}#za-shell .z-threat svg{position:absolute;left:-150px;top:-150px;width:300px;height:300px;overflow:visible;fill:none;stroke-linecap:round}#za-shell .z-tally{position:absolute;left:50%;top:calc(86px + env(safe-area-inset-top));transform:translateX(-50%);font:700 15px/1 system-ui;letter-spacing:5px;text-indent:5px;opacity:0;transition:opacity .3s;text-shadow:0 1px 6px #000a;pointer-events:none}#za-shell .z-tally.on{opacity:.92}#za-shell .z-won{position:absolute;left:50%;top:22%;transform:translate(-50%,-14px);display:grid;gap:6px;text-align:center;opacity:0;transition:opacity .35s,transform .5s cubic-bezier(.2,1.2,.4,1);text-shadow:0 2px 14px #000b;pointer-events:none}#za-shell .z-won.on{opacity:1;transform:translate(-50%,0)}#za-shell .z-won b{font:700 clamp(24px,3.4vw,40px)/1.05 var(--f-ui,system-ui);letter-spacing:-.02em}#za-shell .z-won span{font:600 15px/1.2 var(--f-ui,system-ui);opacity:.86}@media (prefers-reduced-motion:reduce){#za-shell .z-won{transition:opacity .2s;transform:translate(-50%,0)}}`;

export class Threat {
  constructor(world) { this.w = world; this.on = new Map(); this.key = ''; this.pool = []; }
  /* somebody fired at you, from (x, z) away */
  shot(ac, x, z, hit) { this.on.set(ac, { x, z, hit: hit ? 1.1 : 0, miss: hit ? 0 : .5, T: this.w.sim.time }); }
  /* the last of them is down or gone: how it went */
  won([a, b]) { if (!this.card) return; this.card.firstChild.textContent = a; this.card.lastChild.textContent = b; this.till = this.w.sim.time + 3.4; this.w.a.hap?.(); this.w.shell.score?.cue?.('clear'); }
  list() {
    const w = this.w, T = w.sim.time, P = w.a.player, out = []; for (const [ac, s] of this.on) if (T - s.T > 1.2 || T < s.T) this.on.delete(ac);
    for (const ac of w.a.combat.actors) { const S = ac.shooter, s = this.on.get(ac); if (!s && !(S?.tell && ac.hp > 0 && !ac.fall)) continue; const x = ac.pos.x - P.pos.x, z = ac.pos.z - P.pos.z, age = s ? T - s.T : 0; out.push({ id: ac, x: x || s?.x || 0, z: z || s?.z || 1, aim: S?.tell && ac.hp > 0 ? 1 - Math.max(0, S.t) / .9 : 0, hit: s ? s.hit - age : 0, miss: s ? s.miss - age : 0 }); } return out;
  }
  /* somebody is after you right now: not the moment for a bench */
  get hot() { return !!this.w.police?.stars || this.men().some(m => !m.out); }
  men() { const w = this.w, me = w.walker; return [...w.life.foes.filter(f => !f.calm || f.out).map(f => ({ out: !!f.out || !!f.fled, x: f.who.x, z: f.who.z })), ...(w.police?.stars ? w.police.officers : []).map(o => ({ out: !o.alive, x: o.who.x, z: o.who.z }))].filter(m => Math.hypot(m.x - me.x, m.z - me.z) < 60); }
  draw(root, live) {
    if (!this.el || this.el.parentNode !== root) { this.el = document.createElement('div'); this.el.className = 'z-threat'; this.el.innerHTML = `<svg viewBox="-150 -150 300 300" aria-hidden="true">${`<g><path d="${arc(.34)}" stroke="#000" stroke-opacity=".35"/><path d="${arc(.34)}"/></g>`.repeat(MOST)}</svg>`; this.pool = [...this.el.querySelectorAll('g')]; this.sum = document.createElement('div'); this.sum.className = 'z-tally'; this.sum.setAttribute('aria-hidden', 'true'); this.card = document.createElement('div'); this.card.className = 'z-won'; this.card.setAttribute('role', 'status'); this.card.innerHTML = '<b></b><span></span>'; root.append(this.el, this.sum, this.card); }
    const w = this.w, l = live ? arcs(this.list(), w.a.cam.yaw) : []; this.pool.forEach((g, i) => { const q = l[i]; g.style.display = q ? '' : 'none'; if (!q) return; const [b, p] = g.children, W = q.kind === 'hit' ? 9 : q.kind === 'miss' ? 5 : 2 + q.n * 3; g.setAttribute('transform', `rotate(${(q.a * 57.2958).toFixed(1)})`); g.style.opacity = q.k; p.setAttribute('stroke', q.kind === 'hit' ? '#ef563b' : q.kind === 'miss' ? '#ffcb78' : '#fff'); p.setAttribute('stroke-width', W); b.setAttribute('stroke-width', W + 3); });
    this.card.classList.toggle('on', live && w.sim.time < (this.till || 0));
    if ((this.t = (this.t || 0) - 1) < 0) { this.t = 9; const m = live ? tally(this.men()) : ''; if (m) this.sum.textContent = m; this.sum.classList.toggle('on', !!m); }
  }
}
