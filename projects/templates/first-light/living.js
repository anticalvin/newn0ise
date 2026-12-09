// FIRST LIGHT, living block: the shipped people, reaction profiles, activities and progression tuning (all authored data), the shared sets the editors and agents write to,
// and the hosts that let the pure runtimes (src/core/people.js, src/core/activities.js) see this world. No rule of any person or activity lives here, only data.
import { DefSet, localStore } from '../../../src/core/defset.js';
import { Access } from '../../../src/core/access.js';
import { PeopleRuntime, checkProfile, checkPerson, blankProfile, blankPerson } from '../../../src/core/people.js';
import { ActivityRuntime, Progression, RULESETS, rulesetDefaults, checkActivity, blankActivity, checkProgression, DEFAULT_PROGRESSION } from '../../../src/core/activities.js';
import { BOUNDS } from './encounters.js';

const L = (id, label, when, d, lines, gesture, cooldown) => ({ id, label, when, do: d, lines, gesture, cooldown });
export const DEFAULT_PROFILES = [
  { id: 'react.professional', name: 'Shopkeeper', rev: 1, rules: [
    L('r1', 'Remembers a redirected delivery', { event: 'greet', near: 3.5, memory: { kind: 'encounter.outcome', encounter: 'enc.delayed-delivery', outcome: 'o1' } }, 'greet', ['You sent my courier straight to the door. Thank you.'], 'nod', 60),
    L('r2', 'Remembers a courier waved off', { event: 'greet', near: 3.5, memory: { kind: 'encounter.outcome', encounter: 'enc.delayed-delivery', outcome: 'o2' } }, 'greet', ['Still no sign of that delivery. Anything I can find you?'], 'shrug', 60),
    L('r3', 'Welcome', { event: 'greet', near: 3.5 }, 'greet', ['Welcome to Tide Market.', 'Take your time.', 'Good to see you.'], 'nod', 10),
    L('r4', 'Rain on the floor', { event: 'weather', weather: 'rain' }, 'greet', ['Rain again. Mind the floor.'], 'point', 120),
    L('r5', 'Too close', { event: 'crowd' }, 'make_room', [], 'step_back', 8)], fallback: { do: 'ignore' } },
  { id: 'react.friendly', name: 'Friendly regular', rev: 1, rules: [
    L('r1', 'Remembers helping the courier', { event: 'greet', near: 3.5, memory: { kind: 'encounter.outcome', encounter: 'enc.delayed-delivery', outcome: 'o1' } }, 'greet', ['Hey, you are the one who pointed that courier to the market. Good on you!'], 'wave', 90),
    L('r2', 'Remembers the courier being waved off', { event: 'greet', near: 3.5, memory: { kind: 'encounter.outcome', encounter: 'enc.delayed-delivery', outcome: 'o2' } }, 'object', ['I saw you wave that courier off. Not great, hey.'], 'shrug', 90),
    L('r3', 'Tired of being greeted', { event: 'greet', near: 3.5, greets: { gte: 4 } }, 'object', ['Alright, alright. I heard you the first time.'], 'shrug', 15),
    L('r4', 'Hello', { event: 'greet', near: 3.5 }, 'greet', ['Howzit!', 'Lekker day, hey?', 'Still waiting on my friend.'], 'wave', 8),
    L('r5', 'Nod as you arrive', { event: 'approach', near: 4 }, 'greet', ['Afternoon.'], 'nod', 120),
    L('r6', 'Rain', { event: 'weather', weather: 'rain' }, 'greet', ['Typical. Just when I sat down.'], 'shrug', 120)], fallback: { do: 'ignore' } },
  { id: 'react.busy', name: 'Busy jogger', rev: 1, rules: [
    L('r1', 'Cannot stop', { event: 'greet', near: 3.5, task: ['jogging'] }, 'object', ['Cannot stop, mid-lap!', 'Not now, pace!'], 'point', 6),
    L('r2', 'Bumped into', { event: 'bump' }, 'object', ['Watch it!'], 'shrug', 10),
    L('r3', 'Gives way', { event: 'approach', near: 4 }, 'make_room', [], 'step_back', 6),
    L('r4', 'Crowded', { event: 'crowd' }, 'make_room', [], 'step_back', 6)], fallback: { do: 'ignore' } },
  { id: 'react.neutral', name: 'Neutral', rev: 1, rules: [L('r1', 'Hello', { event: 'greet', near: 3.5 }, 'greet', ['Hello.'], 'nod', 20)], fallback: { do: 'ignore' } },
];
export const DEFAULT_PEOPLE = [
  { id: 'ped.shopkeeper', name: 'Nomsa', rev: 1, profile: 'react.professional', task: 'minding the counter', relations: [{ with: 'ped.regular', as: 'regular customer' }], memoryLimit: 4, memoryTtl: 3600 },
  { id: 'ped.regular', name: 'Sipho', rev: 1, profile: 'react.friendly', task: 'waiting for a friend', relations: [{ with: 'ped.shopkeeper', as: 'neighbour' }], memoryLimit: 4, memoryTtl: 3600 },
  { id: 'ped.jogger', name: 'Lindiwe', rev: 1, profile: 'react.busy', task: 'jogging', relations: [], memoryLimit: 2, memoryTtl: 900 },
];
const act = (o) => ({ ...blankActivity(o.id, o.name, o), ...o });
export const DEFAULT_ACTIVITIES = [
  act({ id: 'act.bench-press', name: 'Bench press', kind: 'gym', prompt: 'Bench press', place: { x: 12, z: 30.2, radius: 2.4 }, ruleset: 'rhythm', params: { beats: 10, interval: 0.9, window: 0.3 }, energyCost: 16, reward: { strength: 1, endurance: 0 }, color: '#8fd3c0', camera: { yaw: 0, dist: 4.2 }, when: { time: null, energyMin: 12, facts: [] } }),
  act({ id: 'act.treadmill', name: 'Treadmill', kind: 'gym', prompt: 'Run on the treadmill', place: { x: 16, z: 30.2, radius: 2.4 }, ruleset: 'pace', params: { duration: 20, hz: 1.6, tolerance: 0.35 }, energyCost: 20, reward: { strength: 0, endurance: 1 }, color: '#8fb6d3', camera: { yaw: 0, dist: 4.6 }, when: { time: null, energyMin: 15, facts: [] } }),
  act({ id: 'act.pool-table', name: 'Pool', kind: 'pool', prompt: 'Play pool', place: { x: 32, z: 29.9, radius: 2.6 }, ruleset: 'meter', params: { shots: 3, speed: 1.1, band: 0.22 }, energyCost: 4, reward: { strength: 0, endurance: 0 }, color: '#d3c08f', camera: { yaw: 0, dist: 4.8 }, when: { time: null, energyMin: 0, facts: [] } }),
];

const key = k => 'n0ise.' + k + '.first-light.v1';
const ctxFor = (sets) => ({ bounds: BOUNDS, hasActor: id => ['ped.shopkeeper', ...Array.from({ length: 14 }, (_, i) => 'ped.' + i), 'ped.regular', 'ped.jogger'].includes(id), hasProfile: id => !!sets.profiles.get(id), profileIds: () => sets.profiles.list.map(p => p.id) });
// one set of each per page, shared by the editors, agent commands and the running session. makeLiving(true) gives an isolated, unsaved copy for tests.
export function makeLiving(isolated = false) {
  const st = k => (isolated ? null : localStore(key(k))), L2 = {};
  L2.profiles = new DefSet({ kind: 'reaction', plural: 'reactions', format: 'n0ise.reactions', defaults: DEFAULT_PROFILES, store: st('reactions'), check: checkProfile, blank: blankProfile });
  L2.people = new DefSet({ kind: 'person', plural: 'people', format: 'n0ise.people', defaults: DEFAULT_PEOPLE, store: st('people'), check: checkPerson, blank: blankPerson, ctx: ctxFor(L2) });
  L2.activities = new DefSet({ kind: 'activity', plural: 'activities', format: 'n0ise.activities', defaults: DEFAULT_ACTIVITIES, store: st('activities'), check: checkActivity, blank: (id, name, src) => blankActivity(id, name, src), ctx: { bounds: BOUNDS },
    extra: (c, set) => c.cmd === 'activity.ruleset' ? set.mutate('Change ' + c.id + ' to ' + c.ruleset, d => { const a = d.items.find(x => x.id === c.id); if (!a) return set.fail('activity.unknown', 'No activity "' + c.id + '".'); if (!RULESETS[c.ruleset]) return set.fail('activity.invalid', 'ruleset is one of ' + Object.keys(RULESETS).join(', ') + '.', 'ruleset'); a.ruleset = c.ruleset; a.params = rulesetDefaults(c.ruleset); a.rev++; }) : c.cmd === 'activity.move' ? set.mutate('Move ' + c.id, d => { const a = d.items.find(x => x.id === c.id); if (!a) return set.fail('activity.unknown', 'No activity "' + c.id + '".'); if (!(Number.isFinite(c.x) && Number.isFinite(c.z))) return set.fail('activity.invalid', 'move needs numbers x and z.', 'place'); a.place.x = c.x; a.place.z = c.z; a.rev++; }) : null });
  L2.progression = new DefSet({ kind: 'progression', plural: 'progressions', format: 'n0ise.progression', defaults: DEFAULT_PROGRESSION, store: st('progression'), check: checkProgression });
  return L2;
}
let sharedA = null;
export const sharedAccess = () => sharedA || (sharedA = new Access(localStore('n0ise.access.v1')));
let shared = null;
export const sharedLiving = () => shared || (shared = makeLiving());
const ALL = l => [l.profiles, l.people, l.activities, l.progression];
// commands for every authored set, first match wins; the caller adds the runtimes
export function execAuthored(living, c) { for (const s of ALL(living)) { const r = s.exec(c); if (r) return r; } return null; }

// ---- hosts ----
export function attachLiving(session, living) {
  const peds = () => session.peds, byId = id => session.peds.find(p => p.id === id), speed = () => (session.inVehicle ? 0 : session.player.speed || 0);
  const facts = () => { const c = session.current(); return { x: c.x, z: c.z, time: session.time, rain: session.rain, speed: speed(), inVehicle: !!session.inVehicle }; };
  const emit = (type, data) => session.bus.emit(type, data);
  const phost = {
    facts, actor: id => { const p = byId(id); return p ? { x: p.x, z: p.z } : null; },
    face(id, t, secs) { const p = byId(id); if (p && !p.temp) { p.hold = true; p.face = t; p.holdT = secs; p.goal = null; } },
    sidestep(id, to, secs) { const p = byId(id); if (p && !p.hold) { p.goal = { x: to.x, z: to.z }; p.arrived = false; p.sideT = secs; } },
    say(id, name, text, meta) { emit('people.say', { person: id, name, text, meta }); }, emit,
    busy: () => (session.encounters.dialogue ? 'in a conversation' : session.activities.capturing ? 'doing an activity' : null), reserved: id => session.encounters.reserved.get(id) || null,
  };
  const people = new PeopleRuntime(living.people, living.profiles, phost); session.bus.on(e => people.onEvent(e));
  const ahost = { facts, emit, assist: () => (session.access ? session.access.value.assist : 0), busy: () => (session.encounters.dialogue ? 'finish the conversation first' : null) };
  const activities = new ActivityRuntime(living.activities, new Progression(living.progression), ahost);
  return { people, activities };
}
