// Read-only source-method proof against current Character figure.js. No device data or browser actions.
// node character-export-failure-probe.mjs /path/to/newn0ise
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const src=readFileSync(resolve(process.argv[2]||'.','src/figure.js'),'utf8');
const slice=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error('Source moved: '+a);return src.slice(i,j)};
const glb=slice('async function glb(neutral=true)','async function dl(neutral)');
const save=slice('function writeLook(){','/* the character you are editing');
const go=Function('glbText','saveText',`
 return (async()=>{
   let exporting=false,draftReady=true,replacingLook=0,ownedDraft=null,draftWarning=false,commits=0,published=0,hidden;
   const lookQueue=Promise.resolve(),preview={release(){},clear(){}},hairLiveOff=()=>{};
   const H={S:{base:'female',hair:{style:'g:loosepony'},seed:7},groom:()=>({settled:async()=>{}}),portrait:{on:true},skinLayers:{bake:async()=>{throw Error('Synthetic atlas rejection')}}};
   const cur=()=>H.S,drafts={commit(){commits++;return {ok:true}}},storageWarning=()=>{},publishCore=()=>{published++};
   const addEventListener=(name,fn)=>{if(name==='pagehide')hidden=fn};
   `+save+`\n`+glb+`
   save();const before=commits;let reason;try{await glb()}catch(e){reason=e.message}
   const afterRejectedExport=commits;
   H.S.seed=8;save();const afterSubsequentEdit=commits;
   hidden();const afterPagehide=commits;
   return {reason,exporting,bakeFull:H.bakeFull,before,afterRejectedExport,afterSubsequentEdit,afterPagehide,published,subsequentEditSkipped:afterSubsequentEdit===afterRejectedExport,pagehideSkipped:afterPagehide===afterSubsequentEdit};
 })()
`);
const result=await go(glb,save);console.log(JSON.stringify(result,null,2));
