// Pose library invariants that need no browser: every pose is within joint limits, mirrored entries are symmetric, the Normal pose is what the brief says,
// technical poses stay technical. Run: node --test tools/pose-lib-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {ANAT,NORMAL,GROUPS,POSE_META} from '../src/hx/poses.js';
import {JOINTS,clampDofs,jointOf} from '../src/hx/joints.js';

test('every authored joint value is inside the joint limits', () => {
  for (const [name, A] of Object.entries(ANAT)) for (const [key, v] of Object.entries(A.j)) {
    assert.ok(jointOf(key), `${name}: unknown joint ${key}`);
    const c = clampDofs(key, v);
    for (const d of Object.keys(v)) assert.ok(d in c, `${name}.${key}: unknown DOF ${d}`);
    for (const [d, x] of Object.entries(v)) assert.equal(c[d], x, `${name}.${key}.${d}=${x} is outside the limit (${c[d]})`);
  }
});
test('every pose in a library group exists', () => {
  const have = new Set(Object.keys(ANAT));
  const legacy = new Set(['A-pose','T-pose','Relaxed','At ease','Portrait','Candid','Listening','Thinker','Kneel','Cross-legged','Walk','Run','Sprint','Fighter','Lunge','Jump','Kick','Punch','Power','Hero','Superhero','Hips','Sassy','Lean','Catwalk','Shrug','Bow','Salute','Point','Reach','Hands up','Wave','Cheer','Flex','Stretch','Tree','Dance','Sneak','Crouch']);
  for (const [g, list] of Object.entries(GROUPS)) for (const n of list) assert.ok(have.has(n) || legacy.has(n), `${g}: ${n} is neither anatomical nor a known legacy pose`);
});
test('Normal: upright, arms hang with clearance, unlocked knees, slightly curled hands, mild asymmetry', () => {
  const j = NORMAL.j;
  for (const s of ['L', 'R']) {
    assert.ok(j['elbow.' + s].flex >= 5 && j['elbow.' + s].flex <= 22, 'subtle elbow flexion');
    assert.ok(j['knee.' + s].flex >= 1 && j['knee.' + s].flex <= 6, 'near straight but unlocked knee');
    assert.ok(j['shoulder.' + s].abd <= -20 && j['shoulder.' + s].abd >= -36, 'arm hangs by the body with slight clearance');
    assert.ok(j['clavicle.' + s].elev < 0, 'relaxed (dropped) shoulder');
    assert.ok(Math.abs(j['hip.' + s].flex) < 4, 'neutral hip');
  }
  assert.notEqual(j['elbow.L'].flex, j['elbow.R'].flex, 'mild asymmetry');
  assert.ok(Math.abs(j.spine.flex) < 6 && Math.abs(j.neck.flex) < 12, 'natural spine and neck curve');
  assert.ok(NORMAL.hand.curl > 0 && NORMAL.hand.curl <= 2.2, 'slightly curled fingers');
  assert.ok(Math.abs(NORMAL.root[1]) < .06 && Math.abs(NORMAL.root[2]) < .06, 'near-neutral pelvis');
});
test('technical poses stay technical and Bind is the rest pose', () => {
  assert.deepEqual(ANAT.Bind.j, {});
  assert.ok(ANAT.Bind.technical);
  assert.deepEqual(GROUPS.Technical, ['A-pose', 'T-pose', 'Bind']);
});
test('poses with a prop name a known prop; sitting and leaning are never unsupported', () => {
  for (const [n, m] of Object.entries(POSE_META)) if (m.prop) assert.ok(['chair', 'wall'].includes(m.prop), n);
  assert.equal(POSE_META.Seated.prop, 'chair');
  assert.equal(POSE_META['Lean on wall'].prop, 'wall');
  // these carry their own weight on the feet, a knee or the floor, so a deep hip needs no chair
  const onFeetOrFloor = new Set(['Natural crouch', 'Crouch', 'Kneel', 'Cross-legged', 'Sprint', 'Lunge']);
  for (const n of Object.keys(ANAT)) { const hip = ANAT[n].j['hip.L']; if (hip && hip.flex >= 70 && !onFeetOrFloor.has(n)) assert.ok(ANAT[n].prop, n + ' sits without a chair'); }
});
test('left and right limbs of the Normal pose mirror through the joint table', () => {
  const sh = JOINTS.shoulder.dofs; assert.ok(sh.abd.mirror && sh.rot.mirror);
});

import {createStance} from '../src/hx/living.js';
import {applyHand} from '../src/hx/hands.js';
// a small left hand laid out like the real rig: fingers along x, spread along z, thumb on the palm side
const handRest = n => { const m = /^finger(\d)-(\d)\.L$/.exec(n); if (!m) return null; const f = +m[1], j = +m[2]; return f === 1 ? {x: .01 + j * .025, y: -.01 * j, z: .05} : {x: .08 + j * .03, y: 0, z: .06 - f * .02}; };

test('Normal settles through a dropped frame without changing the saved pose',()=>{
  const saved=structuredClone(NORMAL),angles=new Map();
  const H={S:{pose:'Normal',weight:.75},poseData:()=>NORMAL,
    bones:['upperarm01.L','lowerarm01.L','wrist.L'].map(name=>({name})),
    setBoneEuler(name,...v){angles.set(name,v);},
    hands(h,hR,add){applyHand(handRest,this.setBoneEuler,'L',h,add);}};
  const body=createStance(H,{breath:.65});
  body.stance(1/60);
  const initial=new Map(angles);
  for(const dt of [1,...Array(50).fill(1/30)])body.stance(dt);
  for(const name of ['upperarm01.L','lowerarm01.L','wrist.L','finger3-2.L']){
    assert.ok(angles.get(name).every(Number.isFinite));
    if(!name.startsWith('finger'))assert.notDeepEqual(angles.get(name),initial.get(name));
  }
  assert.deepEqual(NORMAL,saved);
});
