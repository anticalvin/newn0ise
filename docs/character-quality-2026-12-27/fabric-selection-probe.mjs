// Isolated native Fabric panel DOM regression, no user state or network.
// node probe.mjs /repo [chromium]
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const figure=read('src/figure.js'),human=read('src/human.js'),prints=read('src/prints.js');
function slice(s,a,b){let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b].join(' -> '));return s.slice(i,j);}
const dom=slice(figure,'const $=s=>document.querySelector(s);','\n',); // native selector
const el=slice(figure,'const el=(t,c,x)=>','\n');
const chips=slice(figure,'function chips(p,label,list,get,set)','\nconst head=');
const slider=slice(figure,'function slider(p,label,get,set','\nconst PSEL=');
const show=slice(figure,'function show(i,keep)','\nTN.forEach');
const head='const head=(p,t)=>p.appendChild(el(\'h3\',\'\',t));';
const panel=slice(figure,"    head(p,'Fabric');","    head(p,'Logo or graphic');");
const fabrics=slice(human,'  const FABRICS=','\n  const normCache=');
const printDefs=slice(prints,'export const PRINTS=',';\n').replace('export ','')+';';
const script=`
${dom}
${el}
${head}
${chips}
${slider}
${fabrics}
${printDefs}
let FS=null,tab=3;const TN=['Body','Face','Hair','Clothes','Pose','Saved'];
let H={S:{mat:{}},FABRICS,applyMaterials(){calls.push(structuredClone(this.S.mat));},apply(){return Promise.resolve();}};
let calls=[],saved=[],rebuilds=0;
function touch(){} function save(){saved.push(structuredClone(H.S.mat));}function bump(){}function writeLook(){}function frame(){}
const PANEL=document.querySelector('#panel');
const TABS=TN.map(()=>()=>{});let selection='top';
${show}
const rows=[];
const initial={top:{fabric:'cotton',rough:.7},bottom:{fabric:'denim',rough:.8},outer:{fabric:'wool',rough:.65},suit:{fabric:'silk',rough:.3},shoes:{fabric:'leather',rough:.48}};
const slotLabels={Top:'top',Bottom:'bottom',Outerwear:'outer',Outfit:'suit',Shoes:'shoes'};
function row(label){return [...PANEL.querySelectorAll('.row')].find(r=>r.firstElementChild?.textContent===label);}
function click(label,name){const b=[...row(label).querySelectorAll('button')].find(e=>e.textContent===name);if(!b)throw Error(label+' '+name);b.click();}
function selected(label){return [...row(label).querySelectorAll('button[aria-pressed=true]')].map(b=>b.textContent).join(',');}
function changes(before,after){return Object.keys(initial).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]));}
async function run(mode){
 const baseline=mode==='native';const body=baseline?${JSON.stringify(panel)}:${JSON.stringify(panel.replace("let fs='top';","let fs=selection;").replace("fs=SL[n];show(3,true);","selection=fs=SL[n];show(3,true);"))};
 TABS[3]=p=>{rebuilds++;eval(body);};
 for(const [label,slot] of Object.entries(slotLabels)){
 H.S.mat=structuredClone(initial);calls=[];saved=[];selection='top';rebuilds=0;
 show(3,true);click('Garment',label);
 const visibleAfterSelection=selected('Garment'),fabricAfterSelection=selected('Fabric');
 click('Fabric','satin');
 const fabricChanged=changes(initial,H.S.mat),fabricTarget=calls.at(-1);
 // Native Print click rebuilds panel: verify focus and subsequent control ownership.
 click('Print','Shweshwe');
 const afterPrintSelection=selected('Garment'),printTarget=calls.at(-1),printOwners=Object.keys(initial).filter(k=>H.S.mat[k].print==='shweshwe');
 const beforeRough=structuredClone(H.S.mat);
 const rough=PANEL.querySelector('[aria-label="Roughness"]');rough.value='0.12';rough.dispatchEvent(new Event('input',{bubbles:true}));await Promise.resolve();await Promise.resolve();
 const roughChanged=changes(beforeRough,H.S.mat);
 rows.push({mode,label,slot,visibleAfterSelection,fabricAfterSelection,fabricChanged,printOwners,afterPrintSelection,roughChanged,finalSaved:saved.at(-1),rebuilds});
 }
}
(async()=>{await run('native');await run('persistent-selection-control');document.querySelector('#result').textContent=JSON.stringify(rows);})().catch(e=>document.querySelector('#result').textContent='ERROR '+e.stack);
`;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-fabric-rd-'));
try{
 const file=path.join(tmp,'fixture.html');
 fs.writeFileSync(file,'<!doctype html><meta charset=utf-8><div id=ftabs>'+Array(6).fill('<button class=tab></button>').join('')+'</div><div id=panel></div><pre id=result></pre><script>'+script+'</script>');
 const r=spawnSync(process.argv[3]||'chromium',['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--user-data-dir='+path.join(tmp,'profile'),'--virtual-time-budget=2000','--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
 if(r.status!==0)throw Error(r.stderr||String(r.error));
 const m=r.stdout.match(/<pre id="result">([\s\S]*?)<\/pre>/);assert(m,m?.[0]);const observed=JSON.parse(m[1].replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));
 assert.equal(observed.length,10);
 for(const row of observed){const actual=row.mode==='native'?'top':row.slot;assert.deepEqual(row.fabricChanged,[actual]);assert.deepEqual(row.printOwners,[actual]);assert.deepEqual(row.roughChanged,[actual]);assert.equal(row.visibleAfterSelection,row.mode==='native'?'Top':row.label);assert.equal(row.afterPrintSelection,row.visibleAfterSelection);}
 const blobs=Object.fromEntries(['src/figure.js','src/human.js','src/prints.js'].map(f=>{const b=fs.readFileSync(path.join(root,f));return [f,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')];}));
 console.log(JSON.stringify({blobs,scope:'native extracted DOM controls and show() in Chromium; material/apply and save calls instrumented, no GPU or storage',observed},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
