// Reproducible neck rest-mesh test. Reads actual packed geometry and the real builder's weighting methods.
// node tools/neck-shaper-test.mjs [repo] [alternate-shapers-js]
// This isolates the two shapers, does not render/export or alter saved looks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const R=resolve(process.argv[2]||fileURLToPath(new URL('..',import.meta.url))), A=R+'/assets/human/';
const text=f=>readFileSync(R+'/'+f,'utf8'), M=JSON.parse(readFileSync(A+'human.json','utf8')), H=text('src/human.js'), I=text('src/identity.js'), G=process.argv[3]?readFileSync(process.argv[3],'utf8'):text('src/shapers.js'), PSET=text('ui/mzanzi-presets.js');
const bind=(s,name,ctx={})=>Function(...Object.keys(ctx),s.replace(/^export /gm,'')+'\nreturn '+name)(...Object.values(ctx));
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const {DEFAULT,anatomyBase,weights,ageFromYears}=bind(cut(H,'const clamp=','/* procedural options')+cut(H,'const ageW=','/* pose presets')+cut(H,'export function anatomyBase','export async function createHuman')+cut(H,'  function weights(','  /* ---- skeleton'), '({DEFAULT,anatomyBase,weights,ageFromYears})',{man:M});
const identityBase=bind(I,'identityBase');const shapers=bind(G,'applyShapers'); const presets=bind(PSET,'MZANZI_PRESETS');
for(const d of [...M.detail]){const L=d.files.filter(f=>/\/l-/.test(f[0])),R=d.files.filter(f=>/\/r-/.test(f[0]));if(L.length&&R.length)M.detail.push({...d,id:d.id+'@L',files:L},{...d,id:d.id+'@R',files:R});}
const Tail=new Map(M.detail.map(d=>[d.id.slice(d.id.indexOf('/')+1),d.id]));
const bin=readFileSync(A+'human.bin'), p0=new Float32Array(bin.buffer,bin.byteOffset+M.base,M.nv*3), vmap=new Uint16Array(bin.buffer,bin.byteOffset+M.vmap,M.n), bi=new Map(M.bones.map((b,i)=>[b.n,i]));
const avg=(P,list)=>{const v=[0,0,0]; for(const i of list){for(let j=0;j<3;j++)v[j]+=P[3*i+j]/list.length;}return v;};
function compose(W){const p=new Float32Array(p0);for(const [n,w] of W){let b=readFileSync(A+'t/'+n.replace(/\//g,'~')+'.bin'),k=M.targets[n].k,off=2*(k+(k%2));for(let i=0;i<k;i++){const v=b.readUInt16LE(2*i)*3;for(let j=0;j<3;j++)p[v+j]+=w*M.sc*b.readInt16LE(off+(i*3+j)*2);}}return p;}
function shape(s,add={},noAnat=false){const S=structuredClone({...DEFAULT,...s}), a=anatomyBase(S)||{};for(const [k,v] of Object.entries(noAnat===true?{}:a))S.detail[k]=(S.detail[k]||0)+v;for(const [t,v] of Object.entries(identityBase(S))){const k=Tail.get(t);if(k)S.detail[k]=Math.max(-1.6,Math.min(1.6,(S.detail[k]||0)+v));}
for(const [k,v] of Object.entries(add))S.detail[k]=(S.detail[k]||0)+v; for(const k in S.detail)if(k.startsWith('sh/')&&noAnat==='macro')delete S.detail[k];
const stature=p=>{let mi=Infinity,ma=-Infinity;for(let i=0;i<M.nvBody;i++){mi=Math.min(mi,p[3*i+1]);ma=Math.max(ma,p[3*i+1]);}return (ma-mi)*.1;};
let lo=0,hi=1;for(let i=0;i<20;i++){S.height=(lo+hi)/2;let h=stature(compose(weights(S)));if(h<S.stature/100)lo=S.height;else hi=S.height;}
const p=compose(weights(S));shapers(p,S.detail,{avg:l=>avg(p,l),bones:M.bones,boneIdx:bi,nvBody:M.nvBody});return p;
}
const skinI=new Uint8Array(bin.buffer,bin.byteOffset+M.skinI,M.n*4),skinW=new Uint8Array(bin.buffer,bin.byteOffset+M.skinW,M.n*4);
const vertexI=new Map();for(let n=0;n<M.n;n++)if(!vertexI.has(vmap[n]))vertexI.set(vmap[n],n);
const age=ageFromYears;
const looks={defaultMale:{},Jules:presets.Jules,Sienna:presets.Sienna,
heavy:{gender:1,weight:.85,muscle:.8,stature:185,ident:'Strong'},
lean:{gender:1,weight:.15,muscle:.2,stature:180,ident:'Lean'},
smallAdult:{gender:0,weight:.15,muscle:.1,stature:145,age:age(22)},
older:{gender:1,weight:.9,muscle:.3,stature:160,age:age(71)},
teen:{gender:0,age:age(16),stature:145},
extreme:{gender:1,weight:.99,muscle:1,age:.5,stature:200,detail:{'neck/neck-scale-vert-decr-incr':-1.5,'neck/neck-scale-depth-decr-incr':1.4,'neck/neck-scale-horiz-decr-incr':1.4}}};
function region(i){const n=vertexI.get(i);if(n==null)return '';let k=0;for(let j=1;j<4;j++)if(skinW[4*n+j]>skinW[4*n+k])k=j;return M.bones[skinI[4*n+k]].n;}
function report(p,q){const o={headJawCount:0,headJawMaximumMm:0,shoulderCount:0,neckCount:0,neckMaximumMm:0,maxMm:0};
 for(let i=0;i<M.nvBody;i++){
   const d=100*Math.hypot(...[0,1,2].map(k=>q[i*3+k]-p[i*3+k]));
   assert.ok(Number.isFinite(d),'finite mesh');
   if(d<.00001)continue;
   const name=region(i);
   o.maxMm=Math.max(o.maxMm,d);
   if(name==='head'||name==='jaw'||/^risorius/.test(name)){o.headJawCount++;o.headJawMaximumMm=Math.max(o.headJawMaximumMm,d);}
   if(/^(clavicle|shoulder)/.test(name))o.shoulderCount++;
   if(/^neck/.test(name)){o.neckCount++;o.neckMaximumMm=Math.max(o.neckMaximumMm,d);}
 }
 for(const k in o)if(k.endsWith('Mm'))o[k]=+o[k].toFixed(4);return o;
}
function apply(p,detail){const q=new Float32Array(p);shapers(q,detail,{avg:l=>avg(q,l),bones:M.bones,boneIdx:bi,nvBody:M.nvBody});return q;}
const failures=[],out={};for(const [name,s] of Object.entries(looks)){
 const p=shape(s,{},true),a=anatomyBase({...DEFAULT,...s})||{},t=a['sh/trapezius@L']||0,apple=a['sh/adams-apple']||0;
 const trap=(v)=>({'sh/trapezius@L':v,'sh/trapezius@R':v});
 // Compare complete default anatomy, including other procedural shapers, against the same stack with only these two removed.
 const q=shape(s,{},'macro'), all={...a}, without={...a}; delete without['sh/trapezius@L']; delete without['sh/trapezius@R']; delete without['sh/adams-apple'];
 const rows={fullStack:report(apply(q,without),apply(q,all)),trap:report(p,apply(p,trap(t))),apple:report(p,apply(p,{'sh/adams-apple':apple})),
 manualPositive:report(p,apply(p,trap(.8))),manualNegative:report(p,apply(p,trap(-.6))),
 manualApplePositive:report(p,apply(p,{'sh/adams-apple':.8})),manualAppleNegative:report(p,apply(p,{'sh/adams-apple':-.6}))};
 out[name]=rows;
 for(const [k,o] of Object.entries(rows)){if(o.headJawMaximumMm>.0001)failures.push(name+' '+k+' head/jaw drift '+o.headJawMaximumMm+'mm');}
 if(t>0&&rows.trap.shoulderCount===0)failures.push(name+' no shoulder movement');
 if(apple>0&&rows.apple.neckCount===0&&name!=='extreme')failures.push(name+' no neck movement');
}
console.log(JSON.stringify(out,null,2));
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
