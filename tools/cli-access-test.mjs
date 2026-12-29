import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {PassThrough,Writable} from 'node:stream';
import {scryptSync} from 'node:crypto';
import {CLI_ACCESS_DENIED,requireCliAccess,verifyCliPassword} from './cli-access.mjs';
import {cliFixture,spawnFixtureCli} from './cli-test-fixture.mjs';

const root=fileURLToPath(new URL('.',import.meta.url));
const env={...process.env};delete env.N0_CLI_PASSWORD;
const denied=(entry,args=[],extra={})=>spawnSync(process.execPath,[join(root,entry),...args],{encoding:'utf8',env:{...env,...extra},input:''});
const entries=[['n0.mjs',['guide']],['n0.mjs',['studio','help']],['n0.mjs',['studio','templates']],['model.mjs',['--parts']],['design/cli.mjs',['templates']],['film/cli.mjs',['guide']]];

test('real distributed CLI defaults closed, including help and direct aliases',()=>{
 for(const [entry,args] of entries)for(const key of [undefined,'definitely-wrong']){
  const r=denied(entry,args,key===undefined?{}:{N0_CLI_PASSWORD:key});
  assert.equal(r.status,CLI_ACCESS_DENIED,entry+': '+r.stderr);
  assert.equal(r.stdout,'');
  assert.match(r.stderr,/access denied/);
  assert.ok(!r.stderr.includes('definitely-wrong'));
 }
});
test('refused command cannot write an output file',()=>{
 const dir=mkdtempSync(join(tmpdir(),'n0-denied-'));
 try{
  const input=join(dir,'x.pipe'),output=join(dir,'x.glb');
  writeFileSync(input,'box(1,1,1)');
  const r=denied('n0.mjs',['model','build',input,'--out',output],{N0_CLI_PASSWORD:'bad'});
  assert.equal(r.status,CLI_ACCESS_DENIED);
  assert.ok(!existsSync(output));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('scrypt verifier uses exact credential and rejects malformed input and config',()=>{
 const raw='test-fixture-not-production';
 const salt='0123456789abcdef0123456789abcdef';
 const verifier={salt,digest:scryptSync(raw,Buffer.from(salt,'hex'),32).toString('hex')};
 assert.ok(verifyCliPassword(raw,verifier));
 for(const p of [raw+' ',raw.toUpperCase(),'',null,undefined,'a'.repeat(513)])assert.equal(verifyCliPassword(p,verifier),false);
 assert.equal(verifyCliPassword(raw,{salt:'bad',digest:'bad'}),false);
});
test('fixture credential passes real CLI aliases and n0 child forwarding',()=>{
 for(const [entry,args] of entries){
  const r=spawnFixtureCli(entry,args,{encoding:'utf8',input:''});
  assert.equal(r.status,0,entry+': '+r.stderr);
  assert.ok(r.stdout.length>0,entry);
  assert.ok(!r.stdout.includes(cliFixture().password));
 }
 const nested=spawnFixtureCli('n0.mjs',['model','tools','--json'],{encoding:'utf8'});
 assert.equal(nested.status,0,nested.stderr);
 assert.ok(JSON.parse(nested.stdout).commands);
 const other=denied('n0.mjs',['guide'],{N0_CLI_PASSWORD:cliFixture().password});
 assert.equal(other.status,CLI_ACCESS_DENIED,'fixture secret must never authorize original checkout');
});
test('missing noninteractive credential does not consume stdin',async()=>{
 const input=new PassThrough();let output='';
 const out=new Writable({write(chunk,_enc,cb){output+=chunk.toString();cb();}});
 input.end('box(1,1,1)');
 assert.equal(await requireCliAccess({env:{},input,output:out}),false);
 assert.match(output,/access denied/);assert.equal(input.read().toString(),'box(1,1,1)');
});
test('interactive password entry does not echo typed text and restores raw mode on cancel',async()=>{
 const input=new PassThrough();input.isTTY=true;input.isRaw=false;input.setRawMode=v=>{input.isRaw=v;};
 let output='';const out=new Writable({write(chunk,_enc,cb){if(chunk.toString().includes('Password (hidden)'))assert.equal(input.isRaw,true,'echo disabled before prompt');output+=chunk.toString();cb();}});
 const result=requireCliAccess({env:{},input,output:out});
 input.write('hidden-mistake');input.write(Buffer.from([3]));
 assert.equal(await result,false);assert.equal(input.isRaw,false);
 assert.match(output,/Password \(hidden\)/);assert.ok(!output.includes('hidden-mistake'));
});
