/* {"id":"back","film":"scene.json" or {...}, "shot":"hero"} inside an "n0 make" recipe: the shot is rendered first, then used as a picture step. */
import {resolve, dirname} from 'node:path';
import {open} from './cli.mjs';
import {Renderer, png} from './render.mjs';
export async function filmSteps(recipe, file, pictures, log = () => {}) {
  if (!Array.isArray(recipe?.steps)) return recipe; const steps = [];
  for (const [i, s] of recipe.steps.entries()) {
    if (s?.film === undefined) { steps.push(s); continue; }
    const {film: src, shot, quality = 'standard', at, width, passes, ...rest} = s, from = typeof src === 'string' ? resolve(dirname(resolve(file)), src) : src, {film} = await open(from, {}, log), pick = shot === undefined ? film.shots[0] : film.shots.find((q, k) => q.name === shot || k + 1 === +shot);
    if (!pick) throw Object.assign(Error(`steps[${i}]: there is no shot "${shot}". Shots: ${film.shots.map(q => q.name).join(', ')}.`), {design: true});
    log(`film ${film.name}, ${pick.name}`); const r = new Renderer(film); try { const p = await r.still(pick, {quality, time: at, width, passes}), key = `film:${i}`; pictures[key] = `data:image/png;base64,${Buffer.from(png(p.rgba, p.w, p.h)).toString('base64')}`; steps.push({...rest, picture: key}); } finally { await r.close(); }
  }
  return {...recipe, steps};
}
