/* Everything a program with its own three.js needs to build film scenes live and to trace them: bundled as assets/filmkit.js for Core. */
import init, {bake_material, material_colors, sky_map} from '../../assets/engine/trace/n0trace.js';
export {compile, bundle, gradeOf, KIT, PLACES, TIMES, WEATHER, LOOKS} from './film.js';
export {buildWorld, buildSky, shotCamera, meter} from './three.js';
export {gatherScene} from '../render-scene.js';
export {filmJob, trace} from './trace.js';
export {filmGuide, filmList} from '../../tools/film/guide.mjs';
let ready = null; export const engine = () => ready ||= init().then(() => ({bake: bake_material, colors: material_colors, sky: sky_map}));
