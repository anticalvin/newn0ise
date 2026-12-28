import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { recipeParameters, rewriteRecipeParameters, RECIPE_PARAMETER_LIMIT, evaluate, toGLB, EXAMPLES } from '../src/model/index.js';
import { stepRecipeValue } from '../src/model/recipe-parameters.js';
import { makeBundle,readBundle } from '../src/model/p5bridge.js';

const original='# 🧱 do not alter\r\nunits("mm")\r\nwidth\t = 2e2  # @param 100 400 5\r\nshift = -0 // @param -30 30 .5\r\nunused = 12\r\nbody = box(width, 60, 30) | move(shift,0,0) | mat("steel # @param 1 2 3", "#8899aa")\r\n';
test('discovers only explicit top-level numeric literals, preserves exact untouched bytes',()=>{
 const r=recipeParameters(original);assert.equal(r.ok,true);assert.deepEqual(r.parameters.map(x=>[x.name,x.value,x.min,x.max,x.step,original.slice(x.start,x.end)]),[['width',200,100,400,5,'2e2'],['shift',-0,-30,30,.5,'-0']]);
 assert.equal(rewriteRecipeParameters(original,{width:200,shift:'-0'}).source,original);
 const e=rewriteRecipeParameters(original,{width:250,shift:'-2.75'});
 assert.equal(e.ok,true);
 assert.equal(e.source,original.replace('2e2  #','250  #').replace('-0 //','-2.75 //'));
 assert.deepEqual(e.changed,['width','shift']);
 assert.equal(recipeParameters(e.source).parameters[1].value,-2.75);
 assert.equal(rewriteRecipeParameters(original,{shift:'0'}).source,original.replace('-0 //','0 //'));
 assert.equal(recipeParameters('a = "hi # @param 1 2 3"\nbox(1,2,3)').parameters.length,0);
 assert.equal(recipeParameters('body = box(1,2,3)\n').parameters.length,0);
});

test('decimal button increments preserve off-grid and fine source precision without float artefacts',()=>{
 assert.equal(stepRecipeValue('.2',.1,1,0,1),.3);
 assert.equal(stepRecipeValue('-.25',.1,1,-1,1),-.15);
 assert.equal(stepRecipeValue('1.0000000000000002',2e-16,1,1,2),1.0000000000000004);
 assert.equal(stepRecipeValue('1e-12',2e-13,-1,0,2e-12),8e-13);
 assert.equal(stepRecipeValue('.98',.1,1,0,1),1);
 assert.equal(stepRecipeValue('bad',.1,1,0,1),null);
});

test('rejects unsafe annotations and all-or-nothing invalid updates',()=>{
 for(const src of [
  'a = 2 + 2 # @param 1 6 1', 'a = 1 # @param 0 3 .1\n  | move(1)',
  'a = 2 # @param 1 3 1\na = 3', 'a = 2 # @param 1 3 1\nfn a() = 3',
  'fn f()\n x=2 # @param 1 3 1\n x\nend','assembly a()\n x=2 # @param 1 3 1\n body=box(x,1,1)\nend',
  'a = 8 # @param 1 3 1','a = 2 # @param 1 3','a=2 # @param 3 1 1','a=2 # @param 1 3 0',
  'a=2 # @param 1 3 10','a=2 # @param 1 1e999 1','a=2 # @param 1 3 1 comment',
  'a=2 # @param 1 3 1\nbody=box(',
  '# @param 1 3 1', 'a=2 # @param 1 3 1\n b=[\n  c=2 # @param 1 3 1\n ]'
 ]){const r=recipeParameters(src);assert.equal(r.ok,false,src);assert.equal(r.parameters.length,0,src);assert.equal(rewriteRecipeParameters(src,{a:3}).source,src);}
 const tooMany=Array.from({length:RECIPE_PARAMETER_LIMIT+1},(_,i)=>'p'+i+'=1 # @param 0 2 1').join('\n');assert.equal(recipeParameters(tooMany).ok,false);
 for(const value of ['',' ','Infinity','NaN','0x100','2*100',true,null,[],Infinity,401,99]){
  const q=rewriteRecipeParameters(original,{width:300,shift:value});assert.equal(q.ok,false,String(value));assert.equal(q.source,original);assert.ok(q.errors.length);
 }
 assert.equal(rewriteRecipeParameters(original,{width:250,unused:3}).ok,false);
 assert.equal(rewriteRecipeParameters(original,{width:250,unused:3}).source,original);
});

test('metadata remains an ignored comment to evaluation and native bundles preserve edited source',()=>{
 const src=EXAMPLES.find(e=>e.id==='adjustable_display_block').script;
 const baseline=evaluate(src), bare=evaluate(src.replace(/ # @param[^\n]*/g,''));
 assert.ok(baseline.ok&&bare.ok);assert.deepEqual(toGLB(baseline),toGLB(bare),'default geometry and materials exactly unchanged by annotations');
 const edit=rewriteRecipeParameters(src,{width:.32,corner:.012});assert.ok(edit.ok);
 const result=evaluate(edit.source);assert.ok(result.ok);assert.ok(Math.abs(result.parts[0].bbox.size[0]-.32)<1e-6);
 assert.notDeepEqual(toGLB(result),toGLB(baseline));assert.deepEqual(toGLB(result),toGLB(evaluate(edit.source)));
 const roundtrip=readBundle(JSON.stringify(makeBundle({name:'Editable',script:edit.source})));assert.ok(roundtrip.ok);assert.equal(roundtrip.script,edit.source);assert.deepEqual(toGLB(evaluate(roundtrip.script)),toGLB(result));
});

test('actual n0 CLI discovers, edits and evaluates native recipe; rejects overwrite, duplicate, range and geometry failure',()=>{
 const dir=mkdtempSync(join(tmpdir(),'n0-recipe-params-')), cli=new URL('./n0.mjs',import.meta.url).pathname;
 const command=(...args)=>spawnSync(process.execPath,[cli,'model',...args],{encoding:'utf8'});
 const input=join(dir,'source.pipe'), output=join(dir,'edited.pipe'), rejected=join(dir,'rejected.pipe');
 try{
  writeFileSync(input,original);let c=command('params',input,'--json');assert.equal(c.status,0,c.stderr);assert.deepEqual(JSON.parse(c.stdout).parameters.map(x=>x.name),['width','shift']);
  c=command('param-set',input,'--set','width=275','--set=shift=-4','--out',output,'--json');assert.equal(c.status,0,c.stdout+c.stderr);assert.deepEqual(JSON.parse(c.stdout).changed,['width','shift']);
  const expected=rewriteRecipeParameters(original,{width:275,shift:-4}).source;
  assert.equal(readFileSync(output,'utf8'),expected);assert.equal(readFileSync(input,'utf8'),original);
  for(const args of [
   ['--set','width=320','--out',input],['--set','width=320','--out',output,'--force'],['--set','width=320','--out',output],['--set','width=401','--out',rejected],['--set','width=200','--set','width=250','--out',rejected],['--set','unused=1','--out',rejected],['--set','width=275','--out',rejected,'--force']
  ]){const failed=command('param-set',input,...args,'--json');assert.equal(failed.status,1,args.join(' '));assert.equal(JSON.parse(failed.stdout).ok,false);assert.equal(existsSync(rejected),false);}
  const flawed='w=2 # @param 1 4 .1\nbody=box(w,1/(w-1),1)';
  writeFileSync(input,flawed);c=command('param-set',input,'--set','w=1','--out',rejected,'--json');assert.equal(c.status,1);assert.equal(existsSync(rejected),false);assert.match(c.stdout,/Division by zero/);assert.equal(readFileSync(input,'utf8'),flawed);assert.equal(readFileSync(output,'utf8'),expected);
  c=command('build',output,'--out',join(dir,'model.glb'),'--json');assert.equal(c.status,0,c.stdout+c.stderr);assert.deepEqual(new Uint8Array(readFileSync(join(dir,'model.glb'))),toGLB(evaluate(expected)));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
