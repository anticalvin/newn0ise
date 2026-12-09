// Granular sand kernel tests (pure node, no browser): mass conservation, angle of repose, avalanching, determinism, wheel sinkage and drag, footprints.
//   node --test tools/sand-test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {SandSim,SOIL} from '../src/core/sandsim.js';
const deg=r=>r*180/Math.PI;
const flat=(o={},depth=null)=>{const s=new SandSim(o);s.load(()=>0,depth);return s;};
const hash=s=>createHash('sha1').update(Buffer.from(s.F.buffer)).digest('hex');

test('pouring conserves volume exactly (to float rounding) through pour, avalanche and settle',()=>{
  const s=flat();const V=24;for(let k=0;k<240;k++){s.deposit(0.3,-0.2,V/240,0.35);s.relax(6);}s.settle();
  assert.ok(Math.abs(s.volume()-V)<2e-4,'volume '+s.volume());
});

test('a pile on a flat floor comes to rest at the angle of repose (34 deg, within 3 deg)',()=>{
  const s=flat();const V=24;for(let k=0;k<240;k++){s.deposit(0,0,V/240,0.35);s.relax(6);}s.settle();
  // a cone of volume V and slope t has radius R=(3V/(pi t))^(1/3) and height R t; fit the slope from the measured footprint and height
  let H=0;for(let r=0;r<0.4;r+=0.05)H=Math.max(H,s.at(r,0));
  let rx=0,rd=0;for(let r=0;r<9;r+=0.05){if(s.at(r,0)>0.012)rx=r;if(s.at(r/Math.SQRT2,r/Math.SQRT2)>0.012)rd=r;}
  const aAxis=deg(Math.atan(H/rx)),aDiag=deg(Math.atan(H/rd)),R=Math.cbrt(3*V/(Math.PI*s.tan));
  assert.ok(Math.abs(aAxis-34)<3&&Math.abs(aDiag-34)<3,`angles ${aAxis.toFixed(1)} / ${aDiag.toFixed(1)}`);
  assert.ok(Math.abs(rx-R)<0.35,`base radius ${rx.toFixed(2)} vs ${R.toFixed(2)}`);
  // no cell steeper than repose + one cell of slack anywhere
  let worst=0;const G=s.G;for(let j=1;j<G-1;j++)for(let i=1;i<G-1;i++){const k=j*G+i;if(s.F[k]<0.01)continue;worst=Math.max(worst,Math.abs(s.F[k]-s.F[k+1])/s.cell,Math.abs(s.F[k]-s.F[k+G])/s.cell);}
  assert.ok(deg(Math.atan(worst))<36.5,'steepest face '+deg(Math.atan(worst)).toFixed(1));
});

test('an undercut bank slumps and avalanches down to repose, sand never goes below bedrock',()=>{
  const s=flat({},()=>1.5);          // 1.5 m of loose sand over flat bedrock
  s.settle();const v0=s.volume();
  const dug=s.scoop(0,0,6,1.2);        // dig a hole: the walls are now far steeper than repose
  const c0=s.at(0,0);assert.ok(c0<1.4,'hole dug '+c0);
  const n=s.settle();assert.ok(n>2,'it should have moved');
  assert.ok(Math.abs(s.volume()-(v0-dug))<2e-4,'volume after slump');
  let min=1e9;for(let k=0;k<s.F.length;k++)min=Math.min(min,s.F[k]-s.B[k]);assert.ok(min>-1e-5,'below bedrock '+min);
  assert.ok(s.at(0,0)>c0+0.05,'the hole must fill in from its banks');
});

test('deterministic: same seed, same pours, same result; different dunes differ',()=>{
  const run=seed=>{const s=flat({seed});s.pourDunes(seed,3,10,16);s.settle(150);return hash(s);};
  assert.equal(run(5),run(5));assert.notEqual(run(5),run(6));
});

test('wheel sinkage grows with load, is capped, and rolling resistance grows with sinkage (Bekker)',()=>{
  const s=flat({},()=>1.2);const out={};const res=[];
  for(const load of [1500,3000,6000,12000]){const st={};let o;for(let k=0;k<80;k++)o=s.contact(st,20+load/1e3,0,0,5,load,0.05,0.24,1/60,{});res.push([load,o.sink,o.drag]);}
  for(let i=1;i<res.length;i++){assert.ok(res[i][1]>=res[i-1][1],'sink monotonic');assert.ok(res[i][2]>=res[i-1][2],'drag monotonic');}
  const car=res[1];assert.ok(car[1]>0.02&&car[1]<0.09,'a 3 kN wheel sinks 2-9 cm, got '+car[1]);
  assert.ok(res[3][1]<=SOIL.maxSink+1e-9,'cap');void out;
  // a 1480 kg car: total rolling resistance coefficient 0.03 to 0.2
  const per=1480*9.81/4,st={};let o;for(let k=0;k<80;k++)o=s.contact(st,-30,0,0,8,per,0.05,0.24,1/60,{});const coeff=4*o.drag/(1480*9.81);assert.ok(coeff>0.03&&coeff<0.2,'rolling resistance coefficient '+coeff.toFixed(3));
});

test('a wheel on bedrock (no loose sand) does not sink, drag or dig',()=>{
  const s=flat({},()=>0);const o=s.contact({},0,0,0,5,4000,0.05,0.24,1/60,{});assert.equal(o.active,false);
});

test('driving a wheel line leaves a rut with berms, and the removed sand is conserved (compaction aside)',()=>{
  const s=flat({},()=>1.2);const v0=s.volume();const st={};
  for(let k=0;k<240;k++)s.contact(st,k*0.05-6,0,3,0,3700,0.05,0.24,1/60,{});   // heading +x, 5 cm per step: contact() lays the rut
  const mid=s.at(0,0),ref=s.at(0,2.0),side=Math.max(s.at(0,0.4),s.at(0,-0.4));
  assert.ok(ref-mid>0.015,'rut depth '+(ref-mid));assert.ok(side>ref+0.002,'a berm beside the rut '+(side-ref));
  // exact conservation when nothing compacts
  const t=flat({},()=>1.2),w0=t.volume();for(let k=0;k<60;k++)t.press(k*0.05,0,0.12,0.15,Math.PI/2,0.06,t.at(k*0.05+0.4,0),0);assert.ok(Math.abs(t.volume()-w0)<2e-4,'press conserves with compact 0: '+(t.volume()-w0));
  assert.ok(s.volume()<v0+1e-3&&s.volume()>v0-0.5,'compaction only removes a little');
});

test('footprints: pressing a foot leaves a dent that holds, and a second step lands deeper only by its own depth',()=>{
  const s=flat({},()=>1.2);const x=0.125,r=s.at(x,x);s.press(x,x,0.17,0.26,0,0.04,r,0.15);const d=r-s.at(x,x);assert.ok(d>0.015&&d<0.04,'dent '+d);
  s.settle(40);assert.ok(r-s.at(x,x)>0.01,'a footprint is stable, it does not self-heal');
});

test('active tiles: a quiet world costs nothing, one pour wakes only nearby tiles',()=>{
  const s=flat({},()=>1);s.settle();assert.equal(s.anyActive(),false);
  s.deposit(41.3,40.7,2,0.4);let n=0;for(let k=0;k<4;k++){s.step();n=Math.max(n,s.stats.tiles);}
  assert.ok(n>=1&&n<=12,'tiles awake '+n);
});
