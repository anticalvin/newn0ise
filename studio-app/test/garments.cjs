'use strict';
/* Garments, first slice: tee pattern from four measurements, fitted skinned mesh on the n0ise rig, print layers, recipe round trip.
   Runs in character.html (which exposes window.__hum, the real character), so the body and rig are the shipped ones.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/garments.cjs
   MEASURE=1 prints numbers without asserting. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/garments';
require('node:fs').mkdirSync(out,{recursive:true});
const measure = !!process.env.MEASURE;
let pass = 0; const ok = (c,m) => { if(measure){ console.log((c?'ok   ':'FAIL ')+m); return; } assert.ok(c,m); console.log('PASS '+m); pass++; };
const BODIES = [{name:'male 171',st:{base:'male',gender:1,stature:171,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5}},
                {name:'female 160 slim',st:{base:'female',gender:0,stature:160,statureUser:true,age:.5,muscle:.3,weight:.25,prop:.5}}];
const POSES = ['A-pose','Hands up'];
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx = await browser.newContext({viewport:{width:430,height:900}}), p = await ctx.newPage(), errs = [];
  p.on('pageerror',e => errs.push(String(e))); p.setDefaultTimeout(60000);
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum,null,{timeout:60000});
  /* the tee, drawn flat: pieces, stable ids, seams of equal length */
  const draft = await p.evaluate(async () => { const G = await import('/src/garment.js'), d = G.draftTee({}); return {ids:d.pieces.map(x => x.id),seams:d.seams.map(s => [s.id,s.lenA,s.lenB]),edges:d.pieces.map(x => x.edges.length),warnings:d.warnings.length,m:d.measurements,bbox:d.pieces.map(x => x.bbox)}; });
  ok(JSON.stringify(draft.ids) === JSON.stringify(['tee.front','tee.back','tee.sleeve.L','tee.sleeve.R']),'pattern has stable piece ids: '+draft.ids);
  ok(draft.seams.length === 10 && draft.seams.every(s => Math.abs(s[1]-s[2]) < .01),'every seam pair has equal edge lengths ('+draft.seams.length+' seams)');
  ok(Math.abs(draft.bbox[0][2]-draft.bbox[0][0]-52) < .01 && Math.abs(draft.bbox[0][3]-70) < .01,'front panel is the chest width wide and the body length tall');
  const two = await p.evaluate(async () => { const G = await import('/src/garment.js'), a = G.draftTee({chest:60,length:80}), b = G.draftTee({chest:60,length:80}); return [JSON.stringify(a) === JSON.stringify(b),a.pieces[0].bbox[2]-a.pieces[0].bbox[0],a.pieces[0].bbox[3]]; });
  ok(two[0] && Math.abs(two[1]-60) < .01 && Math.abs(two[2]-80) < .01,'drafting is deterministic and follows the measurements');
  const odd = await p.evaluate(async () => { const G = await import('/src/garment.js'), d = G.draftTee({chest:20,shoulder:80,length:500,sleeve:'x'}); return {codes:d.warnings.map(w => w.code),m:d.measurements}; });
  ok(odd.codes.includes('clamped') && odd.codes.includes('shoulder') && odd.m.chest === 30 && odd.m.sleeve === 20,'out-of-range input is clamped and reported, not trusted');
  for(const body of BODIES){
    const r = await p.evaluate(async ({st,poses,meas}) => {
      const G = await import('/src/garment.js'), THREE = await import('three'), H = window.__hum;
      H.load(st); await H.apply(); H.pose('A-pose');
      const d = G.draftTee(meas), t0 = performance.now(), fit = G.fitTee(THREE,H,d), ms = performance.now()-t0;
      const mesh = new THREE.SkinnedMesh(fit.geometry,new THREE.MeshStandardMaterial({color:'#e8e6e1',side:THREE.DoubleSide})); mesh.frustumCulled = false; mesh.bind(H.skeleton,new THREE.Matrix4()); H.root.add(mesh);
      const idx = H.body.geometry.index.array, nB = H.body.geometry.attributes.position.count, out = {ms,warn:fit.warnings.map(w => w.code),ease:fit.report.ease,rawEase:fit.report.rawEase,label:fit.report.label,tris:fit.report.triangleCount,poses:{}};
      for(const pose of poses){
        H.pose(pose); H.root.updateMatrixWorld(true); H.skeleton.update();
        const v = new THREE.Vector3(), BP = new Float32Array(nB*3);
        for(let i = 0; i < nB; i++){ H.body.getVertexPosition(i,v); BP[i*3] = v.x; BP[i*3+1] = v.y; BP[i*3+2] = v.z; }
        const bg = new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.BufferAttribute(BP,3)); bg.setIndex(new THREE.BufferAttribute(idx,1)); bg.computeVertexNormals(); const BN = bg.attributes.normal.array;
        const cell = .05, grid = new Map(); for(let i = 0; i < nB; i++){ const k = Math.floor(BP[i*3]/cell)+','+Math.floor(BP[i*3+1]/cell)+','+Math.floor(BP[i*3+2]/cell); (grid.get(k) || grid.set(k,[]).get(k)).push(i); }
        let far = 0, bad = 0, worst = 0, n = mesh.geometry.attributes.position.count, nan = 0;
        const bad2 = {};
        for(let g = 0; g < n; g++){ mesh.getVertexPosition(g,v); if(!isFinite(v.x+v.y+v.z)){ nan++; continue; }
          let best = 1e9, bi = -1; const cx = Math.floor(v.x/cell), cy = Math.floor(v.y/cell), cz = Math.floor(v.z/cell);
          for(let r = 1; r <= 3 && bi < 0; r++) for(let a = -r; a <= r; a++) for(let b = -r; b <= r; b++) for(let c = -r; c <= r; c++){ const l = grid.get((cx+a)+','+(cy+b)+','+(cz+c)); if(!l) continue; for(const i of l){ const dx = BP[i*3]-v.x, dy = BP[i*3+1]-v.y, dz = BP[i*3+2]-v.z, d2 = dx*dx+dy*dy+dz*dz; if(d2 < best){ best = d2; bi = i; } } }
          if(bi < 0){ far++; continue; } if(best > .14*.14) far++; const sd = (v.x-BP[bi*3])*BN[bi*3]+(v.y-BP[bi*3+1])*BN[bi*3+1]+(v.z-BP[bi*3+2])*BN[bi*3+2];
          if(sd < -.004){ bad++; worst = Math.max(worst,-sd); const pc = fit.pieceOfVertex[g]; bad2[pc] = (bad2[pc]||0)+1; } }
        out.poses[pose] = {far,bad,worst:+worst.toFixed(4),n,nan,bad2};
      }
      H.root.remove(mesh); mesh.geometry.dispose(); H.pose('A-pose');
      return out;
    },{st:body.st,poses:POSES,meas:{chest:56,length:72,shoulder:48,sleeve:21}});
    console.log(body.name,JSON.stringify(r));
    ok(r.ms < 600,body.name+': the fitted mesh is built in '+Math.round(r.ms)+' ms');
    ok(r.tris > 3000 && r.tris < 30000,body.name+': bounded mesh ('+r.tris+' triangles)');
    for(const pose of POSES){ const q = r.poses[pose]; ok(q.nan === 0,body.name+' / '+pose+': no NaN vertices'); ok(q.far/q.n < .01,body.name+' / '+pose+': the garment follows the body ('+q.far+' points more than 14 cm from the skin)'); ok(q.bad/q.n < .01 && q.worst < .02,body.name+' / '+pose+': garment stays outside the skin ('+q.bad+' of '+q.n+' points inside, worst '+(q.worst*100).toFixed(1)+' cm)'); }
  }
  assert.deepEqual(errs,[]); console.log(measure ? 'measured' : '\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
