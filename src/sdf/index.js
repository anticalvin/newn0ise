/* n0sdf: signed-distance-field modelling. Plain-JSON recipes of smooth-blended primitives, evaluated, meshed (surface nets) and
   turned into GLSL. No dependencies, pure ESM, runs in a Worker, in Node and in the page. MIT.
   Public formulas for distance functions and the smooth minimum are by Inigo Quilez (https://iquilezles.org/articles/distfunctions/). */
export { VERSION, LIMITS, PRIMS, OPS, SdfError, normalize, compile, evalAt, gradient, boundsOf, lipschitz, stripHidden, colliderBoxes, smin, smax, vnoise, eulerMatrix } from './eval.js';
export { mesh, bakeRecipe, hashMesh, volumeOf, isWatertight, LimitError } from './mesh.js';
export { glslMap, shaderChunk, previewShaders, HELPERS } from './glsl.js';
export { fieldFromGrid, gridFromMesh, combineFields } from './grid.js';
export { STARTER } from './presets.js';
export { walkNodes, resolve, pathStr, outline, editRecipe, analyze, pickPart, leafField } from './tools.js';
export { PARTS, MATERIALS, describeParts, expandNode } from './parts.js';
