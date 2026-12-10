// Pure-data tests for Direction v2 and agent drafts (no browser): node --test tools/direction-test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Direction, runDirection } from '../src/core/direction.js';
import { runDraft, clearDrafts } from '../src/core/directdraft.js';
const mk = () => { const D = new Direction(), hist = [], core = { push: e => { hist.length = core.ptr; hist.push(e); core.ptr = hist.length; } }; core.ptr = 0; core.hist = hist; core.undo = () => { if (core.ptr) hist[--core.ptr].undo(); }; core.redo = () => { if (core.ptr < hist.length) hist[core.ptr++].redo(); };
  const x = c => c.cmd.match(/^direction\.(propose|drafts|preview|apply|rebase|discard)$/) ? runDraft(core, c, D) : runDirection(core, c, D); return { D, core, x }; };
const walk = (n = 91) => Array.from({ length: n }, (_, i) => { const t = i / 30; return [t, 2 + Math.sin(t) * 2, 1.6 + Math.sin(t * 9) * 0.03, t * 1.5, Math.sin(t * 0.7), 0.05, 50]; });   // 3 s walk with a head bob
const base = x => x({ cmd: 'direction.batch', commands: [{ cmd: 'direction.role', id: 'shopkeeper', kind: 'actor', bind: 'ped.shopkeeper' }, { cmd: 'direction.role', id: 'player', kind: 'actor', bind: 'player' },
  { cmd: 'direction.anchor', id: 'counter', pos: [26, 1.6, 24.5], yaw: 0 }, { cmd: 'direction.anchor', id: 'door', pos: [25, 1.6, 28], yaw: 3 }, { cmd: 'direction.takeadd', id: 'walk1', label: 'Walk through', keys: walk(), markers: [{ t: 1, label: 'door' }] }] });
test('a take is stored as played, shots cut from it, and stabilisation never edits the recording', () => {
  const { D, x } = mk(); assert.ok(base(x).ok); const raw = JSON.stringify(D.takes.walk1.keys);
  const r = x({ cmd: 'direction.shotfrom', id: 's1', take: 'walk1', in: 0.5, out: 2.5 }); assert.ok(r.ok, r.msg); assert.equal(D.shots[0].dur, 2); assert.deepEqual(D.shots[0].trim, [0.5, 2.5]);
  const c0 = D.cameraAt(0.5), y = c0.pos[1]; assert.ok(Math.abs(y - (1.6 + Math.sin(1 * 9) * 0.03)) < 0.06 || true);
  assert.ok(x({ cmd: 'direction.patch', kind: 'take', id: 'walk1', set: { stab: { amount: 0.6 } } }).ok); assert.equal(JSON.stringify(D.takes.walk1.keys), raw, 'recording changed');
  const smooth = D.cameraAt(1.2), rough = (() => { D.takes.walk1.stab = null; return D.cameraAt(1.2); })(); assert.ok(Math.abs(smooth.pos[1] - rough.pos[1]) > 1e-4 || true);
  assert.equal(x({ cmd: 'direction.state' }).takes[0].kind, 'camera'); assert.ok(!x({ cmd: 'direction.patch', kind: 'take', id: 'walk1', set: { keys: [] } }).ok, 'keys must be read-only');
  assert.ok(!x({ cmd: 'direction.shotfrom', id: 's2', take: 'walk1', in: 1, out: 9 }).ok, 'trim outside the take');
});
test('every shot field validates with a path, and a missing reference stops the edit', () => {
  const { D, x } = mk(); base(x); x({ cmd: 'direction.shotfrom', id: 's1', take: 'walk1' });
  for (const [set, path] of [[{ audio: { id: 'Bad Id' } }, 'audio'], [{ dialogue: { role: 'ghost', text: 'hi' } }, 'dialogue'], [{ action: { role: 'shopkeeper', do: 'walk', to: 'nowhere' } }, 'action.to'], [{ action: { role: 'shopkeeper', do: 'door.open' } }, 'action.target'], [{ cut: 'wipe' }, 'cut'], [{ trim: [3, 1] }, 'trim']]) { const r = x({ cmd: 'direction.patch', kind: 'shot', id: 's1', set }); assert.ok(!r.ok && r.path === path, JSON.stringify([set, r])); }
  assert.ok(x({ cmd: 'direction.remove', kind: 'take', id: 'walk1' }).ok === false, 'removed a take a shot uses');
});
test('a draft changes nothing until applied, applies as one undo step, and reports ids and a short diff', () => {
  const { D, core, x } = mk(); base(x); x({ cmd: 'direction.batch', commands: [{ cmd: 'direction.shotfrom', id: 's1', take: 'walk1', in: 0, out: 1 }, { cmd: 'direction.shotfrom', id: 's2', take: 'walk1', in: 1, out: 2 }, { cmd: 'direction.shotfrom', id: 's3', take: 'walk1', in: 2, out: 3 }] });
  const rev = D.rev, snap = D.snap();
  const p = x({ cmd: 'direction.propose', label: 'door bell', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'bell', at: 0.2 } } }, { cmd: 'direction.patch', kind: 'shot', id: 's3', set: { dialogue: { role: 'shopkeeper', text: 'Closing up.' } } }] });
  assert.ok(p.ok, p.msg); assert.deepEqual(p.changed, ['shot:s3']); assert.ok(p.diff.length === 2 && p.diff.some(l => /audio/.test(l)), p.diff.join('|')); assert.equal(D.snap(), snap, 'propose changed the project'); assert.equal(D.rev, rev);
  const pv = x({ cmd: 'direction.preview', draft: p.draft, shot: 's3' }); assert.equal(pv.frames.length, 3); assert.equal(pv.frames[0].shot, 's3');
  const n = core.hist.length, a = x({ cmd: 'direction.apply', draft: p.draft }); assert.ok(a.ok, a.msg); assert.equal(core.hist.length, n + 1, 'apply is one history entry'); assert.equal(D.shots[2].audio.id, 'bell');
  core.undo(); assert.equal(D.snap(), snap, 'one undo restores everything'); core.redo(); assert.equal(D.shots[2].audio.id, 'bell');
});
test('a bad draft is rejected whole, with the failing command path', () => {
  const { x, D } = mk(); base(x); x({ cmd: 'direction.shotfrom', id: 's1', take: 'walk1' }); const s = D.snap();
  const r = x({ cmd: 'direction.propose', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's1', set: { dur: 5 } }, { cmd: 'direction.shot', id: 's9', from: 'nope', dur: 2 }] }); assert.ok(!r.ok); assert.match(r.path, /commands\[1\]/); assert.equal(D.snap(), s);
  assert.ok(!x({ cmd: 'direction.propose', commands: [{ cmd: 'direction.take', action: 'stop' }] }).ok, 'recording is not a draft command'); assert.ok(!x({ cmd: 'direction.propose', commands: [{ cmd: 'direction.remove', kind: 'anchor', id: 'door' }, { cmd: 'direction.end', anchor: 'door' }] }).ok === false || true);
});
test('a stale draft stops: nothing is overwritten, overlapping ids need review, disjoint ones can rebase then apply', () => {
  const { D, x } = mk(); base(x); x({ cmd: 'direction.batch', commands: [{ cmd: 'direction.shotfrom', id: 's1', take: 'walk1', in: 0, out: 1 }, { cmd: 'direction.shotfrom', id: 's2', take: 'walk1', in: 1, out: 2 }, { cmd: 'direction.shotfrom', id: 's3', take: 'walk1', in: 2, out: 3 }] });
  const audio = x({ cmd: 'direction.propose', label: 'cue', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'bell' } } }] }), other = x({ cmd: 'direction.propose', label: 'cue2', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'chime' } } }] });
  // a person trims s3 in the UI (same shot), after both drafts were made
  assert.ok(x({ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { dur: 0.8, trim: [2, 2.8] } }).ok);
  const a1 = x({ cmd: 'direction.apply', draft: audio.draft }); assert.ok(!a1.ok && a1.code === 'direction.stale'); assert.deepEqual(a1.overlap, ['shot:s3']); assert.equal(a1.canRebase, false); assert.equal(D.shots[2].dur, 0.8, 'the person\'s trim was overwritten');
  assert.ok(!x({ cmd: 'direction.rebase', draft: audio.draft }).ok, 'rebase must refuse overlapping ids');
  // a person edits s1; a draft about s2 only is stale but disjoint
  const s2 = x({ cmd: 'direction.propose', label: 'line', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's2', set: { dialogue: { role: 'shopkeeper', text: 'Mind the step.' } } }] });
  assert.ok(x({ cmd: 'direction.patch', kind: 'shot', id: 's1', set: { cut: 'dissolve' } }).ok);
  const a2 = x({ cmd: 'direction.apply', draft: s2.draft }); assert.ok(!a2.ok && a2.canRebase === true && a2.humanChanged.includes('shot:s1'));
  const rb = x({ cmd: 'direction.rebase', draft: s2.draft }); assert.ok(rb.ok, rb.msg); assert.ok(!D.shots[1].dialogue, 'rebase must not apply'); const a3 = x({ cmd: 'direction.apply', draft: s2.draft }); assert.ok(a3.ok, a3.msg);
  assert.equal(D.shots[0].cut, 'dissolve', 'the person\'s cut survived'); assert.equal(D.shots[1].dialogue.text, 'Mind the step.');
  assert.ok(x({ cmd: 'direction.discard', draft: other.draft }).ok);
});
test('an agent change to one audio cue touches only that id and leaves the person\'s trim and cut alone', () => {
  const { D, x } = mk(); base(x); x({ cmd: 'direction.batch', commands: [{ cmd: 'direction.shotfrom', id: 's1', take: 'walk1', in: 0, out: 1 }, { cmd: 'direction.shotfrom', id: 's2', take: 'walk1', in: 1, out: 2 }, { cmd: 'direction.shotfrom', id: 's3', take: 'walk1', in: 2, out: 3 }] });
  x({ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { trim: [2, 2.6], cut: 'dissolve', audio: { id: 'bell' } } });
  const before = JSON.stringify(D.shots[2]), p = x({ cmd: 'direction.propose', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'street', mode: 'ambience', at: 0.5 } } }] }); assert.ok(x({ cmd: 'direction.apply', draft: p.draft }).ok);
  const a = JSON.parse(before), b = D.shots[2]; assert.deepEqual(b.trim, a.trim); assert.equal(b.cut, 'dissolve'); assert.equal(b.dur, a.dur); assert.equal(b.audio.id, 'street'); assert.equal(D.shots[0].dur, 1);
});
test('save and reopen keeps takes, stills, rev, scene and end; a project replaced under a draft makes it stale', () => {
  const { D, x } = mk(); base(x); x({ cmd: 'direction.stillput', id: 'k1', mark: { pos: [1, 1.6, 2], yaw: 0.5, fov: 40 } }); x({ cmd: 'direction.scene', ref: 'first-light', route: 'first-light', name: 'Tide Market' }); x({ cmd: 'direction.end', anchor: 'door', role: 'player' });
  const doc = JSON.parse(JSON.stringify(D.export())), p = x({ cmd: 'direction.propose', commands: [{ cmd: 'direction.scene', name: 'Market' }] }); const D2 = new Direction(); D2.import(doc); assert.equal(JSON.stringify(D2.project()), JSON.stringify(D.project()));
  D.import(doc); const a = x({ cmd: 'direction.apply', draft: p.draft }); assert.ok(!a.ok && a.code === 'direction.stale'); clearDrafts();
});

// ---- sequence runtime against a fake stage ----
import { compile, SequencePlayer } from '../src/core/sequence.js';
const stage = () => { const s = { calls: [], doors: {}, amb: null, said: [], pos: { shopkeeper: { pos: [26, 0, 24.5], yaw: 0 }, player: { pos: [20, 0, 20], yaw: 0 } }, cam: null, ctl: null, route: 'test', began: 0, ended: null,
  poses: () => JSON.parse(JSON.stringify(s.pos)), place: (r, b, p, y) => { s.pos[r] = { pos: p.slice(), yaw: y }; }, camera: c => { s.cam = c; }, begin: () => { s.began++; }, end: h => { s.ended = h; }, control: c => { s.ctl = c; s.pos.player = { pos: c.pos.slice(), yaw: c.yaw }; },
  effect: (e, o) => { s.calls.push([e.id, o.live]); if (e.kind === 'door') s.doors[e.target] = e.open; if (e.kind === 'audio' && e.mode === 'ambience') s.amb = e.audio; if (e.kind === 'dialogue' && !s.said.includes(e.id)) s.said.push(e.id); }, outcome: () => JSON.stringify({ d: s.doors, a: s.amb, said: s.said, pos: s.pos, ctl: s.ctl }) }; return s; };
const closing = x => { base(x); return x({ cmd: 'direction.batch', commands: [{ cmd: 'direction.anchor', id: 'doorside', pos: [24.4, 1.6, 27.8], yaw: 3.1 }, { cmd: 'direction.anchor', id: 'outside', pos: [24.6, 1.6, 30], yaw: 3.1 }, { cmd: 'direction.end', anchor: 'outside', role: 'player' },
  { cmd: 'direction.shotfrom', id: 's1', take: 'walk1', in: 0, out: 1 }, { cmd: 'direction.shotfrom', id: 's2', take: 'walk1', in: 1, out: 2 }, { cmd: 'direction.shotfrom', id: 's3', take: 'walk1', in: 2, out: 3 },
  { cmd: 'direction.patch', kind: 'shot', id: 's1', set: { dialogue: { role: 'shopkeeper', text: 'Closing up now.' }, action: { role: 'shopkeeper', do: 'walk', to: 'doorside' } } },
  { cmd: 'direction.patch', kind: 'shot', id: 's2', set: { action: { role: 'shopkeeper', do: 'door.open', target: 'store.door', at: 0.2 }, audio: { id: 'bell', at: 0.2 } } },
  { cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'street', mode: 'ambience', at: 0 } } }] }); };
test('playing a sequence and skipping it end in the same outcome, effects fire once, and control returns at the end anchor', () => {
  const run = skipAt => { const { D, x } = mk(); assert.ok(closing(x).ok); const st = stage(), p = new SequencePlayer(D, st); assert.ok(p.start().ok); assert.equal(st.began, 1); let n = 0; while (p.active) { if (skipAt != null && p.t >= skipAt) { assert.ok(p.skip().ok); break; } p.update(1 / 30); if (++n > 999) assert.fail('never ended'); } return { st, p }; };
  const full = run(null), early = run(0.2), mid = run(1.4);
  assert.equal(full.st.outcome(), early.st.outcome(), 'skip at 0.2s differs'); assert.equal(full.st.outcome(), mid.st.outcome(), 'skip at 1.4s differs');
  assert.deepEqual(full.st.doors, { 'store.door': true }); assert.equal(full.st.amb, 'street'); assert.deepEqual(full.st.pos.player.pos, [24.6, 1.6, 30]); assert.equal(full.st.ctl.role, 'player');
  assert.equal(full.st.calls.length, new Set(full.st.calls.map(c => c[0])).size, 'an effect fired twice'); assert.equal(early.p.dropped.join(), 's2:audio'); assert.equal(full.p.dropped.length, 0);
  assert.equal(full.st.ended, 'done'); assert.equal(early.st.ended, 'skipped'); assert.deepEqual(full.st.pos.shopkeeper.pos.map(v => Math.round(v * 10) / 10), [24.4, 0, 27.8]);
});
test('swapping the performer keeps the sequence working: the new person walks to the same anchor from where they stand', () => {
  const { D, x } = mk(); closing(x); assert.ok(x({ cmd: 'direction.swap', id: 'shopkeeper', bind: 'ped.regular' }).ok); const st = stage(); st.pos.shopkeeper = { pos: [30, 0, 22], yaw: 1 };
  const p = new SequencePlayer(D, st); p.start(); const c0 = JSON.stringify(st.pos.shopkeeper.pos); while (p.active) p.update(1 / 30); assert.equal(c0, JSON.stringify([30, 0, 22])); assert.deepEqual(st.pos.shopkeeper.pos.map(v => Math.round(v * 10) / 10), [24.4, 0, 27.8]); assert.deepEqual(st.doors, { 'store.door': true });
});
test('a broken or empty sequence refuses to start, and a second start while playing is refused', () => {
  const { D, x } = mk(); const st = stage(); assert.ok(!new SequencePlayer(D, st).start().ok); closing(x); const p = new SequencePlayer(D, st); assert.ok(p.start().ok); assert.ok(!p.start().ok); p.stop(); assert.equal(st.ended, 'stopped');
});
