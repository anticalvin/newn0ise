// WASM size budget (CI): gzipped size of each committed module against its budget. Past ~3 MB gz the core module
// must split optional features into lazily loaded modules (MIGRATION.md). Run: node tools/engine/size.mjs
import fs from 'node:fs';import {gzipSync} from 'node:zlib';import {join} from 'node:path';
const root=join(import.meta.dirname,'../..'),KB=1024;
const B=[['assets/engine/n0engine_bg.wasm',3072],['assets/engine/gpu/n0engine_gpu_bg.wasm',3072]];
let bad=0;for(const [f,budget] of B){const b=fs.readFileSync(join(root,f)),gz=gzipSync(b,{level:9}).length/KB;const ok=gz<=budget;bad+=!ok;console.log(`${ok?'ok  ':'OVER'} ${f}  ${(b.length/KB).toFixed(0)} KB raw, ${gz.toFixed(0)} KB gz (budget ${budget} KB gz)`);}
process.exit(bad?1:0);
