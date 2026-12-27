// Apply one of the optional skin-bake-latency source patches first. The fixture
// runs the actual scheduler methods with deterministic render gates, no WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const source=readFileSync(process.env.SKIN_SOURCE||fileURLToPath(new URL('../src/skinlayers.js',import.meta.url)),'utf8');
const start=source.indexOf('  function arm()'),end=source.indexOf('  return {schedule,bake',start);
assert.ok(start>=0&&end>start,'latest-only source installed');
const factory=Function('sink',`
let timer=0,busy=false,pend=false,revision=0,due=0,baked={},waiters=[];
async function render(id){sink.started.push(id);await new Promise(r=>sink.gates.set(id,r));if(id!==revision)return false;if(sink.fail.has(id))throw Error('fixture failure');baked={id};sink.committed.push(id);return true;}
`+source.slice(start,end)+`return {schedule,bake,inspect:()=>({revision,busy,pend})};`);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<500;i++){if(f())return;await sleep(2);}throw Error('timed out');}
const fixture=()=>{const sink={started:[],committed:[],gates:new Map(),fail:new Set()};return {s:factory(sink),sink};};
test('later edit invalidates a busy generation immediately; only the newest commit resolves prior direct callers',async()=>{
 const {s,sink}=fixture(),first=s.bake();await until(()=>sink.started.length===1);
 s.schedule(200);assert.equal(s.inspect().revision,2);
 sink.gates.get(1)();await until(()=>!s.inspect().busy);assert.deepEqual(sink.committed,[]);
 const latest=s.bake();await until(()=>sink.started.includes(3));sink.gates.get(3)();
 assert.deepEqual(await first,{id:3});assert.deepEqual(await latest,{id:3});assert.deepEqual(sink.committed,[3]);
});
test('many rapid requests launch one latest bake after coalescing',async()=>{
 const {s,sink}=fixture();s.schedule(100);s.schedule(100);s.schedule(100);const result=s.bake();
 await until(()=>sink.started.length);assert.deepEqual(sink.started,[4]);sink.gates.get(4)();assert.deepEqual(await result,{id:4});
});
test('failed bake rejects direct waiter but subsequent edit can still commit',async()=>{
 const {s,sink}=fixture(),old=s.bake();old.catch(()=>{});await until(()=>sink.started.includes(1));sink.fail.add(1);sink.gates.get(1)();await assert.rejects(old,/fixture failure/);
 const next=s.bake();await until(()=>sink.started.includes(2));sink.gates.get(2)();assert.deepEqual(await next,{id:2});
});
test('source keeps real atlas size, cache identity and pre-publish stale guards',()=>{
 assert.match(source,/tier==='Cinematic'\?2048:1024/);
 for(const k of ['position.version!==version','H.measure?.version!==measured','key!==paintKey(H.S)','prepared.stamp===stamp','prepared.position===position','prepared.I===I','prepared.UV===UV','prepared.N===N'])assert.ok(source.includes(k),k);
 assert.match(source,/if\(outdated\(\)\)return abandon\(\)/);
});
