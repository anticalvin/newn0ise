// Game mode and the weapon wheel.
//  * Full screen play: one button hides every editor panel and puts the browser into full screen; the engine runs exactly as in Play. Esc (which a browser takes to leave full screen)
//    or the Pause button opens a pause screen with a free cursor: Resume, a clickable city map (click sets a waypoint, shown on the minimap and as a beam in the world), and Back to editor.
//  * Weapon wheel: hold Q in Play (any level that has guns), point at a slot, release to equip. Same radial idea as First Light's gear wheel, drawn by this module so it works everywhere in Core.
import * as THREE from 'three';

const GUNS = ['pistol', 'revolver', 'smg', 'rifle', 'shotgun', 'repeater'], NAMES = { pistol: 'Pistol', revolver: 'Revolver', smg: 'SMG', rifle: 'Rifle', shotgun: 'Shotgun', repeater: 'Repeater' };
const CSS = `
body[data-game] #ui .top,body[data-game] #dock,body[data-game] #con,body[data-game] #ui [class*="ws-"]:not(.ws-confirm),body[data-game] #start,body[data-game] #chips,body[data-game] .tunebtn,body[data-game] .tunepanel,body[data-game] #diag{display:none!important}
.gm-btn{position:fixed;right:14px;top:14px;z-index:60;min-width:44px;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(18,18,20,.55);backdrop-filter:blur(12px);color:#f4efe6;font:600 13px system-ui,sans-serif;cursor:pointer;display:none}
body[data-game] .gm-btn{display:block}
.gm-pause{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:rgba(6,7,9,.62);backdrop-filter:blur(10px);font:600 14px system-ui,sans-serif;color:#f4efe6}
.gm-pause.on{display:flex}
.gm-card{width:min(92vw,880px);max-height:92dvh;display:flex;flex-direction:column;gap:14px;padding:18px;border-radius:22px;border:1px solid rgba(255,255,255,.18);background:rgba(24,25,28,.82);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
.gm-row{display:flex;gap:10px;flex-wrap:wrap}.gm-row button{min-height:44px;padding:0 18px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:inherit;font:inherit;cursor:pointer}
.gm-row button:hover,.gm-row button:focus-visible{background:rgba(255,255,255,.2);outline:2px solid rgba(255,255,255,.5)}
.gm-card canvas{width:100%;height:auto;aspect-ratio:1.5;max-height:62dvh;border-radius:14px;background:#14151a;cursor:crosshair;touch-action:none}
.gm-note{opacity:.7;font-weight:500}
.gm-wheel{position:fixed;left:50%;top:50%;width:0;height:0;z-index:70;display:none;pointer-events:none}.gm-wheel.on{display:block}
.gm-slot{position:absolute;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(20,21,24,.7);backdrop-filter:blur(10px);color:#f4efe6;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 11px system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;transition:transform .08s,background .08s}
.gm-slot small{font:500 11px system-ui,sans-serif;opacity:.7;letter-spacing:0;text-transform:none}.gm-slot.empty{opacity:.4}.gm-slot.hot{background:rgba(255,255,255,.88);color:#101114;transform:scale(1.12)}.gm-slot.cur{border:2px solid #fff}
.gm-wheel.on:before{content:"";position:absolute;inset:-100vh -100vw;background:radial-gradient(circle,#08122699,#04081755 240px,transparent 60%)}.gm-slot svg{margin-bottom:6px;width:40px;height:25px;fill:currentColor}.gm-mid{white-space:pre-line;position:absolute;left:-70px;top:-22px;width:140px;text-align:center;color:#f4efe6;font:700 15px system-ui,sans-serif;text-shadow:0 1px 6px #000}
@media (prefers-reduced-motion:reduce){.gm-slot{transition:none}}`;

export class GameMode {
  constructor(app) {
    this.a = app; this.on = false; this.paused = false; this.wheelOn = false; this.sel = null; this.mx = 0; this.my = 0; this.wp = null; this.beam = null;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const ui = document.getElementById('ui') || document.body;
    this.btn = document.createElement('button'); this.btn.className = 'gm-btn'; this.btn.type = 'button'; this.btn.textContent = 'Menu'; this.btn.title = 'Pause menu (Esc)'; this.btn.onclick = () => this.pause(true); document.body.appendChild(this.btn);
    this.pEl = document.createElement('div'); this.pEl.className = 'gm-pause'; this.pEl.setAttribute('role', 'dialog'); this.pEl.setAttribute('aria-label', 'Pause menu');
    this.pEl.innerHTML = '<div class="gm-card"><div class="gm-row"><button data-a="resume">Resume</button><button data-a="clear">Clear waypoint</button><button data-a="exit">Back to editor</button></div><canvas width="900" height="600" aria-label="City map. Click to set a waypoint."></canvas><div class="gm-note" data-role="note"></div></div>';
    document.body.appendChild(this.pEl); this.cv = this.pEl.querySelector('canvas'); this.note = this.pEl.querySelector('[data-role=note]');
    this.pEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.a; if (k === 'resume') this.pause(false); else if (k === 'clear') this.setWaypoint(null); else if (k === 'exit') this.exit(); });
    this.cv.addEventListener('pointerdown', e => this.mapClick(e));
    this.wEl = document.createElement('div'); this.wEl.className = 'gm-wheel'; this.wEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(this.wEl); void ui;
    addEventListener('blur', () => this.closeWheel(false));
    addEventListener('keydown', e => this.key(e, true), true); addEventListener('keyup', e => this.key(e, false), true);
    addEventListener('pointermove', e => { if (this.wheelOn && !document.pointerLockElement) { this.mx = e.clientX - innerWidth / 2; this.my = e.clientY - innerHeight / 2; this.hot(); } });
    addEventListener('mousemove', e => { if (this.wheelOn && document.pointerLockElement) { this.mx = Math.max(-200, Math.min(200, this.mx + e.movementX)); this.my = Math.max(-200, Math.min(200, this.my + e.movementY)); this.hot(); } });
    document.addEventListener('fullscreenchange', () => { if (this.on && !document.fullscreenElement && !this.paused) this.pause(true); });
  }
  // ---- full screen play ----
  enter() {
    const a = this.a; if (this.on) return; if (a.mode !== 'explore') a.setMode('explore'); this.on = true; document.body.dataset.game = '1'; a.gameMode = true; dispatchEvent(new Event('resize'));
    try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* not allowed: the page still hides its editor */ }
    a.ui && a.ui.toast && a.ui.toast('Esc opens the menu · Q weapon wheel · F use · T move furniture', 4200);
  }
  exit() { const a = this.a; this.pause(false); this.on = false; a.gameMode = false; delete document.body.dataset.game; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); dispatchEvent(new Event('resize')); if (a.mode === 'explore') a.setMode('edit'); }
  toggle() { this.on ? this.exit() : this.enter(); }
  pause(v) {
    if (v && this.a.geo?.active && this.a.geo.shell?.el) { const s = this.a.geo.shell; if (!s.paused) s.pause(true); return; }   // the streamed world has its own pause menu: this older card never opens over it
    if (v === this.paused) return; this.paused = v; this.pEl.classList.toggle('on', v); if (v) { this.prevHold = this.a.hold; this.a.hold = true; } else this.a.hold = !!this.prevHold;
    if (v) { this.closeWheel(false); if (document.pointerLockElement) document.exitPointerLock(); this.drawMap(); this.note.textContent = this.wp ? 'Waypoint set. Click the map to move it.' : 'Click the map to set a waypoint. It shows on the minimap and as a beam in the world.'; const b = this.pEl.querySelector('[data-a=resume]'); b && b.focus(); }
    else if (this.on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }
  // ---- map ----
  bounds() { const pl = this.a.cityPlan; const h = pl ? Math.max(...pl.lines.map(l => Math.abs(l.pos))) + 30 : 120; return { cx: 0, cz: 0, h }; }
  toMap(x, z, W, H, B) { const s = Math.min(W, H) / (B.h * 2); return [W / 2 + (x - B.cx) * s, H / 2 + (z - B.cz) * s, s]; }
  drawMap() {
    const A = this.a, cv = this.cv, g = cv.getContext('2d'), W = cv.width, H = cv.height, B = this.bounds(); g.fillStyle = '#14151a'; g.fillRect(0, 0, W, H);
    const rec = [...A.entities.recs.values()];
    for (const r of rec) {
      const p = r.prefab; if (p !== 'district.road' && p !== 'district.junction' && p !== 'district.building' && p !== 'district.slab') continue; const [px, , pz] = r.transform.position, [mx, mz, s] = this.toMap(px, pz, W, H, B);
      const road = p === 'district.road', jn = p === 'district.junction', sz = road ? [r.parameters.length, r.parameters.width || 9] : jn ? [r.parameters.size, r.parameters.size] : [r.parameters.size[0], r.parameters.size[2]];
      g.save(); g.translate(mx, mz); g.rotate(-r.transform.rotation[1]); g.fillStyle = road || jn ? '#4a4d5c' : p === 'district.slab' ? '#23242b' : '#34363f'; g.fillRect(-sz[0] * s / 2, -sz[1] * s / 2, sz[0] * s, sz[1] * s); g.restore();
    }
    const ap = A.economy && A.economy.home && A.economy.home.apartment; if (ap) { const [mx, mz] = this.toMap(ap.x, ap.z, W, H, B); g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(mx, mz, 7, 0, 6.3); g.fill(); g.fillStyle = '#e9c46a'; g.font = '600 14px system-ui'; g.fillText('Home', mx + 10, mz + 5); }
    for (const c of (A.lv && A.lv.rt && A.lv.rt.cars) || []) { const [mx, mz] = this.toMap(c.pos.x, c.pos.z, W, H, B); g.fillStyle = '#ff86b6'; g.fillRect(mx - 3, mz - 3, 6, 6); }
    if (this.wp) { const [mx, mz] = this.toMap(this.wp.x, this.wp.z, W, H, B); g.strokeStyle = '#7ee0ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(mx, mz - 12); g.lineTo(mx + 9, mz); g.lineTo(mx, mz + 12); g.lineTo(mx - 9, mz); g.closePath(); g.stroke(); }
    const P = A.player, [px, pz] = this.toMap(P.pos.x, P.pos.z, W, H, B); g.save(); g.translate(px, pz); g.rotate(-P.yaw); g.fillStyle = '#60ead7'; g.beginPath(); g.moveTo(0, 12); g.lineTo(-7, -8); g.lineTo(7, -8); g.closePath(); g.fill(); g.restore();
  }
  mapClick(e) { const cv = this.cv, r = cv.getBoundingClientRect(), W = cv.width, H = cv.height, B = this.bounds(), px = (e.clientX - r.left) / r.width * W, pz = (e.clientY - r.top) / r.height * H, s = Math.min(W, H) / (B.h * 2); this.setWaypoint({ x: B.cx + (px - W / 2) / s, z: B.cz + (pz - H / 2) / s }); this.drawMap(); this.note.textContent = 'Waypoint set. Resume and follow the beam.'; }
  setWaypoint(w) {
    const A = this.a; this.wp = w; A.waypoint = w; if (this.beam) { A.scene.remove(this.beam); this.beam.geometry.dispose(); this.beam.material.dispose(); this.beam = null; }
    if (w) { const y = A.terrain.hAt(w.x, w.z); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x7ee0ff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.position.set(w.x, y + 45, w.z); m.frustumCulled = false; A.scene.add(m); this.beam = m; }
    if (this.pEl.classList.contains('on')) this.drawMap();
  }
  // ---- weapon wheel ----
  icon(id) {
    const paths = {
      pistol:'M4 6h45v8H27l-2 6h-9l-3 10H4l5-16H4z M18 14l-1 4h6l1-4z',
      revolver:'M3 8h8V5h14v3h25v6H26v4H15l-4 12H2l6-15H3z',
      smg:'M1 7h10V4h16v3h16v4h8v3h-9v5h-9v10h-6V18H13l-3 11H4l3-15H1z',
      rifle:'M1 10h12V7h8V4h12v3h6v3h14v3H36v4h-7l4 11h-7l-4-11h-4l-3 9H9l3-10-11 5z',
      shotgun:'M1 13l13-6h39v4H25v5H15L1 24z',
      repeater:'M1 12l14-4h38v4H32v3H19l-4 7H8l-7 4z M11 17v3h3l2-3z'
    };
    return `<svg viewBox="0 0 54 32" aria-hidden="true"><path fill-rule="evenodd" d="${paths[id] || 'M14 15V5h5v8h2V2h5v11h2V3h5v11h2V6h5v13l-6 11H21L10 18v-5z'}"/></svg>`;
  }
  slots() { const g = this.a.guns, inv = (g && g.inv) || {}; return [{ id: null, name: 'Hands', sub: 'Unarmed', have: true }, ...GUNS.map(k => ({ id: k, name: NAMES[k], have: !!inv[k], sub: inv[k] ? (inv[k].mag + ' / ' + inv[k].reserve) : 'Not carried' }))]; }
  openWheel() {
    const a = this.a; if (a.ui.modalOpen() || a.lv.rt?.fps || this.wheelOn || this.paused || a.session.owner() !== 'play' || a.mode !== 'explore' || !a.guns || a.driving) return; this.wheelOn = true; this.mx = this.my = 0; this.sel = null; if (a.guns) a.guns.firing = false; if (a.input && a.input.mb) { a.input.mb.l = false; } const S = this.slots(), n = S.length, R = Math.min(170, Math.min(innerWidth, innerHeight) * 0.3), cur = a.guns.cur || null;
    this.wEl.innerHTML = S.map((s, i) => { const an = i / n * Math.PI * 2; return `<div class="gm-slot${s.have ? '' : ' empty'}${s.id === cur ? ' cur' : ''}" data-i="${i}" style="left:${(Math.sin(an) * R).toFixed(1)}px;top:${(-Math.cos(an) * R).toFixed(1)}px">${this.icon(s.id)}<span>${i+1} · ${s.name}</span><small>${s.sub}</small></div>`; }).join('') + '<div class="gm-mid">Weapons</div>'; this.wEl.classList.add('on'); this.wEl.setAttribute('aria-hidden','false'); this.S = S;
  }
  hot() { const S = this.S; if (!S) return; const d = Math.hypot(this.mx, this.my); let best = null; if (d > 28) { let a = Math.atan2(this.mx, -this.my); if (a < 0) a += Math.PI * 2; best = Math.round(a / (Math.PI * 2) * S.length) % S.length; } this.sel = best; [...this.wEl.querySelectorAll('.gm-slot')].forEach((el, i) => el.classList.toggle('hot', i === best)); const mid = this.wEl.querySelector('.gm-mid'); if (mid) mid.textContent = best == null ? 'Weapons' : S[best].name + '\n' + S[best].sub; }
  closeWheel(apply) {
    if (!this.wheelOn) return; this.wheelOn = false; this.wEl.classList.remove('on'); this.wEl.setAttribute('aria-hidden','true'); const s = apply && this.sel != null && this.S ? this.S[this.sel] : null; this.sel = null;
    if (s && s.have) { const g = this.a.guns; if (s.id === null) { if (g.cur) g.equip(null); } else if (g.cur !== s.id) g.equip(s.id); }
  }
  key(e, down) {
    if (this.a.phone && this.a.phone.open) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
    if (this.wheelOn && down && /^[1-7]$/.test(k)) {
      e.preventDefault(); e.stopImmediatePropagation();
      const angle = (Number(k)-1)*2*Math.PI/this.S.length;
      this.mx = Math.sin(angle)*100; this.my = -Math.cos(angle)*100; this.hot(); return;
    }
    if (k === 'q' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (down) { if (!e.repeat) this.openWheel(); } else this.closeWheel(true); return; }
  }
  tick() { const A = this.a; if (this.wp && A.player) { const d = Math.hypot(this.wp.x - A.player.pos.x, this.wp.z - A.player.pos.z); if (d < 4) this.setWaypoint(null); else if (this.beam) this.beam.material.opacity = 0.25 + 0.1 * Math.sin(performance.now() / 300); } }
}
