// Source-method characterization of live f65ba2e4, not an exploit or live-game test.
// Runs actual Work.fares() and Work.did() on virtual fixture positions and actors.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const repo=resolve(process.argv[2]||'mzanzi-online-live');
const {Work,task,takings}=await import(pathToFileURL(resolve(repo,'projects/templates/open-world/work.js')).href);
const Q=()=>({q:task('taxi',0,0,()=>.5)});
function fixture(withBoarding){
  let wallet=0, saves=0;const boarding=[], events=[], notices=[];
  const w={driving:true, car:{clsId:'taxi',x:0,z:0,speed:0},walker:{x:0,z:0},origin:{x:0,z:0},
    // Deliberately no resolved route in the first fixture. Later scenarios
    // supply two already-streamed waiting actor fixtures to the real boarding loop.
    graph:{route:()=>null,nearest:()=>null},tilePending:()=>false,
    a:{combat:{remove:a=>boarding.push(a.fareId)}},shell:{card(){}},say:m=>notices.push(m)};
  const life={w,data:{me:{}},mood:{did(){}},pay:n=>wallet+=n,save:()=>saves++,
    set event(v){events.push(v)}};
  const work=new Work(life);
  work.on={trade:'taxi',r:()=>.5,seed:1,i:0,n:0,sum:0,bad:0};
  const q=Q(),st=q.q.steps.find(s=>s.fares),s={at:{x:1000,z:0,snapped:true}};
  assert(st);
  if(withBoarding){
    // Materialized waiting actors; no pre-filled head count or fare IDs.
    work.on.fare={heads:0,bumps:0,km:0,v:0,t:0,x:0,z:0};
    const men=['fixture-a','fixture-b'].map((fareId,i)=>({fareId,pos:{x:0.6+i*.3,y:0,z:0},hp:100,
      character:{poser:null},intent:{}}));
    work.stops.push({x:0,z:0,men,t:0,dot:{position:{set(){}},removeFromParent(){}}});
  }
  work.fares(1,st,s);
  const start={heads:work.on.fare.heads,ids:work.on.fare.ids||[],boarded:[...boarding],
    route:w.graph.route(),notifications:[...notices]};
  function move(from,to,driver=true){
    const dir=Math.sign(to-from);
    for(let x=from+dir*5;dir*(to-x)>=0;x+=dir*5){
      if(driver){w.car.x=x;w.car.speed=5;}else{w.walker.x=x;}
      work.fares(1,st,s);
    }
  }
  function finish(){
    w.car.speed=0;work.fares(1,st,s);
    assert.equal(events.at(-1),'work:run');
    const F=work.on.last;
    assert(F&&F.heads===start.heads);
    work.did(q); // real career/pay settlement, not the formula alone
    return {heads:F.heads,ids:F.ids||[],km:+F.km.toFixed(4),bumps:F.bumps,pay:wallet,
      completed:work.me.taxi.n,saved:saves,reportedFinish:events.at(-1),boarded:[...boarding]};
  }
  return {w,work,start,move,finish};
}
const missing=fixture(false);missing.move(0,1000);const missingResult=missing.finish();
assert.deepEqual(missing.start.boarded,[]);assert.deepEqual(missing.start.ids,[]);
assert.equal(missing.start.heads,4);assert.equal(missingResult.pay,takings(4,1,0,0));
assert.equal(missingResult.pay,60);

const control=fixture(true);control.move(0,1000);const controlResult=control.finish();
assert.deepEqual(controlResult.ids,['fixture-a','fixture-b']);assert.deepEqual(controlResult.boarded,['fixture-a','fixture-b']);
assert.equal(controlResult.km,1);assert.equal(controlResult.pay,30);

const foot=fixture(true);foot.move(0,500);
foot.w.driving=false;foot.w.car.speed=0;foot.w.walker.x=500;foot.work.fares(1,{fares:true},{at:{x:1000,z:0,snapped:true}});
foot.move(500,1000,false);foot.move(1000,500,false);
foot.w.driving=true;foot.move(500,1000);const footResult=foot.finish();
assert.deepEqual(footResult.ids,controlResult.ids);
assert.equal(footResult.km,2);assert.equal(footResult.pay,40);
const foreign=fixture(true);foreign.move(0,500);
const ownTaxi=foreign.w.car;
foreign.w.car={clsId:'hatch',x:500,z:0,speed:0};
foreign.move(500,1000);foreign.move(1000,500);
foreign.w.car=ownTaxi;foreign.move(500,1000);const foreignResult=foreign.finish();
assert.deepEqual(foreignResult.ids,controlResult.ids);
assert.equal(foreignResult.km,2);assert.equal(foreignResult.pay,40);
console.log(JSON.stringify({source:'Work.fares + Work.did',missingRoute:{start:missing.start,result:missingResult},
  actualBoardingControl:controlResult,nonTaxiFootMovement:footResult,otherVehicleMovement:foreignResult,
  note:'Coordinates, route availability and actors are local synthetic fixtures; not rendered or live gameplay.'},null,2));
