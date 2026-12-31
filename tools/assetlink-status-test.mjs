import test from 'node:test'; import assert from 'node:assert/strict'; import {statusOf, digestOf, linkOf} from '../src/assetlink/registry.js';
const S = (rev, x = {}) => ({rev, name: 'Case', ...x});
test('a link never calls an older or different source current', () => {
  assert.equal(statusOf(S(3), S(3)).state, 'current'); assert.equal(statusOf(S(3), S(5)).state, 'update'); assert.equal(statusOf(S(5), S(3)).state, 'older'); assert.equal(statusOf(S(5, {pinned: true}), S(3)).state, 'older');
  assert.equal(statusOf(S(3, {pinned: true}), S(5)).state, 'pinned'); assert.equal(statusOf(S(3), null).state, 'missing');
  const a = digestOf({mesh: 1}), b = digestOf({mesh: 2}); assert.notEqual(a, b); assert.equal(statusOf(S(3, {digest: a}), S(3, {digest: b})).state, 'conflict'); assert.equal(statusOf(S(3, {digest: a}), S(3, {digest: a})).state, 'current'); assert.equal(statusOf(S(3), S(3, {digest: b})).state, 'current', 'links from before fingerprints still work');
  assert.equal(linkOf({id: 'x', rev: 2, name: 'n', kind: 'k', digest: a, snapshot: {mesh: {id: 'm'}}}).digest, a);
});
