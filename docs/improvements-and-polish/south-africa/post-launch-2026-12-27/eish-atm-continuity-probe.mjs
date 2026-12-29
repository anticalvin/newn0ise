// Usage: node probe.mjs <source checkout> <Git checkout> <ref>
// Native offline fictional currency tests with a mock shell, not actual browser input or real finance.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'), git=resolve(process.argv[3]||root),ref=process.argv[4]||'HEAD';
const prefix='projects/templates/open-world/', imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const {Bank,move,steps}=await import(pathToFileURL(resolve(root,prefix+'bank.js')).href);
const {atmLabel}=await import(pathToFileURL(resolve(root,prefix+'invented.js')).href);
const machines=[{x:100,z:100,y:0,yaw:0,wall:true,k:'amenity:bank',n:'Oops Bank',id:101},{x:104,z:100,y:0,yaw:0,wall:false,k:'shop:supermarket',n:'Fixture Grocer',id:102}];
function fixture(){
 let saves=0, closes=0, html='',title='', saveOk=true;const messages=[];
 const w={walker:{x:100,z:100.95},driving:false,home:false,police:{stars:0},a:{},tile:{atms:machines.slice()},tileAt(){return this.tile;}};
 const play=w.play={record:{credits:250,bank:0,slip:0},close(){closes++;html='';},save(){saves++;return saveOk;}};
 w.shell={open(s,t){html=s;title=t;},$:{talk:{querySelector:()=>null}},moved(s){messages.push(s);}};
 const life={w,daily:{get cash(){return play.record.credits;}}};const b=Object.assign(Object.create(Bank.prototype),{l:life,w,put:'in',n:1000});
 const clickToken=()=>html.match(/data-z="life:bank:(in|out):100:(\d+)"/)?.slice(1).join(':').replace(/^(in|out):/,'$1:100:');
 return {w,b,play,metrics:()=>({record:{...play.record},saves,closes,event:life.event??null,messages:[...messages],title}),clickToken,failSave:()=>{saveOk=false;},html:()=>html};
}
const rows=[];
for(const [scenario,mutate] of [
 ['valid',()=>{}],['driving',f=>{f.w.driving=true;}],['indoor',f=>{f.w.home=true;}],['wanted',f=>{f.w.police.stars=1;}],['gone',f=>{f.w.tile={atms:[]};}],['behind',f=>{f.w.walker.z=99;}],['far',f=>{f.w.walker.z=110;}],['closed',f=>{f.play.close();}],['failed-save',f=>f.failSave()],['other-machine-open',f=>{f.w.walker.x=104;f.b.open(machines[1]);}],['no-at-open',f=>{f.b.at=null;}]
]){
 const f=fixture();const initial=f.b.aim();assert.ok(initial);f.b.open(initial.a);assert.match(f.html(),/EishBank/);const token=f.clickToken();assert.ok(token);mutate(f);
 const pre=f.b.aim();f.b.act(token);const observed=f.metrics();rows.push({scenario,aim:pre?.a.id??null,...observed});
}
const f=fixture(), initial=f.b.aim();f.b.open(initial.a);const token=f.clickToken();f.b.act(token);f.b.act(token);const replay=f.metrics();
const actual=Object.fromEntries(rows.map(r=>[r.scenario,r]));
for(const k of ['valid','driving','indoor','wanted','gone','behind','closed','other-machine-open']) assert.equal(actual[k].record.credits,150,k);
for(const k of ['driving','indoor','wanted','gone','behind']) assert.equal(actual[k].aim,null,k);
for(const k of ['far','failed-save','no-at-open']) assert.equal(actual[k].record.credits,250,k);
assert.equal(actual['failed-save'].saves,1);assert.equal(actual['failed-save'].record.bank,0);assert.equal(actual['far'].saves,0);assert.equal(actual['no-at-open'].saves,0);
assert.equal(replay.record.credits,150);assert.equal(replay.record.bank,100);assert.equal(replay.saves,1);
const fresh=fixture();fresh.b.open(fresh.b.aim().a);fresh.b.act(fresh.clickToken());fresh.b.act('put:out');const withdraw=fresh.clickToken();assert.ok(withdraw);fresh.b.act(withdraw);const roundTrip=fresh.metrics();assert.deepEqual([roundTrip.record.credits,roundTrip.record.bank,roundTrip.saves],[250,0,2]);
const control={credits:250,bank:0,slip:0};assert.ok(move(control,100,1).ok);assert.ok(!move(control,100,1).ok);assert.ok(move(control,-40,2).ok);assert.deepEqual([control.credits,control.bank],[190,60]);assert.deepEqual(steps(15),[15]);
assert.equal(atmLabel('amenity:bank','Oops Bank'),'EishBank at Oops Bank');
const commit=execFileSync('git',['-C',git,'rev-parse',ref+'^{commit}'],{encoding:'utf8'}).trim();
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
for(const p of [...imported].sort()){const b=readFileSync(resolve(root,p));const hash=execFileSync('git',['-C',git,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim();assert.equal(blob(b),hash,p);}
console.log(JSON.stringify({commit,sourceBlobs:[...imported].sort(),rows,replay,roundTrip,control},null,2));
