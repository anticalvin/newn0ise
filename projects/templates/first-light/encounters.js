// FIRST LIGHT encounters: the shipped encounter set (authored data), the shared store the editor and a coding agent both write to, and the host that lets the
// pure runtime (src/core/encounters.js) see this world. Playing, Editor Play and the exported player all run Runtime from that file; nothing here has game rules.
import { EncounterSet, Runtime } from '../../../src/core/encounters.js';

// ---- the first example: a delayed delivery (street) and the shopkeeper who remembers how it went (shop) ----
export const DEFAULT_ENCOUNTERS = [
  { id: 'enc.delayed-delivery', name: 'Delayed delivery', rev: 1,
    place: { kind: 'street', x: 22, z: 32.4 }, start: { mode: 'player', radius: 7, prompt: 'Talk to the courier', weight: 1 },
    when: { time: [7, 19], weather: 'any', vehicle: 'foot', mission: null, facts: [] },
    actors: [{ role: 'courier', ref: null, spawn: { x: 22, z: 32.4, color: '#c78f3b', skin: '#8a553b' } }],
    repeat: { mode: 'once', cooldown: 60, max: 0 }, timeout: { seconds: 60, outcome: 'o2' }, leave: { radius: 24, outcome: null },
    beats: [{ id: 'b1', role: 'courier', text: 'Is this Tide Market? My route says the drop point moved and I am already late.', variants: [],
      choices: [{ id: 'c1', label: 'It is right there. Go in through the door.', outcome: 'o1' }, { id: 'c2', label: 'Not my problem.', outcome: 'o2' }] }],
    outcomes: [
      { id: 'o1', label: 'Redirected', set: { delivery: 'redirected' }, moves: [{ role: 'courier', x: 25, z: 29.6, despawn: true }], line: { role: 'courier', text: 'Thank you. Straight in.' }, emit: null },
      { id: 'o2', label: 'Walked away', set: { delivery: 'ignored' }, moves: [{ role: 'courier', x: 4, z: 33.6, despawn: true }], line: { role: 'courier', text: 'Right. I will work it out myself.' }, emit: null }] },
  { id: 'enc.market-counter', name: 'Tide Market counter', rev: 1,
    place: { kind: 'shop', x: 26, z: 24.5 }, start: { mode: 'player', radius: 4.5, prompt: 'Talk to the shopkeeper', weight: 1 },
    when: { time: null, weather: 'any', vehicle: 'foot', mission: null, facts: [] },
    actors: [{ role: 'keeper', ref: 'ped.shopkeeper', spawn: null }],
    repeat: { mode: 'repeatable', cooldown: 20, max: 0 }, timeout: { seconds: 0, outcome: null }, leave: { radius: 14, outcome: null },
    beats: [
      { id: 'b1', role: 'keeper', text: 'Welcome to Tide Market. Quiet today, apart from a late delivery.', variants: [
        { if: { fact: 'delivery', is: 'redirected' }, text: 'Ah, you again. The crate came straight to my door, thanks to you.' },
        { if: { fact: 'delivery', is: 'ignored' }, text: 'My delivery is still lost out there. Shame nobody pointed him over.' }],
        choices: [{ id: 'c1', label: 'Just looking.', outcome: 'o1' }, { id: 'c2', label: 'About that delivery...', goto: 'b2' }] },
      { id: 'b2', role: 'keeper', text: 'The courier is late and I cannot leave the counter. Keep an eye out, would you?', variants: [
        { if: { fact: 'delivery', is: 'redirected' }, text: 'It is all sorted. Stock is on the shelves. I owe you one.' },
        { if: { fact: 'delivery', is: 'ignored' }, text: 'Gone. He went off down the street, empty-handed. Cannot blame him, really.' }],
        choices: [{ id: 'c3', label: 'Right.', outcome: 'o1' }] }],
    outcomes: [{ id: 'o1', label: 'Chatted', set: {}, moves: [], line: null, emit: null }] },
];

export const BOUNDS = { minX: -117, maxX: 117, minZ: -59.5, maxZ: 117 };
const KEY = 'n0ise.encounters.first-light.v1';
const store = () => { try { const ls = globalThis.localStorage; if (!ls) return null; return { get: () => { const r = ls.getItem(KEY); return r ? JSON.parse(r) : null; }, put: d => ls.setItem(KEY, JSON.stringify(d)) }; } catch (e) { return null; } };
let pedIds = null;
export const PED_IDS = () => pedIds || (pedIds = ['ped.shopkeeper', ...Array.from({ length: 14 }, (_, i) => 'ped.' + i)]);
// one authored set per page, shared by the editor panel, the agent commands and the running session. Pass your own to keep a test isolated.
let shared = null;
export function sharedSet() { return shared || (shared = new EncounterSet({ defaults: DEFAULT_ENCOUNTERS, store: store(), ctx: { bounds: BOUNDS, hasActor: r => PED_IDS().includes(r) } })); }
export const newSet = (store2 = null) => new EncounterSet({ defaults: DEFAULT_ENCOUNTERS, store: store2, ctx: { bounds: BOUNDS, hasActor: r => PED_IDS().includes(r) } });

// ---- the host: how the runtime sees this world ----
export function attachEncounters(session, set) {
  const peds = () => session.peds, byId = id => session.peds.find(p => p.id === id);
  const host = {
    facts() { const c = session.current(); return { x: c.x, z: c.z, time: session.time, rain: session.rain, mission: session.mission.state, inVehicle: !!session.inVehicle }; },
    actor(ref) { const p = byId(ref); return p ? { x: p.x, z: p.z, arrived: !!p.arrived } : null; },
    spawn(id, s) { if (byId(id)) return; peds().push({ id, temp: true, encounter: s.encounter, role: s.role, route: [[s.x, s.z], [s.x, s.z]], color: s.color || '#6b7f73', skin: s.skin || '#bd8764', cursor: 0, x: s.x, z: s.z, yaw: Math.PI, speed: 0, phase: 0, wait: 0, hold: false, face: null, goal: null }); },
    despawn(id) { const i = peds().findIndex(p => p.id === id && p.temp); if (i >= 0) peds().splice(i, 1); },
    hold(id, face) { const p = byId(id); if (p) { p.hold = true; p.face = face; p.goal = null; } },
    release(id) { const p = byId(id); if (p) { p.hold = false; p.face = null; } },
    move(id, to, done, teleport) { const p = byId(id); if (!p) return; p.hold = false; p.face = null; if (teleport) { p.x = to.x; p.z = to.z; p.goal = null; p.route = [[to.x, to.z], [to.x, to.z]]; p.cursor = 0; return; } p.goal = { x: to.x, z: to.z }; p.arrived = false; },
    say(actor, text, meta) { session.bus.emit('encounter.say', { actor, text, meta: meta || null }); },
    emit(type, data) { session.bus.emit(type, data); },
  };
  return new Runtime(set, host);
}
