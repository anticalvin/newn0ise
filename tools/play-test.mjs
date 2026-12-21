import test from 'node:test'; import assert from 'node:assert/strict';
import { diffDocs, mergeDocs, PlaySession } from '../src/core/playsession.js';
const r = (id, x = 0) => ({ id, prefab: 'prim.box', transform: { position: [x, 0, 0] } });
test('diffDocs finds changed, added and removed', () => {
  const d = diffDocs([r('a'), r('b'), r('c')], [r('a'), r('b', 5), r('d')]);
  assert.deepEqual(d, { changed: ['b'], added: ['d'], removed: ['c'] });
});
test('mergeDocs keeps only the ids asked for, or everything', () => {
  const base = [r('a'), r('b'), r('c')], live = [r('a'), r('b', 5), r('d')];
  const all = mergeDocs(base, live, null); assert.deepEqual(all.doc.map(x => x.id).sort(), ['a', 'b', 'd']); assert.equal(all.doc.find(x => x.id === 'b').transform.position[0], 5);
  const one = mergeDocs(base, live, ['b']); assert.deepEqual(one.doc.map(x => x.id), ['a', 'b', 'c']); assert.deepEqual(one.kept, ['b']);
  const gone = mergeDocs(base, live, ['c']); assert.deepEqual(gone.doc.map(x => x.id), ['a', 'b']);
  assert.deepEqual(mergeDocs(base, live, ['zz']).kept, []);
});

test('review rejects orphaned children before mutating the editor', () => {
  const base = [r('house'), { ...r('door'), parent: 'house' }];
  const session = new PlaySession({ entities: { serialize: () => base } });
  session.last = { base, live: [], ...diffDocs(base, []) };
  assert.equal(session.apply(['house']).code, 'play.parent');
  assert.ok(session.last);
});

test('a failed restore rolls back and preserves the review', () => {
  const base = [r('crate')], live = [r('crate', 3)], loads = [];
  const session = new PlaySession({ entities: {
    serialize: () => base,
    load: doc => { loads.push(doc); return loads.length === 1 ? [{ id: 'crate' }] : []; }
  } });
  session.last = { base, live, ...diffDocs(base, live) };
  assert.equal(session.apply(null).code, 'play.restore');
  assert.deepEqual(loads, [live, base]);
  assert.ok(session.last);
});
