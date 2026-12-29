/* Puts a compiled film into a Tracer (assets/engine/trace). Shared by the terminal and the page. */
const NONE = new Float32Array(0);
const place = (t, c, vel) => { t.set_rays(c.rays ?? 15); t.add_instances(c.mesh, c.m, c.look, vel); if (c.spin) t.set_spin(c.spin); };
const odd = (t, o) => { if (o) { t.set_clock(o.clock); t.set_delay(...o.delay); } };
export function load(t, b) {
  t.clear(); t.set_materials(b.mats); for (const x of b.textures || []) t.add_texture(x.w, x.h, x.rgba, x.srgb);
  for (const m of b.meshes) t.add_mesh(m.pos, m.nrm, m.uv, m.col, m.mat);
  if (b.timeMap) t.set_clock_map(b.timeMap.w, b.timeMap.h, b.timeMap.d);
  copies(t, b.copies, null); if (b.print) t.set_light_screen(b.print); t.set_lights(b.lights); b.env ? t.set_env(b.env) : t.set_atmosphere(b.sky); if (b.envMap) t.set_env_map(b.envMap.w, b.envMap.h, b.envMap.sharp, b.envMap.sw, b.envMap.sh, b.envMap.soft); t.set_fog(b.fog || NONE);
}
/* f: {copies, lights} from film.at(time), or null when nothing moves */
export function copies(t, still, f) { t.clear_instances(); for (const c of still) place(t, c, NONE); if (f) { odd(t, f.odd); for (const c of f.copies) place(t, c, c.vel); t.set_lights(f.lights); } t.commit(); }
