// Core smoke tests: Edit/Play separation. Same format as core-smoke.mjs.   Run: node tools/core-smoke.mjs play:
export const tests = [];
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('play: Stop puts back everything Play changed; camera, selection and undo history survive; Keep applies on purpose', '/core.html?start=blank', async () => {
  const a = n0.app, E = a.entities, ex = c => n0.exec(c);
  ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'k1', position: [3, 0, 3] }); ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'k2', position: [6, 0, 3] });
  const hist = a.core.hist.length, ptr = a.core.ptr; const cam = { yaw: a.cam.yaw, pitch: a.cam.pitch, dist: a.cam.dist };
  q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Scene]').click(); await wait(300); q('[data-entity=k1]').click(); await wait(200);
  a.cam.yaw = 1.234; a.rig.tYaw = 1.234;
  q('#mode [data-m=explore]').click(); await wait(600); if (!a.play.playing) return 'not playing';
  ex({ cmd: 'entity.set', id: 'k1', position: [20, 0, 20] }); ex({ cmd: 'entity.remove', id: 'k2' }); ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'k3', position: [1, 0, 1] });
  q('#mode [data-m=edit]').click(); await wait(600);
  if (a.play.playing) return 'still playing';
  const p = E.get('k1').transform.position; if (p[0] !== 3) return 'k1 not restored ' + p; if (!E.recs.has('k2')) return 'k2 not restored'; if (E.recs.has('k3')) return 'k3 leaked into the scene';
  if (a.core.hist.length !== hist || a.core.ptr !== ptr) return 'undo history changed: ' + a.core.hist.length + '/' + hist;
  if (Math.abs(a.cam.yaw - 1.234) > 1e-6) return 'camera not restored ' + a.cam.yaw;
  const st = ex({ cmd: 'play.status' }); if (!st.last || st.last.changed[0] !== 'k1' || st.last.added[0] !== 'k3' || st.last.removed[0] !== 'k2') return 'status ' + JSON.stringify(st);
  if (!q('[data-play-keep]')) return 'no Keep button in the Scene panel';
  const kp = ex({ cmd: 'play.apply', ids: ['k1', 'k3'] }); if (!kp.ok) return 'apply ' + kp.msg;
  if (E.get('k1').transform.position[0] !== 20 || !E.recs.has('k3') || !E.recs.has('k2')) return 'apply did not take exactly those';
  ex({ cmd: 'undo' }); await wait(100); if (E.get('k1').transform.position[0] !== 3 || E.recs.has('k3')) return 'apply is not one undo step';
  return true;
});

tw('play: repeated Play and Stop does not leak entities, meshes, geometries or bodies', '/core.html?start=blank', async () => {
  const a = n0.app, ex = c => n0.exec(c), ren = () => a.renderer ? a.renderer.info.memory : (n0.telemetry().geometries ? { geometries: n0.telemetry().geometries } : {});
  for (let i = 0; i < 4; i++) ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'l' + i, position: [3 + i * 2, 0, 3] });
  const cycle = async () => { q('#mode [data-m=explore]').click(); await wait(1800); ex({ cmd: 'entity.set', id: 'l0', position: [9, 0, 9] }); q('#mode [data-m=edit]').click(); await wait(350); };
  for (let i = 0, last = -1; i < 20; i++) { await cycle(); const g = ren().geometries; if (g === last) break; last = g; await wait(500); } const t0 = n0.telemetry(), s0 = a.scene ? a.scene.children.length : 0, g0 = ren().geometries;
  for (let i = 0; i < 6; i++) await cycle();
  const t1 = n0.telemetry(), s1 = a.scene ? a.scene.children.length : 0, g1 = ren().geometries;
  if (t1.entities !== t0.entities) return 'entities ' + t0.entities + ' → ' + t1.entities; if (t1.bodies > t0.bodies + 1) return 'bodies ' + t0.bodies + ' → ' + t1.bodies;
  if (s1 > s0 + 2) return 'scene children ' + s0 + ' → ' + s1; if (g0 != null && g1 > g0 + 6) return 'geometries ' + g0 + ' → ' + g1;
  if (n0.app.entities.get('l0').transform.position[0] !== 3) return 'l0 drifted';
  return true;
});

tw('play: review keeps checked changes without losing later edits', '/core.html?start=blank', async () => {
  const a = n0.app, ex = c => n0.exec(c);
  const add = id => ex({ cmd: 'entity.create', prefab: 'prim.box', id, position: [3, 0, 3] });
  add('a1'); add('a2');
  q('[data-workspace=Scene]').click();
  q('#mode [data-m=explore]').click(); await wait(300);
  for (const id of ['a1', 'a2']) ex({ cmd: 'entity.set', id, position: [8, 0, 3] });
  q('#mode [data-m=edit]').click(); await wait(300);
  add('later');
  ex({ cmd: 'entity.set', id: 'a2', position: [5, 0, 3] });
  if (ex({cmd:'play.apply'}).code !== 'play.conflict') return 'later edit not protected';
  q('[data-keep-id=a2]').click();
  q('[data-entity=a1]').click();
  if (q('[data-keep-id=a2]').checked) return 'changed review choice';
  q('[data-play-keep]').click();
  const x = id => a.entities.get(id).transform.position[0];
  if (x('a1') !== 8 || x('a2') !== 5 || !a.entities.recs.has('later')) return 'incorrect keep';
  ex({ cmd: 'undo' });
  return x('a1') === 3 && x('a2') === 5 && a.entities.recs.has('later') || 'undo damaged later edits';
});
