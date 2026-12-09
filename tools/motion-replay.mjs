// Replays the same scripted inputs (walk, jump, land, roll, mantle) in third and first person on a Core level and prints per-step cost and input response.
//   node tools/motion-replay.mjs [level=island] [outDir]     (software GL: step times are a floor on a CPU-only run, NOT 60 FPS evidence for a phone or GPU)
// Input response = fixed steps between the input and the first visible change (velocity, state, or height). Fixed step is 1/60 s.
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
const level = process.argv[2] || 'island', out = process.argv[3] || 'tools/out/motion'; mkdirSync(out, { recursive: true });
const b = await launch({ width: 390, height: 844, mobile: true }); await b.open('/core.html?start=' + level);
const res = await b.eval(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;await wait(1200);for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);a.hold=true;const P=a.player,M=P.cm,mv=a.input.mv;
const times=[];const step=(n=1)=>{for(let i=0;i<n;i++){const t=performance.now();a.fixedStep({},false);times.push(performance.now()-t)}};const put=(x,z)=>{P.pos.set(x,P.groundAt(x,z),z);P.prev.copy(P.pos);P.vel.set(0,0,0);P.yaw=Math.PI;a.phys.teleport(P);step(20)};
const pct=(arr,p)=>{const s=[...arr].sort((x,y)=>x-y);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};
const log=[];const run=async view=>{if(view==='fp'){await a.shooter.enter({});}times.length=0;put(0,0);const o={view};
 mv.x=0;mv.y=1;mv.run=false;let n=0;while(n<30&&P.speed<0.3){step();n++}o.walkResponseSteps=n;step(40);
 const y0=P.pos.y;P.tryJump(true,true);n=0;while(n<30&&P.pos.y<y0+0.05){step();n++}o.jumpResponseSteps=n;let apex=y0;for(let i=0;i<80&&!(P.onGround&&i>5);i++){step();apex=Math.max(apex,P.pos.y)}o.jumpApex=+(apex-y0).toFixed(2);o.landed=P.onGround;step(20);
 mv.run=true;step(20);P.tryDodge(0,-1);o.rollState=P.state;n=0;for(let i=0;i<80&&P.state==='roll';i++){step();n++}o.rollSteps=n;mv.y=0;mv.run=false;step(30);
 put(0,6);const gy=P.groundAt(0,5.4);n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy,5.38-0.6],parameters:{size:[4,0.95,1.2]}});await wait(250);step(8);mv.y=1;const ok=M.tryMantle({x:0,z:-1});o.mantle=ok?'started':M.last.mantle&&M.last.mantle.reason;n=0;for(let i=0;i<120&&P.state==='mantle';i++){step();n++}o.mantleSteps=n;o.onTop=+(P.pos.y-gy).toFixed(2);mv.y=0;step(10);
 o.stepMs={p50:pct(times,0.5),p95:pct(times,0.95),p99:pct(times,0.99),max:+Math.max(...times).toFixed(2),n:times.length};log.push(o);if(view==='fp')a.shooter.exit();};
await run('tp');await run('fp');return JSON.stringify(log,null,1)})()`);
console.log(res); await b.close();
