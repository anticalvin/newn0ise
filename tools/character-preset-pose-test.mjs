import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createMotion} from '../src/hx/motion-live.js';
import {STARTERS} from '../src/starters.js';
import {draftStore,KEYS} from '../src/character-draft.js';
import {MZANZI_PRESETS} from '../ui/mzanzi-presets.js';
const figure=readFileSync(new URL('../src/figure.js',import.meta.url),'utf8');
const segment=(a,b)=>figure.slice(figure.indexOf(a),figure.indexOf(b,figure.indexOf(a)+a.length));
const presets=Function('MZANZI_PRESETS',segment('const PRESETS={','\n/* A whole look')+'\nreturn PRESETS;')(MZANZI_PRESETS);
test('every appearance selection starts with a calm neutral pose, including the MZANZI defaults',()=>{
  for(const [name,look] of Object.entries({...STARTERS,...presets}))assert.equal(look.pose,'Normal',name);
  assert.equal(presets.Sienna.base,'female');assert.equal(presets.Jules.base,'male');
});
function fixture(){
 const H={S:{base:'female',hair:{style:'short01'},pose:'Flex'},bones:[new THREE.Bone(),new THREE.Bone()],root:new THREE.Group(),measure:{version:0},hooks:{},calls:[]};
 let rest=.5;
 H.pose=function(name){
   this.S.pose=name;
   const extra=name==='Flex'?.7:name==='Custom'?.9:0;
   this.bones.forEach((b,i)=>b.quaternion.setFromEuler(new THREE.Euler(rest+extra*i,rest*.6,0)));
   this.root.position.y=rest*.08;
   this.hooks.pose?.(name);
 };
 H.expr=()=>{};
 H.load=function(s){this.S=structuredClone(s);this.calls.push(['load',s.base,s.pose])};
 H.apply=async function(){await Promise.resolve();rest=this.S.base==='male'?2.5:-1.4;this.measure.version++;this.hooks.body?.();};
 H.outfit=async function(){await Promise.resolve()};
 H.pose('Flex');
 const MO=createMotion({THREE,H});
 H.hooks.pose=()=>MO.onPose();
 const preview={release(){}};const WR={onBody(){},refresh(){}};const ST={onBody(){}},GR={onBody(){}};
 const noop=()=>{},stopAnim=()=>MO.play(null),saved=[];
 const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem(k,v){m.set(k,v);if(k===KEYS.look)saved.push(JSON.parse(v))},removeItem:k=>m.delete(k)}};
 const drafts=draftStore(storage(),storage());
 const create=Function('H','MO','preview','WR','ST','GR','stopAnim','touch','bump','show','save','tab','drafts','ownedDraft','draftWarning','publishCore','storageWarning','cur','setLookBusy',
   segment('let replacingLook=0','\n$(\'#frand\')')+
   '\n'+segment('H.hooks.body=()=>{',';H.hooks.pose=')+
   ';return {setState,waiting:()=>replacingLook,queue:()=>lookQueue};');
 const ui=create(H,MO,preview,WR,ST,GR,stopAnim,noop,noop,noop,noop,0,drafts,null,false,noop,noop,()=>H.S,noop);
 return {H,MO,ui,saved};
}
function matchesSolved(h,m){
 m.begin(1/60);m.end(1/60);
 const actual=h.bones.map(b=>b.quaternion.clone()),y=h.root.position.y;
 h.pose(h.S.pose);
 h.bones.forEach((b,i)=>assert.ok(b.quaternion.angleTo(actual[i])<1e-6,'new rest frame uses old local rotation'));
 assert.ok(Math.abs(h.root.position.y-y)<1e-8,'stale root offset');m.snap();
}
test('switching between multiple actual appearance presets serializes body refits, resets transient performance and snaps to the new rig',async()=>{
 const {H,MO,ui,saved}=fixture();MO.play(MO.names[0]);assert.ok(MO.active);
 const a=ui.setState(presets.Sienna),b=ui.setState(presets.Jules),c=ui.setState(presets.Runner);
 assert.equal(ui.waiting(),3);await Promise.all([a,b,c]);
 assert.equal(ui.waiting(),0);assert.equal(MO.active,null);assert.equal(MO.busy,false);
 assert.equal(H.S.base,'female');assert.equal(H.S.pose,'Normal');assert.equal(H.S.stature,presets.Runner.stature);
 assert.deepEqual(H.calls.filter(x=>x[0]==='load').map(x=>x[1]),['female','male','female']);assert.deepEqual(saved.map(x=>x.base),['female']);matchesSolved(H,MO);
});
test('a direct body refit re-solves unchanged explicit intent; saved and custom poses are not normalized',async()=>{
 const {H,MO,ui,saved}=fixture();
 await ui.setState({...presets.Jules,pose:'Flex',living:false});
 assert.equal(H.S.pose,'Flex');matchesSolved(H,MO);
 H.S.base='female';await H.apply();assert.equal(H.S.pose,'Flex');matchesSolved(H,MO);
 const custom={j:{'shoulder.L':{flex:15}}};await ui.setState({...presets.Jules,pose:'Custom',customPose:custom,living:false});
 assert.deepEqual(H.S.customPose,custom);assert.equal(H.S.pose,'Custom');assert.deepEqual(saved.at(-1).customPose,custom);matchesSolved(H,MO);
});
