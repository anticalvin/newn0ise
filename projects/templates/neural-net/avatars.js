// Bodies and objects from the shared library (assets/neural). A model is fetched once, when somebody first needs it, and every copy after that shares its shape and its picture.
//   creature()  a library animal, machine or fish: its own clips, blended by how fast it moves
//   wearer()    a library person, or the character you made in the Character Builder: Core's Character walks, the model wears the walk
//   prop()      one object of the 362, as a mesh
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Character, ACTIONS } from '../../../src/core/character.js';
import { prepareTemplate, instantiate } from '../../../src/core/rigimport.js';
import { cel, glow, C } from './paint.js';
import { AVATARS } from './data.js';
import { hash } from './symbols.js';
const BASE = new URL('./neural/', import.meta.url).href, V3 = THREE.Vector3, ease = (a, b, k) => a + (b - a) * Math.min(1, k);
let lib = null; export const library = () => (lib ||= fetch(BASE + 'library.json').then(r => { if (!r.ok) throw Error('library ' + r.status); return r.json(); }).then(j => ({ ...j, prop: new Map(j.props.map(p => [p.id, p])), body: new Map(j.bodies.map(b => [b.id, b])) })).catch(e => { lib = null; throw e; }));
const files = new Map(), load = file => { if (!files.has(file)) files.set(file, new GLTFLoader().loadAsync(BASE + file).catch(e => { files.delete(file); throw e; })); return files.get(file); };

// ---------- objects ----------
const shapes = new Map();
/** One geometry for a prop, base on the floor, colours in the vertices. */
export function shapeOf(id) {
  if (!shapes.has(id)) shapes.set(id, library().then(async L => { const p = L.prop.get(id); if (!p) throw Error('No such object: ' + id); const g = await load(p.file), list = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) list.push(plain(o, o.matrixWorld)); }); const geo = mergeGeometries(list, false), b = (geo.computeBoundingBox(), geo.boundingBox); geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); geo.computeBoundingSphere(); geo.userData = { kept: true, info: p }; return geo; }).catch(e => { shapes.delete(id); throw e; }));
  return shapes.get(id);
}
function plain(o, m) { const src = o.geometry, n = src.attributes.position.count, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new V3(), N = new THREE.Matrix3().getNormalMatrix(m), c = src.attributes.color, base = o.material?.color || C('#ffffff'); for (let i = 0; i < n; i++) { v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(m).toArray(pos, i * 3); if (src.attributes.normal) v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(N).normalize().toArray(nor, i * 3); col[i * 3] = (c ? c.getX(i) : 1) * base.r; col[i * 3 + 1] = (c ? c.getY(i) : 1) * base.g; col[i * 3 + 2] = (c ? c.getZ(i) : 1) * base.b; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(src.index ? [...src.index.array] : [...Array(n).keys()]); return g; }
const coat = new WeakMap(); export const propMat = (sky, fig = false) => { const k = fig ? 'f' : 'b', m = coat.get(sky) || {}; coat.set(sky, m); return (m[k] ||= cel({ vertex: true, figure: fig, brush: 0.08 }, sky)); };
/** A mesh that appears when its shape arrives. */
export function prop(id, sky, o = {}) { const m = new THREE.Mesh(new THREE.BufferGeometry(), propMat(sky, o.figure)); m.castShadow = m.receiveShadow = true; m.visible = false; m.ready = shapeOf(id).then(g => { m.geometry = g; m.visible = o.visible !== false; if (o.fit) m.scale.setScalar(o.fit / Math.max(...g.userData.info.size)); return m; }); m.ready.catch(e => console.warn('neural-net:', e.message)); return m; }

// ---------- bodies ----------
// while a body is on its way there is a small light where it will stand, and nobody is ever invisible
const waiting = root => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), glow('#ffe6b0', { frag: 'float a=max(0.,1.-length(v-.5)*2.);a*=a;' })); s.position.y = 0.9; root.add(s); s.onBeforeRender = (r, sc, cam) => s.quaternion.copy(cam.quaternion); return s; };
const figureCel = sky => cel({ figure: true, vertex: true, rim: 0.45 }, sky);
const tinted = (m, tint) => { if (tint) m.color.lerp(C(tint), 0.22); return m; };
export function creature(id, tint, sky, o = {}) {
  const A = AVATARS[id], root = new THREE.Group(), lean = new THREE.Group(), mats = []; root.add(lean); let mark = waiting(root), dead = false, mix = null, acts = {}, info = null, now = null, one = null, k = 1, t = hash(id, o.seed || 1) % 100, roll = 0, last = 0, squash = 0;
  Promise.all([library(), load('bodies/' + id + '.glb')]).then(([L, g]) => {
    if (dead) return; info = L.body.get(id); const s = skClone(g.scene); s.traverse(q => { if (!q.isMesh) return; const m = tinted(figureCel(sky), tint); if (!q.geometry.attributes.color) { m.vertexColors = false; m.color.copy(q.material.color); } mats.push(m); q.material = m; q.castShadow = true; q.receiveShadow = false; q.frustumCulled = false; }); k = A.tall / info.size[1]; s.scale.multiplyScalar(k); s.position.multiplyScalar(k); lean.add(s); mix = new THREE.AnimationMixer(s); for (const [n, c] of Object.entries(info.clips)) { const clip = g.animations.find(a => a.name === c.clip); if (clip) acts[n] = mix.clipAction(clip); } mark.removeFromParent(); mark.geometry.dispose(); mark.material.dispose(); mark = null; go('idle');
  }).catch(e => console.warn('neural-net: body ' + id + ': ' + e.message));
  const go = (n, fade = 0.22) => { const a = acts[n] || acts.idle; if (!a || a === now) return; a.reset().setLoop(THREE.LoopRepeat).fadeIn(fade).play(); now?.fadeOut(fade); now = a; }, once = n => { const a = acts[n] || acts.act; if (!a) return; one?.fadeOut(0.1); a.reset().setLoop(THREE.LoopOnce); a.fadeIn(0.1).play(); one = a; one.until = a.getClip().duration; };
  const free = A.move === 'swim' || A.move === 'fly';
  return { root, height: A.tall + 0.25, swim: free, act(e) { once({ wave: 'wave', dance: 'dance', nod: 'nod', sip: 'eat', point: 'act' }[e] || 'act'); squash = 1; }, update(dt, s) {
    t += dt; if (mix) { const v = s.v, run = v > A.speed * 1.45; go(s.air && acts.jump && !free ? 'jump' : v > 0.15 ? (run ? 'run' : 'walk') : 'idle'); const c = info.clips[run ? 'run' : 'walk'], pace = c?.speed > 0.05 ? c.speed * k : A.speed * (run ? 1.6 : 1) * 0.8; if (now) now.timeScale = v > 0.15 && !s.air ? Math.max(0.5, Math.min(3.2, v / pace)) : 1; if (one && (one.until -= dt) < 0.12) { one.fadeOut(0.12); one = null; } mix.update(dt); }
    squash = Math.max(0, squash - dt * 2.4); const q = root.rotation.y, d = Math.atan2(Math.sin(q - last), Math.cos(q - last)); last = q; roll = ease(roll, Math.max(-0.5, Math.min(0.5, -d / Math.max(dt, 0.004) * (free ? 0.1 : 0.035))), dt * 6); lean.rotation.set(free ? (s.vy || 0) * -0.09 : 0, 0, roll); lean.position.y = free ? 0.55 + Math.sin(t * 1.3) * 0.06 : A.move === 'legs' && id === 'frog' && s.v > 0.2 ? Math.abs(Math.sin(t * 7)) * 0.16 : 0; const talk = s.talk ? Math.sin(t * 15) * 0.02 : 0; lean.scale.set(1 - talk, 1 + talk + Math.sin(squash * Math.PI) * 0.06, 1 - talk);
  }, flash(x) { for (const m of mats) m.emissive.setRGB(x * 0.9, x * 0.5, x * 0.3); }, dispose() { dead = true; mix?.stopAllAction(); if (mark) { mark.geometry.dispose(); mark.material.dispose(); } for (const m of mats) m.dispose(); root.removeFromParent(); } };
}
const people = new Map();
const template = id => { if (!people.has(id)) people.set(id, load('bodies/' + id + '.glb').then(g => prepareTemplate({ root: g.scene, gltf: g, name: id, warnings: [] }, { height: AVATARS[id].tall })).catch(e => { people.delete(id); throw e; })); return people.get(id); };
/** The character somebody made. The Character Builder dresses one body at a time, so these queue; the last six are kept. */
const made = new Map();
export function builderTemplate(app, look) {
  const k = hash(JSON.stringify(look)); if (!made.has(k)) { made.set(k, (async () => { const B = app.bchars; if (!B) throw Error('the Character Builder is not here'); for (let i = 0; !B.h && i < 200; i++) { if (!B.busy) B.init(); await new Promise(r => setTimeout(r, 100)); if (B.failed && !B.h) throw Error(B.failed); } const bad = B.h.validateCharacter(wrap(look)); if (bad.length) throw Error(bad[0]); return B.makeTemplate(look, 'npc-nn' + k); })().catch(e => { made.delete(k); throw e; })); if (made.size > 6) made.delete(made.keys().next().value); } return made.get(k);
}
const wrap = look => ({ format: 'n0character', version: 3, look });
export function savedLook(app) { try { const o = JSON.parse(localStorage.getItem('n0.core.character') || 'null'); if (!o?.look) return null; const h = app.bchars?.h; if (h && h.validateCharacter(o).length) return null; return o.look; } catch { return null; } }
const clamp1 = v => Math.max(0, Math.min(1, v));
export function wearer(app, id, tint, sky, o = {}) {
  const ch = new Character(app.shared, { motion: false }), mats = []; let drv = null, dead = false, mark = waiting(ch.root), act = null, actT = 0, sit = 0; ch.root.traverse(q => { if (q.isMesh && q !== mark) q.visible = false; });
  (o.look ? builderTemplate(app, o.look) : template(id)).then(T => { if (dead) return; drv = instantiate(T, ch); drv.group.traverse(q => { if (!q.isMesh) return; const swap = m => { let n; if (o.look) { n = m.clone(); const lift = sky.nnExp.value === 1 ? 2.6 : 1; n.onBeforeCompile = figured(m, lift); n.customProgramCacheKey = () => m.customProgramCacheKey() + '|nn' + lift; for (const key of ['skinU', 'cloth', 'userData']) if (m[key]) n[key] = m[key]; } else { n = tinted(figureCel(sky), null); n.vertexColors = !!q.geometry.attributes.color; if (!n.vertexColors) n.color.copy(m.color); } mats.push(n); return n; }; q.material = Array.isArray(q.material) ? q.material.map(swap) : swap(q.material); }); ch.useModel(Object.create(drv, { sync: { value() {} } })); mark.removeFromParent(); mark.geometry.dispose(); mark.material.dispose(); mark = null; }).catch(e => console.warn('neural-net: body ' + id + ': ' + e.message));
  return { root: ch.root, height: (AVATARS[id]?.tall || 1.75) + 0.18, ch, rig: true, get ready() { return !!drv; }, act(n) { if (n === 'sip') n = 'drink'; act = n; actT = 0; }, update(dt, s) {
    const p = { speed: s.v, vf: s.v, vs: 0, onGround: !s.air, vy: s.vy || 0, depth: 0, leanF: 0, leanR: 0, stance: 0, act: null, actT: 0, actHold: false, blocking: false, landT: 0 }; if (act) { actT += dt; const dur = ACTIONS[act] ? ACTIONS[act].dur : 2.4; if (actT > dur) act = null; else if (ACTIONS[act]) { p.act = act; p.actT = actT; } } if (!p.act && s.seat) { sit = Math.min(3, sit + dt); p.act = 'sit'; p.actT = sit; p.actHold = true; p.speed = p.vf = 0; } else if (!s.seat) sit = 0; ch.update(dt, p);
    const calm = clamp1(1 - s.v / 2.5); if (!p.act && !s.air) { ch.armR.up.rotation.z += 0.13 * calm; ch.armL.up.rotation.z -= 0.13 * calm; ch.legR.up.rotation.z += 0.05 * calm; ch.legL.up.rotation.z -= 0.05 * calm; }
    if (act && !ACTIONS[act]) { const k = Math.sin(Math.min(1, actT / 0.25) * Math.PI / 2) * Math.min(1, (2.4 - actT) / 0.3), w = Math.sin(actT * 9); if (act === 'wave') { ch.armR.up.rotation.set(-0.2 * k, 0, -2.6 * k); ch.armR.lo.rotation.set(0, 0, (-0.3 + w * 0.5) * k); } else if (act === 'point') { ch.armR.up.rotation.set(-1.55 * k, 0, 0); ch.armR.lo.rotation.set(-0.05, 0, 0); } else if (act === 'nod') ch.headG.rotation.x += Math.max(0, w) * 0.4 * k; else { ch.hips.rotation.y += w * 0.4 * k; for (const [a, q] of [[ch.armR, -1], [ch.armL, 1]]) { a.up.rotation.set(-0.8 * k + w * q * 0.3, 0, q * 0.7 * k); a.lo.rotation.set(-1.5 * k, 0, 0); } } } if (s.talk) ch.headG.rotation.x += Math.sin(s.time * 11) * 0.05;
    if (drv) { ch.root.updateMatrixWorld(true); drv.sync?.(dt); }
  }, flash() {}, dispose() { dead = true; drv?.dispose?.(); for (const m of mats) m.dispose(); if (mark) { mark.geometry.dispose(); mark.material.dispose(); } ch.root.traverse(q => { if (q.isMesh && !q.isSkinnedMesh && !drv) q.geometry?.dispose(); }); ch.root.removeFromParent(); } };
}
// skin and cloth keep their own shading; they only tell the painter that they are a figure
const figured = (m, lift) => function (s, r) { m.onBeforeCompile?.call(this, s, r); if (!m.transparent) s.fragmentShader = s.fragmentShader.replace(/\}\s*$/, ' gl_FragColor=vec4(gl_FragColor.rgb*' + lift.toFixed(1) + ',0.); }'); };
export function light(tint, sky) { void sky; const root = new THREE.Group(), g = glow(tint, { k: 1.6, frag: 'vec2 q=v-.5;float r=length(q);float a=max(0.,1.-r*2.);a=a*a*a+.5*smoothstep(.06,.03,r);' }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), g); m.position.y = 0.5; root.add(m); let t = 0, big = 0; m.onBeforeRender = (r, s, c) => m.quaternion.copy(c.quaternion); return { root, height: 0.9, swim: true, act() { big = 1; }, update(dt, s) { t += dt; big = Math.max(0, big - dt * 1.5); m.position.y = 0.5 + Math.sin(t * 1.7) * 0.08; m.scale.setScalar(1 + big * 0.8 + (s.talk ? Math.sin(t * 14) * 0.12 : 0)); }, flash() {}, dispose() { m.geometry.dispose(); g.dispose(); root.removeFromParent(); } }; }
