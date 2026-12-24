/* Puts a compiled film into a Tracer (assets/engine/trace). Shared by the terminal and the page. */
const NONE = new Float32Array(0);
export function load(t, b) {
  t.clear(); t.set_materials(b.mats); for (const x of b.textures || []) t.add_texture(x.w, x.h, x.rgba, x.srgb);
  for (const m of b.meshes) t.add_mesh(m.pos, m.nrm, m.uv, m.col, m.mat);
  copies(t, b.copies, null); t.set_lights(b.lights); b.env ? t.set_env(b.env) : t.set_atmosphere(b.sky); if (b.envMap) t.set_env_map(b.envMap.w, b.envMap.h, b.envMap.sharp, b.envMap.sw, b.envMap.sh, b.envMap.soft); t.set_fog(b.fog || NONE);
}
/* f: {copies, lights} from film.at(time), or null when nothing moves */
export function copies(t, still, f) { t.clear_instances(); for (const c of still) t.add_instances(c.mesh, c.m, c.look, NONE); if (f) { for (const c of f.copies) t.add_instances(c.mesh, c.m, c.look, c.vel); t.set_lights(f.lights); } t.commit(); }
