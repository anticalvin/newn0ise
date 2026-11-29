// Adds the residence to the AFTER HOURS project: a garage with a roller shutter and a lift to a penthouse with bed, television, wardrobe and sofa.
// Everything is an ordinary entity (district.room shells + home.* prefabs), so it can be edited, saved and exported like the rest. Idempotent: node tools/after-hours-home.mjs
import fs from 'node:fs';
const f = 'projects/after-hours/commands.json', C = JSON.parse(fs.readFileSync(f, 'utf8')).filter(c => !c.home);
const Z = 66, PY = 3.74, HOLE = '[4.6,5.4,2.6,2.6]', add = (prefab, position, rotY = 0, parameters = {}) => C.push({ cmd: 'entity.create', prefab, position, rotation: [0, rotY, 0], parameters, home: true });
const open = o => JSON.stringify(o);
add('district.room', [0, 0, Z], 0, { size: [14, 3.4, 16], wall: 'concrete', roof: true, roofHole: HOLE, openings: open({ n: [{ offset: -3, width: 4.4, sill: 0, top: 2.7 }, { offset: 3.6, width: 1.0, sill: 0, top: 2.1 }] }) });
add('district.room', [0, PY, Z], 0, { size: [14, 3.2, 16], wall: 'plaster', roof: true, floorHole: HOLE, openings: open({ n: [{ offset: -1.5, width: 8, sill: 0.45, top: 2.5 }], w: [{ offset: -2, width: 3, sill: 0.8, top: 2.3 }] }) });
add('home.shutter', [-3, 0, Z - 7.9], 0, { width: 4.4, height: 2.7 });
add('home.lift', [4.6, 0, Z + 5.4], Math.PI, { rise: PY, storey: 3.4, names: 'Garage,Penthouse' });
add('home.bed', [-5.2, PY, Z + 6.4], Math.PI, {});
add('home.tv', [0, PY, Z + 7.45], Math.PI, {});
add('home.sofa', [0, PY, Z + 2], 0, {});
add('home.wardrobe', [6.3, PY, Z - 3], -Math.PI / 2, {});
add('light.point', [-3, PY, Z], 0, { color: '#ffd9a0', intensity: 16 }); add('light.point', [3, PY, Z - 3], 0, { color: '#ffd9a0', intensity: 12 });
add('light.point', [0, 0, Z], 0, { color: '#cfe3ff', intensity: 20 });
fs.writeFileSync(f, JSON.stringify(C)); console.log('home: ' + C.filter(c => c.home).length + ' entities');
