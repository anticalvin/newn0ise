// Device framework: a handheld screen that exists in the world, not a menu. A Device is a physical mesh (body, glass, camera bump) with named grip anchors, held in the
// character's right hand with an arm pose, raised to a close camera over the shoulder, and drawn on a canvas that is the mesh's real screen texture. Touches are ray-cast
// from the pointer onto the screen, so what you tap is what you see. Apps are plain objects {id, name, color, glyph, draw(d, g), tap(d, x, y), scroll(d, dy), onOpen?} that read
// real game state; the phone (phone.js) is one Device, a radio or a scanner would be another. While open the device owns input (session context 'phone').
import * as THREE from 'three';
import { clamp } from './util.js';

const W = 512, H = 1024, BW = 0.074, BH = 0.156, BD = 0.0085;
const ease = t => t * t * (3 - 2 * t);
export class Device {
  constructor(app, { name = 'Phone', apps = [], statusLeft = () => '' } = {}) {
    this.a = app; this.name = name; this.apps = apps; this.statusLeft = statusLeft; this.open = false; this.amt = 0; this.app = 'home'; this.hits = []; this.scroll = 0; this.dirty = true; this.pick = null; this.t = 0; this.drag = null; this.full = null;
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H; this.g = this.canvas.getContext('2d'); this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    // mesh: rounded body, glass with the live screen, camera bump; anchors are named empties other systems read (grip, thumb, screen, lens)
    const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(BW, BH, 0.011), { depth: BD, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 6 }), new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.32, metalness: 0.85 })); body.position.z = -BD;
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.006, BH - 0.01), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); this.screen.position.z = 0.0013;
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.003, 18), new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.2, metalness: 0.6 })); bump.rotation.x = Math.PI / 2; bump.position.set(-BW * 0.25, BH * 0.38, -BD - 0.0022);
    const glass=new THREE.Mesh(new THREE.ShapeGeometry(rr(BW-.002,BH-.002,.009)),
      new THREE.MeshPhysicalMaterial({color:0xcceaff,transparent:true,opacity:.055,roughness:.12,clearcoat:1,depthWrite:false}));
    glass.position.z=.0016;
    this.screen.add(glass);
    this.root = new THREE.Group(); this.root.add(body, this.screen, bump); this.root.visible = false; app.scene.add(this.root); this.anchors = { grip: new THREE.Object3D(), thumb: new THREE.Object3D(), screen: new THREE.Object3D(), lens: new THREE.Object3D() };
    this.anchors.grip.position.set(0.0, -BH * 0.18, -BD); this.anchors.thumb.position.set(BW * 0.34, -BH * 0.1, 0.001); this.anchors.lens.position.copy(bump.position); for (const k in this.anchors) this.root.add(this.anchors[k]);
    this.ray = new THREE.Raycaster(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4();
    const cv = app.canvas, dn = e => this.pdown(e), mv = e => this.pmove(e), up = e => this.pup(e), wh = e => { if (!this.open) return; e.preventDefault(); e.stopImmediatePropagation(); this.scrollBy(e.deltaY * 0.6); };
    cv.addEventListener('pointerdown', dn, true); cv.addEventListener('pointermove', mv, true); cv.addEventListener('pointerup', up, true); cv.addEventListener('pointercancel', up, true); cv.addEventListener('wheel', wh, { capture: true, passive: false }); this.off = () => { cv.removeEventListener('pointerdown', dn, true); cv.removeEventListener('pointermove', mv, true); cv.removeEventListener('pointerup', up, true); cv.removeEventListener('pointercancel', up, true); cv.removeEventListener('wheel', wh, true); };
    this.key = e => { if (!this.open) return; if (e.key === 'Escape') { e.preventDefault(); if (this.app !== 'home') this.go('home'); else this.close(); } else if (e.key === 'ArrowDown') this.scrollBy(60); else if (e.key === 'ArrowUp') this.scrollBy(-60); }; addEventListener('keydown', this.key);
    this.btn = null;
  }
  // ---- opening and closing ----
  go(id) { const ap = this.apps.find(x => x.id === id); this.app = ap ? id : 'home'; this.scroll = 0; this.dirty = true; if (ap && ap.onOpen) ap.onOpen(this); this.a.events.emit('device.app', { device: this.name, app: this.app }); }
  show(id) {
    if (this.open) { if (id) this.go(id); return { ok: true, msg: 'Already open' }; } const A = this.a, P = A.player; if (!P || !P.alive || A.mode !== 'explore') return { ok: false, code: 'device.idle', msg: 'Press Play first; the phone is part of the running game.' };
    if (A.driving && A.driving.speed > 4) return { ok: false, code: 'device.busy', msg: 'Slow down before using the phone.' }; if (A.cinematic) return { ok: false, code: 'device.busy', msg: 'Wait for the intro to end.' };
    document.body.classList.add("reading-phone"); this.open = true; this.root.visible = true; this.prev = { carry: P.carryPose, fov: A.camera.fov }; if (!P.carryPose) P.carryPose = 'phone'; A.session.enter('phone'); this.go(id || 'home'); A.events.emit('device.opened', { device: this.name }); return { ok: true, msg: 'Phone raised' };
  }
  close() { if (!this.open) return { ok: true, msg: 'Closed' }; const A = this.a, P = A.player; document.body.classList.remove("reading-phone"); this.open = false; if (P && P.carryPose === 'phone') P.carryPose = null; A.session.leave('phone'); if (this.full) this.endFull(); this.drag = null; A.events.emit('device.closed', { device: this.name }); return { ok: true, msg: 'Phone away' }; }
  toggle() { return this.open ? this.close() : this.show(); }
  // ---- input on the screen ----
  hitUv(e) {
    const A=this.a, r=A.canvas.getBoundingClientRect();
    A.camera.updateMatrixWorld();
    this.screen.updateWorldMatrix(true,false);
    this.ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),A.camera);
    // Intersect in display space, including touches on the diagonal shared by the two triangles.
    const ray=this.ray.ray.clone().applyMatrix4(this.m.copy(this.screen.matrixWorld).invert());
    if(ray.direction.z>=0 || ray.origin.z<0) return null;
    const p=ray.at(-ray.origin.z/ray.direction.z,this.v);
    const x=p.x/(BW-.006)+.5, y=.5-p.y/(BH-.01);
    return x>=0 && x<=1 && y>=0 && y<=1 ? {x:x*W,y:y*H} : null;
  }
  pdown(e) { if (!this.open || this.full) return; e.stopImmediatePropagation(); e.preventDefault(); const p = this.hitUv(e); if (!p) { if (this.amt > 0.9) this.close(); return; } this.drag = { x: p.x, y: p.y, sy: this.scroll, moved: 0, id: e.pointerId }; }
  pmove(e) { if (!this.open || this.full) return; e.stopImmediatePropagation(); const d = this.drag; if (!d) return; const p = this.hitUv(e); if (!p) return; d.moved += Math.abs(p.y - d.y) + Math.abs(p.x - d.x) * 0.2; if (d.moved > 14) { this.scroll = clamp(d.sy + (d.y - p.y), 0, this.maxScroll || 0); this.dirty = true; } }
  pup(e) { if (!this.open || this.full) return; e.stopImmediatePropagation(); const d = this.drag; this.drag = null; if (!d) return; if (d.moved < 14) this.tap(d.x, d.y); }
  scrollBy(dy) { this.scroll = clamp(this.scroll + dy, 0, this.maxScroll || 0); this.dirty = true; }
  tap(x, y) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { this.a.fx && this.a.fx.play('pickup', 0.25); h.f(); this.dirty = true; return true; } } return false; }
  hit(x, y, w, h, f) { this.hits.push({ x, y, w, h, f }); }
  // a full-screen app (the camera) hides the phone and returns the normal camera with a DOM overlay: used where the app needs to SEE the world
  beginFull(el) { this.a.session.leave('phone'); this.a.session.enter('viewfinder'); this.full = el; this.root.visible = false; document.body.appendChild(el); document.body.classList.add('n0-fullcam'); }
  endFull() { this.a.session.leave('viewfinder'); if (this.open) this.a.session.enter('phone'); document.body.classList.remove('n0-fullcam'); if (this.full) { this.full.remove(); this.full = null; } if (this.open) this.root.visible = true; if (this.lensFov) { const c = this.a.camera; c.fov = this.lensFov; c.updateProjectionMatrix(); this.lensFov = 0; } }
  // ---- drawing ----
  draw() {
    const g = this.g, ap = this.apps.find(x => x.id === this.app); this.hits = []; g.save(); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H);
    if (this.app === 'home' || !ap) this.home(g); else { ap.draw(this, g); }
    // status bar (real clock) and home bar
    const env = this.a.env, tm = env ? env.p.time : 0, hh = Math.floor(tm) % 24, mm = Math.floor((tm % 1) * 60); g.fillStyle = 'rgba(11,12,14,.9)'; g.fillRect(0, 0, W, 56); g.fillStyle = '#f4efe6'; g.font = '600 26px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText(String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), 28, 38); g.textAlign = 'right'; g.font = '500 20px system-ui,sans-serif'; g.fillStyle = '#9ea3a8'; g.fillText(this.statusLeft(this), W - 28, 36);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(W / 2 - 70, H - 22, 140, 6); this.hit(W / 2 - 110, H - 56, 220, 56, () => { if (this.app !== 'home') this.go('home'); });
    g.restore(); this.tex.needsUpdate = true; this.dirty = false;
  }
  home(g) {
    g.textAlign = 'center'; g.fillStyle = '#f4efe6'; g.font = '300 56px system-ui,sans-serif'; g.fillText(this.name, W / 2, 150); const cols = 3, size = 124, gapX = (W - cols * size) / (cols + 1);
    this.apps.forEach((ap, i) => { const cx = gapX + (i % cols) * (size + gapX), cy = 230 + Math.floor(i / cols) * 200; g.fillStyle = ap.color; g.beginPath(); g.roundRect(cx, cy, size, size, 30); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(cx + 2, cy + 2, size - 4, size * 0.4, 28); g.fill(); g.fillStyle = '#fff'; g.font = '600 56px system-ui,sans-serif'; g.fillText(ap.glyph, cx + size / 2, cy + size / 2 + 20); g.font = '500 22px system-ui,sans-serif'; g.fillStyle = '#d8d4cc'; g.fillText(ap.name, cx + size / 2, cy + size + 34); const n = ap.badge ? ap.badge(this) : 0; if (n) { g.fillStyle = '#ff5b4a'; g.beginPath(); g.arc(cx + size - 6, cy + 6, 18, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 22px system-ui,sans-serif'; g.fillText(String(n), cx + size - 6, cy + 14); } this.hit(cx, cy, size, size + 40, () => this.go(ap.id)); });
  }
  // ---- per frame ----
  update(dt) {
    this.t += dt; const A = this.a, P = A.player, tgt = this.open && !this.full ? 1 : 0; this.amt += (tgt - this.amt) * Math.min(1, dt * 7); if (this.amt < 0.003 && !this.open) { this.amt = 0; this.root.visible = false; return; }
    if (this.open && (!P || !P.alive || A.mode !== 'explore')) this.close(); if (!P) return;
    // hold in the right hand: palm anchor on the hand bone, screen turned toward the camera (upright, tipped back a little)
    const hand = P.character.limb('handR', this.v.set(0, 0, 0)), cam = A.camera.position, up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(Math.sin(P.ryaw), 0, Math.cos(P.ryaw));
    this.root.position.copy(hand).addScaledVector(fwd, 0.16).addScaledVector(up, 0.13); this.m.lookAt(cam, this.root.position, up); this.q.setFromRotationMatrix(this.m); this.root.quaternion.copy(this.q); this.root.rotateX(-0.28);
    if (this.amt > 0.003 && !this.full) this.cameraApply(A.camera);   // update() runs after the camera pass: put the handset back in front of the lens, or the screen stays at the hand, out of view
    if (this.dirty || (this.open && this.t % 0.5 < dt) || (this.open && this.app === 'map')) this.draw();
  }
  // after the rig has placed the camera: blend to a close shoulder view so the screen fills the picture
  cameraApply(camera) {
    if (this.full) { this.lens(camera); return; }
    if (this.amt < 0.003) return;
    const P=this.a.player, yaw=P.ryaw, k=ease(Math.min(1,this.amt));
    // Place the eye just ahead of the face. Both camera passes derive the
    // same absolute transform so the second pass cannot accumulate pitch.
    camera.position.copy(P.rpos).addScaledVector(this.v.set(Math.sin(yaw),0,Math.cos(yaw)),.27*P.scale);
    camera.position.y+=1.54*P.scale;
    camera.rotation.set(-.48,yaw+Math.PI,0,'YXZ');
    const distance=.32;
    // Use the active projection, including any viewport zoom, for a positive
    // physical size even when the rig is transitioning from an editor view.
    const height=2*distance/Math.max(.1,Math.abs(camera.projectionMatrix.elements[5]));
    camera.updateMatrixWorld();
    this.root.position.set(0,-height*(1-k),-distance);
    camera.localToWorld(this.root.position);
    this.root.quaternion.copy(camera.quaternion);
    this.root.rotateX(-.045);
    this.root.scale.setScalar(Math.min(height*.77/BH,height*Math.abs(camera.aspect)*.76/BW));

  }
  // the camera app sees what the PHONE sees: the lens sits on the back of the handset, the body turns with your aim, Selfie flips it round to face you
  lens(camera) {
    const P = this.a.player; if (!P) return; const f = new THREE.Vector3(); camera.getWorldDirection(f); const aim = Math.atan2(f.x, f.z), pitch = Math.asin(Math.max(-0.9, Math.min(0.9, f.y)));
    if (!this.selfie) { P.yaw = aim; P.ryaw = aim; }
    const yaw = P.ryaw, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), p = this.root.position;
    if (this.selfie) {   // arm's length in front, looking back at the face
      const head = P.character.limb('head', new THREE.Vector3()); camera.position.copy(head).addScaledVector(fwd, 0.62).add(new THREE.Vector3(0, 0.08 + pitch * 0.3, 0)); camera.lookAt(head.x, head.y - 0.04, head.z);
    } else { camera.position.copy(p).addScaledVector(fwd, 0.03); camera.lookAt(camera.position.x + fwd.x * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z + fwd.z * Math.cos(pitch)); }
    camera.rotateZ(this.tilt || 0);
    if (!this.lensFov) this.lensFov = this.prev && this.prev.fov || camera.fov; const want = (this.selfie ? 70 : 64) / (this.zoom || 1); if (Math.abs(camera.fov - want) > 0.05) { camera.fov = want; camera.updateProjectionMatrix(); }
  }
  dispose() { this.off(); removeEventListener('keydown', this.key); this.a.scene.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.tex.dispose(); if (this.open) this.close(); }
}
