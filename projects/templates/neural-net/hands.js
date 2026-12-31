// Hands that are not a keyboard: a thumb stick and buttons on a touch screen, and a controller. Both press the same keys the keyboard does, so the game has one set of rules for what a press means.
const PAD = { 0: ' ', 1: 'q', 2: 'e', 3: 'f', 8: 'tab', 9: 'm', 10: 'shift', 12: '1', 13: '2', 14: '3', 15: '4' }, BOUT = { 0: 'l', 1: 'i', 2: 'j', 3: 'k', 4: ' ', 5: 'shift', 7: 'k' };
export class Hands {
  constructor(g) { this.g = g; this.x = this.y = 0; this.was = new Map(); if (matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 900) this.touch(); }
  press(k, on) { const g = this.g; if (g.phase !== 'in') return; if (on) { if (g.keys.has(k)) return; g.keys.add(k); if (g.hud.cab) { if((k==='k'||k==='f')&&g.hud.cab.rank?.available&&g.hud.cab.c.phase!=='play'){const q=g.hud.cab;(document.activeElement===q.rank.button?q.go:q.rank.button).focus();} if (k === 'e' || k === ' ' || k === 'enter') g.hud.cabKey(); if (k === 'q' || k === 'tab') g.hud.arcade(null); return; } if (g.corner() >= 0) g.punch(); else g.tap(k); } else { g.keys.delete(k); if (g.corner() >= 0) g.punch(); } }
  touch() {
    const g = this.g, root = g.hud.root, pad = document.createElement('div'), stick = document.createElement('div'), knob = document.createElement('i'), acts = document.createElement('div'); root.classList.add('touch'); pad.className = 'nn-pad'; stick.className = 'stick'; acts.className = 'nn-acts'; stick.append(knob); pad.append(stick, acts); root.insertBefore(pad, root.children[1]); this.pad = pad; let id = null;
    const move = e => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.left - 66) / 52, y = (e.clientY - r.top - 66) / 52, l = Math.max(1, Math.hypot(x, y)); this.x = x / l; this.y = -y / l; knob.style.transform = `translate(${this.x * 40}px,${-this.y * 40}px)`; Math.hypot(this.x, this.y) > 0.92 ? g.keys.add('shift') : g.keys.delete('shift'); if (g.corner() >= 0) g.punch(); }, up = () => { id = null; this.x = this.y = 0; knob.style.transform = ''; g.keys.delete('shift'); };
    stick.addEventListener('pointerdown', e => { id = e.pointerId; stick.setPointerCapture(id); move(e); e.preventDefault(); if (g.seat) g.tap('e'); }); stick.addEventListener('pointermove', e => e.pointerId === id && move(e)); stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
    this.buttons = []; for (const [text, k, fight] of [['Ways', 'f', 'Hook'], ['Talk', 'enter', 'Guard'], ['Use', 'e', 'Jab'], ['Jump', ' ', 'Cross']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; const key = () => (g.arr ? { f: 'r', enter: 'escape' }[k] || k : g.corner() >= 0 || g.duel ? { Hook: 'l', Guard: g.duel ? 'k' : ' ', Jab: 'j', Cross: g.duel ? 'j' : 'k' }[fight] : k); let held = null; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.press(held = key(), true); }); const off = () => { if (held) this.press(held, false); held = null; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); acts.append(b); this.buttons.push([b, text, fight]); }
    // the rest of the screen turns the camera, and a tap on the prompt uses it
    let look = null; const cv = g.r.domElement; pad.style.pointerEvents = 'none'; this.offs = []; const on = (n, f) => { cv.addEventListener(n, f); this.offs.push(() => cv.removeEventListener(n, f)); }; on('touchstart', e => { const t = e.changedTouches[0]; look = [t.identifier, t.clientX, t.clientY]; }); on('touchmove', e => { for (const t of e.changedTouches) if (look && t.identifier === look[0]) { g.yaw -= (t.clientX - look[1]) * 0.006; g.pitch = Math.max(-0.5, Math.min(1.1, g.pitch + (t.clientY - look[2]) * 0.005)); look = [t.identifier, t.clientX, t.clientY]; } }); g.hud.prompt.addEventListener('click', () => g.phase === 'in' && g.use()); g.isTouch = true;
  }
  // A dial is a real menu on a controller, not an overlay on the walk controls.
  // Release gameplay buttons when entering it; holding the opener must not
  // immediately close the dial on the following frame.
  dialPad(p) {
    const g = this.g, dial = g.hud.dialEl; this.x = this.y = 0;
    const down = new Set(p.buttons.map((b, i) => b.pressed ? i : -1).filter(i => i >= 0));
    if (!this.menuOpen) { this.menuOpen = true; for (const k of this.was.values()) g.keys.delete(k); this.was.clear(); this.menuWas = down; return; }
    const fresh = i => down.has(i) && !this.menuWas.has(i);
    const visible = b => !b.disabled && b.getClientRects().length > 0 && !b.closest('[hidden]');
    const controls = () => [...dial.querySelectorAll('button:not(:disabled),input:not(:disabled)')].filter(visible);
    if (fresh(1) || fresh(8) || fresh(9)) g.hud.dial(false);
    else if (fresh(4) || fresh(5)) {
      const tabs = [...dial.querySelectorAll('[role=tab]')].filter(visible), i = tabs.findIndex(b => b.getAttribute('aria-selected') === 'true');
      const b = tabs[(Math.max(i, 0) + (fresh(4) ? -1 : 1) + tabs.length) % tabs.length]; if (b) { b.click(); b.focus({ preventScroll: true }); }
    } else {
      const f = controls(), i = f.indexOf(document.activeElement), delta = fresh(12) || fresh(14) ? -1 : fresh(13) || fresh(15) ? 1 : 0;
      if (delta && f.length) { const b = f[i < 0 ? (delta < 0 ? f.length-1 : 0) : (i + delta + f.length) % f.length]; b.focus(); }
      else if (fresh(0)) { const b = i < 0 ? f[0] : f[i]; if (b) { b.focus({ preventScroll: true }); if (b.tagName === 'BUTTON') b.click(); } }
    }
    this.menuWas = down;
  }
  step(dt) {
    const g = this.g; if (this.pad) { const show = g.phase === 'in' && !g.hud.dialEl && (!g.hud.sideEl || !!g.arr); if (show !== this.shown) { this.shown = show; this.pad.style.visibility = show ? '' : 'hidden'; } } if (this.buttons) { const f = g.hud.cab ? 2 : g.arr ? 3 : g.corner() >= 0 || !!g.duel ? 1 : 0; g.hud.root.classList.toggle('placing', f === 3); if (f !== this.fighting) { this.fighting = f; this.buttons.forEach(([b, t, n], i) => { b.textContent = f === 3 ? ['Turn', 'Done', 'Place', 'Jump'][i] : f === 2 ? ['B', '', 'A', 'A'][i] : f ? n : t; b.hidden = f === 2 && i % 2 === 1; }); } }
    const p = [...(navigator.getGamepads?.() || [])].find(q => q?.connected && q.mapping === 'standard'); if (!p) { if (this.on) { this.on = false; this.x = this.y = 0; } return; } this.on = true; if (g.hud.dialEl) return this.dialPad(p); if (this.menuOpen) { this.menuOpen = false; this.menuWas = null; for (const [i, b] of p.buttons.entries()) if (b.pressed) this.was.set(i, 'menu-held'); } const dead = v => (Math.abs(v) < 0.16 ? 0 : v); this.x = dead(p.axes[0]); this.y = -dead(p.axes[1]); g.yaw -= dead(p.axes[2]) * dt * 2.8; g.pitch = Math.max(-0.5, Math.min(1.1, g.pitch + dead(p.axes[3]) * dt * 2)); const map = g.corner() >= 0 || g.duel ? BOUT : PAD;
    p.buttons.forEach((b, i) => { const was = this.was.get(i); if (b.pressed && !was) { const k = map[i]; if (!k) return; if (g.phase === 'title') { if (i === 0) g.hud.goBtn.click(); return; } this.was.set(i, k); if (g.hud.dialEl && (k === 'tab' || k === 'm' || k === 'q')) return g.hud.dial(false); this.press(k, true); } else if (!b.pressed && was) { this.was.delete(i); this.press(was, false); } });
  }
  dispose() { for (const f of this.offs || []) f(); this.pad?.remove(); }
}
