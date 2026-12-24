/* The material baker from the renderer's wasm, in Node: real pictures for GLB files. */
import {readFileSync} from 'node:fs';
import init, {bake_material, material_colors} from '../../assets/engine/trace/n0trace.js';
let ready = null;
export const baker = async () => { await (ready ||= init({module_or_path: readFileSync(new URL('../../assets/engine/trace/n0trace_bg.wasm', import.meta.url))})); return {bake: bake_material, colors: material_colors}; };
