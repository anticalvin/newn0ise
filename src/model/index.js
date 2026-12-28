// n0ise modeling kit: the public face. Script text in, parts and a report out. No DOM, no three.js (see three.js for the bridge).
//   import { evaluate, toGLB, formatReport } from './src/model/index.js';
//   const r = evaluate('box(2, 1, 1) | cut(cyl(0.2, 2))');   // r.ok, r.parts[{name, mesh, bbox}], r.materials, r.report, r.errors[{line, col, message, hint}]
export { evaluate, functionTable, parseColor, DEFAULT_MATERIAL } from './eval.js';
export { ScriptError, parse } from './lang.js';
export { lintParts, formatReport } from './lint.js';
export { toGLB, toSTL, toOBJ, renderGeometry } from './export.js';
export { EXAMPLES } from './examples.js';
export { P5_EXAMPLES } from './p5examples.js';
export { analyze, bbox, volume, area } from './geom.js';
export { selectFaces, selectEdges, FACE_SELECTORS, EDGE_SELECTORS } from './select.js';
export { model, check } from './agent.js';
export { renderSheet, blueprintSVG, encodePNG } from './render.js';
export { PARTS, SCENES, REGISTRY } from './parts.js';

export { recipeParameters, rewriteRecipeParameters, RECIPE_PARAMETER_LIMIT } from './recipe-parameters.js';
