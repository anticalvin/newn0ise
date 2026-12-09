// Stations: authored radio and place music, on one shared clock, mixed through buses with ducking, and exportable.
//   AUTHORED (DefSets): 'station' {tempo, root, scale, pattern, bass, timbre, gain, idents, source?}, 'cue' {mission state -> station} (the mission score), 'mix' {bus gains, ducking}.
//   A station with a `source` is a speaker in the world (a shop radio): heard by distance. One without is a vehicle radio station you tune.
//   SHARED CLOCK: what plays at time t is a pure function of the station and t (`noteAt`), where t is the session clock. The car radio, the shop speaker, the exporter and a test all
//   call the same function, so they can never disagree about what is playing.
//   BUSES: music / voice / sfx. While anything speaks (a conversation, a person's line, a phone message, the DJ) the music bus ducks and recovers smoothly (`Mixer`).
//   EXPORT: the whole authored pack as one JSON document, and an offline render of any station to a WAV (`renderStation`, `toWav`).
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' && Number.isFinite(v);
export const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], pentatonic: [0, 2, 4, 7, 9] };
export const TIMBRES = ['triangle', 'sine', 'square', 'sawtooth'];
export const BUSES = ['music', 'voice', 'sfx'];
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
export function blankStation(id, name, src = {}) { return { id, name: name || id, rev: 1, tempo: 96, root: 45, scale: 'minor', timbre: 'triangle', gain: 0.8, pattern: [0, -1, 2, -1, 4, -1, 2, -1, 0, -1, 3, -1, 5, -1, 4, -1], bass: [0, -1, -1, -1, 3, -1, -1, -1], idents: [], identEvery: 0, ...src }; }
export function checkStation(s) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!s || typeof s.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(s.id)) bad('id', 'id is 2 to 48 characters of a-z, 0-9, dot, dash, underscore, like "st.breakwater".');
  if (!s || typeof s.name !== 'string' || !s.name.trim()) bad('name', 'Give the station a name.'); if (!s) return out;
  if (!num(s.tempo) || s.tempo < 50 || s.tempo > 200) bad('tempo', 'tempo is beats per minute, 50 to 200.'); if (!num(s.root) || s.root < 24 || s.root > 84) bad('root', 'root is a MIDI note, 24 to 84.');
  if (!SCALES[s.scale]) bad('scale', 'scale is one of ' + Object.keys(SCALES).join(', ') + '.'); if (!TIMBRES.includes(s.timbre)) bad('timbre', 'timbre is one of ' + TIMBRES.join(', ') + '.');
  if (!num(s.gain) || s.gain < 0 || s.gain > 1) bad('gain', 'gain is 0 to 1.');
  for (const k of ['pattern', 'bass']) if (!Array.isArray(s[k]) || s[k].length < 1 || s[k].length > 64 || s[k].some(n => !Number.isInteger(n) || n < -1 || n > 24)) bad(k, k + ' is 1 to 64 steps; each is a scale degree 0 to 24, or -1 for a rest.');
  if (!Array.isArray(s.idents) || s.idents.length > 12 || s.idents.some(t => typeof t !== 'string' || !t.trim() || t.length > 120)) bad('idents', 'idents is up to 12 short lines the DJ says (each up to 120 characters).'); if (!num(s.identEvery) || s.identEvery < 0 || s.identEvery > 3600) bad('identEvery', 'identEvery is seconds between DJ lines, 0 for none.');
  if (s.source !== undefined) { const o = s.source; if (!o || !num(o.x) || !num(o.z)) bad('source', 'source needs numbers x and z (metres).'); else if (!num(o.range) || o.range < 2 || o.range > 80) bad('source.range', 'source.range is how far it carries, 2 to 80 metres.'); }
  return out;
}
export const blankCue = (id, name, src = {}) => ({ id, name: name || id, rev: 1, mission: src.mission || 'deliver', station: src.station || 'st.breakwater' });
export function checkCue(c, ctx = {}) { const out = [], bad = (path, msg) => out.push({ path, msg }); if (!c || typeof c.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(c.id)) bad('id', 'id is 2 to 48 characters like "cue.deliver".'); if (!c) return out; if (typeof c.mission !== 'string' || !c.mission) bad('mission', 'mission is the mission state this plays in.'); else if (ctx.states && !ctx.states.includes(c.mission)) bad('mission', 'No mission state "' + c.mission + '". States: ' + ctx.states.join(', ') + '.'); if (ctx.hasStation && !ctx.hasStation(c.station)) bad('station', 'No station "' + c.station + '". Run station.list.'); return out; }
export const DEFAULT_MIX = [{ id: 'mix.config', name: 'Mix', rev: 1, music: 0.8, voice: 1, sfx: 1, duck: 0.6, attack: 0.08, release: 0.7 }];
export function checkMix(m) { const out = [], bad = (path, msg) => out.push({ path, msg }); if (!m || typeof m.id !== 'string') return [{ path: 'id', msg: 'The mix record keeps its id.' }]; for (const k of ['music', 'voice', 'sfx', 'duck']) if (!num(m[k]) || m[k] < 0 || m[k] > 1) bad(k, k + ' is 0 to 1.'); for (const k of ['attack', 'release']) if (!num(m[k]) || m[k] < 0.01 || m[k] > 5) bad(k, k + ' is seconds, 0.01 to 5.'); return out; }

// ---------- the pure score: what plays at time t ----------
export const stepLen = s => 30 / s.tempo;                      // eighth notes
export const loopSteps = s => Math.max(s.pattern.length, s.bass.length);
export function noteAt(s, step) {                              // -> {lead, bass, n} in Hz, or null for silence
  const sc = SCALES[s.scale], deg = d => { const o = Math.floor(d / sc.length); return s.root + sc[d % sc.length] + o * 12; };
  const p = s.pattern[step % s.pattern.length], b = s.bass[step % s.bass.length];
  if (p < 0 && b < 0) return null; return { lead: p >= 0 ? midiHz(deg(p) + 12) : 0, bass: b >= 0 ? midiHz(deg(b) - 12) : 0, dur: stepLen(s) * 1.9 };
}
export const stepAt = (s, t) => Math.floor(Math.max(0, t) / stepLen(s));
export function identAt(s, t) { if (!s.idents.length || !s.identEvery) return null; const k = Math.floor(t / s.identEvery); if (k < 1) return null; return { n: k, text: s.idents[(k - 1) % s.idents.length], at: k * s.identEvery }; }

// ---------- the mixer: buses and ducking ----------
export class Mixer {
  constructor(cfgSet) { this.cfgSet = cfgSet; this.duckGain = 1; this.holds = {}; }
  get cfg() { return this.cfgSet.get('mix.config'); }
  hold(why, secs) { this.holds[why] = secs; }                  // something speaks for `secs`
  get speaking() { return Object.keys(this.holds).filter(k => this.holds[k] > 0); }
  update(dt) {
    const c = this.cfg; for (const k of Object.keys(this.holds)) { this.holds[k] -= dt; if (this.holds[k] <= 0) delete this.holds[k]; }
    const target = this.speaking.length ? 1 - c.duck : 1, rate = target < this.duckGain ? c.attack : c.release; this.duckGain += (target - this.duckGain) * (1 - Math.exp(-dt / Math.max(0.005, rate)));
    return this.gains();
  }
  gains() { const c = this.cfg; return { music: +(c.music * this.duckGain).toFixed(4), voice: c.voice, sfx: c.sfx, duck: +this.duckGain.toFixed(4), speaking: this.speaking }; }
}

// ---------- the radio: what is tuned, what is audible, the score for the mission ----------
export const freshRadio = () => ({ v: 1, tuned: null });
export class Radio {
  // host: {time() -> clock seconds, facts() -> {x,z,inVehicle,mission}, emit(type,data)}
  constructor(stations, cues, mixer, host) { this.stations = stations; this.cues = cues; this.mixer = mixer; this.host = host; this.state = freshRadio(); this.on = false; this.lastStep = new Map(); this.lastIdent = new Map(); }
  snapshot() { return { ...clone(this.state), on: this.on }; }
  restore(s) { this.state = freshRadio(); this.on = false; if (s && s.v === 1) { this.state.tuned = s.tuned || null; this.on = !!s.on; } if (this.state.tuned && !this.stations.get(this.state.tuned)) this.state.tuned = null; this.lastStep.clear(); this.lastIdent.clear(); }
  reset() { this.state = freshRadio(); this.on = false; this.lastStep.clear(); this.lastIdent.clear(); }
  vehicleStations() { return this.stations.list.filter(s => !s.source && !/^score\./.test(s.id)); }
  // the mission score: a cue for the current mission state overrides the player's tuning while it applies
  scoreStation() { const f = this.host.facts(), cue = this.cues.list.find(c => c.mission === f.mission); return cue ? this.stations.get(cue.station) : null; }
  tune(id) { const s = this.stations.get(id); if (!s) return { ok: false, msg: 'No station "' + id + '". Run station.list.' }; if (s.source) return { ok: false, msg: s.name + ' is a speaker in the world, not a radio station.' }; this.state.tuned = id; this.on = true; this.host.emit('radio.tuned', { station: id }); return { ok: true, msg: 'Tuned to ' + s.name + '.' }; }
  next() { const l = this.vehicleStations(); if (!l.length) return { ok: false, msg: 'No stations.' }; const i = l.findIndex(s => s.id === this.state.tuned); return this.tune(l[(i + 1) % l.length].id); }
  // everything audible right now: placed speakers by distance, then the vehicle radio (or the score) only while you are in a vehicle and the radio is on
  audible() {
    const f = this.host.facts(), out = [];
    for (const s of this.stations.list) if (s.source) { const d = Math.hypot(f.x - s.source.x, f.z - s.source.z); if (d < s.source.range) { const g = Math.pow(1 - d / s.source.range, 1.5); out.push({ station: s, gain: +(g * s.gain).toFixed(3), why: 'speaker ' + Math.round(d) + ' m away' }); } }
    if (f.inVehicle && this.on) { const sc = this.scoreStation(), s = sc || this.stations.get(this.state.tuned) || this.vehicleStations()[0]; if (s) out.push({ station: s, gain: +s.gain.toFixed(3), why: sc ? 'mission score' : 'car radio' }); }
    return out;
  }
  // notes due since the last poll for everything audible. The caller (audio) plays them; nothing here makes sound.
  poll() {
    const t = this.host.time(), res = [], aud = this.audible(), ids = new Set(aud.map(a => a.station.id));
    for (const k of [...this.lastStep.keys()]) if (!ids.has(k)) this.lastStep.delete(k);
    for (const a of aud) { const s = a.station, cur = stepAt(s, t); let from = this.lastStep.has(s.id) ? this.lastStep.get(s.id) + 1 : cur; if (cur - from > 4) from = cur; for (let i = from; i <= cur; i++) { const n = noteAt(s, i); if (n) res.push({ station: s.id, timbre: s.timbre, gain: a.gain, ...n }); } this.lastStep.set(s.id, cur);
      const id = identAt(s, t); if (id && this.lastIdent.get(s.id) !== id.n) { this.lastIdent.set(s.id, id.n); if (t - id.at < 2) { this.mixer.hold('dj', 3.2); this.host.emit('radio.ident', { station: s.id, text: id.text }); } } }
    return res;
  }
  where(id) { const s = this.stations.get(id), t = this.host.time(); return s ? { station: id, step: stepAt(s, t), bar: Math.floor(stepAt(s, t) / 8) % Math.max(1, Math.ceil(loopSteps(s) / 8)), t: +t.toFixed(2) } : null; }
  exec(c) {
    switch (c.cmd) {
      case 'radio.state': return { ok: true, on: this.on, tuned: this.state.tuned, score: (this.scoreStation() || {}).id || null, audible: this.audible().map(a => ({ station: a.station.id, gain: a.gain, why: a.why })), mix: this.mixer.gains(), where: this.state.tuned ? this.where(this.state.tuned) : null };
      case 'radio.tune': return this.tune(c.station); case 'radio.next': return this.next();
      case 'radio.power': this.on = c.on === undefined ? !this.on : !!c.on; return { ok: true, on: this.on };
      case 'radio.where': { const w = this.where(c.station || this.state.tuned); return w ? { ok: true, ...w } : { ok: false, msg: 'No such station.' }; }
      case 'radio.duck': this.mixer.hold(c.why || 'test', c.seconds || 1); return { ok: true, mix: this.mixer.gains() };
      case 'radio.progress.reset': this.reset(); return { ok: true, msg: 'Radio tuning cleared. Stations are unchanged.' };
      default: return null;
    }
  }
}

// ---------- export ----------
export function exportPack(sets) { return { format: 'n0ise.station-pack', version: 1, stations: clone(sets.stations.list), cues: clone(sets.cues.list), mix: clone(sets.mix.list[0]) }; }
export function importPack(doc, sets) { if (!doc || doc.format !== 'n0ise.station-pack') return { ok: false, msg: 'Not a station pack.' }; if (doc.version > 1) return { ok: false, msg: 'This pack was made by a newer n0ise (version ' + doc.version + ').' };
  for (const [k, kind] of [['stations', 'station'], ['cues', 'cue']]) { const r = sets[k].exec({ cmd: kind + '.import', doc: { format: sets[k].format, version: 1, items: doc[k] || [] } }); if (!r.ok) return r; } return { ok: true, msg: 'Imported ' + doc.stations.length + ' stations and ' + doc.cues.length + ' cues.' }; }
const WAVE = { sine: p => Math.sin(2 * Math.PI * p), triangle: p => 4 * Math.abs(p - Math.floor(p + 0.5)) - 1, square: p => (p % 1 < 0.5 ? 0.6 : -0.6), sawtooth: p => 2 * (p - Math.floor(p + 0.5)) * 0.7 };
export function renderStation(s, seconds, sr = 22050) {
  const n = Math.floor(seconds * sr), out = new Float32Array(n), w = WAVE[s.timbre] || WAVE.sine, len = stepLen(s);
  for (let i = 0; i * len < seconds; i++) { const note = noteAt(s, i); if (!note) continue; const a = Math.floor(i * len * sr), d = Math.floor(note.dur * sr); for (const [hz, amp] of [[note.lead, 0.5], [note.bass, 0.4]]) { if (!hz) continue; for (let k = 0; k < d && a + k < n; k++) { const env = Math.min(1, k / (0.01 * sr)) * Math.exp(-3.2 * k / d); out[a + k] += w(hz * k / sr) * amp * env * s.gain; } } }
  for (let i = 0; i < n; i++) out[i] = Math.max(-1, Math.min(1, out[i])); return out;
}
export function toWav(f32, sr = 22050) {
  const b = new Uint8Array(44 + f32.length * 2), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + f32.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, f32.length * 2, true);
  for (let i = 0; i < f32.length; i++) v.setInt16(44 + i * 2, Math.round(f32[i] * 32767), true); return b;
}
