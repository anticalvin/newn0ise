import test from 'node:test';import assert from 'node:assert/strict';
import os from 'node:os';import path from 'node:path';import fs from 'node:fs/promises';import {spawnSync} from 'node:child_process';
import {newProject,readProject,writeProject} from '../src/model/project.js';
import {fileURLToPath} from 'node:url';
const bin=fileURLToPath(new URL('./spin.mjs',import.meta.url));
test('offline inspection, camera validation, format safeguards and refusal to overwrite happen before launching a browser',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'n0-spin-cli-test-')),src=path.join(dir,'Probe.n03d.zip'),dest=path.join(dir,'existing.webm');
 try{
   const project=readProject(newProject([]));project.pj.cameraViews=[{id:'v1',label:'Lintel view',pose:{p:[2,2,2],t:[0,0,0],fov:36,zoom:1,near:.05,far:200}}];
   await fs.writeFile(src,writeProject(project));await fs.writeFile(dest,'original');
   const run=(...a)=>spawnSync(process.execPath,[bin,src,...a],{encoding:'utf8',env:{...process.env,PLAYWRIGHT_MODULE:'no-such-chromium'}});
   let r=run('--list-views');assert.equal(r.status,0,r.stderr);assert.deepEqual(JSON.parse(r.stdout).views,['Lintel view']);
   r=run('--view','missing');assert.equal(r.status,1);assert.match(r.stderr,/Unknown saved view/);
   r=run('--edge','8000');assert.equal(r.status,1);assert.match(r.stderr,/valid spin size/);
   r=run('--out','not-actually-a-video.mp4');assert.equal(r.status,1);assert.match(r.stderr,/\.webm/);
   r=run('--out',dest);assert.equal(r.status,1);assert.match(r.stderr,/Output exists/);assert.equal(await fs.readFile(dest,'utf8'),'original');
 }finally{await fs.unlink(src).catch(()=>{});await fs.unlink(dest).catch(()=>{});await fs.rmdir(dir);}
});
