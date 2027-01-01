// Story: the data checks, the blocks the visual editor offers, and the interpreter's order of events (waits, conversations, saving half-way). No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RuleWorld, checkRules, validateMissionCheckpoint } from '../src/core/rules.js';
import { checkTalk, nextLine, ease, EASES } from '../src/core/storydata.js';
import { checkCut, toDirection, reshape, length, startOf, shotAt, canCue } from '../src/core/cutdata.js';
import { compile, SequencePlayer } from '../src/core/sequence.js';
import { WHEN, IF, THEN, RECIPES, blockOf, makeBlock, partsOf, slotsOf, unfilled } from '../src/core/storykit.js';

test('every block makes a valid rule, is recognised again as itself, and only names slots it has', () => {
  const start = { event: 'mission.started' };
  for (const [kind, list] of [['when', WHEN], ['if', IF], ['then', THEN]]) for (const b of list) {
    const o = makeBlock(kind, b, 'm'), rule = { when: start, then: [{ say: 'x' }] }; if (kind === 'when') rule.when = o; else if (kind === 'if') rule.if = [o]; else rule.then = [o];
    assert.deepEqual(checkRules([rule]), [], kind + ' ' + b.id); assert.equal(blockOf(kind, o)?.id, b.id, kind + ' ' + b.id + ' reads back');
    for (const text of [b.say, b.not].filter(Boolean)) for (const p of partsOf(text)) if (p.slot) assert.ok(p.slot in slotsOf(b), b.id + ' has no slot ' + p.slot);
    if (kind === 'if' && b.not) { assert.deepEqual(checkRules([{ when: start, if: [{ not: o }], then: [{ say: 'x' }] }]), []); assert.equal(blockOf('if', { not: o }).id, b.id); }
  }
});
test('ready-made rules are valid and say what is left to choose', () => { for (const r of RECIPES) { const rules = r.make('m'); assert.deepEqual(checkRules(rules), [], r.id); for (const rule of rules) for (const a of rule.then) assert.ok(blockOf('then', a), r.id + ' ' + JSON.stringify(a)); } assert.ok(unfilled(RECIPES.find(r => r.id === 'gate').make('m')) === 2); });
test('a rule only the JSON view understands is left alone, not misread', () => { assert.equal(blockOf('then', { say: 'x', colour: 'red' }), null); assert.equal(blockOf('if', { count: 'a', eq: 2 }), null); assert.equal(blockOf('when', { event: 'race.results', race: 'r' })?.id, 'signal'); });
test('bad actions are refused in plain words', () => {
  const say = a => checkRules([{ when: { event: 'x' }, then: [a] }])[0] || '';
  assert.match(say({ move: 'a' }), /move needs/); assert.match(say({ sound: 'boing' }), /unknown sound/); assert.match(say({ wait: -1 }), /wait must/); assert.match(say({ shake: 4 }), /shake must/); assert.match(say({ dance: 1 }), /unknown action/);
  assert.equal(say({ say: 'hello', title: 5 }), '', 'an older action keeps its meaning'); assert.match(say({ constructor: 1 }), /unknown action/);
});
test('conversations: checks and where each answer leads', () => {
  const l = [{ id: 'a', text: 'Hi' }, { id: 'b', text: '?', choices: [{ text: 'Yes', to: 'd' }, { text: 'No', to: 'end' }, { text: 'Hm' }] }, { id: 'c', text: 'So', to: 'end' }, { id: 'd', text: 'Good' }];
  assert.deepEqual(checkTalk(l), []); assert.equal(nextLine(l, 'a').id, 'b'); assert.equal(nextLine(l, 'b', 0).id, 'd'); assert.equal(nextLine(l, 'b', 1), null); assert.equal(nextLine(l, 'b', 2).id, 'c'); assert.equal(nextLine(l, 'c'), null); assert.equal(nextLine(l, 'd'), null);
  assert.match(checkTalk([{ id: 'a', text: 'x', to: 'zz' }])[0], /does not exist/); assert.match(checkTalk([{ id: 'a', text: 'x' }, { id: 'a', text: 'y' }])[0], /twice/);
});
test('every easing starts at 0 and ends at 1', () => { for (const e of EASES) { assert.ok(Math.abs(ease(e, 0)) < 1e-9, e); assert.ok(Math.abs(ease(e, 1) - 1) < 1e-6, e); } });

function world(rules, checkpoint, extra = []) {
  const seen = [], handlers = new Set(), events = { on: (_, fn) => { handlers.add(fn); return () => handlers.delete(fn); }, emit: (type, d) => { const e = { type, ...d }; seen.push(e); for (const f of handlers) f(e); } };
  const recs = [{ id: 'm', prefab: 'logic.mission', parameters: { title: 'M', limit: 0, autostart: true, rules: JSON.stringify(rules) } }, ...extra], app = { events, entities: { recs: new Map(recs.map(r => [r.id, r])), rt: new Map() }, player: { id: 'p', pos: { x: 0, y: 0, z: 0 } }, rig: {}, slow: {}, restoreMissionCheckpoint: checkpoint };
  const w = new RuleWorld(app, { entries: new Map() }); w.hud = () => {}; return { w, events, seen, recs, m: w.missions[0] };
}
test('wait holds up the actions after it, and two waits add up', () => {
  const { w, m } = world([{ when: { event: 'mission.started' }, then: [{ set: 'a' }, { wait: 1 }, { set: 'b' }, { wait: 1 }, { set: 'c' }] }]);
  assert.deepEqual(m.flags, { a: true }); w.tick(.9); assert.deepEqual(m.flags, { a: true }); w.tick(.2); assert.deepEqual(m.flags, { a: true, b: true }); w.tick(1.1); assert.deepEqual(m.flags, { a: true, b: true, c: true }); assert.equal(m.later.length, 0);
});
test('a game saved during a wait goes on from there', () => {
  const rules = [{ when: { event: 'mission.started' }, then: [{ wait: 2 }, { set: 'late' }] }], a = world(rules); a.w.tick(.5); const save = JSON.parse(JSON.stringify(a.w.checkpoint())); validateMissionCheckpoint(save, a.recs); assert.equal(save.missions[0].later.length, 1);
  const b = world(rules, save); b.w.resumeCheckpoint(); b.w.tick(1); assert.equal(b.m.flags.late, undefined); b.w.tick(.6); assert.equal(b.m.flags.late, true);
  const broken = structuredClone(save); broken.missions[0].later[0].rule = 7; assert.throws(() => validateMissionCheckpoint(broken, a.recs), /waiting action/);
});
test('a conversation that cannot start does not block the rest of the rule', () => { const { w, m } = world([{ when: { event: 'mission.started' }, then: [{ talk: 'nobody' }, { set: 'after' }] }]); w.tick(.02); w.tick(.02); assert.equal(m.flags.after, true); });
test('starting a story again clears what the last run was waiting for', () => { const { w, m } = world([{ when: { event: 'mission.started' }, then: [{ wait: 5 }, { add: 'n' }] }]); w.tick(1); w.restart(m); assert.equal(m.later.length, 1); w.tick(4.5); assert.equal(m.counts.n, undefined); w.tick(.6); assert.equal(m.counts.n, 1); });

const V = (x, yaw = 0, fov = 50) => ({ pos: [x, 2, 0], yaw, pitch: -.1, fov }), CUT = () => ({ shots: [{ id: 'shot1', dur: 2, a: V(0), b: V(10, 6.2, 30) }, { id: 'shot2', dur: 3, a: V(50), cut: 'fade' }, { id: 'shot3', dur: 1, a: V(80) }], cues: [{ id: 'line1', t: .5, text: 'Hello', by: 'mara' }, { id: 'step1', t: 3, do: { move: 'gate', by: [0, 3, 0], over: 1 } }, { id: 'step2', t: 3.5, do: { sound: 'bell' } }] });
test('a cutscene is checked in plain words', () => {
  assert.deepEqual(checkCut(CUT()), []); const say = f => { const c = CUT(); f(c); return checkCut(c)[0] || ''; };
  assert.match(say(c => { c.shots[0].dur = 0; }), /shot 1: length/); assert.match(say(c => { c.shots[1].a.fov = 500; }), /start view/); assert.match(say(c => { c.cues[1].do = { wait: 2 }; }), /cannot run inside/); assert.match(say(c => { c.cues[1].do = { constructor: 1 }; }), /cannot run inside/); assert.match(say(c => { c.cues[1].id = 'shot1'; }), /twice/); assert.match(say(c => { c.cues[2].do = { sound: 'boing' }; }), /unknown sound/); assert.ok(canCue('walk') && !canCue('talk'));
});
test('shots become a film the sequence player can run: the camera eases, turns the short way and cuts', () => {
  const D = toDirection(CUT(), r => 'Mara'), P = compile(D); assert.equal(P.duration, 6); const a = P.camera(0), m = P.camera(1), z = P.camera(1.99), n = P.camera(2.01);
  assert.ok(Math.abs(a.pos[0]) < .01); assert.ok(Math.abs(m.pos[0] - 5) < .2); assert.ok(Math.abs(m.fov - 40) < 1); assert.ok(z.pos[0] > 9.9 && n.pos[0] === 50); assert.ok(Math.abs(m.yaw) < .1, 'yaw 0 to 6.2 should turn back a little, not spin round: ' + m.yaw);
  assert.deepEqual(P.effects.map(e => e.id), ['line1', 'step1', 'step2']); assert.equal(P.effects[0].by, 'Mara');
});
test('playing and skipping end in the same place; a skip says so to each step', () => {
  const run = skip => { const log = [], st = { poses: () => ({}), place() {}, camera() {}, control() {}, begin() {}, end: h => log.push('end ' + h), effect: (e, o) => log.push(e.id + (o.live ? ' live' : ' skipped')) }, p = new SequencePlayer(toDirection(CUT()), st); p.start(); p.update(.6); if (skip) p.skip(); else for (let i = 0; i < 100; i++) p.update(.1); return log; };
  assert.deepEqual(run(false), ['line1 live', 'step1 live', 'step2 live', 'end done']); assert.deepEqual(run(true), ['line1 live', 'step1 skipped', 'end skipped'].slice(0, 2).concat('step2 skipped', 'end skipped'));
});
test('captions and steps stay with their shot when shots are trimmed, moved or removed', () => {
  const at = c => Object.fromEntries(c.cues.map(q => [q.id, q.t])), c = CUT();
  assert.deepEqual(at(reshape(c, x => { x.shots[0].dur = 4; })), { line1: .5, step1: 5, step2: 5.5 }); assert.deepEqual(at(reshape(c, x => { x.shots.unshift(x.shots.splice(1, 1)[0]); })), { step1: 1, step2: 1.5, line1: 3.5 }); assert.deepEqual(at(reshape(c, x => { x.shots.splice(1, 1); })), { line1: .5 });
  assert.equal(length(c), 6); assert.equal(startOf(c, 2), 5); assert.equal(shotAt(c, 2.5).shot.id, 'shot2'); assert.equal(c.cues.length, 3, 'the original is left alone');
});
