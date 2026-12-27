// Diagnostic for the audited source (main 0a55d1c1). No rendering or DOM required.
// node character-beard-style-probe.mjs /path/to/newn0ise [--enforce]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const root=resolve(process.argv.slice(2).find(x=>!x.startsWith('--')) || '.');
const figure=readFileSync(resolve(root,'src/figure.js'),'utf-8');
const {BEARDS,BEARD_BY_ID,faceDensityAt}=await import(pathToFileURL(resolve(root,'src/hairgen.js')));
const line=needle=>figure.split('\n').find(s=>s.includes(needle));
const styleLine=line("tiles(p,'Beard',");
const colorLine=line("sw(p,'Beard colour',");
assert.ok(styleLine&&colorLine,'source changed: update selector for actual callbacks');
let styleChange,colorChange;const log=[];
const H={S:{hair:{color:'#3b2417'},beard:{style:'b:full',color:'#3b2417'}},groom:()=>({update(force){log.push(['groom',force]);return Promise.resolve()}}),skinLayers:{schedule(ms){log.push(['skin',ms])}}};
const context={H,p:{},BEARDS,none:{id:'none'},HT:()=>null,HAIRC:[],head(){},tiles(_p,_label,_choices,_get,set){styleChange=set},sw(_p,_label,_choices,_get,set){colorChange=set},touch(){},save(){log.push(['save'])},bump(){log.push(['render'])}};
runInNewContext(styleLine,context);runInNewContext(colorLine,context);
const examples=[];
async function invoke(label,fn){
 log.length=0;fn();await Promise.resolve();
 examples.push({label,style:H.S.beard.style,calls:structuredClone(log),skinInvalidations:log.filter(x=>x[0]==='skin').length});
}
await invoke('full → none',()=>styleChange('none'));
await invoke('none → short',()=>styleChange('b:short'));
await invoke('short color',()=>colorChange('#111111'));
await invoke('short → none',()=>styleChange('none'));
// The shader's real procedural face-density function has nonzero masks on a beard style.
const maskSamples=Object.fromEntries(['stubble','short','full'].map(id=>{
 const vals=[];for(let y=-2.2;y<=-.2;y+=.1)for(let x=0;x<=1.4;x+=.1)for(let z=-.8;z<=1.5;z+=.1)vals.push(faceDensityAt(BEARD_BY_ID[id],x,y,z));
 return [id,{positive:vals.filter(v=>v>.01).length,total:vals.length,max:Math.max(...vals)}];
}));
assert.equal(examples[0].style,'none');assert.equal(examples[3].style,'none');
assert.ok(Object.values(maskSamples).every(s=>s.positive>0&&s.max>0));
console.log(JSON.stringify({scope:'real UI callback isolated with mocked groom/skin calls; actual density samples; not a rendered texture test',examples,maskSamples},null,2));
if(process.argv.includes('--enforce'))assert.ok(examples.every(x=>x.skinInvalidations>0),'every beard transition invalidates the cached skin layer (or update this fixture to verify the replacement shared invalidation API)');
