// A camera you fly: drag to look, WASD or arrows to move, Q and E down and up, Shift faster, wheel to go forward, [ and ] to change the lens.
// It can look anywhere, which the orbiting editor camera cannot, so it is what shots are framed with. One per app; whoever starts it gets the view back at the end.
import { aimCamera, poseOfCamera } from './stage.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TYPING = /^(INPUT|TEXTAREA|SELECT)$/;
export class FlyCam {
  constructor(app) { this.a = app; this.on = false; this.keys = new Set(); this.v = [0, 0, 0]; this.speed = 7; this.drag = null; this.down = e => this.press(e); this.move = e => this.look(e); this.up = e => this.lift(e); this.wheel = e => this.roll(e); this.kd = e => this.key(e, true); this.ku = e => this.key(e, false); this.blur = () => this.keys.clear(); }
  // o: { pose, onChange(pose), onEnd(), click(event) }
  start(o = {}) {
    if (this.on) this.stop(); this.o = o; this.on = true; this.pose = { ...(o.pose || poseOfCamera(this.a.camera)) }; this.pose.pos = [...this.pose.pos]; this.fov0 = this.a.camera.fov; const c = this.a.renderer.domElement;
    c.addEventListener('pointerdown', this.down, true); addEventListener('pointermove', this.move, true); addEventListener('pointerup', this.up, true); addEventListener('pointercancel', this.up, true); c.addEventListener('wheel', this.wheel, { capture: true, passive: false }); addEventListener('keydown', this.kd, true); addEventListener('keyup', this.ku, true); addEventListener('blur', this.blur); document.body.classList.add('n0-flying');
  }
  stop() {
    if (!this.on) return; this.on = false; this.keys.clear(); this.drag = null; const c = this.a.renderer.domElement; c.removeEventListener('pointerdown', this.down, true); removeEventListener('pointermove', this.move, true); removeEventListener('pointerup', this.up, true); removeEventListener('pointercancel', this.up, true); c.removeEventListener('wheel', this.wheel, true); removeEventListener('keydown', this.kd, true); removeEventListener('keyup', this.ku, true); removeEventListener('blur', this.blur); document.body.classList.remove('n0-flying');
    this.a.camera.fov = this.fov0; this.a.camera.updateProjectionMatrix(); lookFrom(this.a, this.pose); const o = this.o; this.o = {}; o.onEnd?.();
  }
  press(e) { if (this.a.editor?.gizmoHot?.()) return; e.stopImmediatePropagation(); e.preventDefault(); document.activeElement?.blur?.(); this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; }
  look(e) { const d = this.drag; if (!d || e.pointerId !== d.id) return; e.stopImmediatePropagation(); const dx = e.clientX - d.x, dy = e.clientY - d.y, k = .0042 * (this.pose.fov || 50) / 55; d.x = e.clientX; d.y = e.clientY; d.far += Math.abs(dx) + Math.abs(dy); this.pose.yaw += dx * k; this.pose.pitch = clamp(this.pose.pitch + dy * k, -1.5, 1.5); this.changed(); }
  lift(e) { const d = this.drag; if (!d || e.pointerId !== d.id) return; e.stopImmediatePropagation(); this.drag = null; if (d.far < 5 && e.type === 'pointerup') this.o.click?.(e); }
  roll(e) { e.preventDefault(); e.stopImmediatePropagation(); const f = this.dir(), s = clamp(-e.deltaY, -120, 120) * .012; for (let i = 0; i < 3; i++) this.pose.pos[i] += f[i] * s; this.floor(); this.changed(); }
  key(e, on) {
    if (TYPING.test(e.target?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code; if (!/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Bracket(Left|Right))$/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation();
    if (c.startsWith('Bracket')) { if (on) { this.pose.fov = clamp((this.pose.fov || 50) + (c === 'BracketLeft' ? -2 : 2), 10, 100); this.changed(); } return; } on ? this.keys.add(c) : this.keys.delete(c);
  }
  dir() { const p = this.pose; return [Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch)]; }
  floor() { const p = this.pose.pos; p[1] = Math.max(p[1], this.a.terrain.hAt(p[0], p[2]) + .15); }
  changed() { this.o.onChange?.(this.pose); this.a.bump?.(); }
  update(camera, dt) {
    const k = this.keys, h = n => k.has(n) ? 1 : 0, f = this.dir(), y = this.pose.yaw, fw = h('KeyW') + h('ArrowUp') - h('KeyS') - h('ArrowDown'), sd = h('KeyD') + h('ArrowRight') - h('KeyA') - h('ArrowLeft'), up = h('KeyE') - h('KeyQ'), s = this.speed * (k.has('ShiftLeft') || k.has('ShiftRight') ? 3.5 : 1);
    const want = [(f[0] * fw - Math.cos(y) * sd) * s, (f[1] * fw + up) * s, (f[2] * fw + Math.sin(y) * sd) * s], q = 1 - Math.exp(-11 * dt); let m = 0; for (let i = 0; i < 3; i++) { this.v[i] += (want[i] - this.v[i]) * q; m += Math.abs(this.v[i]); }
    if (m > .01) { for (let i = 0; i < 3; i++) this.pose.pos[i] += this.v[i] * dt; this.floor(); this.changed(); } aimCamera(camera, this.pose);
  }
}
// put the orbiting editor camera where a free view is, as nearly as it can (it cannot look up)
export function lookFrom(app, v) {
  const d = [Math.sin(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch), Math.cos(v.yaw) * Math.cos(v.pitch)]; let n = 9; for (let t = 1; t < 60; t += .5) { const x = v.pos[0] + d[0] * t, z = v.pos[2] + d[2] * t; if (v.pos[1] + d[1] * t <= app.terrain.hAt(x, z) + .6) { n = Math.max(3, t); break; } }
  app.cam.target.set(v.pos[0] + d[0] * n, v.pos[1] + d[1] * n, v.pos[2] + d[2] * n); app.rig.setView(v.yaw + Math.PI, Math.min(1.45, Math.max(.03, -v.pitch)), n); app.rig.snap();
}
