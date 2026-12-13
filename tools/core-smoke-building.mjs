// Core smoke tests: building authoring (floor plan to walls, openings, stairs, roof, furniture, save as prefab). Same format as core-smoke.mjs.   Run: node tools/core-smoke.mjs building:
export const tests = [];
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('building: a two-storey plan builds, collides, furnishes, undoes in one step and saves as a prefab you can place again', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c), kids = id => [...E.recs.values()].filter(r => r.parent === id);
  const rooms = [{ id: 'living', type: 'living', x0: 0, z0: 0, x1: 5, z1: 7 }, { id: 'bed', type: 'bedroom', x0: 5, z0: 0, x1: 9, z1: 7 }];
  const mk = ex({ cmd: 'building.create', id: 'house', at: [20, 20], width: 9, depth: 7, floors: 2, rooms, openings: [{ room: 'living', side: 's', kind: 'door' }, { room: 'bed', side: 'e', kind: 'window' }], stairs: 'living' });
  if (!mk.ok) return 'create ' + mk.msg;
  if (kids('house').length !== mk.parts) return 'parts ' + kids('house').length + ' vs ' + mk.parts;
  const kinds = new Set(kids('house').map(r => r.prefab)); for (const k of ['build.wall', 'build.floor', 'build.stairs', 'build.roof']) if (!kinds.has(k)) return 'missing ' + k;
  if (!kids('house').some(r => r.parameters.opening === 'door')) return 'no door opening';
  const info = ex({ cmd: 'entity.inspect', id: 'house_roof' }); if (!info.ok) return 'inspect ' + info.msg; if (!info.entity.bounds || info.entity.bounds[4] < 5) return 'roof not above two floors: ' + JSON.stringify(info.entity.bounds);
  const fz = ex({ cmd: 'building.furnish', id: 'house', room: 'bed' }); if (!fz.ok || fz.placed < 2) return 'furnish ' + JSON.stringify(fz);
  if (!kids('house').some(r => r.prefab === 'asset')) return 'no furniture entities';
  const bad = ex({ cmd: 'building.furnish', id: 'house', room: 'nope' }); if (bad.ok) return 'bad room accepted';
  ex({ cmd: 'undo' }); if (kids('house').some(r => r.prefab === 'asset')) return 'furnish is not one undo step';
  ex({ cmd: 'undo' }); if (E.recs.has('house')) return 'create is not one undo step'; ex({ cmd: 'redo' }); ex({ cmd: 'redo' });
  const pf = ex({ cmd: 'prefab.create', from: ['house'], name: 'House', ref: 'house' }); if (!pf.ok) return 'prefab ' + pf.msg;
  const p2 = ex({ cmd: 'prefab.place', source: 'house', at: [50, 50], id: 'house2' }); if (!p2.ok) return 'place ' + p2.msg;
  if ([...E.recs.values()].filter(r => r.link && r.link.inst === 'house2').length !== pf.parts) return 'instance part count';
  return true;
});

tw('building: the Build panel creates, furnishes and saves a building with no commands typed', '/core.html?start=blank', async () => {
  const E = n0.app.entities; q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Build]').click(); await wait(400);
  const panel = q('[data-building-panel]'); if (!panel) return 'no building panel';
  panel.querySelector('[data-bld=floors]').value = '2'; panel.querySelector('[data-bld=floors]').dispatchEvent(new Event('input', { bubbles: true }));
  q('[data-bld-act=create]').click(); await wait(500); const cur = q('[data-building-current]'); if (!cur) return 'no building after Create';
  const id = cur.querySelector('h4').textContent; if (![...E.recs.values()].some(r => r.parent === id && r.prefab === 'build.stairs')) return 'two floors but no stairs';
  q('[data-bld-act=furnish]').click(); await wait(400); if (![...E.recs.values()].some(r => r.parent === id && r.prefab === 'asset')) return 'Furnish placed nothing';
  q('[data-bld=prefabName]').value = 'Panel house'; q('[data-bld-act=prefab]').click(); await wait(500);
  if (![...E.recs.values()].some(r => r.prefab === 'prefab.instance')) return 'Save as prefab made no instance';
  return true;
});
