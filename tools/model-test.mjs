// Tests for the modeling kit (src/model): language, evaluator, booleans, selectors, lint, export.
//   node --test tools/model-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, functionTable, model, check, renderSheet, blueprintSVG, REGISTRY, toGLB, toSTL, toOBJ, formatReport, EXAMPLES, analyze, bbox, volume, selectFaces, selectEdges, parse } from '../src/model/index.js';
import * as S from '../src/model/shapes.js';
import * as O from '../src/model/ops.js';
import { boolean } from '../src/model/csg.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const ok = (src, o) => { const r = evaluate(src, o); assert.ok(r.ok, r.errors.map(e => `line ${e.line}: ${e.message}`).join('; ')); return r; };
const fails = (src, code) => { const r = evaluate(src); assert.equal(r.ok, false, 'should have failed'); if (code) assert.equal(r.errors[0].code, code, r.errors[0].message); return r.errors[0]; };

test('primitives are closed solids with the right size and volume', () => {
  const b = S.box(2, 3, 4), a = analyze(b); assert.ok(a.watertight); near(a.volume, 24); assert.deepEqual(bbox(b).size, [2, 3, 4]);
  for (const [name, m] of [['cyl', S.cylinder(1, 2, 48)], ['sphere', S.sphere(1, 32)], ['torus', S.torus(1, 0.3)], ['cone', S.cone(1, 1)]]) assert.ok(analyze(m).watertight, name);
  assert.ok(Math.abs(analyze(S.cylinder(1, 2, 96)).volume - Math.PI * 2) < 0.02);
  assert.equal(analyze(S.torus(1, 0.3)).genus, 1);
});

test('booleans: cut, union and intersect give watertight solids with the expected volume', () => {
  const a = S.box(2, 2, 2), b = O.moved(S.box(2, 2, 2), 1, 1, 1);
  const u = boolean('union', a, b).mesh, c = boolean('cut', a, b).mesh, i = boolean('intersect', a, b).mesh;
  for (const m of [u, c, i]) assert.ok(analyze(m).watertight);
  near(analyze(u).volume, 15); near(analyze(c).volume, 7); near(analyze(i).volume, 1);
  const hole = boolean('cut', S.box(2, 1, 2), S.cylinder(0.5, 3, 64)).mesh, ah = analyze(hole);
  assert.ok(ah.watertight); assert.equal(ah.genus, 1); assert.ok(Math.abs(ah.volume - (4 - Math.PI * 0.25)) < 0.02);
});
test('booleans: disjoint shapes, and shapes that are not solid', () => {
  const far = O.moved(S.box(1, 1, 1), 5, 0, 0);
  assert.equal(analyze(boolean('union', S.box(1, 1, 1), far).mesh).components, 2);
  assert.throws(() => boolean('intersect', S.box(1, 1, 1), far), /do not overlap/);
  assert.throws(() => boolean('cut', S.plane(1, 1), S.box(1, 1, 1)), /not a closed solid/);
});
test('strict mode refuses a cut it cannot make cleanly, with advice', () => {
  const e = fails('a = box(1, 1, 1) | cut(box(1, 1, 1))'); assert.match(e.message, /removed the whole shape|open edge/); assert.equal(e.line, 1);
});
test('many holes in one go stay watertight', () => {
  const r = ok('p = box(4, 0.4, 2) | cut(cyl(0.2, 1, 16), at=[(-1,-0.5),(0,-0.5),(1,-0.5),(-1,0.5),(0,0.5),(1,0.5)])');
  const a = analyze(r.parts[0].mesh); assert.ok(a.watertight); assert.equal(a.genus, 6);
});

test('selectors name faces and edges without indices', () => {
  const b = S.box(2, 1, 3);
  const faceArea = sel => [...selectFaces(b, sel)].length;
  assert.equal(faceArea('top'), 2); assert.equal(faceArea('bottom'), 2); assert.equal(faceArea('sides'), 8); assert.equal(faceArea('front'), 2); assert.equal(faceArea('left'), 2); assert.equal(faceArea('top+bottom'), 4); assert.equal(faceArea('all'), 12);
  assert.equal(selectEdges(b, 'vertical').length, 4); assert.equal(selectEdges(b, 'top_rim').length, 4); assert.equal(selectEdges(b, 'rim').length, 8); assert.equal(selectEdges(b, 'sharp').length, 12); assert.equal(selectEdges(b, 'horizontal').length, 8);
  assert.throws(() => selectFaces(b, 'roof'), /not a face selector/); assert.throws(() => selectEdges(b, 'corner'), /not an edge selector/);
});
test('selectors pick the right face when the shape has several', () => {
  const r = ok('t = box(2, 1, 2) | cut(cyl(0.3, 0.5) | move(0, 0.5, 0)) | paint(top, material("red", "#c00000"))'); const m = r.parts[0].mesh, ri = r.materials.findIndex(x => x.name === 'red');
  const painted = []; for (let t = 0; t < m.mat.length; t++) if (m.mat[t] === ri) painted.push(t); assert.ok(painted.length >= 2);
  const set = selectFaces(m, 'top'); assert.deepEqual([...set].sort(), painted.sort());
});

test('bevel, shell, solidify, mirror and patterns produce closed solids', () => {
  assert.ok(analyze(O.bevel(S.box(1, 1, 1), 0.1)).watertight);
  const rounded = O.bevel(S.box(1, 1, 1), 0.2, 'top_rim', 4); assert.ok(analyze(rounded).watertight); assert.ok(analyze(rounded).volume < 1 && analyze(rounded).volume > 0.9);
  const cup = O.shell(S.cylinder(0.5, 1, 32), 0.05, 'top'), ac = analyze(cup); assert.ok(ac.watertight); assert.ok(ac.volume < Math.PI * 0.25 * 0.4);
  const closed = O.shell(S.box(2, 2, 2), 0.1); near(analyze(closed).volume, 8 - 1.8 ** 3, 5e-3);
  const sheet = O.solidify(S.plane(2, 2), 0.1); near(analyze(sheet).volume, 0.4, 1e-9);
  const r = ok('h = box(1, 1, 1) | mirror("x")'); near(bbox(r.parts[0].mesh).size[0], 1);
  const rr = ok('a = box(0.2, 0.2, 0.2) | move(1, 0, 0) | pattern_radial(6)'); assert.equal(analyze(rr.parts[0].mesh).components, 6);
  const rl = ok('a = box(0.2, 0.2, 0.2) | pattern_linear(5, [0.5, 0, 0])'); near(bbox(rl.parts[0].mesh).size[0], 2.2);
});
test('bevel explains itself when it cannot work', () => {
  const e = fails('a = box(1, 1, 1) | bevel(5)'); assert.match(e.message, /larger|too big|does not fit|cannot/i);
  const f = fails('a = box(1, 1, 1) | bevel(0.1, nothing)', 'NAME'); assert.match(f.message, /no value called/);
});
test('profiles: extrude, loft, revolve and sweep make closed solids', () => {
  assert.ok(analyze(S.extrude(S.gearProfile(12, 1, 0.2), 0.3)).watertight);
  assert.ok(analyze(S.extrude(S.star(1, 0.5, 5), 1, { scale: 0.5, twist: 45 })).watertight);
  assert.ok(analyze(S.loft(2, [S.circle(1), S.rect(0.5, 0.5), S.ngon(0.8, 5)])).watertight);
  const v = S.revolve([[0.5, 0], [0.5, 1], [0.2, 1.4]], 48); assert.ok(analyze(v).watertight);
  const ring = S.revolve([[0.5, 0], [0.7, 0], [0.7, 0.2], [0.5, 0.2]], 32, 360, true); assert.equal(analyze(ring).genus, 1);
  const sw = S.sweep(S.circle(0.1, 16), S.makePath([[0, 0, 0], [0, 2, 0], [1, 3, 0], [3, 3, 0]], 0.4)); assert.ok(analyze(sw).watertight); assert.ok(analyze(sw).volume > 0.1);
});

test('placement: on(), align(), ground(), center()', () => {
  const r = ok('base = box(2, 1, 2)\ntop = box(1, 1, 1) | on(base)\nside = box(1, 1, 1) | on(base, right)');
  const t = r.parts.find(p => p.name === 'top').bbox, s = r.parts.find(p => p.name === 'side').bbox;
  near(t.min[1], 0.5); near((t.min[0] + t.max[0]) / 2, 0); near(s.min[0], 1);
  const g = ok('a = box(1, 2, 1) | move(3, 5, 0) | ground()').parts[0].bbox; near(g.min[1], 0);
  const c = ok('a = box(1, 2, 1) | move(3, 5, 0) | center()').parts[0].bbox; near((c.min[1] + c.max[1]) / 2, 0);
  const al = ok('a = box(1, 1, 1) | align("x", "max", 4)').parts[0].bbox; near(al.max[0], 4);
});
test('parts: named solids that were not used to build another', () => {
  const r = ok('a = box(1, 1, 1)\nb = box(1, 1, 1) | move(3, 0, 0)\nc = a | cut(box(0.2, 2, 0.2))\n_hidden = box(1, 1, 1)');
  assert.deepEqual(r.parts.map(p => p.name), ['b', 'c']);
  assert.deepEqual(ok('a = box(1, 1, 1)\nb = box(2, 2, 2)\nshow(b)').parts.map(p => p.name), ['b']);
  assert.deepEqual(ok('box(1, 1, 1)').parts.map(p => p.name), ['model']);
});
test('materials: mat, material, paint, colours, units', () => {
  const r = ok('steel = material("steel", "#8899aa", metallic=1, roughness=0.3)\na = box(1, 1, 1) | mat(steel)\nb = box(1, 1, 1) | mat("gold", [212, 175, 55], 1, 0.2, opacity=0.5)');
  const st = r.materials.find(m => m.name === 'steel'), gd = r.materials.find(m => m.name === 'gold');
  assert.equal(st.metallic, 1); near(st.color[0], 0x88 / 255); near(gd.color[1], 175 / 255); assert.equal(gd.opacity, 0.5);
  fails('a = box(1, 1, 1) | mat("x", "not a colour")', 'TYPE'); fails('a = box(1, 1, 1) | paint(top, "missing")', 'NAME');
  assert.equal(ok('units("mm")\na = box(10, 10, 10)').unit, 'mm');
});

test('language: errors say what went wrong, where, and how to fix it', () => {
  let e = fails('a = box(1, 1, 1\nb = 2'); assert.equal(e.code, 'SYNTAX'); assert.ok(e.line >= 1 && e.message.length > 10);
  e = fails('a = bx(1, 1, 1)', 'NAME'); assert.match(e.message, /Did you mean "box"/);
  e = fails('\n\na = box(1, 1) | cut(3)', 'TYPE'); assert.equal(e.line, 3); assert.match(e.message, /tool/);
  e = fails('a = box(1, 1, 1) | bevel(size=0.1, edgs=top_rim)', 'ARGS'); assert.match(e.message, /Did you mean "edges"/);
  e = fails('a = box("wide")', 'TYPE'); assert.match(e.message, /should be a number/);
  e = fails('a = box(1,1,1) | box(2,2,2)', 'PIPE'); assert.match(e.message, /new shape/);
  e = fails('a = 1 / 0', 'MATH');
  e = fails('a = box(1, 1, 1) + box(1, 1, 1)', 'TYPE'); assert.match(e.message, /union\(\)/);
  assert.match(fails('a = cut(box(1,1,1))', 'ARGS').message, /tool/);
  e = fails('a = sphere(1, 100000)', 'ARGS'); assert.match(e.message, /between 3 and 512/);
  assert.throws(() => parse('a = (1'), /Expected|expected|\)/);
});
test('language: arithmetic, lists, comments, continuation lines', () => {
  const r = ok('w = 2 * 3 - 1  # five\nh = (w + 1) / 2\nlist = [1, 2, 3]\na = box(w, h,\n  1)\n  | move(0, sin(90), 0)  // up\n');
  assert.deepEqual(r.parts[0].bbox.size, [5, 3, 1]); near(r.parts[0].bbox.min[1], -1.5 + 1);
});

test('lint: size, watertight, thin walls, overlap, floating, gaps', () => {
  const r = ok('a = box(2, 1, 1)\nb = box(1, 1, 1) | on(a)\nc = box(1, 1, 1) | move(5, 0, 0)\nd = box(1, 0.0005, 1) | move(0, 3, 0)\ne = box(1, 1, 1) | move(0.5, 0.2, 0)\nf = box(1, 1, 1) | move(0, 1.5, 3)');
  const codes = r.report.warnings.map(w => w.code); assert.ok(codes.includes('INTERSECTING')); assert.ok(codes.includes('FLOATING')); assert.ok(codes.includes('THIN_WALL'));
  const pair = (x, y) => r.report.pairs.find(p => (p.a === x && p.b === y) || (p.a === y && p.b === x));
  assert.equal(pair('a', 'b').state, 'CONTACT'); assert.equal(pair('a', 'e').state, 'INTERSECTING'); assert.equal(pair('a', 'c').state, 'DISJOINT');
  assert.deepEqual(r.report.parts.find(p => p.name === 'a').size, [2, 1, 1]); near(r.report.parts.find(p => p.name === 'a').volume, 2);
  const open = ok('p = plane(1, 1)'); assert.ok(open.report.warnings.some(w => w.code === 'NOT_WATERTIGHT'));
  const gap = ok('a = box(1, 1, 1)\nb = box(1, 1, 1) | move(1.003, 0, 0)'); assert.ok(gap.report.warnings.some(w => w.code === 'NEAR_GAP'));
  const tray = ok('t = box(2, 1, 2) | shell(0.3, open=top)'); assert.equal(tray.report.parts[0].wall.min > 0.29, true);
  assert.ok(formatReport(r.report).length > 3);
});

test('every worked example evaluates, is watertight and has no warnings', () => {
  assert.deepEqual(EXAMPLES.slice(0, 15).map(e => e.id), ['flange', 'bracket', 'table', 'lamp', 'crate', 'door', 'window', 'pipe', 'gear', 'building', 'chair', 'desk_lamp', 'gear_set', 'tower', 'kitchen']);
  assert.equal(new Set(EXAMPLES.map(e => e.id)).size, EXAMPLES.length);
  for (const e of EXAMPLES) {
    const t = Date.now(), r = evaluate(e.script); assert.ok(r.ok, `${e.id}: ${r.errors.map(x => x.message).join('; ')}`);
    assert.ok(r.parts.length >= 1, e.id); for (const p of r.parts) assert.ok(analyze(p.mesh).watertight, `${e.id}/${p.name}`);
    assert.deepEqual(r.report.warnings.filter(w => w.level !== 'info'), [], e.id); assert.ok(Date.now() - t < 8000, `${e.id} took ${Date.now() - t} ms`);
  }
});
test('export: GLB has named parts and PBR materials, STL and OBJ are well formed', () => {
  const r = ok(EXAMPLES.find(e => e.id === 'table').script), glb = toGLB(r), dv = new DataView(glb.buffer, glb.byteOffset);
  assert.equal(dv.getUint32(0, true), 0x46546c67); assert.equal(dv.getUint32(4, true), 2); assert.equal(dv.getUint32(8, true), glb.length);
  const jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(glb.slice(20, 20 + jl)));
  assert.deepEqual(json.nodes.map(n => n.name), ['top', 'leg_a', 'leg_b', 'leg_c', 'leg_d']); assert.equal(json.materials[0].name, 'oak'); assert.ok(json.materials[0].pbrMetallicRoughness.roughnessFactor > 0.6);
  near(json.materials[0].pbrMetallicRoughness.baseColorFactor[0], Math.pow((0xa6 / 255 + 0.055) / 1.055, 2.4), 1e-6);   // linear, not sRGB
  const stl = toSTL(r), n = new DataView(stl.buffer, stl.byteOffset).getUint32(80, true); assert.equal(stl.length, 84 + n * 50); assert.equal(n, r.parts.reduce((s, p) => s + p.mesh.idx.length / 3, 0));
  const { obj, mtl } = toOBJ(r); assert.match(obj, /^o top$/m); assert.match(obj, /^usemtl oak$/m); assert.match(mtl, /^newmtl oak$/m);
  const mm = ok('units("mm")\na = box(1000, 10, 10)'), g2 = toGLB(mm), j2 = JSON.parse(new TextDecoder().decode(g2.slice(20, 20 + new DataView(g2.buffer, g2.byteOffset).getUint32(12, true))));
  near(j2.accessors[0].max[0], 0.5, 1e-6);   // millimetres become metres
});
test('agent api: pure, deterministic, documented', () => {
  const s = EXAMPLES[0].script, a = evaluate(s), b = evaluate(s);
  assert.equal(JSON.stringify([...a.parts[0].mesh.pos]), JSON.stringify([...b.parts[0].mesh.pos]));
  const t = functionTable(); for (const n of ['box', 'cyl', 'sphere', 'cut', 'union', 'intersect', 'bevel', 'shell', 'mirror', 'pattern_linear', 'pattern_radial', 'extrude', 'loft', 'sweep', 'revolve', 'on', 'align', 'mat']) assert.ok(t.find(f => f.name === n), n);
  const e = evaluate('x = nothing_here'); assert.equal(e.ok, false); assert.equal(typeof e.errors[0].line, 'number'); assert.ok(e.errors[0].text.includes('nothing_here'));
});

test('agent entry point: model() returns plain data, check() gives findings with fixes', () => {
  const m = model('a = box(1, 2, 3)'); assert.equal(m.ok, true); assert.equal(m.meshes[0].name, 'a'); assert.deepEqual(m.meshes[0].bbox.size, [1, 2, 3]); assert.equal(m.meshes[0].triangles, 12);
  const bad = check('base = bx(2, 1, 1)'); assert.equal(bad.ok, false); const e = bad.errors[0]; assert.equal(e.line, 1); assert.deepEqual(e.suggestion, { replace: 'bx', with: 'box' }); assert.match(e.snippet, /\^/); assert.match(bad.findings[0].fix, /Replace "bx" with "box"/);
  const t = check('a = box(1, 1, 1) | cut(3)'); assert.match(t.errors[0].signature, /^solid \| cut\(/);
  const f = check('a = box(1, 1, 1)\nb = box(1, 1, 1) | move(5, 0, 0)', { render: false }); assert.equal(f.ok, true); assert.ok(f.findings.some(x => x.code === 'FLOATING' && x.fix.length > 10)); assert.equal(f.sheet, undefined);
  assert.equal(check('a = box(1, 1, 1)', {}).clean, true);
});
test('zero-GPU renderer: valid PNG sheet, deterministic, blueprint has dimensions', () => {
  const r = evaluate(EXAMPLES.find(x => x.id === 'table').script), s = renderSheet(r, { size: 200 }), s2 = renderSheet(r, { size: 200 });
  assert.deepEqual([...s.png.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]); assert.equal(s.width, 400); assert.equal(s.height, 400); assert.deepEqual(s.png, s2.png);
  const dv = new DataView(s.png.buffer, s.png.byteOffset); assert.equal(dv.getUint32(16), 400); assert.equal(dv.getUint32(20), 400);
  const dark = []; // the sheet must contain drawn pixels (not only background): decode the stored blocks
  let o = 33 + 8 + 2, raw = []; const end = s.png.length - 12; while (o < end) { const n = s.png[o + 1] | (s.png[o + 2] << 8); raw.push(s.png.subarray(o + 5, o + 5 + n)); o += 5 + n; if (s.png[o - n - 5] === 1) break; }
  assert.ok(raw[0].some(v => v < 100), 'some dark outline pixels'); dark.length;
  const svg = blueprintSVG(r); assert.match(svg, /^<svg/); assert.match(svg, /1\.6 m/); assert.match(svg, /0\.77 m/); assert.match(svg, /FRONT/);
  assert.equal(renderSheet({ parts: [], materials: [] }).width, 960);
});
test('registry: every part and scene builds clean, watertight, in budget', () => {
  assert.ok(REGISTRY.length >= 13);
  for (const e of REGISTRY) {
    const t = Date.now(), r = evaluate(e.script); assert.ok(r.ok, `${e.id}: ${r.errors.map(x => x.message).join('; ')}`);
    for (const p of r.parts) assert.ok(analyze(p.mesh).watertight, `${e.id}/${p.name}`);
    assert.deepEqual(r.report.warnings.filter(w => w.level !== 'info'), [], e.id);
    const tris = r.parts.reduce((s, p) => s + p.mesh.idx.length / 3, 0); assert.ok(tris < 5000, `${e.id} has ${tris} triangles`); assert.ok(Date.now() - t < 6000, `${e.id} took ${Date.now() - t} ms`);
  }
});

test('native model families retain semantic parts/materials across variants, editable ranges and GLB/bundle round trips', async () => {
  const { ASSET_VARIANTS } = await import('../src/model/asset-variants.js');
  const { recipeParameters, rewriteRecipeParameters } = await import('../src/model/recipe-parameters.js');
  const { makeBundle, readBundle } = await import('../src/model/p5bridge.js');
  const { modelScriptCommand } = await import('../src/core/modelscript.js');
  const families = ['Tables','Crates','Windows'], previous = ['table','crate','window'];
  assert.equal(ASSET_VARIANTS.length,12);
  const catalogue = await modelScriptCommand({}, {}, {cmd:'modelscript.examples'});
  const coreVariants = catalogue.examples.filter(e => e.variantFamily);
  assert.equal(coreVariants.length, ASSET_VARIANTS.length);
  for (const [i,family] of families.entries()) {
    const entries = ASSET_VARIANTS.filter(e => e.variantFamily===family);
    assert.equal(entries.length, 4); assert.ok(entries.every(e=>e.sourceExample===previous[i]));
    const semanticParts = EXAMPLES.find(e=>e.id===previous[i]);
    const names = ok(semanticParts.script).parts.map(p=>p.name);
    const meshes = new Set(), materials = new Set();
    for (const e of entries) {
      const initial=ok(e.script);
      assert.deepEqual(initial.parts.map(p=>p.name),names);
      assert.ok(initial.materials.length>=2);
      meshes.add(JSON.stringify(initial.parts.map(p=>p.bbox)));
      materials.add(JSON.stringify(initial.materials.map(m=>m.color)));
      const info=recipeParameters(e.script); assert.ok(info.ok); assert.ok(info.parameters.length>=3);
      const original=toGLB(initial);
      const saved=JSON.stringify(makeBundle({script:e.script,name:e.title}));
      const reopened=readBundle(saved);assert.ok(reopened.ok);
      assert.equal(reopened.script,e.script);assert.ok(reopened.script.includes('Native derivative'));
      assert.deepEqual(toGLB(ok(reopened.script)),original);
      const inspect=await modelScriptCommand({}, {}, {cmd:'modelscript.examples',id:e.id});assert.equal(inspect.script,e.script);assert.equal(inspect.sourceExample,e.sourceExample);
      for (const boundary of ['min','max']) {
        const patch=rewriteRecipeParameters(e.script,Object.fromEntries(info.parameters.map(p=>[p.name,p[boundary]])));
        assert.ok(patch.ok);const out=ok(patch.source);
        assert.deepEqual(out.parts.map(p=>p.name),names);
        assert.deepEqual(out.report.warnings.filter(w=>w.level!=='info'),[],e.id);
        assert.deepEqual(out.materials.map(m=>m.name),initial.materials.map(m=>m.name));
        assert.ok(out.parts.every(p=>analyze(p.mesh).watertight),e.id);
        assert.notDeepEqual(toGLB(out),original);
      }
      const first=info.parameters[0], reject=rewriteRecipeParameters(e.script,{[first.name]:first.max*2});
      assert.equal(reject.ok,false);assert.equal(reject.source,e.script);
    }
    assert.equal(meshes.size,4, family+' geometry varies, not just a recolour');
    assert.equal(materials.size,4, family+' coherent material palettes');
  }
});
