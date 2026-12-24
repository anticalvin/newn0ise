// Device framework: a handheld screen that exists in the world, not a menu. A Device is a physical mesh (body, glass, camera bump) with named grip anchors, held in the
// character's right hand with an arm pose, raised to a close camera over the shoulder, and drawn on a canvas that is the mesh's real screen texture. Touches are ray-cast
// from the pointer onto the screen, so what you tap is what you see. What the screen shows and how it reacts is a PhoneOS (phone/os.js) attached as device.os: the device only
// moves pixels and pointer positions between the mesh and the OS. While open the device owns input (session context 'phone'): keys and pointer never reach the character.
import * as THREE from 'three';
import { clamp } from './util.js';
import { makeHand } from './fphands.js';
import { gripHand, covers, GRIP } from './phone/grip.js';

const W = 720, H = 1440, LW = 360, LH = 720, BW = 0.074, BH = 0.156, BD = 0.0085;
const E = new THREE.Vector3(), ease = t => t * t * (3 - 2 * t);
export class Device {
  constructor(app, { name = 'Phone' } = {}) {
    this.a = app; this.name = name; this.os = null; this.open = false; this.amt = 0; this.dirty = true; this.pick = null; this.t = 0; this.drag = null; this.full = null;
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
    this.root = new THREE.Group(); this.root.add(body, this.screen, bump); this.root.visible = false;
    // The handset, the hand and their light live in their own small scene, drawn over the finished frame with the depth cleared. So it looks the same and works in every mode
    // (third person, first person, a car, the streamed world, a template with its own scene) and never clips into a wall.
    this.view = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(50, 1, 0.02, 4) }; this.view.scene.add(this.root, this.view.camera);
    { const key = new THREE.DirectionalLight(0xffffff, 2.2), fill = new THREE.HemisphereLight(0xdfe8ff, 0x4a4038, 1.3); key.position.set(-0.5, 0.9, 0.7); this.view.camera.add(key, key.target, fill); key.target.position.set(0, 0, -0.4); this.lamps = [key, fill]; }
    this.buildHand(); this.anchors = { grip: new THREE.Object3D(), thumb: new THREE.Object3D(), screen: new THREE.Object3D(), lens: new THREE.Object3D() };
    this.anchors.grip.position.set(0.0, -BH * 0.18, -BD); this.anchors.thumb.position.set(BW * 0.34, -BH * 0.1, 0.001); this.anchors.lens.position.copy(bump.position); for (const k in this.anchors) this.root.add(this.anchors[k]);
    this.ray = new THREE.Raycaster(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.ang = new THREE.Euler();
    // one capture listener per event on the window: while the phone is up nothing under it (a game's own mouse look, fire or pointer lock) sees the pointer
    const cv = app.canvas, mine = e => this.open && !this.full && !(e.target && e.target.closest && e.target.closest('#phone-away')), on = [];
    const listen = (type, f) => { const h = e => { if (!mine(e) || (type !== 'pointermove' && type !== 'pointerup' && e.target !== cv && !(e.target && e.target.closest && !e.target.closest('dialog,[role=dialog]')))) return; f(e); }; addEventListener(type, h, { capture: true, passive: false }); on.push([type, h]); };
    listen('pointerdown', e => this.pdown(e)); listen('pointermove', e => this.pmove(e)); listen('pointerup', e => this.pup(e)); listen('pointercancel', e => this.pup(e));
    listen('wheel', e => { e.preventDefault(); e.stopImmediatePropagation(); this.os.wheel(e.deltaY); });
    for (const type of ['mousedown', 'mousemove', 'click', 'contextmenu', 'touchstart', 'touchmove']) listen(type, e => { e.stopImmediatePropagation(); if (type === 'contextmenu' && e.cancelable) e.preventDefault(); });
    this.off = () => { for (const [type, h] of on) removeEventListener(type, h, true); };
    this.away = document.createElement('button'); this.away.id = 'phone-away'; this.away.type = 'button'; this.away.textContent = 'Put away'; this.away.setAttribute('aria-label', 'Put the phone away'); this.away.onclick = () => this.close(); document.body.appendChild(this.away);
    // keys: while the phone is up every key is the phone's (captured before the game sees it); Escape steps back, Tab opens the app switcher, text goes to the field
    const NAV = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'confirm', ' ': 'confirm', Escape: 'back', Home: 'home', Tab: 'switcher' };
    this.key = e => { if (!this.open || this.full || e.ctrlKey || e.metaKey || e.altKey) return; const os = this.os, a = NAV[e.key]; if (os.page.id === 'thread' && !os.locked && !a && os.type(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (os.page.id === 'thread' && !os.locked && e.key === 'Enter' && os.draft) { e.preventDefault(); e.stopImmediatePropagation(); os.type(e); return; } if (e.key === 'o' || e.key === 'O') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat && a !== 'up' && a !== 'down' && a !== 'left' && a !== 'right') return; if (a) os.action(a); else if (e.key === 'ArrowDown') os.wheel(60); };
    addEventListener('keydown', this.key, true);
    this.btn = null;
  }
  // ---- opening and closing ----
  get app() { return this.os ? this.os.pageId : 'home'; }
  go(id) { if (!this.os) return; if (id === 'home' || !id) this.os.home(); else this.os.push(id); this.dirty = true; }
  show(id) {
    if (this.open) { if (id) { this.os.locked = false; this.os.lockY.snap(0); this.go(id); } return { ok: true, msg: 'Already open' }; }
    const A = this.a, P = A.player; if (!P || !this.playing()) return { ok: false, code: 'device.idle', msg: 'Press Play first; the phone is part of the running game.' };
    if (!P.alive && A.mode === 'explore' && !this.foreign()) return { ok: false, code: 'device.idle', msg: 'You are down. The phone is back when you are.' };
    if (A.cinematic) return { ok: false, code: 'device.busy', msg: 'Wait for the intro to end.' };
    document.body.classList.add('reading-phone'); this.open = true; this.root.visible = true; this.prev = { carry: P.carryPose, fov: A.camera.fov }; if (!P.carryPose) P.carryPose = 'phone';
    // the game lets go of the hands: held keys, triggers and the mouse are released, and the pointer comes back so it can touch the screen
    const I = A.input; if (I) { I.keys.clear(); I.clearEdges(); I.jumpHeld = I.blockHeld = false; if (I.releaseMouse) I.releaseMouse(); } if (A.shooter) { A.shooter.trigger = false; A.shooter.adsHold = false; }
    this.syncSkin(); this.session('enter'); this.relock = !!document.pointerLockElement; if (this.relock) document.exitPointerLock();
    this.os.raise(id); A.events.emit('device.opened', { device: this.name }); return { ok: true, msg: 'Phone raised' };
  }
  close() {
    if (!this.open) return { ok: true, msg: 'Closed' }; const A = this.a, P = A.player; document.body.classList.remove('reading-phone'); this.open = false; this.dragging = null; if (P && P.carryPose === 'phone') P.carryPose = null; if (this.full) this.endFull(); this.session('leave'); this.os.lower();
    if (this.relock) { this.relock = false; try { const r = A.canvas.requestPointerLock && A.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* the next click takes the pointer again */ } }
    A.events.emit('device.closed', { device: this.name }); return { ok: true, msg: 'Phone away' };
  }
  session(what) { this.a.session[what]('phone'); }
  // a game is running if anything but the editor or a menu is on the input stack; foreign: it draws its own scene and is held still while the phone is read
  playing() { const g = this.a.firstLight && this.a.firstLight.game; if (g && g.modal) return false; return this.a.mode === 'explore' || this.a.session.input.items.some(c => !['edit', 'modal', 'phone', 'viewfinder'].includes(c)); }
  foreign() { const items = this.a.session.input.items; return items.some(c => !['edit', 'play', 'vehicle', 'fps', 'modal', 'phone', 'viewfinder'].includes(c)); }
  toggle() { return this.open ? this.close() : this.show(); }
  // ---- input on the screen ----
  hitUv(e, free) {
    const A=this.a, r=A.canvas.getBoundingClientRect();
    this.place();
    this.screen.updateWorldMatrix(true,false);
    this.ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.view.camera);
    // Intersect in display space, including touches on the diagonal shared by the two triangles.
    const ray=this.ray.ray.clone().applyMatrix4(this.m.copy(this.screen.matrixWorld).invert());
    if(ray.direction.z>=0 || ray.origin.z<0) return null;
    const p=ray.at(-ray.origin.z/ray.direction.z,this.v);
    const x=p.x/(BW-.006)+.5, y=.5-p.y/(BH-.01);
    return free || (x>=0 && x<=1 && y>=0 && y<=1) ? {x:x*LW,y:y*LH} : null;
  }
  pdown(e) { if (!this.open || this.full) return; e.stopImmediatePropagation(); e.preventDefault(); const p = this.hitUv(e); if (!p) return; this.dragging = e.pointerId; this.os.pointer('down', p.x, p.y); }
  pmove(e) { if (!this.open || this.full) return; e.stopImmediatePropagation(); if (this.dragging !== e.pointerId) { if (this.dragging == null && e.pointerType === 'mouse') { const h = this.hitUv(e); if (h) this.os.hover(h.x, h.y); } return; } const p = this.hitUv(e, true); if (p) this.os.pointer('move', p.x, p.y); }
  pup(e) { if (!this.open || this.full) return; e.stopImmediatePropagation(); if (this.dragging !== e.pointerId) return; this.dragging = null; const p = this.hitUv(e, true) || { x: 0, y: 0 }; this.os.pointer(e.type === 'pointercancel' ? 'cancel' : 'up', p.x, p.y); }
  // a full-screen app (the camera) hides the phone and returns the normal camera with a DOM overlay: used where the app needs to SEE the world
  beginFull(el) { this.a.session.leave('phone'); this.a.session.enter('viewfinder'); this.full = el; this.root.visible = false; document.body.appendChild(el); document.body.classList.add('n0-fullcam'); }
  endFull() { this.a.session.leave('viewfinder'); if (this.open) this.a.session.enter('phone'); document.body.classList.remove('n0-fullcam'); if (this.full) { this.full.remove(); this.full = null; } if (this.open) this.root.visible = true; if (this.lensFov) { const c = this.a.camera; c.fov = this.lensFov; c.updateProjectionMatrix(); this.lensFov = 0; } }
  // ---- drawing ----
  draw() { this.os.draw(this.g, performance.now()); this.tex.needsUpdate = true; this.dirty = false; }
  // the right hand that holds it: palm behind the case, four fingers round the far edge, thumb resting on the near one; sleeve and skin follow the character
  buildHand() {
    const was = this.root.children.length;
    const skin = this.skin = new THREE.MeshStandardMaterial({ color: 0xb08a72, roughness: 0.72 }), sleeve = this.sleeve = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.88 });
    const h = makeHand(skin), g = this.hand = new THREE.Group(); g.add(h.g); h.g.scale.x = -1;   // makeHand builds a left hand; mirrored it is the right
    const fingers = new THREE.Vector3(-0.97, 0.243, 0), zAxis = fingers.clone().negate(), yAxis = new THREE.Vector3(0, 0, -1), xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis)); g.position.set(0.033, -0.043, -BD - 0.0135); h.thumb.visible = false;
    h.fingers.forEach((js, i) => { js[0].rotation.x = -0.04; js[1].rotation.x = -1.45; js[2].rotation.x = -0.7 - i * 0.05; });
    const UPV = new THREE.Vector3(0, 1, 0), bone = (a, b, r) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, D.length(), 8, 18), skin); m.position.copy(A).addScaledVector(D, 0.5); m.quaternion.setFromUnitVectors(UPV, D.normalize()); this.root.add(m); };
    bone([0.056, -0.075, -0.018], [0.0475, -0.034, -0.002], 0.0125); bone([0.0475, -0.034, -0.002], [0.036, -0.012, 0.0085], 0.0092);   // thumb: base of the palm, round the near edge, tip resting on the bezel
    const from = new THREE.Vector3(0.068, -0.075, -BD - 0.02), to = new THREE.Vector3(0.2, -0.3, 0.05), d = to.clone().sub(from), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.031, d.length(), 20), sleeve), cuff = new THREE.Mesh(new THREE.TorusGeometry(0.0305, 0.004, 8, 24), sleeve);
    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.03, 6, 14), skin); wrist.position.copy(from).addScaledVector(d, -0.03); wrist.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    arm.position.copy(from).addScaledVector(d, 0.55); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)).normalize(); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    cuff.position.copy(from).addScaledVector(d, 0.05); cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
    this.plain = new THREE.Group(); this.plain.add(g, wrist, arm, cuff, ...this.root.children.slice(was)); this.root.add(this.plain); this.grip = GRIP;
  }
  // the character's own hand, cut from the body it wears and wrapped round the phone; the simple hand above only stands in until that body has loaded
  realHand(force) {
    const m = this.a.player && this.a.player.character && this.a.player.character.model, body = m && m.group; if (!force && body === this.handOf) return; this.handOf = body;
    if (this.own) { this.own.removeFromParent(); this.own.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const x of [].concat(o.material)) x.dispose(); } }); this.own = null; }
    try { this.own = body ? gripHand(body, 'R', this.grip) : null; } catch (e) { this.own = null; }
    if (this.own) this.root.add(this.own); this.plain.visible = !this.own;
  }
  get covered() { return this.own ? covers(this.own, BW / 2 - .003, BH / 2 - .005) : 0; }
  syncSkin() { this.realHand(); const m = this.a.player && this.a.player.character && this.a.player.character.mats; if (m && m[0] && m[0].color && m[2] && m[2].color) { this.sleeve.color.copy(m[0].color).multiplyScalar(0.75); this.skin.color.copy(m[2].color); } }
  // ---- per frame ----
  update(dt) {
    this.t += dt; if (this.open) this.realHand(); const P = this.a.player, tgt = this.open && !this.full ? 1 : 0; this.amt += (tgt - this.amt) * Math.min(1, dt * 7);
    if (this.amt < 0.003 && !this.open) { this.amt = 0; this.root.visible = false; this.showBody(true); return; }
    if (this.open && (!P || !this.playing() || (!P.alive && !this.foreign()))) this.close();
    this.place();
    if (this.open) this.os.update(dt); if (this.dirty || (this.open && (this.os.live || this.t % 0.5 < dt))) this.draw();
  }
  // the overlay camera copies the world's, so the handset sits a hand's length in front of the eye whatever is being drawn behind it
  place() {
    const v = this.view.camera, c = this.a.camera, cv = this.a.canvas, k = ease(Math.min(1, this.amt)), distance = 0.32;
    v.position.copy(c.position); v.quaternion.copy(c.quaternion); v.fov = c.fov; v.aspect = Math.max(0.2, (cv.clientWidth || innerWidth) / Math.max(1, cv.clientHeight || innerHeight)); v.updateProjectionMatrix(); v.updateMatrixWorld();
    const height = 2 * distance * Math.tan(v.fov * Math.PI / 360), sway = this.a.reducedMotion ? 0 : 0.0012 * k;
    this.root.position.set(Math.sin(this.t * 0.9) * sway, height * 0.035 - height * 1.15 * (1 - k) + Math.sin(this.t * 1.3) * sway, -distance); v.localToWorld(this.root.position);
    this.root.quaternion.copy(v.quaternion); this.root.rotateX(-0.045 - 0.5 * (1 - k)); this.root.rotateZ(-0.12 * (1 - k));
    this.root.scale.setScalar(Math.min(height * 0.77 / BH, height * v.aspect * 0.76 / BW));
  }
  // drawn last, over whatever the running mode has put on the canvas
  render() {
    if (!this.root.visible || this.full || this.amt < 0.003) return; const A = this.a, r = A.renderer, day = A.env && A.env.day != null ? A.env.day : 1, keep = r.autoClear;
    this.lamps[0].intensity = 0.7 + 1.7 * day; this.lamps[1].intensity = 0.55 + 0.9 * day; this.view.scene.environment = A.scene.environment || null;
    r.setRenderTarget(null); r.autoClear = false; r.clearDepth(); r.render(this.view.scene, this.view.camera); r.autoClear = keep;
  }
  showBody(on) { const o = this.a.character && this.a.character.root; if (!o) return; if (!on) { if (o.visible) { o.visible = false; this.hidBody = true; } } else if (this.hidBody) { this.hidBody = false; if (!(this.a.shooter && this.a.shooter.active)) o.visible = true; } }
  // after the game has placed its camera: ease from there to the reader's own eyes, looking a little down, and back when the phone is put away
  cameraApply(camera) {
    if (this.full) { this.showBody(true); this.lens(camera); return; }
    if (this.amt < 0.003) return;
    const A = this.a, P = A.player, k = ease(Math.min(1, this.amt)), S = A.shooter && A.shooter.active; this.showBody(k < 0.5);
    if (A.post && S) { if (this.amt > 0.3) { if (A.post.overlay) { this.vm = A.post.overlay; A.post.overlay = null; } } else if (this.vm) { A.post.overlay = this.vm; this.vm = null; } }
    const car = A.driving, geo = A.geo && A.geo.active, yaw = car ? car.yaw() : geo ? P.yaw : S ? null : P.ryaw, eye = E.copy(camera.position), up = 1.58 * P.scale;
    if (!S) { if (car) P.character.limb('head', eye).add(this.v.set(0, 0.06, 0)); else { eye.copy(geo ? P.pos : P.rpos); eye.y += up; eye.add(this.v.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.12 * P.scale)); } }
    if (geo && A.geo.driving) eye.y -= 0.45;
    const ang = this.ang.setFromQuaternion(camera.quaternion, 'YXZ'); this.q.setFromEuler(ang.set(-0.3, yaw == null ? ang.y : yaw + Math.PI, 0, 'YXZ'));
    camera.position.lerp(eye, k); camera.quaternion.slerp(this.q, k); camera.updateMatrixWorld(); this.place();
  }
  // the camera app sees what the PHONE sees: the lens sits on the back of the handset, the body turns with your aim, Selfie flips it round to face you
  lens(camera) {
    const P = this.a.player; if (!P) return; const f = new THREE.Vector3(); camera.getWorldDirection(f); const aim = Math.atan2(f.x, f.z), pitch = Math.asin(Math.max(-0.9, Math.min(0.9, f.y)));
    if (!this.selfie) { P.yaw = aim; P.ryaw = aim; }
    const yaw = P.ryaw, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), p = new THREE.Vector3(P.pos.x, P.pos.y + 1.45 * P.scale, P.pos.z).addScaledVector(fwd, 0.34);
    if (this.selfie) {   // arm's length in front, looking back at the face
      const head = P.character.limb('head', new THREE.Vector3()); camera.position.copy(head).addScaledVector(fwd, 0.62).add(new THREE.Vector3(0, 0.08 + pitch * 0.3, 0)); camera.lookAt(head.x, head.y - 0.04, head.z);
    } else { camera.position.copy(p).addScaledVector(fwd, 0.03); camera.lookAt(camera.position.x + fwd.x * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z + fwd.z * Math.cos(pitch)); }
    camera.rotateZ(this.tilt || 0);
    if (!this.lensFov) this.lensFov = this.prev && this.prev.fov || camera.fov; const want = (this.selfie ? 70 : 64) / (this.zoom || 1); if (Math.abs(camera.fov - want) > 0.05) { camera.fov = want; camera.updateProjectionMatrix(); }
  }
  dispose() { this.off(); removeEventListener('keydown', this.key, true); this.away.remove(); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.tex.dispose(); if (this.open) this.close(); }
}
