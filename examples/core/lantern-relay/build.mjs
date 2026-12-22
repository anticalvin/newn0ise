// A portable, editable Core game made with the shipped Third person starter and the public scene format.
// node examples/core/lantern-relay/build.mjs /path/to/Lantern-Relay.n0project
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { newManifest, validatePackage, exportZip } from '../../../src/core/projectstore.js';
import { zip } from '../../../src/core/util.js';

const palette = { copper: '#eea14e', water: '#70c8bd', dark: '#34454b', chalk: '#ede0b9' };
const entity = (id,prefab,position,parameters,rotationDeg) => ({id,prefab,transform:{position,...(rotationDeg ? {rotation:rotationDeg.map(d=>d*Math.PI/180)} : {})},parameters});
const slab = (id,x,y,z,w,h,d,color) => entity(id,'build.block',[x,y,z],{size:[w,h,d],color});
const zone = (id,x,z,w,d) => entity(id,'logic.zone',[x,-0.2,z],{zone:id,size:[w,4,d]});
function arch(id, x,z,color) {
  return [slab(id+'-L',x-1.9,0,z,.25,3,.3,color),slab(id+'-R',x+1.9,0,z,.25,3,.3,color),slab(id+'-lintel',x,3,z,4.05,.25,.32,color)];
}
function mission(id,title,stops,ending) {
  const rules = [{when:{event:'mission.started',mission:id},then:[{objective:stops[0][0],text:stops[0][1]}]}];
  stops.forEach(([s],i)=>{
    const next = stops[i+1];
    rules.push({id:'reach-'+s,once:true,when:{event:'zone.enter',zone:s,actor:'player'},
      ...(i ? {if:[{flag:'at-'+stops[i-1][0]}]} : {}),
      then:[{set:'at-'+s},{done:s},next ? {objective:next[0],text:next[1]} : {complete:ending}]});
  });
  return entity(id,'logic.mission',[-7,0,8],{title,autostart:true,rules:JSON.stringify(rules)});
}
export async function lanternRelay() {
  const seed = JSON.parse(await readFile(new URL('../../../projects/starter-third/project.n0project.json',import.meta.url),'utf8'));
  const terrain = {seed:47,preset:'blank',h:await zip(new Uint8Array(4)),paint:await zip(new Uint8Array(512*512*4))};
  const base = (name,entities,time) => ({format:'n0ise.core.scene',version:4,name,preset:'blank',level:true,terrain,env:{time},spawn:[0,0,7],player:[0,7,0],entities});
  const starter = seed.startScene.commands.filter(c=>c.cmd==='entity.create').map((c,i)=>entity('starter-'+i,c.prefab,c.position,c.parameters,c.rotationDeg));
  const quay = base('01 • Tide gauge', [
    ...starter,slab('copper-inlay',0,0,4.8,4,.10,.7,palette.copper),zone('amber',0,4.8,4,1.3),
    slab('lantern-top',0,4.6,-12,.8,.8,.8,palette.chalk),zone('crossing',0,-11.8,4.7,3),
    mission('night-watch','01 / Wake the tide gauge',[
      ['amber','Cross the amber stripe at the foot of the stairs.'],['crossing','Reach the orange arch beyond the moving platform.']
    ],'Signal sent. Pause → Play → lantern to take the night shift.')
  ],17.1);
  const lantern = base('02 • Lantern room', [
    entity('spawn','spawn.player',[0,0,7],{}),slab('deck',0,0,-3,9,.12,24,palette.dark),
    ...arch('copper-port',0,3,palette.copper),...arch('glass-port',0,-3,palette.water),
    ...arch('lamp',0,-10,palette.chalk),slab('hood',0,3.5,-10,1.2,1.1,.9,palette.copper),
    slab('dial-1',-3.6,.15,3,1,.9,1,palette.copper),slab('dial-2',3.6,.15,-3,1,.9,1,palette.water),
    zone('brass',0,3,3.4,1.6),zone('glass',0,-3,3.4,1.6),zone('lamp',0,-10,3.4,1.7),
    mission('signal','02 / Send the all-clear',[
      ['brass','Pass through the brass gate.'],['glass','Tune the signal at the sea-green gate.'],['lamp','Walk into the ivory lantern to send the all-clear.']
    ],'All-clear received. The lights on the quay can come home.')
  ],19.3);
  const manifest = {...newManifest('Lantern Relay','third-person'),startScene:{scene:'quay'},scenes:['lantern','quay'],created:1,updated:1};
  const scenes={lantern,quay}; validatePackage(manifest,scenes); return {manifest,scenes};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('Supply an output .n0project path.');
  await writeFile(process.argv[2],await exportZip(await lanternRelay())); console.log('Wrote the editable two-scene Lantern Relay project.');
}
