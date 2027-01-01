// Through your own eyes. Indoors you have a body: look down and there are your chest, your legs and the hands that hold what you carry. And with a gun out, the right stick pressed in (or the middle mouse button, or T)
// puts your eye behind the sights, wherever you are: the real gun in your real hands, brought up in front of you. Press again, run, or put it away, and you are back over the shoulder.
import {cameraFirst} from '../../../src/core/perspective.js';
import * as THREE from 'three';
const S = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3();
const LONG = new Set(['rifle', 'shotgun', 'smg', 'repeater']);
export class Eyes {
  constructor(world) { this.w = world; this.on = false; this.k = 0; this.head = null; this.hid = false; }
  get can() { const w = this.w; return w.brawl.gunOut && w.brawl.canAttack() && !w.walker.c && !w.walker.m && !w.shell?.tv?.seated && !w.sitting?.on; }
  toggle(on = !this.on) { if (on && !this.can) return false; if (on === this.on) return true; this.on = on; if (!on) this.w.brawl.aiming = false; this.w.a.fx?.play?.('click', on ? .55 : .35); this.w.a.hap?.(); return true; }
  update(dt) { const w = this.w; if (this.on && (!this.can || w.walker.running && !w.brawl.held)) this.toggle(false); if (this.on) w.brawl.aiming = true; const t = this.on ? 1 : 0; this.k += (t - this.k) * (1 - Math.exp(-(this.on ? 16 : 13) * dt)); if (Math.abs(t - this.k) < .004) this.k = t; }
  /* seen from inside: your own head is out of the way, the rest of you is there */
  bare(hide) { const ch = this.w.a.character, b = ch.model?.boneOf?.('head') || null; if (b !== this.head) { this.head?.scale.setScalar(1); this.head = b; this.hid = false; } if (hide === this.hid) return; this.hid = hide; if (b) b.scale.setScalar(hide ? .001 : 1); else ch.headG.visible = !hide; ch.root.updateMatrixWorld(true); }
  /* the body faces where you look, or you would see your own shoulder come round */
  turn(yaw) { const w = this.w; if (!(this.k > .5 || cameraFirst(w.a) && !w.driving || (w.home || w.inShop) && w.a.viewGesture?.choice!=='third' && !w.shell?.tv?.seated && !w.sitting?.on && !w.knocked && !w.aim.armed)) return yaw; return w.a.cam.yaw + Math.PI; }
  /* the camera behind the sights. After every other view has been worked out */
  place(cam) {
    const w = this.w, ch = w.a.character, rig = ch.gunRig; if (this.k < .01 || !rig) { if (this.near) { this.near = false; cam.near = w.home || w.inShop ? .06 : .4; cam.updateProjectionMatrix(); } return false; }
    const c = w.a.cam, cp = Math.cos(c.pitch), long = LONG.has(w.brawl.weapon), e = this.k * this.k * (3 - 2 * this.k); D.set(-Math.sin(c.yaw) * cp, -Math.sin(c.pitch), -Math.cos(c.yaw) * cp);
    ch.root.visible = true; rig.group.updateWorldMatrix(true, false); S.fromArray(rig.sight); rig.group.localToWorld(S); S.addScaledVector(D, long ? -.17 : -.36); S.y += .016;
    const me = Q.set(w.walker.x - w.origin.x, w.walker.y + 1.6 - (w.walker.low || 0) * .55, w.walker.z - w.origin.z); if (S.distanceTo(me) > .7) S.sub(me).setLength(.7).add(me);   /* a gun knocked aside does not take your eye with it */
    cam.position.lerp(S, e); if (!this.near) { this.near = true; cam.near = .05; cam.updateProjectionMatrix(); } S.copy(cam.position).addScaledVector(D, 5); cam.lookAt(S); return true;
  }
  /* indoors, with nothing drawn: from just in front of your own face */
  look(cam, target) { const w = this.w, c = w.a.cam, cp = Math.cos(c.pitch), f = .05 + Math.max(0, c.pitch) * .06, x = w.walker.x - w.origin.x, z = w.walker.z - w.origin.z; cam.position.set(x - Math.sin(c.yaw) * f, w.walker.y + 1.61 - (w.walker.low || 0) * .55, z - Math.cos(c.yaw) * f); target.set(cam.position.x - Math.sin(c.yaw) * cp, cam.position.y - Math.sin(c.pitch), cam.position.z - Math.cos(c.yaw) * cp); cam.lookAt(target); w.a.character.root.visible = !w.knocked; }
}
