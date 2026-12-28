// Tests exercise actual model CLI and the CPU renderer; no browser/GPU required.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { evaluate } from '../src/model/eval.js';
import { photo, photoSheet, PHOTO_MODES } from '../src/model/photo.js';
import { inspectionReport } from '../src/model/inspection.js';
import { installN0Model } from '../src/model/global.js';
import { deflateSync } from 'node:zlib';

const src = 'panel = box(0.5,0.3,0.01) | mat("paint", "#229955", roughness=0.22, metallic=0.6)\nfastener = cyl(0.02,0.012,48) | rot(90,0,0) | move(0.16,0.1,0.01) | mat("steel", "#bbbbbb", roughness=0.31, metallic=1)';
const run = s => { const r = evaluate(s, { lint: false }); assert.ok(r.ok, JSON.stringify(r.errors)); return r; };
const px = (s, x, y, alpha = false) => { const n = alpha ? 4 : 3, a = alpha ? s.rgba : s.rgb; return [...a.subarray((y * s.width + x) * n, (y * s.width + x) * n + n)]; };
const near = (a, b, d) => assert.ok(Math.abs(a-b) <= d, `${a} != ${b} ± ${d}`);
const small = { width: 120, height: 120, aa: 1, view: 'front', el: 0, az: 0 };

test('aggressive perspective zoom clips rather than discards triangles spanning the camera plane', () => {
  const r = run('panel = box(0.5,0.3,0.01) | mat("green", "#33aa66")');
  const p = photo(r, { ...small, az: 55, zoom: 14, transparent: true });
  const used = p.rgba.filter((v, i) => i % 4 === 3 && v > 0);
  assert.equal(used.length, 14400);  // old renderer discarded both front triangles: 0 pixels
  const c = px(p, 60, 60, true);
  assert.ok(c[1] > c[0] && c[1] > c[2] && c[3] === 255);
});

test('explicit orthographic macro target holds a consistent physical scale', () => {
  const r = run(src), p = photo(r, { ...small, orthographic: true, target: [0.16,0.1,0.01], span: 0.12, mode: 'metallic' });
  assert.deepEqual(p.camera.target, [0.16,0.1,0.01]); assert.equal(p.camera.verticalSpan, 0.12); near(p.camera.horizontalSpan, 0.12, 1e-12); assert.equal(p.camera.unit, 'm');
  // 40 mm diameter occupies 40 of 120 pixels in a 120 mm orthographic field.
  let lit = 0; for (let x=0; x<120; x++) if (px(p,x,60)[0] > 248) lit++;
  near(lit, 40, 1);
  assert.equal(px(p,60,60)[0], 255); assert.equal(px(p,6,60)[0], 153);
  const shifted = photo(r,{ ...small,orthographic:true,target:[-0.16,0.1,0.01],span:0.12,mode:'metallic'});
  assert.equal(px(shifted,60,60)[0],153);
  const two = photo(r,{ ...small, orthographic:true,target:[0.16,0.1,0.01],span:0.12,zoom:2,mode:'metallic'});
  assert.equal(two.camera.verticalSpan,0.06); lit=0;for(let i=0;i<120;i++) if(px(two,i,60)[0]>248)lit++;near(lit,80,1);
});

test('material diagnostic channel values are unlit; UV checker marks mapped/unmapped surfaces', () => {
  const r=run(src), c={...small,orthographic:true,target:[-0.16,0.1,0.01],span:0.12};
  assert.deepEqual(px(photo(r,{...c,mode:'albedo'}),60,60),[34,153,85]);
  assert.deepEqual(px(photo(r,{...c,mode:'roughness'}),60,60),[56,56,56]);
  assert.deepEqual(px(photo(r,{...c,mode:'metallic'}),60,60),[153,153,153]);
  assert.deepEqual(px(photo(r,{...c,mode:'uv'}),60,60),[135,82,158]);
  const tiled=run('a = box(0.4,0.4,0.01) | mat("tile", "#555", pattern="brick", scale=0.1)');
  const uv=photo(tiled,{...small,mode:'uv',orthographic:true,target:[0,0,0.01],span:0.32});
  const colours=new Set(); for(let y=8;y<112;y+=2)for(let x=8;x<112;x+=2)colours.add(px(uv,x,y).join(','));
  assert.ok(colours.has('235,191,92')&&colours.has('69,166,207')&&colours.has('31,41,46'),[...colours].join('|'));
});

test('depth range and values describe actual visible camera-axis depths, not background', () => {
  const r=run('a = box(0.11,0.2,0.01) | move(-0.08,0,0.1)\nb = box(0.11,0.2,0.01) | move(0.08,0,-0.1)');
  const p=photo(r,{...small, mode:'depth', orthographic:true, span:0.32});
  assert.equal(px(p,30,60)[0],255); assert.equal(px(p,90,60)[0],0); near(p.depthRange[1]-p.depthRange[0],0.2,2e-7);
  const s=photoSheet(r,[{view:'front'},{view:'back'}],{...small,width:240,height:120,mode:'depth',deflate:deflateSync});
  assert.equal(s.depthRanges.length,2); assert.equal(s.cameraFrames.length,2);
});

test('sectioned wire respects both clipping planes and never paints the empty half', () => {
  const r=run('a = box(1)'); const p=photo(r,{...small,orthographic:true,span:1.2,mode:'wire',section:['x',0,'+']});
  const blue=(c)=>c[2]>c[0]+35 && c[2]>c[1]+25;
  let left=0,right=0;for(let y=0;y<120;y++)for(let x=0;x<120;x++)if(blue(px(p,x,y))){if(x<60)left++;else if(x>61)right++;}
  assert.ok(left>10, 'wire must be visible');assert.equal(right,0);
});

test('read-only inspection lists bounds, physical size, triangle metrics and pattern density', () => {
  const r=run('units("mm")\na = box(200,100,50) | mat("clay", "#a56", pattern="brick", scale=20, bump=1)\nb = box(10) | move(200,0,0)');
  const q=inspectionReport(r,{only:['a'],textureSize:1024}), p=q.parts[0];assert.equal(q.unit,'mm');assert.equal(q.selectedParts,1);assert.equal(q.triangles,12);
  assert.deepEqual(p.bounds.size_m,[0.2,0.1,0.05]);near(p.area_m2,0.07,1e-9);near(p.volume_m3,0.001,1e-9);
  assert.ok(p.watertight);assert.equal(p.boundaryEdges,0);assert.equal(p.zeroArea,0);assert.equal(p.worstTriangles.length,5);
  assert.equal(p.materials[0].pattern.repeat_m,0.02);assert.equal(p.materials[0].pattern.bump_m,0.001);assert.equal(p.materials[0].pattern.estimated_texels_per_m,51200);
});

test('real CLI gives framed PNGs, reports, pagination and failure diagnostics',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-inspection-')), cli=(...a)=>spawnSync(process.execPath,[fileURLToPath(new URL('./n0.mjs',import.meta.url)),'model',...a],{cwd:d,encoding:'utf8'}), ok=(...a)=>{const c=cli(...a);assert.equal(c.status,0,c.stdout+' '+c.stderr);return c.stdout;};
 try {
  fs.writeFileSync(path.join(d,'a.pipe'),src);
  const m=JSON.parse(ok('view','a.pipe','--ortho','--target','0.16,0.1,0.01','--span','0.12','--mode','metallic','--size','120x120','--aa','1','--out','macro.png','--json'));
  assert.equal(m.cameraFrames[0].projection,'orthographic');assert.equal(m.cameraFrames[0].verticalSpan,0.12);assert.equal(m.width,120);assert.ok(fs.statSync(path.join(d,'macro.png')).size>100);
  const report=JSON.parse(ok('inspect','a.pipe','--out','parts','--limit','1','--view','front','--mode','albedo','--size','120x120','--json'));assert.equal(report.selectedParts,2);assert.equal(report.files[0].part,'panel');assert.equal(report.nextOffset,1);
  const p=path.join(d,'parts',report.files[0].file);assert.ok(fs.statSync(p).size>100);
  const raw=JSON.parse(fs.readFileSync(path.join(d,'parts','report.json'),'utf8'));assert.deepEqual(raw,report);
  const r2=JSON.parse(ok('inspect','a.pipe','--out','parts','--offset','1','--limit','1','--view','front','--mode','albedo','--size','120x120','--json'));assert.equal(r2.files[0].part,'fastener');assert.equal(r2.nextOffset,null);assert.ok(fs.existsSync(path.join(d,'parts','report-0002.json')));
  assert.equal(cli('inspect','a.pipe','--out','parts','--limit','1').status,1);
  assert.equal(cli('view','a.pipe','--target','1,2').status,1);assert.equal(cli('view','a.pipe','--span','0').status,1);assert.equal(cli('view','a.pipe','--aa','4').status,1);
  assert.equal(cli('view','a.pipe','--size','2400x2400','--aa','3').status,1);
  assert.equal(cli('view','a.pipe','--size','480x480x1').status,1);
  assert.ok(JSON.parse(ok('tools','--json')).photoModes.includes('uv'));
  // A very small multi-cell sheet must report its real dimensions, never overlap cells.
  const t=JSON.parse(ok('view','a.pipe','--size','96x96','--view','front,back','--mode','albedo','--out','small.png','--json'));assert.equal(t.width,192);assert.equal(t.height,96);
  assert.equal(PHOTO_MODES.length,10);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});

test('the browser-facing model API exposes identical read-only inspection and macro metadata', () => {
  const api = installN0Model();
  try {
    const q = api.inspect(src,{only:['fastener']}); assert.equal(q.ok,true); assert.equal(q.selectedParts,1);
    const o = {view:'front', mode:'albedo', width:120, height:120, aa:1, target:[0.16,0.1,0.01], span:0.12, orthographic:true};
    const p=api.photo(src,o); assert.equal(p.ok,true); assert.match(p.url,/^data:image\/png;base64,/); assert.deepEqual(p.cameraFrames[0].target,o.target);
    const raw=Buffer.from(p.url.split(',')[1],'base64'); assert.equal(raw.readUInt32BE(16),120); assert.equal(raw.readUInt32BE(20),120);
    assert.equal(api.inspect('a = nonexistent(1)').ok,false); assert.equal(api.photo('a = nonexistent(1)').ok,false);
  } finally {delete globalThis.N0Model;}
});

test('weathered material diagnostics use the same physical layer as the bake path', () => {
  const r=run('paint = box(0.3,0.3,0.01) | mat("fleet", "#315e4d", look="car paint", weather="chips", wear=0.48, wear_color="#b8b9b5", wear_depth=0.0003, wear_seed=73, scale=0.1, coat=0.85)');
  const opts={...small, orthographic:true, target:[0,0,0.005], span:0.24};
  const albedo=photo(r,{...opts,mode:'albedo'}), rough=photo(r,{...opts,mode:'roughness'}), metal=photo(r,{...opts,mode:'metallic'});
  const values=new Set();for(let y=12;y<108;y+=4)for(let x=12;x<108;x+=4)values.add(px(rough,x,y)[0]);
  assert.ok(values.size>10, 'roughness layer must vary where chipped');assert.ok(Math.max(...values)-Math.min(...values)>30);
  const color=new Set(); const metals=new Set();for(let y=8;y<112;y+=3)for(let x=8;x<112;x+=3){color.add(px(albedo,x,y).join(','));metals.add(px(metal,x,y)[0]);}
  assert.ok(color.size>20 && metals.size>3);
  assert.equal(inspectionReport(r).parts[0].materials[0].pattern.weather.kind,'chips');
});

test('orthographic targets far along the camera axis do not lose geometry or report hidden parts', () => {
  const r=run(src), a=photo(r,{...small,orthographic:true,target:[0,0,-1000],span:0.6,only:['panel'],mode:'albedo',transparent:true});
  assert.equal(px(a,60,60,true)[3],255);
  assert.deepEqual(a.renderedParts,['panel']);
  const s=photoSheet(r,[{view:'front',only:['panel']},{view:'right',only:['fastener']}],{...small,mode:'metallic',width:240,height:120});
  assert.deepEqual(s.renderedParts,[['panel'],['fastener']]);
  assert.equal(inspectionReport(r).parts[0].genus,0);
});
