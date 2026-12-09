// FIRST LIGHT, world services: the shipped parts catalogue, garage place, phone message rules, radio stations / mission score / mix (all authored data), the shared sets the
// editors and agents write to, and the hosts that let the pure kernels (src/core/ownership.js, handset.js, station.js) see this world. No rule lives here, only data.
import { DefSet, localStore } from '../../../src/core/defset.js';
import { Garage, checkPart, blankPart, checkGarage } from '../../../src/core/ownership.js';
import { Handset, checkMessage, blankMessage } from '../../../src/core/handset.js';
import { Radio, Mixer, checkStation, blankStation, checkCue, blankCue, checkMix, DEFAULT_MIX, exportPack, importPack, renderStation, toWav } from '../../../src/core/station.js';
import { BOUNDS } from './encounters.js';

export const DEFAULT_PARTS = [
  { id: 'paint.slate', name: 'Slate', rev: 1, slot: 'paint', value: '#728b92', size: 1 }, { id: 'paint.ember', name: 'Ember', rev: 1, slot: 'paint', value: '#b5532e', size: 1 }, { id: 'paint.bone', name: 'Bone', rev: 1, slot: 'paint', value: '#d8d0bf', size: 1 }, { id: 'paint.night', name: 'Night', rev: 1, slot: 'paint', value: '#1b1f26', size: 1 },
  { id: 'wheels.stock', name: 'Stock rims', rev: 1, slot: 'wheels', value: '#c8ccd0', size: 1 }, { id: 'wheels.sport', name: 'Gold sport', rev: 1, slot: 'wheels', value: '#d9b45a', size: 1.08 }, { id: 'wheels.offroad', name: 'Off-road', rev: 1, slot: 'wheels', value: '#3a3d3f', size: 1.18 },
  { id: 'interior.black', name: 'Black', rev: 1, slot: 'interior', value: '#1a1a1c', size: 1 }, { id: 'interior.tan', name: 'Tan', rev: 1, slot: 'interior', value: '#a9825a', size: 1 }, { id: 'interior.red', name: 'Red', rev: 1, slot: 'interior', value: '#8a2b2b', size: 1 },
];
export const DEFAULT_GARAGE = [{ id: 'garage.place', name: 'Home garage', rev: 1, x: -27, z: 20.3, radius: 9, bayX: -27, bayZ: 20, bayYaw: 0 }];
const M = (id, name, from, text, when, delay = 3) => ({ id, name, rev: 1, from, text, when, delay, once: true });
export const DEFAULT_MESSAGES = [
  M('msg.courier-thanks', 'Market thanks you', 'Tide Market', 'Nomsa here. The courier found us and the stock is on the shelves. Thank you.', { event: 'encounter.outcome', encounter: 'enc.delayed-delivery', outcome: 'o1' }, 8),
  M('msg.courier-late', 'Courier is lost', 'Courier dispatch', 'Delivery to Tide Market delayed: the driver could not find the drop point.', { event: 'encounter.outcome', encounter: 'enc.delayed-delivery', outcome: 'o2' }, 5),
  M('msg.rain', 'Rain delays deliveries', 'Courier dispatch', 'Rain on the coast road. Deliveries are running late today.', { event: 'weather', weather: 'rain' }, 4),
  M('msg.workout', 'Workout result', 'Fitness', '{activity}: {score}. Rest up before the next one.', { event: 'activity.resolved' }, 2),
  M('msg.paint', 'New look', 'Garage', 'Your car looks great. Changes are saved to your garage.', { event: 'garage.customized' }, 2),
];
const st = (id, name, tempo, root, scale, timbre, pattern, bass, extra = {}) => ({ ...blankStation(id, name), tempo, root, scale, timbre, pattern, bass, ...extra });
export const DEFAULT_STATIONS = [
  st('st.breakwater', 'Breakwater FM', 96, 45, 'minor', 'triangle', [0, -1, 2, -1, 4, -1, 2, -1, 0, -1, 3, -1, 5, -1, 4, -1], [0, -1, -1, -1, 3, -1, -1, -1], { idents: ['Breakwater FM. Low tide, loud sound.', 'You are listening to the coast road.'], identEvery: 75 }),
  st('st.harbour', 'Harbour Night', 78, 40, 'dorian', 'sine', [0, 2, 4, 2, 5, 4, 2, -1, 0, 2, 4, 6, 5, 4, 2, 0], [0, -1, 4, -1, 3, -1, 2, -1], { gain: 0.7 }),
  st('st.market', 'Tide Market speaker', 84, 52, 'major', 'triangle', [0, -1, 2, 4, -1, 2, 0, -1, 4, -1, 5, 4, 2, -1, 0, -1], [0, -1, -1, 4, 0, -1, -1, 4], { gain: 0.6, source: { x: 26, z: 25.5, range: 16 } }),
  st('score.deliver', 'Score: the delivery', 112, 43, 'minor', 'sawtooth', [0, -1, 0, 3, -1, 0, 4, -1, 0, -1, 0, 5, -1, 4, 3, -1], [0, -1, 0, -1, 0, -1, 3, -1], { gain: 0.55 }),
  st('score.complete', 'Score: arrival', 72, 50, 'major', 'sine', [0, -1, 2, -1, 4, -1, 7, -1, 4, -1, 2, -1, 0, -1, -1, -1], [0, -1, -1, -1, 4, -1, -1, -1], { gain: 0.6 }),
];
export const DEFAULT_CUES = [{ ...blankCue('cue.deliver', 'The delivery run', { mission: 'deliver', station: 'score.deliver' }) }, { ...blankCue('cue.complete', 'Arrival', { mission: 'complete', station: 'score.complete' }) }];
export const MISSION_STATES = ['key', 'car', 'store', 'deliver', 'complete'];

const key = k => 'n0ise.' + k + '.first-light.v1';
export function makeWorld(isolated = false) {
  const stor = k => (isolated ? null : localStore(key(k))), W = {};
  W.parts = new DefSet({ kind: 'carpart', plural: 'carparts', format: 'n0ise.carparts', defaults: DEFAULT_PARTS, store: stor('carparts'), check: checkPart, blank: blankPart });
  W.garage = new DefSet({ kind: 'garageplace', plural: 'garageplaces', format: 'n0ise.garageplace', defaults: DEFAULT_GARAGE, store: stor('garageplace'), check: g => checkGarage(g).concat(g.x < BOUNDS.minX || g.x > BOUNDS.maxX || g.z < BOUNDS.minZ || g.z > BOUNDS.maxZ ? [{ path: 'x', msg: 'That spot is outside the block.' }] : []) });
  W.messages = new DefSet({ kind: 'message', plural: 'messages', format: 'n0ise.messages', defaults: DEFAULT_MESSAGES, store: stor('messages'), check: checkMessage, blank: blankMessage });
  W.stations = new DefSet({ kind: 'station', plural: 'stations', format: 'n0ise.stations', defaults: DEFAULT_STATIONS, store: stor('stations'), check: checkStation, blank: blankStation, ctx: {},
    extra: (c, set) => c.cmd === 'station.move' ? set.mutate('Move ' + c.id, d => { const s = d.items.find(x => x.id === c.id); if (!s) return set.fail('station.unknown', 'No station "' + c.id + '".'); if (!s.source) return set.fail('station.invalid', s.name + ' is a radio station, not a placed speaker.'); if (!(Number.isFinite(c.x) && Number.isFinite(c.z))) return set.fail('station.invalid', 'move needs numbers x and z.', 'source'); s.source.x = c.x; s.source.z = c.z; s.rev++; })
      : c.cmd === 'station.render' ? (() => { const s = set.get(c.id); if (!s) return set.fail('station.unknown', 'No station "' + c.id + '".'); const secs = Math.min(30, Math.max(1, +c.seconds || 8)), f = renderStation(s, secs), wav = toWav(f), peak = f.reduce((m, x) => Math.max(m, Math.abs(x)), 0); return { ok: true, seconds: secs, bytes: wav.length, peak: +peak.toFixed(3), wav: c.wav ? Array.from(wav) : undefined, msg: 'Rendered ' + secs + ' s (' + wav.length + ' bytes).' }; })() : null });
  W.cues = new DefSet({ kind: 'cue', plural: 'cues', format: 'n0ise.cues', defaults: DEFAULT_CUES, store: stor('cues'), check: checkCue, blank: blankCue, ctx: { states: MISSION_STATES, hasStation: id => !!W.stations.get(id) } });
  W.mix = new DefSet({ kind: 'mix', plural: 'mixes', format: 'n0ise.mix', defaults: DEFAULT_MIX, store: stor('mix'), check: checkMix });
  return W;
}
let shared = null;
export const sharedWorld = () => shared || (shared = makeWorld());
export function execWorldAuthored(w, c) {
  if (c.cmd === 'station.export' || c.cmd === 'station.pack.export') return { ok: true, doc: exportPack({ stations: w.stations, cues: w.cues, mix: w.mix }) };
  if (c.cmd === 'station.pack.import') return importPack(c.doc, { stations: w.stations, cues: w.cues });
  for (const s of [w.parts, w.garage, w.messages, w.stations, w.cues, w.mix]) { const r = s.exec(c); if (r) return r; } return null;
}

// ---- hosts ----
export function attachWorld(session, w) {
  const byId = id => session.vehicles.find(v => v.id === id), emit = (t, d) => session.bus.emit(t, d);
  const garage = new Garage(w.parts, w.garage, {
    vehicles: () => session.vehicles.map(v => v.id), vehicle: byId, position: id => { const v = byId(id); return v ? { x: v.x, z: v.z } : null; }, day: () => (session.activities ? session.activities.pg.state.day : 0), emit,
    facts: () => { const c = session.current(); return { x: c.x, z: c.z, inVehicle: session.inVehicle }; },
    move: (id, x, z, yaw) => { const v = byId(id); Object.assign(v, { x, z, yaw, speed: 0, steer: 0, rpm: 850, gear: 1 }); },
    apply: (id, look) => { const v = byId(id); if (!v) return; if (look) { v.paint = look.paint; v.rim = look.rim; v.wheelSize = look.wheelSize; v.interior = look.interior; } else { delete v.paint; delete v.rim; delete v.wheelSize; delete v.interior; } },
    repair: id => { byId(id).damage = 0; },
  });
  const handset = new Handset(w.messages, {
    facts: () => ({ rain: session.rain }), emit, exec: c => garage.exec(c),
    activities: () => (session.activities ? { ...session.activities.summary(), names: Object.fromEntries(session.living.activities.list.map(a => [a.id, a.name])) } : null), vehicles: () => garage.list().map(o => garage.view(o)),
  });
  session.bus.on(e => {
    if (e.type === 'encounter.outcome') handset.onEvent(e);
    else if (e.type === 'activity.resolved') handset.onEvent({ ...e, activityName: (session.living.activities.get(e.activity) || {}).name, label: '' });
    else if (e.type === 'garage.customized' || e.type === 'garage.recovered') handset.onEvent(e);
  });
  const mixer = new Mixer(w.mix);
  const radio = new Radio(w.stations, w.cues, mixer, { time: () => session.elapsed, facts: () => { const c = session.current(); return { x: c.x, z: c.z, inVehicle: !!session.inVehicle, mission: session.mission.state }; }, emit });
  session.bus.on(e => { if (e.type === 'people.say') mixer.hold('person', 3); else if (e.type === 'phone.message') mixer.hold('phone', 1.6); else if (e.type === 'encounter.say') mixer.hold('dialogue', 3); });
  return { garage, handset, radio, mixer };
}
