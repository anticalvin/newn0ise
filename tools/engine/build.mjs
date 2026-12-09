// Builds the Rust engine to WebAssembly: node tools/engine/build.mjs
//   engine/crates/n0-wasm  ->  assets/engine/n0engine.js + n0engine_bg.wasm        (CPU kernels, loaded by every Core page)
//                          ->  assets/engine/gpu/n0engine_gpu.js + ..._bg.wasm     (adds wgpu / WebGPU, loaded lazily when navigator.gpu exists)
// Needs rustup (stable + wasm32-unknown-unknown), wasm-bindgen-cli 0.2.130 (matches Cargo.toml) and binaryen's wasm-opt.
// The outputs are committed, so `node tools/build.mjs` and GitHub Pages never need a Rust toolchain.
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'../..'),eng=path.join(root,'engine'),out=path.join(root,'assets/engine');
const env={...process.env,PATH:['/opt/homebrew/opt/rustup/bin','/opt/homebrew/bin',process.env.HOME+'/.cargo/bin',process.env.PATH].join(':')};
const run=(c,a,o={})=>execFileSync(c,a,{stdio:'inherit',env,...o});
const skipOpt=process.argv.includes('--no-opt');
for(const [name,features,dir] of [['n0engine',[],out],['n0engine_gpu',['--features','gpu'],path.join(out,'gpu')]]){
  run('cargo',['build','--release','--locked','--target','wasm32-unknown-unknown','-p','n0-wasm',...features],{cwd:eng});
  const keep=['voxelworker.js','displaceworker.js'].map(f=>[f,path.join(dir,f)]).filter(([,p])=>fs.existsSync(p)).map(([f,p])=>[f,fs.readFileSync(p)]);   // hand-written files that live beside the generated ones
  fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});for(const [f,b] of keep)fs.writeFileSync(path.join(dir,f),b);
  run('wasm-bindgen',['--target','web','--no-typescript','--out-name',name,'--out-dir',dir,path.join(eng,'target/wasm32-unknown-unknown/release/n0_wasm.wasm')]);
  const wasm=path.join(dir,name+'_bg.wasm');const before=fs.statSync(wasm).size;
  if(!skipOpt)run('wasm-opt',['-O3','--enable-bulk-memory','--enable-sign-ext','--enable-nontrapping-float-to-int','--enable-mutable-globals','--enable-reference-types','--enable-multivalue','-o',wasm,wasm]);
  console.log(name,'wasm',before,'->',fs.statSync(wasm).size,'bytes');
}
// Only the CPU module's gpu sibling lives in a subfolder; keep the wasm-bindgen glue free of absolute paths.
