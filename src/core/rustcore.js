// Bridge to the Rust engine (engine/, built to assets/engine/*.wasm by tools/engine/build.mjs).
// Everything here degrades to the original JavaScript: if WebAssembly or the .wasm file is unavailable `rust.ok` stays false and
// every caller keeps its JS path (terrain.js, nature.js). Hot data never crosses by value: kernels write into buffers that live in
// WebAssembly memory and JS copies out of a typed-array view once.
import init, { N0Engine } from '../../assets/engine/n0engine.js';

export const PRESETS = ['coast', 'blank', 'city', 'desert', 'highlands'];
export const rust = {
  ok: false, error: null, version: null, wasmBytes: 0, initMs: 0, eng: null, mem: null,
  gpu: null, gpuError: null, gpuCaps: null, gpuState: 'off',      // off | loading | ready | unavailable
  calls: 0,
  stats: new Float64Array(9),
  /** One call per rendered frame. */
  frame(ms) { if (this.ok && ms > 0 && ms < 1000) return this.eng.frame(ms); return 0; },
  /** Frame statistics from the Rust ring buffer: fps, avg, median, p95, p99, max (ms), samples, kernel ms, kernel calls. */
  summary() {
    if (!this.ok) return null; const s = this.stats; this.eng.stats_into(s);
    return { fps: +s[0].toFixed(1), avgMs: +s[1].toFixed(2), medianMs: +s[2].toFixed(2), p95Ms: +s[3].toFixed(2), p99Ms: +s[4].toFixed(2), maxMs: +s[5].toFixed(2), samples: s[6], kernelMs: +s[7].toFixed(2), kernelCalls: s[8] };
  },
  /** Time a kernel and report it to the engine so totals sit next to frame stats. */
  timed(fn) { const t = performance.now(); try { return fn(); } finally { this.eng.record_kernel(performance.now() - t); this.calls++; } },
  f32(ptr, len) { return new Float32Array(this.mem.buffer, ptr, len); },
  u8(ptr, len) { return new Uint8Array(this.mem.buffer, ptr, len); },

  /** Fill `h` (and `paint` for biomes) from a seed. Returns false when Rust is unavailable or failed, so the caller runs its JS generator. */
  generateTerrain(seed, preset, h, paint) {
    if (!this.ok) return false; const id = PRESETS.indexOf(preset); if (id < 0) return false;
    try {
      this.timed(() => this.eng.terrain_generate(seed | 0, id));
      h.set(this.f32(this.eng.terrain_h_ptr(), this.eng.terrain_h_len()));
      if (id >= 2) paint.set(this.u8(this.eng.terrain_paint_ptr(), this.eng.terrain_paint_len())); else paint.fill(0);
      return true;
    } catch (e) { this.fail(e); return false; }
  },
  /** Grass instances straight into the InstancedMesh arrays. Returns the instance count, or -1 to ask for the JS path. */
  scatterGrass(seed, blank, h, paint, max, mats, cols) {
    if (!this.ok) return -1;
    try {
      const n = this.timed(() => this.eng.scatter_grass(seed | 0, !!blank, h, paint, max));
      mats.set(this.f32(this.eng.grass_mats_ptr(), n * 16)); cols.set(this.f32(this.eng.grass_cols_ptr(), n * 3)); return n;
    } catch (e) { this.fail(e); return -1; }
  },
  /** Sparse height delta (same bytes the JS packer made). Returns null to ask for the JS path. */
  deltaEncode(h, base) { if (!this.ok) return null; try { return this.timed(() => this.eng.delta_encode(h, base)); } catch (e) { this.fail(e); return null; } },
  deltaApply(bytes, h) { if (!this.ok) return -1; try { return this.timed(() => this.eng.delta_apply(bytes, h)); } catch (e) { this.fail(e); return -1; } },
  /** Thermal erosion on the CPU kernel, in place. */
  erodeCpu(h, iterations, talus) { if (!this.ok) return false; try { this.timed(() => this.eng.erode_cpu(h, iterations, talus)); return true; } catch (e) { this.fail(e); return false; } },
  /** Thermal erosion on the GPU (one upload, all iterations in one submission, one readback). Resolves to {ms, gpuMs} or null. */
  async erodeGpu(h, iterations, talus) {
    if (this.gpuState !== 'ready') return null; const t = performance.now();
    try { const out = await this.gpu.erode(h, iterations, talus); h.set(out); return { ms: performance.now() - t, gpuMs: this.gpu.last_gpu_ms() }; }
    catch (e) { this.gpuError = String(e?.message || e); this.gpuState = 'unavailable'; return null; }
  },
  fail(e) { this.error = String(e?.message || e); console.warn('[n0 engine]', this.error); try { this.eng.clear_error(); } catch (_) { /* ignore */ } },
  info() {
    return { rust: this.ok, version: this.version, wasmKB: Math.round(this.wasmBytes / 1024), error: this.error, gpu: this.gpuState, gpuError: this.gpuError, gpuAdapter: this.gpuCaps ? (this.gpuCaps.name.trim() || 'adapter') + ' (' + this.gpuCaps.backend + ')' : null, initMs: +this.initMs.toFixed(1), wasmMemKB: this.mem ? this.mem.buffer.byteLength >> 10 : 0, ...(this.summary() || {}) };
  },
};

const base = new URL('./engine/', import.meta.url);
/** Load and instantiate the CPU module. Never throws: failure leaves `rust.ok` false. */
export async function initRust() {
  if (rust.ok) return rust;
  const t0 = performance.now();
  try {
    if (typeof WebAssembly !== 'object' || new URLSearchParams(location.search).get('rust') === '0') { rust.error = 'disabled'; return rust; }
    const url = new URL('n0engine_bg.wasm', base), res = await fetch(url);
    if (!res.ok) throw new Error('engine wasm ' + res.status);
    const buf = await res.arrayBuffer(); rust.wasmBytes = buf.byteLength;
    const out = await init({ module_or_path: buf });
    rust.mem = out.memory; rust.eng = new N0Engine(); rust.version = N0Engine.version(); rust.ok = true; rust.initMs = performance.now() - t0;
  } catch (e) { rust.error = String(e?.message || e); }
  return rust;
}
/** Load the WebGPU module in the background (adapter, device, kernel pipelines). Safe to call when WebGPU is missing. */
export async function initGpu() {
  if (rust.gpuState !== 'off') return rust.gpu;
  if (typeof navigator === 'undefined' || !navigator.gpu || new URLSearchParams(location.search).get('gpu') === '0') { rust.gpuState = 'unavailable'; rust.gpuError = 'WebGPU not available'; return null; }
  rust.gpuState = 'loading';
  try {
    const mod = await import(/* @vite-ignore */ new URL('gpu/n0engine_gpu.js', base).href);
    await mod.default({ module_or_path: new URL('gpu/n0engine_gpu_bg.wasm', base) });
    rust.gpu = await mod.N0Gpu.create(); rust.gpuCaps = JSON.parse(rust.gpu.caps_json()); rust.gpuState = 'ready';
  } catch (e) { rust.gpuState = 'unavailable'; rust.gpuError = String(e?.message || e); }
  return rust.gpu;
}
