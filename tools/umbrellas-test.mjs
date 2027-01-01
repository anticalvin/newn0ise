// Who has an umbrella up, and when: node tools/umbrellas-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
const { owns, wants, ease } = await import('../projects/templates/open-world/umbrellas.js');
const ped = (seed, o = {}) => ({ kind: 'ped', seed, ...o });
test('about six in ten own one, and it is always the same people', () => { let n = 0; for (let i = 0; i < 997; i++) { assert.equal(owns(ped(i)), owns(ped(i))); n += owns(ped(i)); } assert.ok(n > 560 && n < 640, n); });
test('it is up in the rain, and down for anyone who runs, lies, sits, is indoors or is fighting', () => { const a = o => wants(ped(5, o), .6, 100); assert.ok(a()); assert.ok(!wants(ped(5), .05, 100)); for (const o of [{ panic: 104 }, { down: 103 }, { inside: 130 }, { dead: true }, { still: { pose: 'sit' } }, { injured: 'leg' }, { rig: { fall: {}, state: 'free' } }, { rig: { state: 'hit' } }]) assert.ok(!a(o), JSON.stringify(o)); assert.ok(a({ still: { pose: 'stand' } })); assert.ok(a({ panic: 90 })); });
test('it opens and folds, never at once', () => { let v = 0, n = 0; while (v < 1) { const u = ease(v, true, 1 / 60); assert.ok(u > v && u - v < .05); v = u; n++; } assert.ok(n > 25 && n < 45); while (v > 0) { const u = ease(v, false, 1 / 60); assert.ok(v - u < .07); v = u; } });

const THREE = await import('three');
const { Umbrellas, colorOf } = await import('../projects/templates/open-world/umbrellas.js');
const { Sim } = await import('../projects/templates/open-world/sim.js');
const { RoadGraph } = await import('../projects/templates/open-world/roads.js');
const { Character } = await import('../src/core/character.js');
const { makeShared } = await import('../src/core/glsl.js');
const { proxyPalm } = await import('../projects/templates/open-world/extras.js');
const { mark } = await import('../projects/templates/open-world/aim.js');
const owned = () => Array.from({length:100}, (_,i) => ped(95+i,{id:'fixture#p'+i, x:114,z:203,yaw:.9,tier:'near',hue:.25})).find(owns);
const near = (a,b) => assert.ok(a.distanceTo(b)<1e-5, a.toArray()+' != '+b.toArray());
const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1,1,1), up = new THREE.Vector3(0,1,0), c = new THREE.Color();
const xyz = m => new THREE.Vector3().setFromMatrixPosition(m);

test('pedestrian ownership and canopy pigment survive the real mutable route RNG and reconstructed actor ID', () => {
  const sim = new Sim(new RoadGraph());
  const a=owned(), k=colorOf(a), original=a.seed;
  for(let i=0;i<997;i++){sim.rng(a); assert.equal(owns(a),true); assert.equal(colorOf(a),k);}
  assert.notEqual(a.seed,original);
  assert.equal(colorOf({...a,seed:7}),k);
  assert.equal(owns({...a,seed:18}),true);
  const all=Array.from({length:997},(_,i)=>owns(ped(i,{id:'t#p'+i}))).filter(Boolean).length;
  assert.ok(all>530&&all<660,all);
});
test('actual drawn instanced palm owns the canopy, not a hidden rig or previous frame',()=>{
  const sim = new Sim(new RoadGraph()); const a=owned(); sim.actors.set(a.id,a);
  const scene=new THREE.Scene(), w={sim,a:{scene,weather:{rain:.7}},focus:()=>({x:114,z:203}),origin:{x:100,z:200}}, U=new Umbrellas(w);
  const ch=new Character(makeShared(),{clips:false}); scene.add(ch.root); ch.root.position.set(50,0,50); ch.root.visible=false;
  a.rig={character:ch,root:ch.root,state:'free',plain:true,carryPose:null,yaw:.9};
  for(let n=0;n<7;n++)U.prepare(.1);
  assert.equal(a.rig.carryPose,'brolly'); assert.equal(a.brolly,1);
  for (const parts of [sim.parts,sim.slim]) {
    sim.frame = (sim.frame || 0) + 1; sim.person(0,14,0,3,a,M,q,p,s,up,c,parts);
    parts.foreL.getMatrixAt(0,M); const hand=new THREE.Vector3(0,-.285,.008).applyMatrix4(M);
    U.render(); assert.equal(U.mesh.count,1); U.mesh.getMatrixAt(0,M); near(xyz(M),hand);
    U.mesh.getColorAt(0,c); assert.equal(c.getHex(),colorOf(a));
    const hidden=ch.limb('handR',new THREE.Vector3()); assert.ok(hidden.distanceTo(hand)>20);
  }
  sim.frame++; U.render(); assert.equal(U.mesh.count,0, 'not visible this frame: drop the stale canopy');
  U.leave(); assert.equal(a.rig.carryPose,null); assert.equal(scene.children.some(m=>m.name==='umbrellas'),false);
});
test('visible full Character anchor follows the posed hand and preserves unrelated carry pose',()=>{
  const a=owned(),sim={time:1,frame:1,actors:new Map([[a.id,a]])},scene=new THREE.Scene(),ch=new Character(makeShared(),{clips:false});
  scene.add(ch.root); ch.root.position.set(4,0,2);
  const w={sim,a:{scene,weather:{rain:.9}},focus:()=>({x:a.x,z:a.z}),origin:{x:0,z:0}},U=new Umbrellas(w);
  a.rig={character:ch,root:ch.root,state:'free',plain:false,carryPose:null,yaw:0};
  for(let n=0;n<7;n++)U.prepare(.1);
  ch.armR.up.rotation.x=-.62; ch.armR.lo.rotation.x=-1.72;
  U.render(); assert.equal(U.mesh.count,1); U.mesh.getMatrixAt(0,M); near(xyz(M),ch.limb('handR',new THREE.Vector3()));
  // A visible skin bone and middle-finger landmark, when the imported rig exposes them.
  const wrist=new THREE.Bone(),mid=new THREE.Bone();mid.name='finger3-1.R';mid.position.set(0,-.06,0);wrist.add(mid);wrist.position.set(.1,.4,.7);ch.root.add(wrist);ch.model={boneOf:r=>r==='hand.R'?wrist:null};
  U.render(); U.mesh.getMatrixAt(0,M); near(xyz(M),wrist.getWorldPosition(new THREE.Vector3()).lerp(mid.getWorldPosition(new THREE.Vector3()),.75));
  a.rig.carryPose='carry1'; U.prepare(.1); U.render(); assert.equal(U.mesh.count,0); assert.equal(a.rig.carryPose,'carry1');
});
test('proxy palm mirrors lower then upper shader pivots and world matrix',()=>{
  const palm=new THREE.Vector3(-.25,.8,0),base=new THREE.Matrix4().makeTranslation(8,2,-1);
  const got=proxyPalm(new THREE.Vector3(),palm,[1.4,0,1.1,0],-.5,-1.2,base);
  const expect=palm.clone();
  const turn=(pivot,angle)=>expect.sub(pivot).applyAxisAngle(new THREE.Vector3(1,0,0),angle).add(pivot);
  turn(new THREE.Vector3(0,1.1,0),-1.2);turn(new THREE.Vector3(0,1.4,0),-.5);expect.applyMatrix4(base);near(got,expect);
});
test('cosmetic HUD markers retain distinct two-tone silhouettes instead of lone dots',()=>{
  const marks=['three','chevron','cross','brackets','ring','dot'].map(k=>mark(k,12,.5,null));
  assert.equal(new Set(marks).size,marks.length);
  for(const svg of marks){assert.match(svg,/<path d="/);assert.match(svg,/stroke="#080d14"/);assert.match(svg,/stroke="#f7fbff"/);}
});
