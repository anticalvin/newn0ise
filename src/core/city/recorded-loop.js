// Optional, local, licensed field recordings. No external service at runtime.
// An existing procedural bed remains active until decode succeeds. The sample
// and fallback then exchange gain, without stacking both indefinitely.
export const RECORDINGS = Object.freeze(Object.fromEntries(
  ['rain', 'wind', 'traffic', 'engine'].map(name => [name, 'assets/core/recordings/' + name + '.mp3'])
));
export const ENGINE_RECORDINGS = Object.freeze(Object.fromEntries(
  ['saloon','sports','bakkie','van'].map(name => [name,'assets/core/recordings/accel-'+name+'.mp3'])
));
export const RECORDING_FILES = Object.freeze([...Object.values(RECORDINGS),...Object.values(ENGINE_RECORDINGS)]);

export class RecordedLoop {
  constructor(url, scale = 1, options = {}) {
    this.url = url; this.scale = scale; this.fetcher = options.fetcher || ((url, options) => fetch(url, options));
    this.state = 'idle'; this.generation = 0; this.ctx = null; this.source = null; this.gain = null; this.out = null;
  }
  load(c, out) {
    if (this.state !== 'idle' || typeof c.decodeAudioData !== 'function') return;
    this.ctx = c; this.out = out; this.state = 'loading'; const generation = ++this.generation;
    const controller = this.controller = new AbortController();
    // No audio context is created here. No fetch until an already user-enabled
    // context is running and this layer actually has an audible target.
    this.pending = Promise.resolve().then(() => this.fetcher(this.url, { signal: controller.signal })).then(r => {
      if (!r.ok) throw Error('recording unavailable'); return r.arrayBuffer();
    }).then(bytes => c.decodeAudioData(bytes)).then(buffer => {
      if (generation !== this.generation) return;
      if (c.state === 'closed' || !buffer || !(buffer.duration > .25)) throw Error('invalid recording');
      const source = c.createBufferSource(), gain = c.createGain();
      source.buffer = buffer; source.loop = true; gain.gain.value = 0;
      source.connect(gain); gain.connect(out); source.start();
      this.source = source; this.gain = gain; this.state = 'ready';
    }).catch(() => {
      if (generation === this.generation) this.state = 'unavailable';
    });
  }
  // Returns the procedural remainder, allowing the caller to preserve its
  // existing graph until the real sample is ready. Both gains ease together.
  mix(c, out, level, rate = 1, fade = .3) {
    if (this.ctx && (this.ctx !== c || this.out !== out)) this.drop();
    level = Math.max(0, Math.min(1, Number(level) || 0));
    if (level > 0 && c.state === 'running') this.load(c, out);
    const ready = this.state === 'ready';
    if (ready) {
      this.gain.gain.setTargetAtTime(c.state === 'running' ? level * this.scale : 0, c.currentTime, fade);
      this.source.playbackRate.setTargetAtTime(Math.max(.5, Math.min(2, Number(rate) || 1)), c.currentTime, .1);
    }
    return ready ? 0 : level;
  }
  mute(fade = .12) {
    if (this.gain) this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, fade);
  }
  drop() {
    ++this.generation; this.controller?.abort(); this.controller = null; this.state = 'idle'; this.pending = null;
    if (this.source) { try { this.source.stop(); } catch { /* already stopped */ } this.source.disconnect(); }
    this.gain?.disconnect(); this.source = this.gain = this.ctx = this.out = null;
  }
}

// Cabin recording is a low-level texture, not the live RPM engine generator.
// At high revs taper away instead of pitching a recording of an idle into
// an implausible high-load engine. Retain the existing gear and engine voices.
export function cabinRecording(rpm, priority = 1) {
  const x = Math.max(0, Math.min(1, Number(rpm) || 0));
  return { level: .085 * (1 - x * .85) * Math.max(0, Math.min(1, priority)), rate: .9 + .95 * x };
}
export function cabinWeather(driving) { return driving ? .42 : 1; }
