// One input object for the whole game: keyboard and mouse (pointer lock), gamepad (standard mapping) and touch (a floating move stick, a look pad and buttons).
// The game reads `held` (fire, ads, sprint, crouch, use), `pressed` edges (reload, swap, melee, view, shoulder, pause) and move/look vectors. Tests can set `virtual`.
// Bindings are fixed for now (not rebindable); they are listed in the pause menu.
export const BINDINGS = [['Move', 'W A S D · left stick'], ['Look', 'Mouse · right stick'], ['Fire', 'Left mouse · RT'], ['Aim', 'Right mouse · LT'], ['Reload', 'R · X'], ['Use, buy, rebuild', 'F (hold) · A'], ['Swap weapon', 'Q or wheel · Y'], ['Sprint', 'Shift · L3'], ['Crouch or cover', 'C · B'], ['Melee', 'V · R3'], ['View: first or third', 'Tab · D-pad up'], ['Shoulder side', 'X · D-pad left'], ['Pause', 'Esc · Start']];
const KEYS = { w: 'fwd', s: 'back', a: 'left', d: 'right', arrowup: 'fwd', arrowdown: 'back', arrowleft: 'left', arrowright: 'right' };
export class HordeInput {
  constructor(el, opt = {}) {
    this.el = el; this.dead = false; this.keys = new Set(); this.held = { fire: false, ads: false, sprint: false, crouch: false, use: false }; this.pressed = {}; this.move = { x: 0, z: 0 }; this.look = { x: 0, y: 0 }; this.virtual = {}; this.sens = opt.sens || 0.0022; this.touchSens = 0.0048; this.pad = null; this.touch = null; this.locked = false; this.lastDevice = 'keyboard'; this.padPrev = []; this.toggleAds = !!opt.toggleAds; this.stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 }; this.lookId = -1; this.holdBtn = {};
    const on = (t, e, f, o) => { t.addEventListener(e, f, o); (this.off || (this.off = [])).push(() => t.removeEventListener(e, f, o)); };
    on(window, 'keydown', e => { if (this.dead || e.repeat && e.key !== 'Tab') return; const k = e.key.toLowerCase(); if (e.metaKey || e.ctrlKey) return; this.lastDevice = 'keyboard'; this.keys.add(k); const edge = { r: 'reload', q: 'swap', v: 'melee', tab: 'view', x: 'shoulder', escape: 'pause', e: 'use', '1': 'slot1', '2': 'slot2' }[k]; if (edge) this.pressed[edge] = true; if (k === 'tab' || k === ' ' || k.startsWith('arrow')) e.preventDefault(); });
    on(window, 'keyup', e => { this.keys.delete(e.key.toLowerCase()); });
    on(window, 'blur', () => { this.keys.clear(); this.held.fire = this.held.ads = false; });
    on(document, 'pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (!this.locked && !this.dead && this.onUnlock) this.onUnlock(); });
    on(el, 'mousedown', e => { if (this.dead || e.pointerType === 'touch') return; this.lastDevice = 'mouse'; if (!this.locked && this.wantLock) { try { el.requestPointerLock && el.requestPointerLock(); } catch (x) { /* denied */ } } if (e.button === 0) this.mouseFire = true; if (e.button === 2) { if (this.toggleAds) this.adsToggle = !this.adsToggle; else this.mouseAds = true; } });
    on(window, 'mouseup', e => { if (e.button === 0) this.mouseFire = false; if (e.button === 2) this.mouseAds = false; });
    on(window, 'mousemove', e => { if (this.dead || !this.locked) return; this.look.x += e.movementX * this.sens; this.look.y += e.movementY * this.sens; });
    on(el, 'contextmenu', e => e.preventDefault());
    on(el, 'wheel', e => { if (!this.dead && Math.abs(e.deltaY) > 4) this.pressed.swap = true; }, { passive: true });
  }
  // touch controls: `root` is the HUD's touch layer; buttons carry data-act
  mountTouch(root) {
    this.touch = root; const on = (t, e, f, o) => { t.addEventListener(e, f, o); this.off.push(() => t.removeEventListener(e, f, o)); };
    const zone = root.querySelector('.h-stickzone'), pad = root.querySelector('.h-lookpad'), thumb = root.querySelector('.h-thumb'), base = root.querySelector('.h-stickbase');
    on(zone, 'pointerdown', e => { if (this.stick.id >= 0) return; this.lastDevice = 'touch'; zone.setPointerCapture(e.pointerId); const r = zone.getBoundingClientRect(); this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }; base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; base.classList.add('on'); thumb.style.transform = ''; e.preventDefault(); });
    on(zone, 'pointermove', e => { if (e.pointerId !== this.stick.id) return; const dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy, R = 54, l = Math.hypot(dx, dy), k = l > R ? R / l : 1; this.stick.x = dx * k / R; this.stick.y = dy * k / R; thumb.style.transform = `translate(${dx * k}px,${dy * k}px)`; });
    const end = e => { if (e.pointerId !== this.stick.id) return; this.stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 }; base.classList.remove('on'); thumb.style.transform = ''; };
    on(zone, 'pointerup', end); on(zone, 'pointercancel', end);
    on(pad, 'pointerdown', e => { if (this.lookId >= 0) return; this.lastDevice = 'touch'; this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; pad.setPointerCapture(e.pointerId); e.preventDefault(); });
    on(pad, 'pointermove', e => { if (e.pointerId !== this.lookId) return; this.look.x += (e.clientX - this.lx) * this.touchSens; this.look.y += (e.clientY - this.ly) * this.touchSens; this.lx = e.clientX; this.ly = e.clientY; });
    const endLook = e => { if (e.pointerId === this.lookId) this.lookId = -1; }; on(pad, 'pointerup', endLook); on(pad, 'pointercancel', endLook);
    for (const b of root.querySelectorAll('[data-act]')) {
      const act = b.dataset.act, edge = { reload: 'reload', swap: 'swap', melee: 'melee', view: 'view', shoulder: 'shoulder', pause: 'pause' }[act];
      on(b, 'pointerdown', e => { this.lastDevice = 'touch'; b.setPointerCapture(e.pointerId); b.classList.add('down'); this.holdBtn[act] = true; if (edge) this.pressed[edge] = true; if (act === 'ads' && this.toggleAds) this.adsToggle = !this.adsToggle; e.preventDefault(); e.stopPropagation(); });
      const up = e => { b.classList.remove('down'); this.holdBtn[act] = false; }; on(b, 'pointerup', up); on(b, 'pointercancel', up);
    }
  }
  pollPad(dt) {
    let p = null; try { for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.connected && g.mapping === 'standard') { p = g; break; } } catch (e) { /* blocked */ }
    this.pad = p; if (!p) { this.padPrev = []; return null; } const dz = v => Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84, b = i => p.buttons[i] && p.buttons[i].value > 0.5, prev = this.padPrev;
    const out = { mx: dz(p.axes[0]), mz: -dz(p.axes[1]), lx: dz(p.axes[2]), ly: dz(p.axes[3]), fire: b(7), ads: b(6), crouch: b(1), use: b(0), sprint: b(10) };
    const edge = (i, n) => { if (b(i) && !prev[i]) this.pressed[n] = true; }; edge(2, 'reload'); edge(3, 'swap'); edge(5, 'melee'); edge(11, 'melee'); edge(12, 'view'); edge(14, 'shoulder'); edge(9, 'pause'); edge(4, 'shoulder');
    this.padPrev = p.buttons.map((_, i) => b(i)); const m = Math.hypot(out.lx, out.ly), curve = m * (0.4 + m * 0.9); if (m > 0) { this.look.x += out.lx / m * curve * 2.6 * dt; this.look.y += out.ly / m * curve * 2.0 * dt; this.lastDevice = 'gamepad'; }
    if (Math.hypot(out.mx, out.mz) > 0.1 || out.fire || out.ads) this.lastDevice = 'gamepad'; return out;
  }
  // called once per frame by the game; returns a snapshot and clears edges and look
  poll(dt) {
    const K = this.keys, V = this.virtual, g = this.pollPad(dt) || {}, s = this.stick;
    let mx = (K.has('d') || K.has('arrowright') ? 1 : 0) - (K.has('a') || K.has('arrowleft') ? 1 : 0), mz = (K.has('w') || K.has('arrowup') ? 1 : 0) - (K.has('s') || K.has('arrowdown') ? 1 : 0);
    mx += (g.mx || 0) + s.x; mz += (g.mz || 0) - s.y; if (V.mx) mx += V.mx; if (V.mz) mz += V.mz; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const stickPush = Math.hypot(s.x, s.y) > 0.9, H = this.holdBtn;
    const held = {
      fire: !!(this.mouseFire || g.fire || H.fire || V.fire), ads: !!(this.toggleAds ? this.adsToggle : (this.mouseAds || g.ads || H.ads || V.ads)),
      sprint: !!(K.has('shift') || g.sprint || stickPush || V.sprint), crouch: !!(K.has('c') || K.has('control') || g.crouch || H.crouch || V.crouch), use: !!(K.has('f') || g.use || H.use || V.use),
    };
    const out = { move: { x: mx, z: mz }, look: { x: this.look.x + (V.lx || 0), y: this.look.y + (V.ly || 0) }, held, pressed: { ...this.pressed, ...(V.pressed || {}) }, device: this.lastDevice };
    this.look.x = this.look.y = 0; this.pressed = {}; if (V.pressed) V.pressed = {}; return out;
  }
  dispose() { this.dead = true; for (const f of this.off || []) f(); if (document.pointerLockElement === this.el) document.exitPointerLock(); }
}
