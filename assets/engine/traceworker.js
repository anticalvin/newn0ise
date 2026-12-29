/* Offline renderer worker (Rust path tracer, assets/engine/trace). Several of these run at once, each drawing its share of the rows;
   the first one then holds the whole picture and develops it again whenever the finish changes.
   in:  {type:'start', id, w, h, passes, seconds, bounces, stop, clamp, rows:[y0,y1,...], bundle, moving, cam, camMove, time, key, tone}
        {type:'exposure', ev}    brightness for the live view
        {type:'finish', grade}   the finish for the live view, so the colours do not change when the picture is done
        {type:'develop', parts:[{y0, data}], passes, w, h, grade, cut}   (first worker only; parts may be left out to change only the finish)
   out: {type:'meter', id, ev}  {type:'progress', id, pass, calm, parts:[{y0, rgba}]}  {type:'raw', id, passes, parts}  {type:'done', rgba, w, h, ms}  {type:'error', message} */
import init, {Tracer} from './trace/n0trace.js';

const NONE = new Float32Array(0);
let t = null, whole = null, W = 0, H = 0, run = 0, ev = null, look = null;
const yieldNow = () => new Promise(r => setTimeout(r, 0));

/* the same steps as src/film/load.js */
const place = (t, c, vel) => { t.set_rays(c.rays ?? 15); t.add_instances(c.mesh, c.m, c.look, vel); if (c.spin) t.set_spin(c.spin); };
const odd = (t, o) => { if (o) { t.set_clock(o.clock); t.set_delay(...o.delay); } };
function load(t, b, f) {
  t.clear(); t.set_materials(b.mats); for (const x of b.textures || []) t.add_texture(x.w, x.h, x.rgba, x.srgb);
  for (const m of b.meshes) t.add_mesh(m.pos, m.nrm, m.uv, m.col, m.mat);
  if (b.timeMap) t.set_clock_map(b.timeMap.w, b.timeMap.h, b.timeMap.d);
  for (const c of b.copies) place(t, c, NONE);
  t.set_lights(b.lights); if (f) { odd(t, f.odd); for (const c of f.copies) place(t, c, c.vel); t.set_lights(f.lights); }
  t.commit(); if (b.env) t.set_env(b.env); else t.set_atmosphere(b.sky); if (b.envMap) t.set_env_map(b.envMap.w, b.envMap.h, b.envMap.sharp, b.envMap.sw, b.envMap.sh, b.envMap.soft); t.set_fog(b.fog || NONE); if (b.print) t.set_light_screen(b.print);
}

self.onmessage = async ({data}) => {
  try {
    if (data.type === 'stop') run++;
    else if (data.type === 'exposure') ev = data.ev;
    else if (data.type === 'finish') look = new Float32Array(data.grade);
    else if (data.type === 'start') {
      const me = ++run, {w, h, passes, rows, bundle: b, id} = data, end = performance.now() + (data.seconds || 1e6) * 1000;
      await init(); ev = null; look = data.grade ? new Float32Array(data.grade) : null; whole?.free(); whole = null; t?.free(); t = new Tracer(w, h);
      load(t, b, data.moving); data.bundle = null;
      t.set_weather(b.wet || 0, b.lit ?? .3, data.time || 0, data.clamp || 0); t.set_max_bounces(data.bounces || 6);
      t.set_camera(data.cam); if (data.camMove) t.set_camera_motion(data.camMove); t.set_stop(data.stop || 0); t.set_rows(rows);
      const parts = f => { const o = []; for (let i = 0; i < rows.length; i += 2) o.push(f(rows[i], rows[i + 1])); return o; };
      let last = performance.now(), pass = 0;
      while (pass < passes) {
        for (let i = 0; i < rows.length; i += 2) {
          t.render_rows(rows[i], rows[i + 1]);
          /* a slow phone still answers Stop inside a pass */
          if (performance.now() - last > 900) { last = performance.now(); await yieldNow(); if (run !== me) return; }
        }
        t.finish_pass(); pass++;
        if (pass === 2 || (pass === 1 && passes === 1)) self.postMessage({type: 'meter', id, ev: data.key > 0 ? t.auto_exposure(data.key) : 0});
        const now = performance.now(), over = now > end || t.calm_share() >= 1;
        if (now - last > 400 || pass === passes || over) {
          last = now; await yieldNow(); if (run !== me) return;
          const out = ev === null ? [] : parts((y0, y1) => ({y0, rgba: look ? t.preview_graded(y0, y1, ev + look[0], look) : t.preview_rows(y0, y1, ev, data.tone ?? 0)}));
          self.postMessage({type: 'progress', id, pass, calm: t.calm_share(), parts: out}, out.map(p => p.rgba.buffer));
        }
        if (over) break;
      }
      const out = parts((y0, y1) => ({y0, data: t.band_data(y0, y1)})); t.free(); t = null;
      self.postMessage({type: 'raw', id, passes: pass, parts: out}, out.map(p => p.data.buffer));
    } else if (data.type === 'develop') {
      const t0 = performance.now(); await init();
      if (data.parts) { whole?.free(); W = data.w; H = data.h; whole = new Tracer(W, H); if (data.fog) whole.set_fog(data.fog); for (const p of data.parts) whole.put_band(p.y0, p.data); whole.set_samples(data.passes); data.parts = null; }
      const rgba = whole.grade(data.denoise !== false, new Float32Array(data.grade));
      if (data.cut) { const d = whole.depth_map(); for (let i = 0; i < d.length; i++) rgba[i * 4 + 3] = Math.round(255 * (1 - Math.min(1, d[i] / 1e9))); }
      self.postMessage({type: 'done', rgba, w: W, h: H, ms: performance.now() - t0, tag: data.tag}, [rgba.buffer]);
    }
  } catch (e) { self.postMessage({type: 'error', message: String(e && e.message || e)}); }
};
