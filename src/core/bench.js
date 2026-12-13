// ?bench=1: a fixed, repeatable flythrough of whatever scene is open (open-world city or horde), recording frame time
// percentiles, draw calls, triangles, GPU ms (WebGL timer query where the browser has it), JS heap and WASM memory.
// The camera path is a function of time only, so before/after runs see the same frames. Result: window.__bench (tools/bench.mjs saves it).
export class Bench {
  constructor(app, rust, { seconds = 20, warm = 4 } = {}) {
    this.a = app; this.rust = rust; this.seconds = seconds; this.warm = warm; this.t = 0; this.frames = []; this.calls = []; this.tris = []; this.gpu = [];
    this.last = 0; this.done = false; window.__bench = { running: true };
    const gl = app.renderer.getContext(); this.gl = gl; this.tq = gl.getExtension && gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = null; this.pending = [];
  }
  /* called every frame just before render: drives the camera along the fixed path, then measures */
  drive(dt, cam) {
    if (this.done) return; this.t += dt; const now = performance.now(), u = Math.max(0, this.t - this.warm) / this.seconds, g = this.a.geo;
    if (g && g.active && g.walker && this.routeStep(g, dt)) { /* street route drove the walker */ }
    else if (g && g.active && g.walker) { if (this.x0 === undefined) { this.x0 = g.walker.x; this.z0 = g.walker.z; } g.walker.x = this.x0 + u * 600; g.walker.z = this.z0 + Math.sin(u * 6.283) * 120; }   // 600 m street run with a weave
    else if (this.a.cam) { this.a.cam.yaw = 1.2 + u * 6.283; this.a.cam.pitch = 0.28 + Math.sin(u * 12.57) * 0.12; }   // one full orbit with a pitch bob
    if (this.t > this.warm) {
      if (this.last) this.frames.push(now - this.last);
      if (this.a.rs && this.a.rs.f) { const r = this.a.rs.info(); this.calls.push(r.drawCalls); this.tris.push(r.triangles); if (r.gpuMs != null && r.frames !== this.lastRsF) { this.gpu.push(r.gpuMs); this.lastRsF = r.frames; } }
      else { const i = this.a.renderer.info.render; this.calls.push(i.calls); this.tris.push(i.triangles); this.timer(); }
    }
    this.last = now;
    if (this.t > this.warm + this.seconds) this.finish();
  }
  /* Street-following walk: ?bench=N&route=long-street follows data/world/za/capetown/bench-route.json (tools/world/bench_route.mjs, the OSM
     "Long Street" ways stitched into one polyline) at constant speed, facing along it. The clock starts when the world has arrived at the start. */
  routeStep(g, dt) {
    if (new URLSearchParams(location.search).get('route') !== 'long-street') return false;
    if (this.rs === undefined) { this.rs = 0; fetch('data/world/za/capetown/bench-route.json').then(r => r.json()).then(j => { this.route = j; this.rs = 1; }).catch(() => { this.rs = -1; }); }
    if (this.rs === -1) return false;
    if (this.rs === 0) { this.t = 0; return true; }
    const R = this.route.pts;
    if (this.rs === 1) { if (!g.ready) { this.t = 0; return true; } g.exec({ cmd: 'world.goto', x: R[0][0], z: R[0][1] }, this.a.core); this.rs = 2; this.t = 0; this.settle = 0; return true; }
    if (this.rs === 2) { this.t = 0; if (!g.ready) { this.settle = 0; return true; } if (++this.settle < 90) return true; this.rs = 3; this.t = 0; return true; }   // arrived: let tiles and ground settle for 90 frames
    const u = Math.min(0.9999, Math.max(0, this.t - this.warm) / this.seconds), f = u * (R.length - 1), i = Math.floor(f), k = f - i, a = R[i], b = R[i + 1];
    g.walker.x = a[0] + (b[0] - a[0]) * k; g.walker.z = a[1] + (b[1] - a[1]) * k; g.walker.vx = g.walker.vz = 0; g.walker.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return true;
  }
  timer() {
    const gl = this.gl, ext = this.tq; if (!ext) return;
    if (this.q) { gl.endQuery(ext.TIME_ELAPSED_EXT); this.pending.push(this.q); this.q = null; }
    for (let k = this.pending.length - 1; k >= 0; k--) { const q = this.pending[k]; if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) this.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); this.pending.splice(k, 1); } }
    if (this.pending.length < 4) { this.q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, this.q); }
  }
  finish() {
    if (this.q && this.tq) { this.gl.endQuery(this.tq.TIME_ELAPSED_EXT); this.q = null; }
    this.done = true; const s = a => [...a].sort((x, y) => x - y), pc = (a, q) => { a = s(a); return a.length ? +a[Math.min(a.length - 1, Math.round((a.length - 1) * q))].toFixed(2) : null; };
    const r = this.rust && this.rust.info ? this.rust.info() : {};
    window.__bench = {
      running: false, scene: new URLSearchParams(location.search).get('start') || 'core', seconds: this.seconds, frames: this.frames.length,
      p50: pc(this.frames, 0.5), p95: pc(this.frames, 0.95), p99: pc(this.frames, 0.99), max: pc(this.frames, 1),
      drawCalls: { p50: pc(this.calls, 0.5), max: pc(this.calls, 1) }, triangles: { p50: pc(this.tris, 0.5), max: pc(this.tris, 1) },
      gpuMs: this.gpu.length ? { p50: pc(this.gpu, 0.5), p95: pc(this.gpu, 0.95), n: this.gpu.length } : null,
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, wasmMemKB: r.wasmMemKB ?? null,
      engine: { rust: r.rust ?? false, gpu: r.gpu ?? null, rustFrame: { p50: r.medianMs ?? null, p95: r.p95Ms ?? null, p99: r.p99Ms ?? null } },
      renderer: this.a.rs && this.a.rs.f ? 'rust-webgpu' : 'three-webgl', rs: this.a.rs ? this.a.rs.info() : (this.a.rsError ? { error: this.a.rsError } : null), pixelRatio: this.a.renderer.getPixelRatio(), size: [innerWidth, innerHeight], ua: navigator.userAgent,
    };
  }
}
