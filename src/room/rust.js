// The room's bridge to the Rust engine (assets/engine). Everything here is optional: if WebAssembly, the module or WebGPU is
// missing, `rr.ambient` stays null and `rr.gpu` is 'unavailable', and the room keeps its JavaScript paths.
//   - CPU module (n0engine_bg.wasm, ~120 KB gzip): N0Ambient = dust drift + ray-vs-box hit testing
//   - GPU module (gpu/n0engine_gpu*.wasm): same exports plus N0Frame, the wgpu renderer. Loaded only when the user opts in and WebGPU passes the feature test.
// The glue is imported by URL, so none of it is inside the room bundle.
const base = new URL('./engine/', import.meta.url);
export const rr = {state: 'off', ambient: null, mem: null, mod: null, gpu: 'off', gpuError: null, error: null, adapter: null, ms: 0};
const qs = () => new URLSearchParams(location.search);

/** Reliable WebGPU feature test: the API exists AND an adapter comes back within a short time. Resolves true/false, never throws. */
let detect = null;
export const webgpuUsable = (timeout = 8000) => detect || (detect = detectWebgpu(timeout));
async function detectWebgpu(timeout) {
  try {
    if (typeof navigator === 'undefined' || !navigator.gpu || typeof navigator.gpu.requestAdapter !== 'function') { rr.gpuError = 'navigator.gpu is missing'; return false; }
    if (qs().get('gpu') === '0') { rr.gpuError = 'turned off with ?gpu=0'; return false; }
    const a = await Promise.race([navigator.gpu.requestAdapter(), new Promise(r => setTimeout(() => r(null), timeout))]);
    if (!a) rr.gpuError = 'no WebGPU adapter within ' + timeout + ' ms';
    return !!a;
  } catch (e) { rr.gpuError = String(e && e.message || e); return false; }
}
/** Has the user asked for the Rust renderer? `?gpu=1` or the splash toggle (saved in localStorage). */
export function wantsGpu() {
  const q = qs().get('gpu'); if (q === '0') return false; if (q === '1') return true;
  try { return localStorage.getItem('n0ise-gpu') === '1'; } catch (e) { return false; }
}
let pending = null;
/** Load the CPU module (or the GPU module when `gpu` is true; it contains the CPU kernels too). Idempotent. */
export function loadRust(gpu = false) {
  if (pending && (!gpu || rr.gpu === 'ready')) return pending;
  if (pending && gpu) return (pending = pending.then(() => loadGpu()));
  return (pending = (async () => {
    const t0 = performance.now();
    try {
      if (typeof WebAssembly !== 'object' || qs().get('rust') === '0') { rr.state = 'unavailable'; rr.error = 'disabled'; return rr; }
      rr.state = 'loading';
      const mod = await import(/* @vite-ignore */ new URL('n0engine.js', base).href);
      const out = await mod.default({module_or_path: new URL('n0engine_bg.wasm', base)});
      rr.mod = mod; rr.mem = out.memory; rr.state = 'ready'; rr.ms = performance.now() - t0;
    } catch (e) { rr.state = 'unavailable'; rr.error = String(e && e.message || e); }
    if (gpu) await loadGpu();
    return rr;
  })());
}
async function loadGpu() {
  if (rr.gpu === 'ready' || rr.gpu === 'unavailable') return rr;
  rr.gpu = 'loading';
  try {
    if (!(await webgpuUsable())) throw new Error('WebGPU not available');
    const mod = await import(/* @vite-ignore */ new URL('gpu/n0engine_gpu.js', base).href);
    await mod.default({module_or_path: new URL('gpu/n0engine_gpu_bg.wasm', base)});
    if (!mod.N0Frame) throw new Error('this build has no N0Frame');
    rr.gpuMod = mod; rr.gpu = 'ready';
  } catch (e) { rr.gpu = 'unavailable'; rr.gpuError = String(e && e.message || e); }
  return rr;
}
/** The ambient kernel object, or null. `mem` stays valid only until the WASM memory grows, so views are rebuilt every use. */
export function makeAmbient(count, seed, min, max, floorY, respawnY) {
  if (rr.state !== 'ready' || !rr.mod || !rr.mod.N0Ambient) return null;
  try { return new rr.mod.N0Ambient(count, seed, new Float32Array(min), new Float32Array(max), floorY, respawnY); } catch (e) { rr.error = String(e && e.message || e); return null; }
}
export const view = (ptr, n, T = Float32Array) => new T(rr.mem.buffer, ptr, n);
/** Room animation kernel (lava lamp, blinds, drawer, keyboard). Returns null when the engine is missing. */
export function makeAnim(phase, speed) {
  if (rr.state !== 'ready' || !rr.mod || !rr.mod.N0RoomAnim) return null;
  try { return new rr.mod.N0RoomAnim(new Float32Array(phase), new Float32Array(speed)); } catch (e) { rr.error = String(e && e.message || e); return null; }
}
