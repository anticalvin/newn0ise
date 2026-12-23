// Bridge to the Rust engine (engine/, built to assets/engine/*.wasm by tools/engine/build.mjs).
// Everything here degrades to the original JavaScript: if WebAssembly or the .wasm file is unavailable `rust.ok` stays false and
// every caller keeps its JS path (terrain.js, nature.js). Hot data never crosses by value: kernels write into buffers that live in
// WebAssembly memory and JS copies out of a typed-array view once.
import { plainProjection } from './depth.js';
import init, { N0Engine, N0Voxel, fracture_box } from '../../assets/engine/n0engine.js';

export const PRESETS = ['coast', 'blank', 'city', 'desert', 'highlands'];
export const rust = {
  ok: false, error: null, version: null, wasmBytes: 0, initMs: 0, eng: null, mem: null,
  mod: null, view: null, viewCanvas: null, viewError: null, viewVer: { h: -1, p: -1, g: -1 }, viewStats: new Float64Array(4), vp: new Float32Array(16),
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
  /** Studio: mesh to signed-distance grid (src/sdf/grid.js opts.rustGrid). Returns a fresh Float32Array or null to use the JS query. */
  sdfGrid(positions, indices, { min, cell, dims, watertight, shell }) {
    if (!this.ok) return null;
    try { const total = this.timed(() => this.eng.sdf_grid(positions, indices, Float64Array.from(min), cell, Uint32Array.from(dims), !!watertight, shell)); return this.f32(this.eng.sdf_ptr(), total).slice(); }
    catch (e) { this.fail(e); return null; }
  },
  /** Thermal erosion on the CPU kernel, in place. */
  erodeCpu(h, iterations, talus) { if (!this.ok) return false; try { this.timed(() => this.eng.erode_cpu(h, iterations, talus)); return true; } catch (e) { this.fail(e); return false; } },
  /** Thermal erosion on the GPU (one upload, all iterations in one submission, one readback). Resolves to {ms, gpuMs} or null. */
  async erodeGpu(h, iterations, talus) {
    if (this.gpuState !== 'ready') return null; const t = performance.now();
    try { const out = await this.gpu.erode(h, iterations, talus); h.set(out); return { ms: performance.now() - t, gpuMs: this.gpu.last_gpu_ms() }; }
    catch (e) { this.gpuError = String(e?.message || e); this.gpuState = 'unavailable'; return null; }
  },
  /** Rust WebGPU scene view (terrain, sea, grass) in a corner canvas. Approximated: not the three.js look, no entities or sky. */
  async startView() {
    if (this.view) return true;
    if (this.gpuState === 'off') await initGpu(); for (let i = 0; i < 80 && this.gpuState === 'loading'; i++) await new Promise(r => setTimeout(r, 100));
    if (this.gpuState !== 'ready' || !this.mod.N0View) { this.viewError = this.gpuError || 'WebGPU module not ready'; return false; }
    const c = document.createElement('canvas'); c.id = 'rustview'; c.setAttribute('aria-label', 'Rust WebGPU view');
    c.style.cssText = 'position:fixed;right:8px;bottom:8px;width:44vw;max-width:520px;z-index:8;pointer-events:none;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.25)';
    this.sizeCanvas(c); document.body.appendChild(c);
    try { this.view = await this.mod.N0View.create(c); this.viewCanvas = c; this.viewVer = { h: -1, p: -1, g: -1 }; this.viewError = null; return true; }
    catch (e) { c.remove(); this.viewError = String(e?.message || e); return false; }
  },
  sizeCanvas(c) { const w = Math.min(innerWidth * 0.44, 520), dpr = Math.min(devicePixelRatio || 1, 2); c.style.aspectRatio = innerWidth + ' / ' + innerHeight; c.width = Math.max(2, Math.round(w * dpr)); c.height = Math.max(2, Math.round(w * dpr * innerHeight / innerWidth)); },
  stopView() { if (!this.view) return; this.viewCanvas.remove(); try { this.view.free(); } catch (_) { /* ignore */ } this.view = this.viewCanvas = null; },
  /** One call per frame while the view is on: uploads only what changed, then one render call with the camera matrix. */
  drawView(camera, terrain, grass, waterLevel, time) {
    const v = this.view; if (!v) return;
    try {
      const c = this.viewCanvas, w = Math.min(innerWidth * 0.44, 520), dpr = Math.min(devicePixelRatio || 1, 2), W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(w * dpr * innerHeight / innerWidth));
      if (c.width !== W || c.height !== H) { this.sizeCanvas(c); v.resize(c.width, c.height); }
      const ver = this.viewVer;
      if (ver.h !== terrain.hTex.version) { v.upload_heights(terrain.h); ver.h = terrain.hTex.version; }
      if (ver.p !== terrain.pTex.version) { v.upload_paint(terrain.paint); ver.p = terrain.pTex.version; }
      const gm = grass.mesh.instanceMatrix; if (ver.g !== gm.version + ':' + grass.mesh.count) { v.upload_grass(gm.array, grass.mesh.instanceColor.array, grass.mesh.count); ver.g = gm.version + ':' + grass.mesh.count; }
      const a = plainProjection(camera).elements, b = camera.matrixWorldInverse.elements, o = this.vp;   // vp = projection * view, column-major
      for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) o[col * 4 + row] = a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
      const p = camera.position; v.render(o, p.x, p.y, p.z, time, waterLevel);
    } catch (e) { this.viewError = String(e?.message || e); this.stopView(); }
  },
  viewInfo() { if (!this.view) return { on: false, error: this.viewError }; this.view.stats_into(this.viewStats); const s = this.viewStats; return { on: true, adapter: this.view.adapter(), drawCalls: s[0], triangles: s[1], gpuMs: s[2] < 0 ? null : +s[2].toFixed(3), frames: s[3] }; },
  fail(e) { this.error = String(e?.message || e); console.warn('[n0 engine]', this.error); try { this.eng.clear_error(); } catch (_) { /* ignore */ } },
  info() {
    return { rust: this.ok, version: this.version, wasmKB: Math.round(this.wasmBytes / 1024), error: this.error, gpu: this.gpuState, gpuError: this.gpuError, gpuAdapter: this.gpuCaps ? (this.gpuCaps.name.trim() || 'adapter') + ' (' + this.gpuCaps.backend + ')' : null, initMs: +this.initMs.toFixed(1), wasmMemKB: this.mem ? this.mem.buffer.byteLength >> 10 : 0, view: this.viewInfo(), ...(this.summary() || {}) };
  },
};

const base = new URL(globalThis.__N0_PLAYER__ ? './assets/engine/' : './engine/', import.meta.url); rust.engineURL = base;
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
    rust.mem = out.memory; rust.Voxel = N0Voxel; rust.fractureBox = fracture_box; rust.eng = new N0Engine(); rust.version = N0Engine.version(); rust.ok = true; rust.initMs = performance.now() - t0;
  } catch (e) { rust.error = String(e?.message || e); }
  return rust;
}
/** Load the WebGPU module in the background (adapter, device, kernel pipelines). Safe to call when WebGPU is missing. */
export async function initGpu() {
  if (rust.gpuState !== 'off') return rust.gpu;
  if (typeof navigator === 'undefined' || !navigator.gpu || new URLSearchParams(location.search).get('gpu') === '0') { rust.gpuState = 'unavailable'; rust.gpuError = 'WebGPU not available'; return null; }
  rust.gpuState = 'loading';
  try {
    const mod = await import(/* @vite-ignore */ new URL('gpu/n0engine_gpu.js', base).href); rust.mod = mod;
    await mod.default({ module_or_path: new URL('gpu/n0engine_gpu_bg.wasm', base) });
    rust.gpu = await mod.N0Gpu.create(); rust.gpuCaps = JSON.parse(rust.gpu.caps_json()); rust.gpuState = 'ready';
  } catch (e) { rust.gpuState = 'unavailable'; rust.gpuError = String(e?.message || e); }
  return rust.gpu;
}
