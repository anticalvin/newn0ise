// Intro camera: a data-driven fly-through. Keys are {t, pos:[x,y,z], look:[x,y,z], fov?}; the camera follows a smooth Catmull-Rom path through them and hands back to
// the normal rig when it ends (or the player presses a key or taps). Core command `intro.set {keys}` stores a path, `intro.play` runs it; a project can ship its own.
import * as THREE from 'three';

const cr = (p0, p1, p2, p3, t, out) => { const t2 = t * t, t3 = t2 * t; return out.set(...[0, 1, 2].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3))); };
const ease = t => t * t * (3 - 2 * t);

export class Intro {
  constructor(app) { this.a = app; this.keys = []; this.active = false; this.t = 0; this.v = new THREE.Vector3(); this.l = new THREE.Vector3(); this.skip = () => this.stop(true); }
  set(keys) { if (!Array.isArray(keys) || keys.length < 2) return { ok: false, code: 'intro.invalid', msg: 'An intro needs at least two keys: [{t, pos:[x,y,z], look:[x,y,z]}, ...]', path: 'keys' }; for (const [i, k] of keys.entries()) if (!(k && Array.isArray(k.pos) && Array.isArray(k.look) && Number.isFinite(k.t))) return { ok: false, code: 'intro.invalid', msg: `Key ${i} needs t, pos [x,y,z] and look [x,y,z]`, path: 'keys.' + i }; this.keys = keys.slice().sort((a, b) => a.t - b.t); return { ok: true, msg: keys.length + ' keys, ' + this.keys[this.keys.length - 1].t + ' s' }; }
  play() { if (!this.keys.length) return { ok: false, code: 'intro.none', msg: 'No intro path set. Use intro.set first.' }; this.active = true; this.t = 0; this.fov0 = this.a.camera.fov; this.a.cinematic = true; addEventListener('keydown', this.skip, { once: true }); addEventListener('pointerdown', this.skip, { once: true }); document.body.classList.add('intro-on'); this.a.events && this.a.events.emit('intro.started', {}); return { ok: true, msg: 'Playing' }; }
  stop(skipped) { if (!this.active) return; this.active = false; this.a.cinematic = false; removeEventListener('keydown', this.skip); removeEventListener('pointerdown', this.skip); document.body.classList.remove('intro-on'); this.a.camera.fov = this.fov0; this.a.camera.updateProjectionMatrix(); this.a.rig.snap(); this.a.events && this.a.events.emit('intro.ended', { skipped: !!skipped }); }
  // called each frame after the rig; overrides the camera while active
  apply(camera, dt) {
    if (!this.active) return; this.t += dt; const K = this.keys, T = K[K.length - 1].t; if (this.t >= T) { this.stop(false); return; }
    let i = 0; while (i < K.length - 2 && this.t > K[i + 1].t) i++; const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(K.length - 1, i + 2)], u = ease(Math.min(1, Math.max(0, (this.t - k1.t) / Math.max(1e-3, k2.t - k1.t))));
    cr(k0.pos, k1.pos, k2.pos, k3.pos, u, this.v); cr(k0.look, k1.look, k2.look, k3.look, u, this.l); camera.position.copy(this.v); camera.lookAt(this.l);
    const f = (k1.fov ?? this.fov0) + ((k2.fov ?? this.fov0) - (k1.fov ?? this.fov0)) * u; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
}
