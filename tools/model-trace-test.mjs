import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {evaluate,analyze} from '../src/model/index.js';
import {spawnFixtureCli} from './cli-test-fixture.mjs';

test('closed multi-strand filament has bounded topology',()=>{
  const r=evaluate('a = filament(2,0.8,0.03,strands=3,spread=0.15,turns=6,steps=120,sides=8)');
  assert.ok(r.ok);
  assert.equal(r.parts[0].mesh.idx.length/3,5760);
  assert(analyze(r.parts[0].mesh).watertight);
  for (const arg of ['steps=500000','p=3,q=6','strands=2','turns=800','sides=2'])
    assert.equal(evaluate('a = filament(2,0.8,0.03,'+arg+')').ok,false);
});

test('fixture CLI traces a PNG and rejects invalid and destructive writes',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'trace-model-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const out=path.join(dir,'test.png');
  const run=(n,...more)=>spawnFixtureCli('model.mjs',['trace','a = sphere(1)','--light','Jewelry','--size','96','--height','80','--samples',n,'--out',out,'--json',...more],{encoding:'utf8'});
  const a=run('3');
  assert.equal(a.status,0,a.stderr+a.stdout);
  assert.equal(JSON.parse(a.stdout).samples,3);
  const bytes=fs.readFileSync(out);
  assert.equal(bytes.readUInt32BE(16),96);
  assert.equal(bytes.readUInt32BE(20),80);
  assert(bytes.length>500);
  assert.notEqual(run('0','--force').status,0);
  assert.notEqual(run('1').status,0);
  assert.deepEqual(fs.readFileSync(out),bytes);
});
