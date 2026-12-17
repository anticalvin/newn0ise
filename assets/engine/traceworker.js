/* Runs the Rust path tracer off the main thread. Messages in: {type:'start', w, h, passes, scene, env, lights, cam}.
   Messages out: {type:'progress', pass, rgba, w, h} about twice a second, then {type:'done', rgba, w, h, tris}. */
import init, {Tracer} from './trace/n0trace.js';

self.onmessage = async ({data}) => {
  if (data.type !== 'start') return;
  try {
    await init();
    const {w, h, passes, scene, env, lights, cam, exposure = 0} = data;
    const t = new Tracer(w, h);
    t.set_scene(scene.pos, scene.nrm, scene.tmat, scene.mats, scene.tcol);
    t.set_env(env); t.set_lights(lights); t.set_camera(cam);
    let lastPost = performance.now();
    for (let pass = 1; pass <= passes; pass++) {
      for (let y = 0; y < h; y += 24) { t.render_rows(y, Math.min(h, y + 24)); }
      t.finish_pass();
      const now = performance.now();
      if (pass < passes && now - lastPost > 500) {
        lastPost = now;
        const rgba = t.image(true, exposure);
        self.postMessage({type: 'progress', pass, rgba, w, h}, [rgba.buffer]);
        await new Promise(r => setTimeout(r, 0));   // let a Stop message through
      }
    }
    const rgba = t.image(true, exposure);
    self.postMessage({type: 'done', rgba, w, h, tris: t.triangles()}, [rgba.buffer]);
  } catch (e) {
    self.postMessage({type: 'error', message: String(e && e.message || e)});
  }
};
