// Horde HUD: round numeral, points with floating +N, ammo with reload bar, crosshair that opens with spread, hit markers (white hit, gold head, red kill),
// directional damage arcs, a red vignette that pulses at low health, prompts with a hold ring, round banner, menus (pause, game over) and the touch controls.
// All DOM, no canvas; styled in ui/core-xmb.css (.h-*). `layout()` decides touch or pointer; the smoke test reads the same elements.
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export class HordeHud {
  constructor(opt = {}) {
    const root = this.root = el('div', 'h-root'); root.setAttribute('role', 'status');
    root.innerHTML = `<div class="h-grain"></div><div class="h-vig"></div><div class="h-splat"></div><div class="h-dir"></div>
<div class="h-cross"><i></i><i></i><i></i><i></i></div><div class="h-reticle off"></div><div class="h-mark"></div>
<div class="h-hp"><s></s></div><div class="h-round"><b>0</b><span>Round</span></div><div class="h-pts"><b>500</b><small>Points</small></div>
<div class="h-ammo h-glass"><small>Pistol</small><b>12<i>/ 48</i></b><u><s></s></u></div><div class="h-power"></div>
<div class="h-hint h-glass" hidden><span></span><u></u></div><div class="h-banner"><b></b><span></span></div><div class="h-toast h-glass"></div>
<div class="h-touch"><div class="h-lookpad"></div><div class="h-stickzone"><div class="h-stickbase"><div class="h-thumb"></div></div></div>
<button class="h-tb" data-act="fire" aria-label="Fire">FIRE</button><button class="h-tb" data-act="ads" aria-label="Aim">AIM</button><button class="h-tb" data-act="reload" aria-label="Reload">R</button><button class="h-tb" data-act="swap" aria-label="Swap weapon">SWAP</button><button class="h-tb" data-act="use" aria-label="Use">USE</button><button class="h-tb" data-act="crouch" aria-label="Crouch">DUCK</button><button class="h-tb" data-act="melee" aria-label="Melee">HIT</button>
<button class="h-tb" data-act="view" aria-label="Switch view">VIEW</button><button class="h-tb" data-act="shoulder" aria-label="Switch shoulder">L/R</button><button class="h-tb" data-act="pause" aria-label="Pause">||</button></div>`;
    const q = s => root.querySelector(s); this.e = { vig: q('.h-vig'), splat: q('.h-splat'), dir: q('.h-dir'), cross: q('.h-cross'), ret: q('.h-reticle'), mark: q('.h-mark'), hp: q('.h-hp s'), round: q('.h-round b'), pts: q('.h-pts b'), ptsBox: q('.h-pts'), ammo: q('.h-ammo'), wname: q('.h-ammo small'), amag: q('.h-ammo b'), abar: q('.h-ammo u s'), power: q('.h-power'), hint: q('.h-hint'), hintT: q('.h-hint span'), hintU: q('.h-hint u'), banner: q('.h-banner'), toast: q('.h-toast') };
    this.arcs = []; for (let i = 0; i < 6; i++) { const a = el('div', 'h-arc'); this.e.dir.appendChild(a); this.arcs.push({ a, t: 0 }); }
    this.pops = []; this.dmg = 0; this.markT = 0; this.points = -1; this.round = -1; this.view = 'first'; this.hp = 1; this.lowPulse = 0; this.toastT = 0; this.bannerT = 0; this.menu = null;
    document.body.appendChild(root); this.layout();
  }
  get touch() { return this.root.classList.contains('touch'); }
  layout(force) { const t = force ?? (matchMedia('(pointer:coarse)').matches || innerWidth <= 700); this.root.classList.toggle('touch', !!t); return !!t; }
  setView(v) { this.view = v; this.root.classList.toggle('third', v === 'third'); this.e.ret.classList.toggle('off', v !== 'third'); this.e.cross.classList.toggle('off', v === 'third'); }
  setRound(n) { if (n === this.round) return; this.round = n; this.e.round.textContent = n; }
  setPoints(n) { if (n === this.points) return; if (this.points >= 0 && n !== this.points) { const d = n - this.points, p = el('div', 'h-pop', (d > 0 ? '+' : '') + d); const r = this.e.ptsBox.getBoundingClientRect(); p.style.left = (r.width + 10) + 'px'; p.style.top = '0px'; this.e.ptsBox.appendChild(p); p.classList.add('go'); setTimeout(() => p.remove(), 950); } this.points = n; this.e.pts.textContent = n; }
  setAmmo(name, mag, reserve, o = {}) { const e = this.e; e.wname.textContent = name; e.amag.innerHTML = `${mag}<i>/ ${reserve}</i>`; e.ammo.classList.toggle('low', mag <= Math.ceil((o.magSize || 12) * 0.25)); e.abar.style.width = (o.reload ? Math.round(o.reload * 100) : 0) + '%'; }
  setHealth(hp, max) { this.hp = hp / max; this.e.hp.style.width = Math.max(0, hp / max * 100) + '%'; }
  hurt(amount, angleRel) { this.dmg = Math.min(1, this.dmg + amount / 70); if (angleRel != null) { const a = this.arcs.find(x => x.t <= 0) || this.arcs[0]; a.t = 1.1; a.a.style.transform = `rotate(${angleRel}rad)`; a.a.style.opacity = 1; } }
  hitMark(kind) { const m = this.e.mark; m.className = 'h-mark on' + (kind === 'kill' ? ' kill' : kind === 'head' ? ' head' : ''); this.markT = kind === 'kill' ? 0.34 : 0.14; }
  cross(spreadPx, ads) { this.e.cross.style.setProperty('--gap', Math.max(4, spreadPx) + 'px'); this.e.cross.classList.toggle('ads', !!ads); this.e.ret.classList.toggle('aim', !!ads); }
  hint(text, prog) { const h = this.e.hint; if (!text) { h.hidden = true; return; } h.hidden = false; if (this.e.hintT.textContent !== text) this.e.hintT.textContent = text; this.e.hintU.style.width = (prog ? Math.round(prog * 100) : 0) + '%'; }
  toast(t, ms = 1600) { this.e.toast.textContent = t; this.e.toast.classList.add('on'); this.toastT = ms / 1000; }
  banner(title, sub = '', ms = 3200) { this.e.banner.querySelector('b').textContent = title; this.e.banner.querySelector('span').textContent = sub; this.e.banner.classList.add('on'); this.bannerT = ms / 1000; }
  powers(list) { const key = list.map(p => p.id + Math.ceil(p.t)).join(); if (key === this._pk) return; this._pk = key; this.e.power.innerHTML = list.map(p => `<div class="h-glass" style="color:${p.color}">${p.label} ${Math.ceil(p.t)}s</div>`).join(''); }
  update(dt) {
    const e = this.e; this.dmg = Math.max(0, this.dmg - dt * 0.45); this.lowPulse += dt * (this.hp < 0.4 ? 5 : 0);
    const low = this.hp < 0.5 ? (0.5 - this.hp) * 2 : 0, pulse = low * (0.45 + 0.35 * Math.sin(this.lowPulse));
    e.vig.style.opacity = Math.min(1, this.dmg * 0.9 + pulse); e.splat.style.opacity = Math.min(1, this.dmg * 1.2 + low * 0.5);
    if (this.markT > 0) { this.markT -= dt; if (this.markT <= 0) e.mark.classList.remove('on'); }
    for (const a of this.arcs) if (a.t > 0) { a.t -= dt; a.a.style.opacity = Math.max(0, Math.min(1, a.t)); }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) e.toast.classList.remove('on'); }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) e.banner.classList.remove('on'); }
  }
  // menus: kind 'pause' | 'over' | 'won'; items: [{label, run, primary}]; rows: [[k, v]]
  showMenu(title, sub, rows, items) {
    this.hideMenu(); const m = el('div', 'h-menu h-glass'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', title); m.innerHTML = `<h2></h2><p></p>`; m.querySelector('h2').textContent = title; m.querySelector('p').textContent = sub || '';
    for (const [k, v] of rows || []) { const r = el('div', 'h-row'); r.appendChild(el('span', '', '')).textContent = k; r.appendChild(el('span', '', '')).textContent = v; m.appendChild(r); }
    const b = el('div', 'h-btns'); for (const it of items) { const x = el('button', 'h-btn' + (it.primary ? ' pri' : ''), ''); x.type = 'button'; x.textContent = it.label; x.addEventListener('click', e => { e.stopPropagation(); it.run(); }); b.appendChild(x); } m.appendChild(b);
    this.root.appendChild(m); this.menu = m; const f = m.querySelector('.h-btn'); if (f) f.focus({ preventScroll: true }); return m;
  }
  hideMenu() { if (this.menu) { this.menu.remove(); this.menu = null; } }
  dispose() { this.root.remove(); }
}
