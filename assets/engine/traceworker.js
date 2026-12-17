/* Offline renderer worker (Rust path tracer, assets/engine/trace). Several of these run at once, each drawing its share of the rows.
   in:  {type:'start', id, w, h, passes, chunks:[[y0,y1]...], scene, env, lights, cam, exposure}
        {type:'finish', parts:[{y0, data}], post:{...}, exposure}      (sent to the worker that finishes the picture)
   out: {type:'progress', id, pass, parts:[{y0, rgba}]}   {type:'raw', id, parts:[{y0, data}]}   {type:'done', rgba, w, h, tris}   {type:'error', message} */
import init, {Tracer} from './trace/n0trace.js';

let t = null, W = 0, H = 0, tris = 0, run = 0;
const yieldNow = () => new Promise(r => setTimeout(r, 0));

self.onmessage = async ({data}) => {
  try {
    if (data.type === 'stop') { run++; return; }
    if (data.type === 'start') {
      const me = ++run;
      await init();
      const {w, h, passes, chunks, scene, env, lights, cam, exposure = 0, id} = data;
      W = w; H = h;
      t = new Tracer(w, h);
      t.set_scene(scene.pos, scene.nrm, scene.tmat, scene.mats, scene.tcol);
      t.set_env(env); t.set_lights(lights); t.set_camera(cam);
      tris = t.triangles();
      let last = performance.now();
      for (let pass = 1; pass <= passes; pass++) {
        for (const [y0, y1] of chunks) {
          t.render_rows(y0, y1);
          if (run !== me) return;
        }
        t.finish_pass();
        const now = performance.now();
        if (now - last > 450 || pass === passes) {
          last = now;
          const parts = chunks.map(([y0, y1]) => ({y0, rgba: t.preview_rows(y0, y1, exposure)}));
          self.postMessage({type: 'progress', id, pass, parts}, parts.map(p => p.rgba.buffer));
          await yieldNow();
          if (run !== me) return;
        }
      }
      if (id !== 0) {
        const parts = chunks.map(([y0, y1]) => ({y0, data: t.band_data(y0, y1)}));
        self.postMessage({type: 'raw', id, parts}, parts.map(p => p.data.buffer));
      } else self.postMessage({type: 'raw', id, parts: []});
    } else if (data.type === 'finish') {
      for (const p of data.parts) t.put_band(p.y0, p.data);
      const po = data.post || {};
      const rgba = t.image_fx(true, data.exposure || 0, po.bloom || 0, po.vignette || 0, po.grain || 0, po.contrast || 1, po.saturation || 1);
      self.postMessage({type: 'done', rgba, w: W, h: H, tris}, [rgba.buffer]);
    }
  } catch (e) {
    self.postMessage({type: 'error', message: String(e && e.message || e)});
  }
};
