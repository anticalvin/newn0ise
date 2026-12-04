'use strict';
/* Cloth solver on the real character: the tee is sewn (seam vertices welded), hung from the shoulders, settled by gravity and the body, and has to
   stay outside the skin and the trousers, keep the pattern's edge lengths within a few percent, hold its shape, and be repeatable.
   Runs in character.html (window.__hum is the shipped character). Run: node studio-app/test/serve.cjs 8791 & PLAYWRIGHT_MODULE=... node studio-app/test/cloth.cjs
   MEASURE=1 prints numbers without asserting. This is a tuned drape in the neutral pose, not a calibrated fabric and not self-colliding cloth. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/';
const measure = !!process.env.MEASURE;
let pass = 0; const ok = (c,m) => { if(measure){ console.log((c?'ok   ':'FAIL ')+m); return; } assert.ok(c,m); console.log('PASS '+m); pass++; };
const BODIES = [{name:'male 171',st:{base:'male',gender:1,stature:171,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5}},
                {name:'female 160 slim',st:{base:'female',gender:0,stature:160,statureUser:true,age:.5,muscle:.3,weight:.25,prop:.5}}];
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:430,height:900}})).newPage(), errs = [];
  p.on('pageerror',e => errs.push(String(e))); p.setDefaultTimeout(120000);
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum,null,{timeout:60000});
  for(const body of BODIES){
    const r = await p.evaluate(async ({st}) => {
      const G = await import('/src/garment.js'), C = await import('/src/cloth.js'), F = await import('/src/fabric.js'), THREE = await import('three'), H = window.__hum;
      H.load({...st,top:{style:'none',color:'#fff'},suit:{style:'none',color:'#fff'}}); await H.apply(); await H.outfit(); H.pose('A-pose');
      const d = G.draftTee({}), fit = G.fitTee(THREE,H,d);
      const parts = []; H.root.traverse(c => { if(c.isSkinnedMesh && ['Body','Top','Bottom','Suit'].includes(c.name)) parts.push({P:c.geometry.attributes.position.array,index:c.geometry.index && c.geometry.index.array}); });
      const mg = C.mergeMeshes(parts), col = C.buildCollider(mg.P,mg.index);
      const run = fabric => { const cl = C.buildCloth({pos:Float32Array.from(fit.geometry.attributes.position.array),index:fit.geometry.index.array,flat:fit.flat,piece:fit.pieceOfVertex},col,{pinY:fit.report.pinY,params:{...F.clothParams(fabric),gravity:4,iterations:16,limitPasses:10}});
        const t = performance.now(); let f = 0; while(f < 150 && !(cl.settled && f >= 50)){ cl.step(); f++; } return {cl,frames:f,ms:performance.now()-t}; };
      const a = run({preset:'jersey'}), b = run({preset:'jersey'}), silk = run({preset:'satin'}), denim = run({preset:'denim'});
      const m = a.cl.metrics(), same = (u,v) => { for(let i = 0; i < u.x.length; i++) if(u.x[i] !== v.x[i]) return false; return true; };
      /* the hem and the neck: lowest and highest particle heights, against where the body is */
      const ys = Array.from({length:a.cl.np},(_,i) => a.cl.x[i*3+1]), hem = Math.min(...ys), top = Math.max(...ys);
      /* skin weights after the transfer and smoothing */
      const nv = fit.geometry.attributes.position.count, vp = new Float32Array(nv*3); a.cl.write(vp); const sk = G.skinTransfer(fit.profile,vp); const sidx = new Uint16Array(sk.sidx), swt = new Float32Array(sk.swt);
      C.smoothSkin(a.cl,sidx,swt,2,.5); let worstSum = 0; for(let v = 0; v < nv; v++){ let s = 0; for(let j = 0; j < 4; j++) s += swt[v*4+j]; worstSum = Math.max(worstSum,Math.abs(s-1)); }
      return {ms:a.ms,frames:a.frames,m,deterministic:same(a.cl,b.cl),hem,top,pin:fit.report.pinY,hemRest:fit.report.pinY-.7,worstSum,
        silk:{m:silk.cl.metrics(),frames:silk.frames},denim:{m:denim.cl.metrics(),frames:denim.frames},
        pinned:Array.from(a.cl.pinned).reduce((s,e) => s+e,0),np:a.cl.np,nv};
    },body);
    console.log(body.name,JSON.stringify({frames:r.frames,ms:Math.round(r.ms),strain:+r.m.meanStrain.toFixed(3),max:+r.m.maxStrain.toFixed(2),gap:Math.round((r.m.minGap||0)*1000)+'mm',hem:+r.hem.toFixed(3),top:+r.top.toFixed(3)}));
    ok(r.m.nan === 0 && r.silk.m.nan === 0 && r.denim.m.nan === 0,body.name+': no NaN in any fabric');
    ok(r.m.welded > 100 && r.np < r.nv,body.name+': seams are sewn, '+r.m.welded+' vertices welded into '+r.np+' particles');
    ok(r.m.inside === 0 && r.silk.m.inside === 0 && r.denim.m.inside === 0,body.name+': no cloth particle ends inside the skin or trousers (jersey, silk, denim)');
    ok(r.m.meanStrain < .08,body.name+': edges stay within 8% of their rest length on average ('+(r.m.meanStrain*100).toFixed(1)+'%)');
    ok(r.m.maxStrain < 2.5 && r.m.over50 < .01,body.name+': no edge is torn: worst free edge '+(r.m.maxStrain*100).toFixed(0)+'% over its rest length, '+(r.m.over50*100).toFixed(2)+'% of edges are more than 50% over');
    ok(r.pinned > 20 && r.pinned < r.np*.1,body.name+': only the shoulder line is held ('+r.pinned+' of '+r.np+' particles)');
    ok(r.hem < r.pin-.45 && r.hem > r.pin-.95,body.name+': the hem hangs about where a tee does ('+((r.pin-r.hem)*100).toFixed(0)+' cm below the shoulder; was cut 70)');
    ok(r.deterministic,body.name+': the same input gives bit-identical cloth');
    ok(r.worstSum < 1e-4,body.name+': smoothed skin weights still sum to 1');
    ok(r.frames <= 150,body.name+': the drape finishes within the frame budget ('+r.frames+' frames, '+Math.round(r.ms)+' ms in this headless run)');
    ok(Math.abs(r.silk.m.meanStrain - r.m.meanStrain) < .08 && Math.abs(r.denim.m.meanStrain - r.m.meanStrain) < .08,body.name+': silk and denim settle too (different stiffness, same body)');
  }
  assert.deepEqual(errs,[]);
  console.log(measure ? 'measured' : pass+' passed');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
