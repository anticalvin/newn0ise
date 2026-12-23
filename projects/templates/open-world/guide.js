// The route on the road itself: a row of small arrows ahead of you, on the way to a job or to the pin you dropped on the map. They fade in ahead and out at the far end, and sit on whatever deck you are on.
import * as THREE from 'three';
import { INK } from './mapink.js';
import { carriageWidth, direction } from './roads.js';

/** Places for arrows along a route. points: [{x, z}] from where you are. Every `gap` metres between `from` and `to` metres along it, on fixed marks counted back from the end of the route, so they stand still while you drive. */
export function trail(points, { gap = 14, from = 12, to = 150 } = {}) {
  const out = []; if (!points || points.length < 2) return out; let total = 0; const L = []; for (let i = 1; i < points.length; i++) total += L[i] = Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  let d = 0; for (let i = 1; i < points.length && d < to; d += L[i++]) { if (!(L[i] > 0)) continue; const a = points[i - 1], b = points[i], yaw = Math.atan2(b.x - a.x, b.z - a.z); let left = (total - d) % gap; for (let t = left; t < L[i]; t += gap) { const at = d + t; if (at < from) continue; if (at > to) break; out.push([a.x + (b.x - a.x) * t / L[i], a.z + (b.z - a.z) * t / L[i], yaw, at]); } }
  return out;
}
export class Guide {
  constructor(world) { this.w = world; this.t = 0; }
  make() {
    const s = new THREE.Shape([[-1, -1.9], [0, .3], [1, -1.9], [1, -.4], [0, 1.9], [-1, -.4]].map(p => new THREE.Vector2(...p))), g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI);
    this.mat = new THREE.MeshBasicMaterial({ color: INK.route, transparent: true, opacity: .92, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, side: THREE.DoubleSide }); this.mesh = new THREE.InstancedMesh(g, this.mat, 16); this.mesh.name = 'route arrows'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.count = 0; this.w.group.add(this.mesh); this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  update(dt, route, dark = 0) {
    const w = this.w, on = route?.length > 1 && !w.home && !w.god && !w.storeActive && !w.profile; if (!on) { if (this.mesh) this.mesh.count = 0; return; } if (!this.mesh) this.make();
    if ((this.t -= dt) > 0) return; this.t = .1; let y = w.driving ? w.car.y : w.walker.y, n = 0; for (let [x, z, yaw, d] of trail(route)) { if (n > 15) break; const fx = Math.sin(yaw), fz = Math.cos(yaw), r = w.driving ? w.roadAt?.(x, z)?.edge?.r : null; if (r && !direction(r)) { const k = carriageWidth(r) / 4; x += fz * k; z -= fx * k; }   // your lane is the left one
      const h = w.groundAt(x, z, y), a = w.groundAt(x + fx, z + fz, h), b = w.groundAt(x - fx, z - fz, h); if (Math.abs(h - y) > 9) break; y = h; const k = Math.min(1, (d - 8) / 14, (156 - d) / 40); this.E.set(-Math.atan2(a - b, 2), yaw, 0); this.mesh.setMatrixAt(n++, this.M.compose(this.P.set(x - w.origin.x, Math.max(h, (a + b) / 2) + .24, z - w.origin.z), this.Q.setFromEuler(this.E), this.S.set(k, 1, k))); }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mat.opacity = .92 - .3 * dark;
  }
  clear() { if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.dispose(); this.mesh = null; } }
}
