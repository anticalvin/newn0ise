import test from 'node:test';
import assert from 'node:assert/strict';
import { DRILLS, DrillSession, drillInput, normaliseCamp, recordDrill, campRank } from '../projects/templates/mma/training.js';
import { createSim, NO_INPUT } from '../projects/templates/mma/sim.js';
import { BTN, DT } from '../projects/templates/mma/data.js';
import { freshLoop, normalise } from '../projects/templates/mma/loop.js';

function circuit(id, active) {
  const d=DRILLS[id], sim=createSim({seed:13,tuning:{round:d.seconds,startGap:d.gap}}), run=new DrillSession(id);
  for(let i=0;i<d.seconds/DT+120 && !sim.over;i++){
    const dist=Math.hypot(sim.a.x-sim.b.x,sim.a.z-sim.b.z);
    const a=active(i,dist,sim,run);
    sim.step(a,drillInput(run,sim));
    run.observe(sim); run.observe(sim);
  }
  assert.ok(sim.over, id+' reaches timer/round result');
  const result=run.finish();
  assert.strictEqual(run.finish(),result);
  return {result,sim};
}
test('target circuit counts actual contacts, not buttons; duplicate observe cannot double score',()=>{
  const {result,sim}=circuit('precision',(i,d)=>({f:d>1.15?.8:0,s:0,btn:i%24===0?BTN.SQ:0}));
  assert.equal(result.value,sim.a.stats.clean);
  assert.ok(result.value>=8);
  assert.ok(result.score>0);
  const miss=circuit('precision',i=>({f:i===0?1:0,s:0,btn:0})).result;
  assert.ok(miss.score<result.score);
});
test('guard circuit scores actual defended events, has timed practice partner and cue',()=>{
  const {result,sim}=circuit('defense',(i,d,sim)=>({f:0,s:0,btn:i===0 || (sim.time%1.7>=.33 && sim.time%1.7<1.1)?BTN.GUARD:0}));
  assert.ok(result.value<=sim.a.stats.blocked);assert.ok(result.value>=6);
  assert.ok(result.score>=75);
  assert.equal(circuit('defense',()=>({f:0,s:0,btn:BTN.GUARD})).result.score,0, 'holding guard is not a timed cue response');
  const player=new DrillSession('defense');
  assert.equal(player.view({phase:'fight',time:.45,over:null}).cue,true);
  assert.equal(player.view({phase:'fight',time:1,over:null}).cue,false);
});
test('conditioning measures actual distinct gate arrivals, not a held key or elapsed time',()=>{
  const {result}=circuit('conditioning',(i,d,sim,run)=>{
    const target=run.view(sim).target;if(!target)return NO_INPUT;
    const a=sim.a,b=sim.b,dx=target[0]-a.x,dz=target[1]-a.z,l=Math.hypot(dx,dz)||1,ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;
    return {f:(dx*ux+dz*uz)/l,s:(dx*uz-dz*ux)/l,btn:0};
  });
  assert.equal(result.value,6);assert.equal(result.score,100);
  const idle=circuit('conditioning',i=>({f:0,s:0,btn:i===0?BTN.GUARD:0})).result;
  assert.equal(idle.score,0);
});
test('camp progression is bounded and versioned; old loop saves migrate without purse or results changing',()=>{
  const old=freshLoop();delete old.camp;old.payouts.push('bout.1.1');old.facts.delivery='helped';
  const l=normalise(JSON.parse(JSON.stringify(old)));assert.equal(l.camp.v,1);assert.equal(l.camp.xp,0);
  assert.deepEqual(l.payouts,['bout.1.1']);assert.equal(l.facts.delivery,'helped');
  for(let i=0;i<4;i++)l.camp=recordDrill(l.camp,{id:'precision',score:100});
  const re=normalise(JSON.parse(JSON.stringify(l)));assert.equal(re.camp.best.precision,100);assert.equal(re.camp.completed.precision,4);
  assert.equal(re.camp.xp,160);assert.equal(campRank(re.camp.xp),'Club fighter');
  assert.equal(normaliseCamp({xp:-1,best:{precision:200}}).best.precision,100);
  assert.equal(recordDrill(re.camp,{id:'nope',score:1}).xp,160);
});
test('fractional analog movement starts the ready timer and normal inactive frame does not',()=>{
  const sim=createSim();sim.step(NO_INPUT,NO_INPUT);assert.equal(sim.phase,'ready');
  sim.step({f:.2,s:.1,btn:0},NO_INPUT);assert.equal(sim.phase,'fight');assert.ok(sim.time>0);
});
