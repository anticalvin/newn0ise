// Deterministic node tests for the HUMAN state systems: surface conditions, physiology, body composition. Run: node tools/hx-test-state.mjs
import assert from 'node:assert/strict';
import {createSurfaceState,addMark,stepSurface,markColor,serializeSurface,deserializeSurface,KINDS,G} from '../src/hx/surface.js';
import {createPhysiology,stepPhysiology,demand,serializePhysiology,deserializePhysiology} from '../src/hx/physiology.js';
import {createComposition,stepComposition,toMacros,locomotionParams,bodyFatPct,storedEnergy,tdee,serializeComposition,deserializeComposition} from '../src/hx/composition.js';
let ok=0;const t=(n,f)=>{try{f();console.log('  ok  ',n);ok++;}catch(e){console.log('  FAIL',n,'→',e.message);process.exitCode=1;}};
const DAY=86400;

t('surface: bruise colour moves through red/purple → blue → green → yellow and heals in 2–3 weeks',()=>{
  const s=createSurfaceState(4),m=addMark(s,{kind:'bruise',uv:[.3,.6],intensity:1});const at=d=>{const c=markColor(m);return {d,c};};
  const hue=([r,g,b])=>g>r&&g>b?'green':b>g&&b>r*.6?'blue':r>g*1.6?'red':'yellow';
  const seen=[];for(let d=0;d<=24;d+=.5){if(s.marks.includes(m)){const c=markColor(m);if(c.alpha>.05)seen.push(hue(c.rgb));}stepSurface(s,.5*DAY);}
  const order=[...new Set(seen)];
  assert.deepEqual(order.slice(0,2),['red','blue'],'early stages '+order);assert.ok(order.includes('green')&&order.indexOf('green')<order.indexOf('yellow'),'late stages '+order);
  assert.equal(s.marks.length,0,'bruise did not heal');});

t('surface: scars persist, redness and pressure fade in minutes, dirt stays until washed',()=>{
  const s=createSurfaceState(1);addMark(s,{kind:'scar',uv:[.1,.1]});addMark(s,{kind:'redness',uv:[.2,.2]});addMark(s,{kind:'pressure',uv:[.3,.3]});const d=addMark(s,{kind:'dirt',uv:[.4,.4]});
  stepSurface(s,3*3600);assert.deepEqual(s.marks.map(m=>m.kind).sort(),['dirt','scar']);
  stepSurface(s,365*DAY);assert.ok(s.marks.some(m=>m.kind==='scar'),'scar healed');assert.ok(s.marks.includes(d),'dirt vanished without washing');
  stepSurface(s,60,{wash:1});assert.ok(!s.marks.includes(d),'wash did not remove dirt');assert.ok(s.marks.some(m=>m.kind==='scar'),'wash removed scar');});

t('surface: sweat and wetness are regional fields that evaporate faster when hot; one big step equals many small ones',()=>{
  const a=createSurfaceState(7),b=createSurfaceState(7);
  stepSurface(a,600,{sweatRate:1});for(let i=0;i<600;i++)stepSurface(b,1,{sweatRate:1});
  for(let i=0;i<G*G;i++)assert.ok(Math.abs(a.fields.sweat[i]-b.fields.sweat[i])<1e-4,'step-size dependent');
  const w=a.weights.sweat;let hi=0,lo=0;for(let i=1;i<G*G;i++){if(w[i]>w[hi])hi=i;if(w[i]<w[lo])lo=i;}assert.ok(a.fields.sweat[hi]>a.fields.sweat[lo],'sweat not regional');
  const cold=createSurfaceState(1),hot=createSurfaceState(1);for(const s of [cold,hot])stepSurface(s,60,{wetExposure:1});
  stepSurface(cold,600,{temperature:5});stepSurface(hot,600,{temperature:35});assert.ok(hot.fields.wet[5]<cold.fields.wet[5],'hot did not dry faster');
  for(const s of [a,cold,hot])for(const k in s.fields)for(const v of s.fields[k])assert.ok(v>=0&&v<=1);});

t('surface: save/load round trip keeps marks and fields; same seed and events give identical state',()=>{
  const run=()=>{const s=createSurfaceState(9);addMark(s,{kind:'bruise',uv:[.25,.75],radius:.03,intensity:.8});addMark(s,{kind:'scar',uv:[.6,.2]});stepSurface(s,2*DAY,{dustExposure:.5,sweatRate:.4});return s;};
  const a=run(),b=run();assert.deepEqual(serializeSurface(a),serializeSurface(b));
  const j=JSON.parse(JSON.stringify(serializeSurface(a))),c=deserializeSurface(j);assert.equal(c.marks.length,a.marks.length);
  assert.ok(JSON.stringify(j).length<12000,'save too large');
  for(let i=0;i<a.marks.length;i++){assert.equal(c.marks[i].kind,a.marks[i].kind);assert.ok(Math.abs(markColor(c.marks[i]).alpha-markColor(a.marks[i]).alpha)<.01);}
  for(let i=0;i<G*G;i++)assert.ok(Math.abs(c.fields.dust[i]-a.fields.dust[i])<.003);
  assert.throws(()=>addMark(a,{kind:'tattoo'}));});

t('physiology: running raises exertion, heart rate, breathing and sweat; rest recovers gradually; bounded and deterministic',()=>{
  assert.ok(demand(1.4)<demand(3.5)&&demand(3.5)<demand(6)&&demand(6)<=1);
  const p=createPhysiology(3),q=createPhysiology(3);
  for(let i=0;i<60*120;i++)stepPhysiology(p,1/60,{speed:3.5});stepPhysiology(q,120,{speed:3.5});
  assert.ok(Math.abs(p.exertion-q.exertion)<.01,'frame-rate dependent');
  assert.ok(p.exertion>.6&&p.heartRate>130&&p.breathRate>28&&p.sweatRate>.2,JSON.stringify(serializePhysiology(p)));
  const e0=p.exertion,hr=[];for(let s=0;s<120;s+=10){stepPhysiology(p,10);hr.push(p.heartRate);}
  for(let i=1;i<hr.length;i++)assert.ok(hr[i]<=hr[i-1]+1e-9,'recovery not monotone');assert.ok(p.exertion<e0*.1&&p.exertion>0,'recovery '+p.exertion);
  const sp=createPhysiology(1);stepPhysiology(sp,600,{speed:8,load:1,temperature:45});for(const k of ['exertion','fatigue','sweatRate','breath','slump'])assert.ok(sp[k]>=0&&sp[k]<=1,k);
  assert.ok(sp.fatigue>.2&&sp.heartRate<=195);stepPhysiology(sp,3*3600);assert.ok(sp.fatigue<.05,'fatigue did not recover');
  const r=deserializePhysiology(serializePhysiology(p),3);assert.ok(Math.abs(r.exertion-p.exertion)<1e-3);});

t('composition: surplus gains mass, deficit loses mostly fat, training shifts lean, energy is conserved',()=>{
  const base=createComposition({sex:'male',heightM:1.78,massKg:80,bodyFatPct:20,ageYears:30}),keep=tdee(base);
  const gain=createComposition({sex:'male',heightM:1.78,massKg:80,bodyFatPct:20});stepComposition(gain,60,{intakeKcal:keep+500});assert.ok(gain.massKg>82&&gain.massKg<86,'gain '+gain.massKg);
  const cut=createComposition({sex:'male',heightM:1.78,massKg:80,bodyFatPct:20});const L0=cut.leanKg,F0=cut.fatKg;stepComposition(cut,84,{intakeKcal:keep-600});
  assert.ok(cut.massKg<78,'cut '+cut.massKg);assert.ok(F0-cut.fatKg>1.1*(L0-cut.leanKg),'deficit lost too much lean');
  const tr=createComposition({sex:'female',heightM:1.65,massKg:62,bodyFatPct:28}),st=createComposition({sex:'female',heightM:1.65,massKg:62,bodyFatPct:28});
  stepComposition(tr,90,{intakeKcal:tdee(tr,1.4,.8),training:.8});stepComposition(st,90,{intakeKcal:tdee(st)});
  assert.ok(tr.leanKg>st.leanKg+.8&&bodyFatPct(tr)<bodyFatPct(st),'training '+tr.leanKg+' vs '+st.leanKg);
  /* energy: stored-energy change equals the summed daily balance */
  for(const c of [gain,cut,tr]){const ref=createComposition({sex:c.sex,heightM:c.heightM,massKg:c===tr?62:80,bodyFatPct:c===tr?28:20});
    assert.ok(Math.abs(storedEnergy(c)-storedEnergy(ref)-c.energyBalance)<1,'energy '+(storedEnergy(c)-storedEnergy(ref)-c.energyBalance));}
  const a=deserializeComposition(JSON.parse(JSON.stringify(serializeComposition(tr))));assert.ok(Math.abs(a.leanKg-tr.leanKg)<.001&&a.sex==='female');});

t('composition: macros are bounded and monotone in fat and lean; locomotion slows with fat and fatigue',()=>{
  let pw=-1,pm=-1;for(let f=6;f<=45;f+=3){const m=toMacros(createComposition({sex:'male',massKg:80,bodyFatPct:f}));assert.ok(m.weight>=pw&&m.weight>=0&&m.weight<=1);pw=m.weight;
    for(const v of Object.values(m.detail))assert.ok(v>=-1&&v<=1);}
  assert.ok(Math.abs(toMacros(createComposition({sex:'male',heightM:1.75,massKg:75,bodyFatPct:18})).weight-.5)<.01,'average male not .5');
  for(let m=55;m<=110;m+=5){const c=createComposition({sex:'male',heightM:1.8,massKg:m,bodyFatPct:12});const k=toMacros(c).muscle;assert.ok(k>=pm);pm=k;}
  const lean=createComposition({sex:'male',bodyFatPct:12}),heavy=createComposition({sex:'male',bodyFatPct:38});
  assert.ok(locomotionParams(lean).maxSpeed>locomotionParams(heavy).maxSpeed);assert.ok(locomotionParams(lean,{fatigue:1}).maxSpeed<locomotionParams(lean).maxSpeed);});

console.log('hx-state: '+ok+' ok');
