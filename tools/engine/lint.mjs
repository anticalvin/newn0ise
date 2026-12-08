// Rust gate for engine/: cargo fmt --check, clippy -D warnings (native crates + the wasm crates for wasm32). Run: node tools/engine/lint.mjs
import {execFileSync} from 'node:child_process';import {join} from 'node:path';
const cwd=join(import.meta.dirname,'../../engine'),env={...process.env,PATH:['/opt/homebrew/opt/rustup/bin',process.env.HOME+'/.cargo/bin',process.env.PATH].join(':')};
const run=a=>{console.log('$ cargo '+a.join(' '));execFileSync('cargo',a,{cwd,env,stdio:'inherit'});};
run(['fmt','--all','--','--check']);
run(['clippy','--locked','-p','n0-math','-p','n0-assets','-p','n0-scene','-p','n0-engine','--all-targets','--','-D','warnings']);
run(['clippy','--locked','-p','n0-wasm','-p','n0-render','--target','wasm32-unknown-unknown','--all-features','--','-D','warnings']);
console.log('engine lint: ok');
