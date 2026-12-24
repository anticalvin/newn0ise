// Builds the offline renderer: node tools/engine/build-trace.mjs
//   engine/crates/n0-trace -> assets/engine/trace/n0trace.js + n0trace_bg.wasm
// Separate from the main engine build so rendering never changes the committed engine binaries. Needs rustup (stable + wasm32-unknown-unknown),
// wasm-bindgen-cli 0.2.130 and optionally binaryen's wasm-opt. The outputs are committed.
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'../..'),eng=path.join(root,'engine'),out=path.join(root,'assets/engine/trace');
const env={...process.env,RUSTFLAGS:'-C target-feature=+simd128',PATH:['/opt/homebrew/opt/rustup/bin','/opt/homebrew/bin',process.env.HOME+'/.cargo/bin',process.env.PATH].join(':')};
const run=(c,a,o={})=>execFileSync(c,a,{stdio:'inherit',env,...o});
run('cargo',['build','--release','--locked','--target','wasm32-unknown-unknown','-p','n0-trace'],{cwd:eng});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
run('wasm-bindgen',['--target','web','--no-typescript','--out-name','n0trace','--out-dir',out,path.join(eng,'target/wasm32-unknown-unknown/release/n0_trace.wasm')]);
const wasm=path.join(out,'n0trace_bg.wasm'),before=fs.statSync(wasm).size;
try{run('wasm-opt',['-O3','--enable-bulk-memory','--enable-sign-ext','--enable-nontrapping-float-to-int','--enable-mutable-globals','--enable-reference-types','--enable-multivalue','--enable-simd','-o',wasm,wasm]);}catch(e){console.log('wasm-opt not available, keeping the unoptimised module');}
console.log('n0trace wasm',before,'->',fs.statSync(wasm).size,'bytes');
