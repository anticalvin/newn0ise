import assert from 'node:assert/strict';
import test from 'node:test';
import {applyVectorPatch,createDefinition,createVectorVariation,exportVectorSVG,generateGeometry,vectorOutputLayout,viewBox} from '../../src/vector-generator.js';
import {readVectorProject,writeVectorProject} from '../../src/lab-vector-project.js';
import {dimsFor} from '../../src/lab-canvas.js';

const native = () => applyVectorPatch(createDefinition('contour','tide-press'),{
  seed:20261222,parameters:{count:61,warp:.91,lobe:5},
  style:{color:'#f2ead4',twoInk:true,inkColor:'#ff7650',inkEvery:7,inkWeight:1.65}
});
const frame = {ratio:'custom',w:960,h:1200,flip:false};
const SVG = text => ({node:text.match(/^<svg[^>]+>/)?.[0],paths:[...text.matchAll(/<path [^>]+>/g)].map(match=>match[0])});

test('dense contours are editable closed cubic paths with deterministic seed, no raster',()=>{
  const d = native(), geometry = generateGeometry(d);
  assert.equal(geometry.length,61);
  assert.equal(geometry.reduce((n,path)=>n+path.points.length,0),5124);
  assert.ok(geometry.every(p=>p.closed && p.points.every(a=>a.length===4&&a.every(Number.isFinite))));
  assert.deepEqual(geometry,generateGeometry(readVectorProject(writeVectorProject(d,frame)).definition));
  assert.notDeepEqual(geometry,generateGeometry(applyVectorPatch(d,{seed:d.seed+1})));
  assert.doesNotMatch(exportVectorSVG(d,frame),/<image|NaN|Infinity/);
});

test('each ink is an independent plate with the exact composite geometry and frame',()=>{
  const d = native();
  const all = SVG(exportVectorSVG(d,frame));
  const primary = SVG(exportVectorSVG(d,frame,'primary'));
  const accent = SVG(exportVectorSVG(d,frame,'accent'));
  assert.equal(all.node,primary.node);
  assert.equal(all.node,accent.node);
  assert.match(all.node,/width="960" height="1200"/);
  assert.equal(all.paths.length,61);
  assert.equal(primary.paths.length,53);
  assert.equal(accent.paths.length,8);
  assert.deepEqual(primary.paths,all.paths.filter((_,i)=>(i+1)%7!==0));
  assert.deepEqual(accent.paths,all.paths.filter((_,i)=>(i+1)%7===0));
  const mono = applyVectorPatch(d,{style:{twoInk:false}});
  assert.deepEqual(generateGeometry(mono).map(p=>p.points),generateGeometry(d).map(p=>p.points),'switching inks must not change the paths');
  assert.throws(()=>exportVectorSVG(mono,frame,'accent'),/two-ink plate/);
  assert.throws(()=>exportVectorSVG(applyVectorPatch(d,{parameters:{count:6},style:{inkEvery:7}}),frame,'accent'),/no paths/);
});

test('the ink settings are safe and independent of variation, even if colors match',()=>{
  const d = native();
  assert.throws(()=>applyVectorPatch(d,{style:{twoInk:'true'}}),/enabled or disabled/);
  assert.throws(()=>applyVectorPatch(d,{style:{inkColor:'"><script/>'}}),/hex color/);
  assert.throws(()=>applyVectorPatch(d,{style:{inkWeight:.2}}),/Accent weight/);
  assert.throws(()=>applyVectorPatch(d,{style:{inkEvery:7.5}}),/whole number/);
  const same = applyVectorPatch(d,{style:{inkColor:d.style.color}});
  assert.equal(SVG(exportVectorSVG(same,frame,'accent')).paths.length,8);
  const next = createVectorVariation(d,137);
  assert.deepEqual([next.style.twoInk,next.style.inkColor,next.style.inkEvery,next.style.inkWeight],[true,'#ff7650',7,1.65]);
});

test('portable canvas, legacy definition, and bad input handling',()=>{
  const d = native();
  const sized = writeVectorProject(d,frame);
  assert.deepEqual(readVectorProject(sized),{definition:d,frame});
  const legacy = createDefinition('lissajous','legacy');
  const {twoInk,inkColor,inkEvery,inkWeight,...oldStyle} = legacy.style;
  assert.deepEqual(readVectorProject(JSON.stringify({...legacy,style:oldStyle})),{definition:legacy,frame:null});
  const flipped = {ratio:'16:9',w:700,h:394,flip:true};
  assert.deepEqual(readVectorProject(writeVectorProject(d,flipped)),{definition:d,frame:flipped});
  for(const bad of [{...frame,w:1e6},{...frame,h:960.5},{...frame,ratio:'new'},{...frame,flip:'false'}]){
    assert.throws(()=>readVectorProject(JSON.stringify({...JSON.parse(sized),frame:bad})),/canvas/);
  }
  assert.throws(()=>readVectorProject(JSON.stringify({...JSON.parse(sized),version:2})),/version/);
});

test('Lab and Studio use the same physical viewport for presets, rotated/custom and legacy files',()=>{
  const d = native(), paths = generateGeometry(d), base = viewBox(paths);
  for (const [frame,expected] of [
    [null,base.slice(2)], [{ratio:'code'},base.slice(2)],
    [{ratio:'4:5',flip:false},[560,700]], [{ratio:'4:5',flip:true},[700,560]],
    [{ratio:'custom',w:721,h:319,flip:false},[721,319]]
  ]) {
    const dims = frame ? dimsFor(frame) : null;
    const {size,box,scale,offset} = vectorOutputLayout(paths,dims);
    assert.deepEqual(size,expected);
    assert.equal((box[0]+box[2]/2)*scale+offset[0],0);
    assert.equal((box[1]+box[3]/2)*scale+offset[1],0);
    assert.ok(Math.abs(scale-Math.min(...size)/base[2])<.00001);
    assert.ok(exportVectorSVG(d,dims).includes(`width="${size[0]}" height="${size[1]}" viewBox="${box.join(' ')}"`));
  }
});
