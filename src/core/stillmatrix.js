// three works out the place of every object in the scene again each frame, moved or not: a street here has about 8 600 of them and nearly all stand still.
// Here an object is only worked out again when it moved, turned, changed size, got another parent, or its parent did. What you read afterwards is the same as before.
// Each object remembers what its matrix was made from, and which version of its parent it stood on, so it also comes right when a parent was brought up to date on its own (updateWorldMatrix).
import * as THREE from 'three';
const P = THREE.Object3D.prototype;
class Memo { constructor() { this.x = this.y = this.z = this.w = this.a = this.b = this.c = this.i = this.j = this.k = NaN; this.on = null; this.at = -1; this.v = 0; } }
function own(o) {
  const m = o._still ||= new Memo(); if (!o.matrixAutoUpdate) return m;
  const p = o.position, q = o.quaternion, s = o.scale, e = o.matrix.elements;
  if (e[12] === p.x && e[13] === p.y && e[14] === p.z && m.x === q.x && m.y === q.y && m.z === q.z && m.w === q.w && m.a === s.x && m.b === s.y && m.c === s.z && m.i === e[0] && m.j === e[5] && m.k === e[10] && !o.pivot) return m;
  o.updateMatrix(); m.x = q.x; m.y = q.y; m.z = q.z; m.w = q.w; m.a = s.x; m.b = s.y; m.c = s.z; m.i = e[0]; m.j = e[5]; m.k = e[10]; return m;
}
function world(o, m, force) {
  const up = o.parent, pv = up === null ? 0 : (up._still ||= new Memo()).v; if (!(o.matrixWorldNeedsUpdate || force || m.on !== up || m.at !== pv)) return false;
  if (o.matrixWorldAutoUpdate === true) { if (up === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(up.matrixWorld, o.matrix); }
  o.matrixWorldNeedsUpdate = false; m.on = up; m.at = pv; m.v++; return true;
}
export function install() {
  if (P.updateMatrixWorld.still) return;
  P.updateMatrixWorld = function (force) { if (world(this, own(this), force)) force = true; const c = this.children; for (let i = 0, n = c.length; i < n; i++) c[i].updateMatrixWorld(force); };
  P.updateWorldMatrix = function (parents, children, force = false) {
    if (parents === true && this.parent !== null) this.parent.updateWorldMatrix(true, false);
    if (world(this, own(this), force)) force = true; if (children === true) { const c = this.children; for (let i = 0, n = c.length; i < n; i++) c[i].updateWorldMatrix(false, true, force); }
  };
  P.updateMatrixWorld.still = true;
}
install();
