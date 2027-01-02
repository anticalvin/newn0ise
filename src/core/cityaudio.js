// The sound of a living street, on Core's existing audio context and bus (FX): up to 8 positional engine voices on the nearest traffic (class-specific pitch, Doppler, distance),
// a distant-traffic / wind / birds-by-day / crickets-by-night bed that follows the hour, the weather and how many cars are around, crash sounds from
// world events, the player's own engine and tyre squeal, and an indoor low-pass for interiors. Recorded ambience and cabin detail layer over the pooled dynamic, positional engine voices; procedural fallbacks remain available.
// What the numbers should be lives in city/audiomap.js (tested in node); this file only wires them to Web Audio. Needs a user gesture to start, like all browser audio.
import { assignVoices, engineHz, voiceGain, ambience, indoorFilter, gearRpm, cabinMix, suiteShelter, storeShelter, suiteBed, engineLoad, accelerationRecording } from './city/audiomap.js';
import { EngineVoice } from './city/engine-voice.js';
import { RecordedLoop, RECORDINGS, ENGINE_RECORDINGS, cabinRecording, cabinWeather } from './city/recorded-loop.js';
import { HANDLING } from './handling.js';

export class CityAudio {
  constructor(app, geo) { this.a = app; this.geo = geo; this.v = []; this.held = new Map(); this.stats = { voices: 0, active: 0, crashes: 0, bed: null, indoor: 0 }; this.built = false; this.indoorTarget = 0; this.indoor = 0; this.shelter = 0; this.hornT = 0; this.chirpT = 0; this.bound = null; this.off = null; }
  get ctx() { const fx = this.a.fx; return fx && fx.sound && fx.audio && fx.audio.state === 'running' ? fx.audio : null; }
  noise(c) { if (this._nb) return this._nb; const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = (Math.random() * 2 - 1) * 0.5 + l * 6; } return (this._nb = b); }
  layer(c, type, f, q) { const s = c.createBufferSource(); s.buffer = this.noise(c); s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(); return { s, fl, g }; }
  build(c) {
    this.out = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.out.connect(this.lp); this.lp.connect(this.a.fx.out);
    this.bed = { traffic: this.layer(c, 'lowpass', 420, 0.5), wind: this.layer(c, 'lowpass', 260, 0.5) };
    this.recorded = this.makeRecordings();
    this.squeal = this.layer(c, 'bandpass', 1800, 6); this.squeal.g.disconnect(); this.squeal.g.connect(this.a.fx.out);
    // Insects are a soft, band-limited rustle, not a sustained 4.3 kHz whistle.
    // The low-frequency pulse MUST modulate an intermediate gain: Web Audio adds
    // connected signals to AudioParam automation, so modulating the final gain
    // would leak a loud sound even when the day/night envelope is zero.
    const cr = this.layer(c, 'bandpass', 1150, 0.6), pulse = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    cr.fl.disconnect(); cr.fl.connect(pulse); pulse.connect(cr.g);
    pulse.gain.value = 0.6; lfo.frequency.value = 17; lg.gain.value = 0.4;
    lfo.connect(lg); lg.connect(pulse.gain); lfo.start(); this.crickets = cr.g;
    for (let i = 0; i < 8; i++) {
      const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createPanner();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; try { p.panningModel = 'HRTF'; } catch { p.panningModel = 'equalpower'; } p.distanceModel = 'linear'; p.refDistance = 1; p.maxDistance = 1e4; p.rolloffFactor = 0;   // distance handled by voiceGain, so the numbers stay testable
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(p); p.connect(this.out); o1.start(); o2.start(); this.v.push({ o1, o2, f, g, p, id: null });
    }
    this.stats.voices = this.v.length; this.built = true;
  }
  makeRecordings() {
    return { street: new RecordedLoop(RECORDINGS.traffic, 1.6), wind: new RecordedLoop(RECORDINGS.wind, 4), engine: new RecordedLoop(RECORDINGS.engine) };
  }
  /* the interiors slice calls this: 0 outdoors .. 1 inside, eased over about 0.4 s */
  setIndoor(x) { this.indoorTarget = Math.max(0, Math.min(1, x)); }
  bind() {
    const ev = this.geo.sim.events; if (this.bound === ev) return; if (this.off) this.off(); this.bound = ev;
    this.off = ev.on(e => { const c = this.ctx; if (!c || (e.kind !== 'crash' && e.kind !== 'shot')) return; const g = this.geo, pos = { x: e.x - g.origin.x, y: g.heightAt(e.x, e.z) + 1, z: e.z - g.origin.z };
      this.a.fx.play(e.kind === 'shot' ? 'rock' : e.strength > 0.55 ? 'rock' : 'thud', Math.min(1, 0.4 + e.strength), pos); this.stats.crashes++; });
  }
  chirp(c, t) { const o = c.createOscillator(), g = c.createGain(), f0 = 950 + Math.random() * 450; o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.45, t + 0.07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.004, t + 0.01); g.gain.linearRampToValueAtTime(0, t + 0.11); const p = c.createStereoPanner ? c.createStereoPanner() : null; o.connect(g); if (p) { p.pan.value = Math.random() * 2 - 1; g.connect(p); p.connect(this.out); } else g.connect(this.out); o.start(t); o.stop(t + 0.14); }
  update(dt) {
    const c = this.ctx, geo = this.geo; if (!c || !geo.ready) { this.pause(); return; }
    if (!this.built) this.build(c); this.bind(); const t = c.currentTime, cam = this.a.camera, ox = geo.origin.x, oz = geo.origin.z;
    // listener at the camera
    const L = c.listener, f = this._f || (this._f = new cam.position.constructor()), u = this._u || (this._u = new cam.position.constructor()); f.set(0, 0, -1).applyQuaternion(cam.quaternion); u.set(0, 1, 0).applyQuaternion(cam.quaternion);
    if (L.positionX) { L.positionX.value = cam.position.x; L.positionY.value = cam.position.y; L.positionZ.value = cam.position.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; }
    else { L.setPosition(cam.position.x, cam.position.y, cam.position.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
    // inside the streamed shop's footprint: muffle the street (the same frame the store collision uses)
    this.indoorTarget = Math.max(storeShelter(geo), suiteShelter(geo));
    // indoor filter
    this.indoor += (this.indoorTarget - this.indoor) * (1 - Math.exp(-dt * 6)); const inf = indoorFilter(this.indoor), mix = cabinMix(geo.radio?.priority?.()); this.lp.frequency.setTargetAtTime(inf.cutoff, t, 0.05); this.out.gain.setTargetAtTime(inf.gain * mix.street, t, 0.12); this.stats.indoor = +this.indoor.toFixed(2);
    // Separate outdoor bed fade. Do not attenuate the shared FX bus or TV.
    this.shelter += (this.indoorTarget - this.shelter) * (1 - Math.exp(-dt * 9));
    // voices on the nearest cars
    const cars = [], cx = cam.position.x + ox, cz = cam.position.z + oz;
    for (const a of geo.sim.actors.values()) { if (a.kind !== 'car' || (a.tier !== 'near' && a.tier !== 'medium')) continue; let d = Math.hypot(a.x - cx, a.z - cz); if (geo.home && d < 95) d = Math.hypot(d, geo.walker.y - geo.heightAt(a.x, a.z)); if (d < 95) cars.push({ a, id: a.id, d }); }
    const pick = assignVoices(cars, this.held, this.v.length), picked = new Set(pick), free = this.v.filter(v => !picked.has(v.id));
    this.held = new Map(); let active = 0;
    for (const id of pick) {
      const rec = cars.find(c => c.id === id), a = rec.a; let vo = this.v.find(v => v.id === id); if (!vo) { vo = free.pop(); if (!vo) continue; vo.id = id; vo.o1.frequency.cancelScheduledValues(t); }
      this.held.set(id, vo);
      const cls = geo.sim.look(a) ? a.vc : 'sedan', vx = Math.sin(a.yaw) * (a.v || 0), vz = Math.cos(a.yaw) * (a.v || 0), dx = a.x - cx, dz = a.z - cz, d = rec.d || 1, rv = (vx * dx + vz * dz) / d;   // + when moving away from you
      const hz = engineHz(cls, a.v || 0, rv), gain = voiceGain(cls, a.v || 0, rec.d);
      vo.o1.frequency.setTargetAtTime(hz, t, 0.06); vo.o2.frequency.setTargetAtTime(hz * 0.5, t, 0.06); vo.f.frequency.setTargetAtTime(280 + (a.v || 0) * 40, t, 0.08); vo.g.gain.setTargetAtTime(gain, t, 0.08);
      vo.p.positionX.setTargetAtTime(a.x - ox, t, 0.05); vo.p.positionY.setTargetAtTime(geo.heightAt(a.x, a.z) + 0.8, t, 0.05); vo.p.positionZ.setTargetAtTime(a.z - oz, t, 0.05); active++;
    }
    for (const vo of this.v) if (!this.held.has(vo.id)) { vo.id = null; vo.g.gain.setTargetAtTime(0, t, 0.1); }
    this.stats.active = active;
    // bed
    const S = geo.sim.stats, hour = this.a.env.p.time, wind = this.a.env.p.wind != null ? this.a.env.p.wind : 0.3, am = suiteBed(ambience(hour, S.cars, wind), this.shelter); this.stats.bed = am;
    const rec = this.recorded, windLevel = am.wind * cabinWeather(geo.driving), trafficLevel = am.traffic * (geo.driving ? .65 : 1);
    this.bed.traffic.g.gain.setTargetAtTime(rec ? rec.street.mix(c, this.out, trafficLevel, 1, .5) : trafficLevel, t, 0.5);
    this.bed.wind.g.gain.setTargetAtTime(rec ? rec.wind.mix(c, this.out, windLevel, 1, .5) : windLevel, t, 0.5); this.crickets.gain.setTargetAtTime(am.crickets * 0.006, t, geo.home ? 0.2 : 1);
    this.chirpT -= dt; if (am.birds > 0.12 && this.chirpT <= 0) { this.chirp(c, t + 0.01); this.chirpT = 2.5 + Math.random() * 4 / am.birds; }
    // the player's own engine and tyres
    const car = geo.car, fx = this.a.fx;
    if (geo.driving && !car.off && !car.pedal) {
      const hv = car.handling(), top = 46 * hv.topSpeed, gr = gearRpm(car.speed, top), cls = car.clsId; this.stats.gear = gr.gear;
      const detail = cabinRecording(gr.rpm, mix.engine);
      rec?.engine.mix(c, fx.out, detail.level, detail.rate);
      const load=engineLoad(car), texture=accelerationRecording(cls,gr.rpm,load,mix.engine);
      const bank=this.acceleration ||= new Map();
      // No fetch or audio allocation for an unloaded class until the player
      // accelerates. A failed decode keeps the full procedural engine.
      let sample=bank.get(texture.family);
      if(texture.level>.001&&!sample){sample=new RecordedLoop(ENGINE_RECORDINGS[texture.family]);bank.set(texture.family,sample);}
      for(const [family,layer] of bank)if(family!==texture.family)layer.mute(.09);
      if(sample)sample.mix(c,fx.out,texture.level,texture.rate,.09);
      const recorded=sample?.state==='ready'?texture.envelope:0;
      (this.motor ||= new EngineVoice()).set(c,fx.out,gr.rpm,load,texture.pitch,mix.engine*(1-.30*recorded),texture.cylinders);
      this.stats.acceleration={family:texture.family,load,recorded:sample?.state||'idle',rate:texture.rate};
      const sq = Math.min(0.5, Math.max(0, car.slip - 0.1) * 1.4) * (Math.abs(car.speed) > 3 ? 1 : 0); this.squeal.g.gain.setTargetAtTime(sq * 0.16 * mix.tyres, t, 0.05); this.squeal.fl.frequency.setTargetAtTime(1500 + Math.abs(car.speed) * 18, t, 0.1);
    } else { this.motor?.off(); rec?.engine.mute(); for(const layer of this.acceleration?.values()||[])layer.mute(); this.squeal.g.gain.setTargetAtTime(0, t, 0.1); }
    if (rec) { const R = this.stats.recorded ||= {}; R.street = rec.street.state; R.wind = rec.wind.state; R.engine = rec.engine.state; }
  }
  // Called even while simulation is paused/muted. Do not require fx.sound to
  // be true: otherwise a previously created looping graph would never fade.
  pause() { const fx = this.a.fx, c = fx?.audio; if (!c) return; const t = c.currentTime; if (this.built) { this.out.gain.setTargetAtTime(0, t, 0.08); this.squeal.g.gain.setTargetAtTime(0, t, 0.08); } this.motor?.off(); for(const layer of this.acceleration?.values()||[])layer.mute(); if (this.recorded) for (const rec of Object.values(this.recorded)) rec.mute(); if (fx.eng) fx.engine(false); }
  stop() { if (this.off) this.off(); this.off = null; this.bound = null; this.pause(); if (this.recorded) for (const rec of Object.values(this.recorded)) rec.drop(); for(const layer of this.acceleration?.values()||[])layer.drop();this.acceleration?.clear();this.motor?.drop(); }
}
