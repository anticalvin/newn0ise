const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs'), {join} = require('node:path'), {runInNewContext} = require('node:vm');
const S = runInNewContext(readFileSync(join(__dirname,'..','snapshots.js'),'utf8')+'\nStudioSnapshots',{structuredClone});
const plain = v => JSON.parse(JSON.stringify(v));
const doc = n => ({name:'d',layers:Array.from({length:n},(_,i) => ({id:'l'+i}))});

test('a snapshot is an independent copy',() => {
  const s = S.create(), d = doc(2), {id} = s.add(d);
  d.layers.push({id:'x'}); d.name = 'changed';
  const back = s.get(id); assert.equal(back.layers.length,2); assert.equal(back.name,'d');
  back.layers.length = 0; assert.equal(s.get(id).layers.length,2,'a restored copy is not the stored one');
});
test('list is newest first, names default to a running number, layer count recorded',() => {
  const s = S.create(); s.add(doc(1),'',1000); s.add(doc(3),'Before blur',2000);
  const l = plain(s.list()); assert.equal(l[0].name,'Before blur'); assert.equal(l[0].layers,3); assert.equal(l[1].name,'Snapshot 1'); assert.ok(!('doc' in l[0]));
});
test('the count limit drops the oldest and reports it',() => {
  const s = S.create(2); s.add(doc(1),'a'); s.add(doc(1),'b'); const r = s.add(doc(1),'c');
  assert.deepEqual(plain(r.dropped),['a']); assert.equal(s.count,2); assert.deepEqual(plain(s.list().map(x => x.name)),['c','b']);
});
test('the size cap drops the oldest but never the snapshot just taken',() => {
  const s = S.create(12,500), big = {layers:[{src:'x'.repeat(400)}]};
  s.add(big,'a'); const r = s.add(big,'b'); assert.deepEqual(plain(r.dropped),['a']);
  const only = s.add({layers:[{src:'y'.repeat(900)}]},'huge'); assert.equal(s.count,1); assert.ok(plain(only.dropped).includes('b'));
});
test('remove, rename and clear',() => {
  const s = S.create(); const {id} = s.add(doc(1),'a');
  assert.ok(s.rename(id,'  Final  ')); assert.equal(plain(s.list())[0].name,'Final'); assert.ok(!s.rename(id,'   ')); assert.ok(!s.rename('nope','x'));
  assert.ok(s.remove(id)); assert.ok(!s.remove(id)); assert.equal(s.get(id),null);
  s.add(doc(1)); s.clear(); assert.equal(s.count,0);
});
test('age reads at a glance',() => {
  assert.equal(S.age(0,10000),'just now'); assert.equal(S.age(0,120000),'2 min ago'); assert.equal(S.age(0,7200000),'2 h ago'); assert.equal(S.age(0,3*86400000),'3 d ago');
});
