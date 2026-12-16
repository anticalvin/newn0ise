// Perf of the JS evaluator on a SYNTHETIC rig of roughly MetaHuman scale (random numbers; no Epic data). Usage: node tools/riglogic-bench.mjs [jointNonzeros]
import {createRigLogic} from '../src/hx/riglogic.js';
let s=1;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
const G=270,R=270,P=700,BS=700,AM=1000,J=400,NZ=+process.argv[2]||1500000,total=R+P;
const T={inputIndices:[],outputIndices:[],fromValues:[],toValues:[],slopeValues:[],cutValues:[]};
for(let i=0;i<R;i++){T.inputIndices.push(i%G);T.outputIndices.push(i);T.fromValues.push(0);T.toValues.push(1);T.slopeValues.push(1);T.cutValues.push(0);}
const psds={rows:[],columns:[],values:[]};for(let p=0;p<P;p++)for(let k=0;k<3;k++){psds.rows.push(R+p);psds.columns.push((rnd()*R)|0);psds.values.push(1);}
const amT={inputIndices:[],outputIndices:[],fromValues:[],toValues:[],slopeValues:[],cutValues:[]};for(let i=0;i<AM;i++){amT.inputIndices.push((rnd()*total)|0);amT.outputIndices.push(i);amT.fromValues.push(0);amT.toValues.push(1);amT.slopeValues.push(1);amT.cutValues.push(0);}
const groups=[];let nz=0;const GR=Math.floor(J/4);   // 100 groups of 4 joints (36 rows) with ~NZ/rows columns
const rowsPer=36,colsPer=Math.max(1,Math.round(NZ/(GR*rowsPer)));
for(let g=0;g<GR;g++){const inI=[],outI=[],vals=[];for(let c=0;c<colsPer;c++)inI.push((rnd()*total)|0);for(let r=0;r<rowsPer;r++)outI.push(g*rowsPer+r);for(let i=0;i<rowsPer*colsPer;i++)vals.push(rnd()-.5);groups.push({lods:[rowsPer],inputIndices:inI,outputIndices:outI,values:vals,jointIndices:[]});nz+=vals.length;}
const dna={definition:{guiControlNames:Array.from({length:G},(_,i)=>'g'+i),rawControlNames:Array.from({length:R},(_,i)=>'r'+i),jointNames:Array.from({length:J},(_,i)=>'j'+i),blendShapeChannelNames:Array.from({length:BS},(_,i)=>'b'+i),animatedMapNames:Array.from({length:AM},(_,i)=>'a'+i)},
 behavior:{controls:{psdCount:P,conditionals:T,psds},joints:{jointGroups:groups},blendShapeChannels:{inputIndices:Array.from({length:BS},(_,i)=>i),outputIndices:Array.from({length:BS},(_,i)=>i)},animatedMaps:{conditionals:amT}}};
const t0=performance.now();const rig=createRigLogic(dna);const build=performance.now()-t0;
const gui=new Float32Array(G).map(()=>rnd());
const time=(opts,n)=>{for(let i=0;i<20;i++)rig.evaluate(gui,opts);const t=performance.now();for(let i=0;i<n;i++)rig.evaluate(gui,opts);return (performance.now()-t)/n;};
console.log(JSON.stringify({node:process.version,jointNonzeros:nz,buildMs:+build.toFixed(1),faceOnlyMs:+time({joints:false},500).toFixed(4),withJointsMs:+time({},40).toFixed(3)}));
