// Node adapter for the same read-only comparison used by the 3D Model editor.
// Keep native SHA-256 speed and the established public CLI report/PNG bytes.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createModelDiff, renderModelComparisonPixels } from '../src/model/model-diff-core.js';
import { encodePNG } from '../src/model/png.js';
export { DIFF_MAX_CANONICAL_PART, DIFF_MAX_CANONICAL_TOTAL } from '../src/model/model-diff-core.js';
export const modelDiff=createModelDiff(createHash);
export function renderModelComparison(before,after,out,o={}){
  const {pixels,meta}=renderModelComparisonPixels(before,after,o);
  fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
  fs.writeFileSync(out,encodePNG(pixels,meta.width,meta.height,b=>zlib.deflateSync(b)));
  return {file:out,...meta};
}
