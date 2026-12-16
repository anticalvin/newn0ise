// Writes data/riglogic/demo.dna.json: a tiny SYNTHETIC rig authored for n0ise tests and the dev demo. It contains no MetaHuman data and no Epic assets.
// Same JSON shape the DNA JSON writer emits (labels from OpenRigLogic src/dna/DNA.h), reduced to the layers src/hx/riglogic.js reads.
import fs from 'node:fs';
const gui=['CTRL_L_eye_blink','CTRL_R_eye_blink','CTRL_L_mouth_cornerPull','CTRL_R_mouth_cornerPull','CTRL_L_brow_raiseOut','CTRL_R_brow_raiseOut','CTRL_C_jaw_open'];
const rows=[];const T={inputIndices:[],outputIndices:[],fromValues:[],toValues:[],slopeValues:[],cutValues:[]};
const row=(i,o,f,t,s,c)=>{T.inputIndices.push(i);T.outputIndices.push(o);T.fromValues.push(f);T.toValues.push(t);T.slopeValues.push(s);T.cutValues.push(c);};
for(let i=0;i<6;i++)row(i,i,0,1,1,0);
row(6,6,0,.5,1,0);row(6,6,.5,1,.5,.25);   // jaw: two chained intervals, continuous at .5
const dna={definition:{guiControlNames:gui,rawControlNames:gui.map(n=>n.replace('CTRL_','raw_')),
  jointNames:['jaw'],blendShapeChannelNames:['mesh__L_eye_blink','mesh__R_eye_blink','mesh__L_brow_raiseOut','mesh__R_brow_raiseOut','mesh__L_mouth_cornerPull','mesh__R_mouth_cornerPull','mesh__jaw_open','mesh__corrective_smile_jaw'],
  animatedMapNames:['smile_wrinkle'],meshNames:['head']},
 behavior:{controls:{psdCount:1,conditionals:T,psds:{rows:[7,7],columns:[2,6],values:[1,1]}},
  joints:{rowCount:9,colCount:8,jointGroups:[{lods:[2],inputIndices:[6,7],outputIndices:[4,1],values:[10,0,0,-2],jointIndices:[0]}]},
  blendShapeChannels:{lods:[8],inputIndices:[0,1,4,5,2,3,6,7],outputIndices:[0,1,2,3,4,5,6,7]},
  animatedMaps:{lods:[1],conditionals:{inputIndices:[2],outputIndices:[0],fromValues:[.2],toValues:[1],slopeValues:[1.25],cutValues:[-.25]}}}};
fs.mkdirSync('data/riglogic',{recursive:true});fs.writeFileSync('data/riglogic/demo.dna.json',JSON.stringify(dna));console.log('wrote data/riglogic/demo.dna.json',JSON.stringify(dna).length,'bytes');
