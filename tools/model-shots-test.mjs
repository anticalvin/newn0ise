import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { evaluate } from '../src/model/eval.js';
import { photo } from '../src/model/photo.js';
import { encodePNG } from '../src/model/png.js';
import { resolveShotPlan, runShotAudit, SHOTS_SCHEMA, SHOT_LIMITS } from './model-shots.mjs';

const source='panel = rbox(0.5,0.3,0.025,0.01) | mat("paint","#315f53",look="fleet paint",scale=0.08,weather="chips",wear=0.55,wear_seed=17)\nfastener = cyl(0.02,0.015,32) | rot(90,0,0) | move(0.15,0.08,0.019) | mat("metal","#aaaaaa",metallic=1,roughness=0.3)';
const run=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const plan=(...shots)=>({schema:SHOTS_SCHEMA,shots});
const shot=(id,props={})=>({id,view:'front',el:0,size:[180,140],channels:['albedo'],...props});
const hash=x=>createHash('sha256').update(x).digest('hex');
const withTemp=fn=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-shots-'));try{return fn(d);}finally{fs.rmSync(d,{recursive:true,force:true});}};

test('same evaluated model supports named auto-fit and explicit physical macro/section cameras',()=>{
  const r=run(source), p=resolveShotPlan(r,plan(shot('whole'),shot('fastener',{only:['fastener'],focus:['fastener']}),shot('section',{projection:'perspective',target_m:[0.15,0.08,0.019],span_m:0.09,section_m:['x',0.15,'+'],aa:2,channels:['albedo','depth']})));
  assert.equal(p.images,4);assert.equal(p.samples,180*140*(2+2*4));
  assert.deepEqual(p.resolved[1].selected,['fastener']);
  assert.ok(p.locked.shots[1].span_m<p.locked.shots[0].span_m*0.2);
  assert.deepEqual(p.locked.shots[2].section_m,['x',0.15,'+']);assert.deepEqual(p.locked.shots[2].target_m,[0.15,0.08,0.019]);
  assert.deepEqual(resolveShotPlan(r,p.locked).locked,p.locked);
});

test('named audit exports exact actual CPU frames; replaying a locked plan reproduces all channel and contact hashes',()=>withTemp(d=>{
  const r=run(source), m=plan(shot('overview',{channels:['lit','clay','normal','wire','albedo','roughness','metallic','uv','depth']}),shot('macro',{target_m:[0.15,0.08,0.019],span_m:0.11,channels:['lit','metallic'],aa:2}));
  const a=runShotAudit(r,m,path.join(d,'first'),source),locked=JSON.parse(fs.readFileSync(path.join(d,'first','locked-shots.json'))),b=runShotAudit(r,locked,path.join(d,'replay'),source);
  assert.equal(a.totalImages,11);assert.equal(a.contactPages.length,2);assert.equal(a.sourceSha256,hash(source));assert.equal(a.lockedSha256,b.lockedSha256);
  for(let i=0;i<a.shots.length;i++){
    assert.deepEqual(a.shots[i].camera,b.shots[i].camera);
    assert.deepEqual(a.shots[i].channels,b.shots[i].channels);
    for(const c of a.shots[i].channels){
      const f=fs.readFileSync(path.join(d,'first',c.file));
      assert.equal(hash(f),c.sha256);assert.equal(f.readUInt32BE(16),c.width);assert.equal(f.readUInt32BE(20),c.height);
      assert.ok(c.visiblePixels>0&&c.coverage>0&&c.coverage<=1);
      assert.ok(c.boundsPx[0]>=0&&c.boundsPx[2]<=c.width);
    }
  }
  assert.deepEqual(a.contactPages,b.contactPages);
  const tileNames=a.contactPages.flatMap(p=>p.tiles.map(t=>t.file));assert.deepEqual(tileNames,a.shots.flatMap(s=>s.channels.map(c=>c.file)));
  for(const p of a.contactPages){assert.equal(hash(fs.readFileSync(path.join(d,'first',p.file))),p.sha256);for(const t of p.tiles){assert.ok(t.thumbnailBoundsPx[2]<=180&&t.thumbnailBoundsPx[3]<=140);}}
  const s=locked.shots[0], direct=photo(r,{view:s.view,az:s.az,el:s.el,fov:s.fov,target:s.target_m,span:s.span_m,width:s.size[0],height:s.size[1],aa:s.aa,orthographic:true,mode:'wire',floor:false});
  assert.equal(hash(encodePNG(direct.rgb,direct.width,direct.height,deflateSync)),a.shots[0].channels.find(c=>c.mode==='wire').sha256);
  assert.ok(a.shots[0].channels.find(c=>c.mode==='depth').depthRange_m.length===2);
}));

test('locked physical framing is unchanged after a geometry revision or a script unit change',()=>withTemp(d=>{
  const a=run('part = box(0.5,0.3,0.01)'), b=run('units("mm")\npart = box(500,300,10)'), c=run('part = box(0.5,0.3,0.01) | move(0.08,0,0)');
  const m=plan(shot('level',{channels:['albedo'],view:'front'}));
  const x=runShotAudit(a,m,path.join(d,'a')),locked=JSON.parse(fs.readFileSync(path.join(d,'a','locked-shots.json')));
  const y=runShotAudit(b,locked,path.join(d,'b')),z=runShotAudit(c,locked,path.join(d,'c'));
  assert.deepEqual(x.shots[0].target_m,y.shots[0].target_m);assert.equal(x.shots[0].span_m,y.shots[0].span_m);
  assert.equal(x.shots[0].channels[0].sha256,y.shots[0].channels[0].sha256);
  assert.deepEqual(x.shots[0].target_m,z.shots[0].target_m);assert.equal(x.shots[0].span_m,z.shots[0].span_m);
  assert.notEqual(x.shots[0].channels[0].sha256,z.shots[0].channels[0].sha256);
  assert.ok(z.shots[0].channels[0].boundsPx[0]>x.shots[0].channels[0].boundsPx[0]);
}));

test('true coverage flags empty/cropped frames rather than publishing an unnoticed wrong look',()=>withTemp(d=>{
  const r=run('panel = box(0.5,0.3,0.01)'), blank=shot('blank',{target_m:[10,10,10],span_m:0.15}),good=shot('good');
  assert.throws(()=>runShotAudit(r,plan(good,blank),path.join(d,'failed')), /no covered geometry/);
  assert.deepEqual(fs.readdirSync(d),[]); // no half-completed output or staging debris
  const a=runShotAudit(r,plan({...blank,allowEmpty:true},shot('crop',{target_m:[0,0,0],span_m:0.03})),path.join(d,'ok'));
  assert.equal(a.shots[0].channels[0].visiblePixels,0);assert.equal(a.shots[0].channels[0].boundsPx,null);assert.equal(a.shots[0].channels[0].touchesFrame,false);
  assert.equal(a.shots[1].channels[0].coverage,1);assert.equal(a.shots[1].channels[0].touchesFrame,true);
}));

test('reject malformed manifests, duplicates, unmatched selectors, unsupported cameras and sample budgets early',()=>{
  const r=run(source);
  for(const [s,pattern] of [
    [shot('../evil'),/slug/],[shot('x',{target_m:[0,0,0]}),/both target/],[shot('x',{span_m:0.1}),/both target/],
    [shot('x',{target_m:[0,0,0],span_m:0}),/span_m/],[shot('x',{projection:'perspective'}),/explicit target/],
    [shot('x',{only:['does-not-exist']}),/matches no part/],[shot('x',{only:['panel'],focus:['fastener']}),/matches no part/],
    [shot('x',{hide:['panel','fastener']}),/no selected geometry/],[shot('x',{channels:['lit','lit']}),/distinct/],
    [shot('x',{size:[2400,2400],aa:3}),/6 million/],[shot('x',{section_m:['a',0,'+']}),/section_m/],
    [shot('x',{view:'invalid'}),/unknown view/],[shot('x',{unknown:true}),/unknown key/],
  ])assert.throws(()=>resolveShotPlan(r,plan(s)),pattern);
  assert.throws(()=>resolveShotPlan(r,plan(shot('a'),shot('a'))),/Duplicate/);
  assert.throws(()=>resolveShotPlan(r,plan(...Array.from({length:13},(_,i)=>shot('m'+i,{channels:['lit','clay','albedo','normal']})))),/48 images/);
  assert.throws(()=>resolveShotPlan(r,plan(...Array.from({length:7},(_,i)=>shot('s'+i,{size:[2400,2400]})))),/36 million/);
  assert.equal(SHOT_LIMITS.largestAxis,2400);
});

test('existing output directory or symlink is never overwritten',()=>withTemp(d=>{
  const r=run(source),m=plan(shot('a')),existing=path.join(d,'existing');fs.mkdirSync(existing);fs.writeFileSync(path.join(existing,'report.json'),'existing');
  assert.throws(()=>runShotAudit(r,m,existing),/already exists/);
  fs.symlinkSync(path.join(d,'absent'),path.join(d,'link'));
  assert.throws(()=>runShotAudit(r,m,path.join(d,'link')),/already exists/);
  assert.equal(fs.readFileSync(path.join(existing,'report.json'),'utf8'),'existing');assert.equal(fs.existsSync(path.join(d,'absent')),false);
}));

test('actual public CLI accepts explicit manifest, reports real image hashes, rejects render overrides',()=>withTemp(d=>{
  const m=plan(shot('cut',{channels:['clay','depth'],section_m:['x',0,'+'],only:['panel']}));fs.writeFileSync(path.join(d,'model.pipe'),source);fs.writeFileSync(path.join(d,'shots.json'),JSON.stringify(m));
  const cli=(...a)=>spawnSync(process.execPath,[fileURLToPath(new URL('./n0.mjs',import.meta.url)),'model','shots','model.pipe','shots.json',...a],{cwd:d,encoding:'utf8',maxBuffer:1024*1024});
  const p=cli('--out','audit','--json');assert.equal(p.status,0,p.stderr||p.stdout);const r=JSON.parse(p.stdout);assert.equal(r.totalImages,2);assert.deepEqual(r.shots[0].selectedParts,['panel']);
  assert.deepEqual(r,JSON.parse(fs.readFileSync(path.join(d,'audit','report.json'))));assert.equal(hash(fs.readFileSync(path.join(d,'audit',r.shots[0].channels[0].file))),r.shots[0].channels[0].sha256);
  const bad=cli('--out','bad','--size','400');assert.equal(bad.status,1);assert.match(bad.stderr,/manifest, not/);assert.equal(fs.existsSync(path.join(d,'bad')),false);
  const duplicate=cli('--out','audit','--json');assert.equal(duplicate.status,1);assert.match(duplicate.stdout,/already exists/);
}));
