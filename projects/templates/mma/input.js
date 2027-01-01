// Devices for the MMA game: keyboard, gamepad (standard mapping) and touch, all feeding one time-stamped Controller (clock.js). Bindings are remappable
// (keyboard via Controls in the pause panel or {"cmd":"mma.bind"}; gamepad buttons the same way) and stored in localStorage, never in the project.
import { Controller } from './clock.js';
import { BTN, KEYS, PAD } from './data.js';

const STORE = 'n0.mma.bindings', now = () => performance.now() / 1000;
const ACTIONS = ['up', 'down', 'left', 'right', 'SQ', 'TR', 'CR', 'CI', 'MOD', 'GUARD', 'pause', 'rematch'];
export const ACTION_LABEL = { up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', SQ: 'Square: jab', TR: 'Triangle: cross', CR: 'Cross: teep', CI: 'Circle: round kick', MOD: 'Modifier (variations)', GUARD: 'Guard', pause: 'Pause', rematch: 'Rematch' };
export function loadBindings() { let b = {}; try { b = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { /* private mode */ } return { keys: { ...structuredClone(KEYS), ...(b.keys || {}) }, pad: { ...PAD, ...(b.pad || {}) } }; }
export function saveBindings(b) { try { localStorage.setItem(STORE, JSON.stringify(b)); return true; } catch (e) { return false; } }

export class MmaInput {
  constructor(el, o = {}) {
    this.el = el; this.c = new Controller(); this.b = loadBindings(); this.held = new Set(); this.padPrev = {}; this.off = []; this.lastDevice = 'keyboard'; this.capture = null; this.touchId = {};
    this.onPause = o.onPause || null; this.onRematch = o.onRematch || null; this.onPress = o.onPress || null; this.pressLog = [];
    const on = (t, e, f, op) => { t.addEventListener(e, f, op); this.off.push(() => t.removeEventListener(e, f, op)); }; this.on = on;
    on(window, 'keydown', e => this.key(e, true)); on(window, 'keyup', e => this.key(e, false)); on(window, 'blur', () => this.releaseAll());
  }
  // which action a key is bound to (first match)
  actionsFor(k) { const out = []; for (const a of ACTIONS) if ((this.b.keys[a] || []).includes(k)) out.push(a); return out; }
  key(e, down) {
    const k = e.key === ' ' ? ' ' : e.key.toLowerCase(); if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (this.capture && down) { e.preventDefault(); const a = this.capture.action; this.capture.done(k); this.capture = null; void a; return; }
    // The camp chooser uses native keyboard-accessible buttons; do not eat Enter/Space while it has focus.
    if (e.target?.closest?.('.m-camp.on button') && (k === 'enter' || k === ' ' || k === 'tab')) return;
    const acts = this.actionsFor(k); if (!acts.length) return; if (!e.repeat || !down) e.preventDefault(); if (e.repeat) return;
    this.lastDevice = 'keyboard'; if (down) this.held.add(k); else this.held.delete(k);
    for (const a of acts) this.apply(a, down, 'key');
  }
  // an abstract action goes down or up: buttons become Controller events, direction keys re-derive the stick
  apply(a, down, src) {
    const t = now();
    if (BTN[a]) { this.c.push({ t, type: down ? 'down' : 'up', btn: BTN[a], src }); if (down) { this.pressLog.push({ t, a }); if (this.pressLog.length > 64) this.pressLog.shift(); this.onPress && this.onPress(a, t); } return; }
    if (a === 'pause') { if (down && this.onPause) this.onPause(); return; }
    if (a === 'rematch') { if (down && this.onRematch) this.onRematch(); return; }
    if (down) this.dir = { ...(this.dir || {}), [a]: true }; else if (this.dir) delete this.dir[a];
    this.pushKeyStick(t);
  }
  pushKeyStick(t = now()) { const d = this.dir || {}, x = (d.right ? 1 : 0) - (d.left ? 1 : 0), y = (d.up ? 1 : 0) - (d.down ? 1 : 0); this.kx = x; this.ky = y; this.emitStick(t); }
  emitStick(t = now()) {
    const tx = this.tsx || 0, ty = this.tsy || 0, px = this.pdx || 0, py = this.pdy || 0;
    const x = this.kx || px || tx, y = this.ky || py || ty; if (x === this.sx && y === this.sy) return; this.sx = x; this.sy = y; this.c.push({ t, type: 'axis', x, y });
  }
  releaseAll() { this.held.clear(); this.dir = {}; this.kx = this.ky = 0; for (const a of ['SQ', 'TR', 'CR', 'CI', 'MOD', 'GUARD']) this.c.push({ t: now(), type: 'up', btn: BTN[a] }); this.tsx = this.tsy = 0; this.emitStick(); }
  // gamepad: polled once per frame; the events carry the poll time (a browser limit: pads have no event timestamps)
  pollPad() {
    let p = null; try { for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.connected && g.mapping === 'standard') { p = g; break; } } catch (e) { /* blocked */ }
    this.pad = p; if (!p) { if (this.pdx || this.pdy) { this.pdx = this.pdy = 0; this.emitStick(); } return null; }
    const t = now(), dz = v => Math.abs(v) < 0.2 ? 0 : (v - Math.sign(v) * 0.2) / 0.8, bt = i => !!(p.buttons[i] && p.buttons[i].value > 0.5);
    for (const a of ['SQ', 'TR', 'CR', 'CI', 'MOD', 'GUARD', 'pause', 'rematch']) { const i = this.b.pad[a], d = bt(i); if (d !== !!this.padPrev[a]) { this.lastDevice = 'pad'; this.padPrev[a] = d; if (this.capture && this.capture.pad && d) { this.capture.done(i); this.capture = null; } else this.apply(a, d, 'pad'); } }
    const ax = dz(p.axes[0]) || ((bt(15) ? 1 : 0) - (bt(14) ? 1 : 0)), ay = -dz(p.axes[1]) || ((bt(12) ? 1 : 0) - (bt(13) ? 1 : 0)); const m = Math.hypot(ax, ay), k = m > 1 ? 1 / m : 1;
    this.pdx = ax * k; this.pdy = ay * k; this.emitStick(t); return p;
  }
  // rebind: wait for the next key (or pad button) for `action`; resolves with the key. Keyboard: replaces that action's keys.
  rebind(action, o = {}) { return new Promise(res => { this.capture = { action, pad: !!o.pad, done: k => { if (o.pad) this.b.pad[action] = k; else { for (const a of ACTIONS) if (a !== action) this.b.keys[a] = (this.b.keys[a] || []).filter(x => x !== k); this.b.keys[action] = [k]; } saveBindings(this.b); res(k); } }; }); }
  setKey(action, key) { if (!ACTIONS.includes(action)) return { ok: false, msg: 'Unknown action ' + action + '. Actions: ' + ACTIONS.join(', ') }; key = key === 'space' ? ' ' : String(key).toLowerCase(); for (const a of ACTIONS) if (a !== action) this.b.keys[a] = (this.b.keys[a] || []).filter(x => x !== key); this.b.keys[action] = [key]; saveBindings(this.b); return { ok: true, keys: this.b.keys[action] }; }
  resetBindings() { this.b = { keys: structuredClone(KEYS), pad: { ...PAD } }; saveBindings(this.b); }
  // touch layer built by the HUD: a floating stick on the left half, buttons carry data-btn
  mountTouch(root) {
    this.touch = root; const zone = root.querySelector('.m-stickzone'), base = root.querySelector('.m-stickbase'), thumb = root.querySelector('.m-thumb'); let st = null; const R = 56;
    this.on(zone, 'pointerdown', e => { if (st) return; this.lastDevice = 'touch'; zone.setPointerCapture(e.pointerId); const r = zone.getBoundingClientRect(); st = { id: e.pointerId, ox: e.clientX, oy: e.clientY }; base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; base.classList.add('on'); e.preventDefault(); });
    this.on(zone, 'pointermove', e => { if (!st || e.pointerId !== st.id) return; let dx = e.clientX - st.ox, dy = e.clientY - st.oy; const l = Math.hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k; thumb.style.transform = `translate(${dx}px,${dy}px)`; const sx = dx / R, sy = -dy / R; this.tsx = Math.abs(sx) < 0.18 ? 0 : sx; this.tsy = Math.abs(sy) < 0.18 ? 0 : sy; this.emitStick(); });
    const end = e => { if (!st || e.pointerId !== st.id) return; st = null; this.tsx = this.tsy = 0; base.classList.remove('on'); thumb.style.transform = ''; this.emitStick(); };
    this.on(zone, 'pointerup', end); this.on(zone, 'pointercancel', end);
    for (const b of root.querySelectorAll('[data-btn]')) {
      const a = b.dataset.btn; this.on(b, 'pointerdown', e => { this.lastDevice = 'touch'; b.setPointerCapture(e.pointerId); b.classList.add('down'); this.apply(a, true, 'touch'); e.preventDefault(); });
      const up = () => { b.classList.remove('down'); this.apply(a, false, 'touch'); }; this.on(b, 'pointerup', up); this.on(b, 'pointercancel', up);
    }
  }
  dispose() { for (const f of this.off) f(); this.off = []; }
}
