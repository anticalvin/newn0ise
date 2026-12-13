// Offline: bakes the Quaternius Universal Animation Library (CC0) onto Core's 16-bone character rig.
// Source: https://github.com/J-Ponzo/gltf-universal-animation-library (commit e24c23c, mirror of quaternius.itch.io/universal-animation-library, standard free version, CC0 1.0).
// Usage: node tools/clips/bake-ual.mjs [dir with AnimationLibrary_Godot_Standard.gltf/.bin]   -> assets/core/clips/ual.json
// Retarget: torso and head by world-rotation delta from the bind pose; arms and legs by the world DIRECTION of each segment (swing only, no twist), re-expressed as the rig's
// Euler angles in its parent's frame. Direction retargeting is independent of the two rests (T-pose here, arms hanging there) and of limb lengths. Hips height scales by leg length.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
globalThis.ProgressEvent ??= class { constructor(t, o) { Object.assign(this, o); this.type = t; } };   // three's FileLoader expects a browser
const dir = process.argv[2] || path.join(os.homedir(), '.cache/n0ise/ual');
const j = JSON.parse(fs.readFileSync(path.join(dir, 'AnimationLibrary_Godot_Standard.gltf'), 'utf8'));
j.buffers[0].uri = 'data:application/octet-stream;base64,' + fs.readFileSync(path.join(dir, 'AnimationLibrary_Godot_Standard.bin')).toString('base64');
const gltf = await new Promise((ok, no) => new GLTFLoader().parse(JSON.stringify(j), '', ok, no));
const root = gltf.scene, bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
const B = ['body', 'bpos', 'hips', 'spine', 'chest', 'head', 'uaR', 'laR', 'uaL', 'laL', 'thR', 'shR', 'ftR', 'thL', 'shL', 'ftL'], BI = Object.fromEntries(B.map((n, i) => [n, i]));
const need = n => bones[n] || (() => { throw new Error('missing bone ' + n); })();
const S = { hips: 'DEF-hips', spine: 'DEF-spine.001', chest: 'DEF-spine.003', head: 'DEF-head', uaL: 'DEF-upper_arm.L', laL: 'DEF-forearm.L', haL: 'DEF-hand.L', uaR: 'DEF-upper_arm.R', laR: 'DEF-forearm.R', haR: 'DEF-hand.R', thL: 'DEF-thigh.L', shL: 'DEF-shin.L', ftL: 'DEF-foot.L', toL: 'DEF-toe.L', thR: 'DEF-thigh.R', shR: 'DEF-shin.R', ftR: 'DEF-foot.R', toR: 'DEF-toe.R' };
for (const k of Object.keys(S)) S[k] = S[k].replace(/\./g, '');   // three.js strips dots from node names
for (const n of Object.values(S)) need(n);
root.updateMatrixWorld(true);
const wp = n => need(S[n]).getWorldPosition(new THREE.Vector3()), wq = n => need(S[n]).getWorldQuaternion(new THREE.Quaternion());
// facing: the foot's toe points forward in the bind pose
let face = wp('toL').sub(wp('ftL')); face.y = 0; face.normalize();
const yaw0 = Math.atan2(face.x, face.z), Qface = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw0);   // rotates the source into "faces +z"
const left = wp('thL').sub(wp('thR')).applyQuaternion(Qface); if (left.x < 0) throw new Error('source left side is on -x after facing; unsupported mirror');
const rest = {}; for (const n of ['hips', 'spine', 'chest', 'head']) rest[n] = wq(n).premultiply(Qface);
const legLen = wp('hips').y - wp('ftL').y, restHipsY = wp('hips').y, TARGET_LEG = 0.47 + 0.44 + 0.02, TARGET_HIPS = 0.96 - 0.01;   // rig: thigh + shin + ankle; body 0.96 above the ground, hips -0.01 under the thigh pivot
const scaleY = TARGET_LEG / legLen;
const E = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3();
const dirIn = (a, b, Rparent) => { const d = wp(b).sub(wp(a)).applyQuaternion(Qface).normalize(); return d.applyQuaternion(Rparent.clone().invert()); };
const limbAngles = d => { const z = Math.asin(Math.max(-1, Math.min(1, d.x))), x = Math.atan2(-d.z, -d.y); return [x, 0, z]; };   // rest direction (0,-1,0); Euler XYZ with y twist 0
function pose() {
  root.updateMatrixWorld(true); const out = new Float32Array(48), eul = (name, q) => { E.setFromQuaternion(q, 'XYZ'); const i = BI[name] * 3; out[i] = E.x; out[i + 1] = E.y; out[i + 2] = E.z; };
  const delta = n => wq(n).premultiply(Qface).multiply(rest[n].clone().invert()).premultiply(Qface.clone().invert()).premultiply(Qface);   // world delta in the facing frame
  const dq = n => { const w = wq(n).premultiply(Qface); return w.multiply(rest[n].clone().invert()); };   // = Qface*wq * (Qface*rest)^-1 : left-multiplied delta
  void delta;
  const Rh = dq('hips'); eul('hips', Rh);
  const Rs_world = dq('spine'), Rs = Rh.clone().invert().multiply(Rs_world); eul('spine', Rs);
  const Rc_world = dq('chest'), Rc = Rs_world.clone().invert().multiply(Rc_world); eul('chest', Rc);
  const Rhd_world = dq('head'), Rhd = Rc_world.clone().invert().multiply(Rhd_world); eul('head', Rhd);
  const place = (name, [x, y, z]) => { const i = BI[name] * 3; out[i] = x; out[i + 1] = y; out[i + 2] = z; };
  const eq = ([x, y, z]) => new THREE.Quaternion().setFromEuler(E.set(x, y, z, 'XYZ'));
  for (const sd of ['R', 'L']) {
    const ua = limbAngles(dirIn(S['ua' + sd] && 'ua' + sd, 'la' + sd, Rc_world)); place('ua' + sd, ua); const Rua = Rc_world.clone().multiply(eq(ua));
    const la = limbAngles(dirIn('la' + sd, 'ha' + sd, Rua)); place('la' + sd, la);
    const th = limbAngles(dirIn('th' + sd, 'sh' + sd, Rh)); place('th' + sd, th); const Rth = Rh.clone().multiply(eq(th));
    const sh = limbAngles(dirIn('sh' + sd, 'ft' + sd, Rth)); place('sh' + sd, sh); const Rsh = Rth.clone().multiply(eq(sh));
    // foot: pitch only. Rest forward is +z; Rx(x) takes (0,0,1) to (0,-sin x, cos x)
    const f = wp('to' + sd).sub(wp('ft' + sd)).applyQuaternion(Qface).normalize().applyQuaternion(Rsh.clone().invert()); place('ft' + sd, [Math.atan2(-f.y, f.z), 0, 0]);
  }
  // hips height and sway relative to the rest pose, scaled to the rig's leg length; travel (root motion) is removed by working relative to the root bone
  const hp = wp('hips').applyQuaternion(Qface), rt = need('root').getWorldPosition(new THREE.Vector3()).applyQuaternion(Qface);
  out[BI.bpos * 3] = (hp.x - rt.x) * scaleY; out[BI.bpos * 3 + 1] = hp.y * scaleY - TARGET_HIPS - 0.0; out[BI.bpos * 3 + 2] = (hp.z - rt.z) * scaleY;
  return out;
}
const FPS = 30, WANT = ['Idle_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Idle_Loop', 'Crouch_Fwd_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Swim_Idle_Loop', 'Swim_Fwd_Loop', 'Sitting_Enter', 'Sitting_Idle_Loop', 'Sitting_Exit', 'Driving_Loop', 'Interact', 'PickUp_Table', 'Push_Loop', 'Roll', 'Hit_Chest', 'Hit_Head', 'Death01', 'Pistol_Idle_Loop', 'Punch_Jab', 'Punch_Cross', 'Idle_Talking_Loop'];
const mixer = new THREE.AnimationMixer(root), out = { source: 'Quaternius Universal Animation Library (standard, free), CC0 1.0, https://quaternius.itch.io/universal-animation-library, via https://github.com/J-Ponzo/gltf-universal-animation-library@e24c23c', rig: B, fps: FPS, clips: {} };
const q3 = x => Math.round(x * 1000) / 1000;
for (const clip of gltf.animations) {
  if (!WANT.includes(clip.name)) continue; const act = mixer.clipAction(clip); act.play(); const n = Math.max(2, Math.round(clip.duration * FPS)), frames = [], foot = [];
  for (let f = 0; f <= n; f++) { act.time = Math.min(clip.duration, f / FPS); act.paused = true; mixer.update(0); root.updateMatrixWorld(true); frames.push(Array.from(pose(), q3));
    const hp = wp('hips'), l = wp('ftL'), r = wp('ftR'); foot.push([l.y * scaleY, r.y * scaleY, (l.z - hp.z), (r.z - hp.z), (l.x - hp.x), (r.x - hp.x)].map(x => x)); }
  act.stop(); mixer.uncacheAction(clip);
  // native ground speed of a locomotion loop = how fast the planted foot moves backward under the hips (m/s of the SOURCE skeleton, scaled to the rig); strike = phase of each heel strike
  let speed = 0, strike = [0, 0];
  if (/Walk|Jog|Sprint|Crouch_Fwd/.test(clip.name)) {
    const ys = [foot.map(f => f[0]), foot.map(f => f[1])], zs = [foot.map(f => f[2]), foot.map(f => f[3])], vel = [];
    for (let s = 0; s < 2; s++) { const lo = Math.min(...ys[s]); for (let f = 1; f < foot.length; f++) if (ys[s][f] < lo + 0.04 && ys[s][f - 1] < lo + 0.04) vel.push(-(zs[s][f] - zs[s][f - 1]) * FPS / scaleY); }   // planted foot: backward speed under the hips, source metres per second
    vel.sort((a, b) => a - b); speed = vel.length ? vel[vel.length >> 1] : 0;   // median: robust to the frames where the foot leaves or lands
    for (let s = 0; s < 2; s++) { let best = 0, bz = -1e9; zs[s].forEach((z, f) => { if (z > bz) { bz = z; best = f; } }); strike[s] = +(best / (foot.length - 1)).toFixed(3); }   // furthest forward = just before heel strike
  }
  out.clips[clip.name] = { dur: +clip.duration.toFixed(3), frames: n + 1, loop: /Loop/.test(clip.name), speed: +speed.toFixed(3), strike, data: frames.flat() };
}
const file = 'assets/core/clips/ual.json'; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
console.log('baked', Object.keys(out.clips).length, 'clips,', (fs.statSync(file).size / 1024).toFixed(0), 'KB; leg scale', scaleY.toFixed(3), 'source facing yaw', yaw0.toFixed(2));
for (const [k, c] of Object.entries(out.clips)) if (c.speed) console.log(' ', k, 'native speed', c.speed, 'm/s, strikes', c.strike, 'dur', c.dur);
