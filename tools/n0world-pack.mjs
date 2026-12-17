#!/usr/bin/env node
/* Package a world: node tools/n0world-pack.mjs world.json [out.n0world] [assetsDir]
   Validates first (and refuses a world that can't be built), then writes the same package the app saves (manifest, compressed world.json) with, if given, the files
   from assetsDir under assets/. Add --preview=picture.png to embed a preview. Version 1 doesn't use assets yet; they are kept for later versions and the app reports them as ignored. */
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {join,basename} from 'node:path';
import {validateWorld,LIMITS} from '../src/world-schema.js';
import {packWorld} from '../src/n0world-file.js';
const prev=process.argv.find(a=>a.startsWith('--preview=')),[,,inp,out0,assets]=process.argv.filter(a=>!a.startsWith('--preview='));
if(!inp){console.log('Usage: node tools/n0world-pack.mjs world.json [out.n0world] [assetsDir]');process.exit(2);}
const text=readFileSync(inp,'utf8'),v=validateWorld(text);
console.log(v.report.toText('Report for '+inp));
if(!v.ok){console.log('Not packed: fix the errors above first.');process.exit(1);}
const extras=[];
if(assets){const walk=(d,pre)=>{for(const n of readdirSync(d)){const p=join(d,n),st=statSync(p);if(st.isDirectory())walk(p,pre+n+'/');else{
  if(st.size>LIMITS.asset){console.log('Skipped '+p+': larger than '+LIMITS.asset/1048576+' MB.');continue;}
  if(!/^[A-Za-z0-9_.\/-]+$/.test(pre+n)){console.log('Skipped '+p+': file names use letters, numbers, - _ . only.');continue;}
  extras.push({name:'assets/'+pre+n,data:readFileSync(p),type:'application/octet-stream'});}}};walk(assets,'');}
const pv=prev?{bytes:readFileSync(prev.slice(10)),width:0,height:0}:null;
const {bytes}=await packWorld({doc:v.doc,title:v.doc.scene.name,stats:{objects:v.stats.instances,rules:v.stats.rules,lights:v.stats.lights,materials:v.stats.materials},preview:pv,thumb:pv,extras});
const out=out0||basename(inp).replace(/\.(json|n0world)$/,'')+'.pack.n0world';
writeFileSync(out,bytes);console.log('Wrote '+out+' ('+bytes.length+' bytes).');
