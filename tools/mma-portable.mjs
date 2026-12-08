// Fresh-profile proof for slice 3: browser A plays the loop (round, payout, door, car, street choice, sleep) and packs the portable .n0project with a save slot; browser B is a
// brand-new profile that opens only that file. Checks character, outfit, car, bout result, payout, encounter choice and that reopening cannot pay again. Also checks the
// Export player HTML carries the town scene. Run: node tools/mma-portable.mjs   (writes docs/mma/slice3/portable.json)
import { launch } from './cdp.mjs';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { readdirSync } from 'node:fs';
const out = { date: new Date().toISOString().slice(0, 10), steps: [] }; const ok = (n, v, extra) => { out.steps.push({ step: n, ok: !!v, ...(extra ? { detail: extra } : {}) }); console.log((v ? 'ok   ' : 'FAIL ') + n + (extra ? '  ' + JSON.stringify(extra) : '')); };
const W = 'const wait=ms=>new Promise(r=>setTimeout(r,ms));const until=async(f,ms=6000)=>{for(let i=0;i<ms/150;i++){if(f())return true;await wait(150)}return false};';
let bytesB64, A;
{
  const b = await launch({ width: 900, height: 500 });
  try {
    await b.open('/core.html?start=island');
    const r = await b.eval(`(async()=>{${W}const a=n0.app;n0.exec({cmd:'mma.start',debug:true,muted:true,manual:true,seed:7});await wait(300);const g=window.__mma;g.sim.phase='fight';g.sim.a.x=-0.55;g.sim.b.x=0.55;g.sim.b.hp=3;g.sim.a.yaw=Math.PI/2;g.sim.b.yaw=-Math.PI/2;n0.exec({cmd:'mma.step',n:1,a:{f:0,s:0,btn:4}});n0.exec({cmd:'mma.step',n:50});const w0=a.save.get('wallet');
      await a.mma.openDoor();await wait(1500);const t=a.mma.town;const car=()=>a.lv.rt.cars.find(c=>c.fromEntity==='mma.car.1');
      const c=car();n0.exec({cmd:'player.teleport',x:-3,z:19.5});await until(()=>n0.exec({cmd:'mma.town.state'}).zone==='enc.stalled-van');n0.exec({cmd:'mma.town.use'});await wait(200);n0.exec({cmd:'mma.town.choose',choice:1});await wait(300);
      c.body.setTranslation({x:70,y:0.8,z:20.5},true);await wait(500);n0.exec({cmd:'player.teleport',x:85,z:9});await until(()=>n0.exec({cmd:'mma.town.state'}).zone==='home.door');await t.act('home-in');n0.exec({cmd:'player.teleport',x:86.5,z:-60});await until(()=>n0.exec({cmd:'mma.town.state'}).zone==='room.bed');await t.act('rest');
      const loop=JSON.parse(JSON.stringify(n0.exec({cmd:'mma.loop'}).loop));await a.projects.save('Marrow Street');const sl=await a.save.saveSlot(1,'Day 2');const id=a.projects.current.id;const pk=await a.projects.pack(id);let s='';const u=pk.bytes;for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
      return JSON.stringify({loop,wallet:a.save.get('wallet'),w0,slot:sl.ok,bytes:u.length,b64:btoa(s)})})()`, 180000);
    if (r.startsWith('threw')) { console.log(r); process.exit(1); }
    A = JSON.parse(r); bytesB64 = A.b64; delete A.b64;
    ok('A: round won, paid once, street choice made, slept to day 2', A.loop.day === 2 && A.loop.facts.delivery === 'helped' && A.loop.payouts.length === 1 && A.wallet === 700, { day: A.loop.day, facts: A.loop.facts, payouts: A.loop.payouts, wallet: A.wallet, w0: A.w0 });
    ok('A: portable package written with a save slot', A.slot && A.bytes > 1000, { bytes: A.bytes });
    const ex = await b.eval(`(async()=>{try{const h=await n0.exec({cmd:'project.exportPlayer',returnHtml:true,download:false});const t=typeof h==='string'?h:JSON.stringify(h);return JSON.stringify({len:t.length,town:t.includes('mma.building.hall')})}catch(e){return JSON.stringify({err:String(e)})}})()`, 120000);
    ok('A: Export player HTML carries the town scene', ex.includes('"town":true'), JSON.parse(ex.startsWith('{') ? ex : '{}'));
  } finally { b.close(); }
}
{
  const b = await launch({ width: 900, height: 500 });   // new temp profile: nothing from A exists here
  try {
    await b.open('/core.html?start=island');
    const pre = await b.eval(`(async()=>JSON.stringify({save:localStorage.getItem('n0.save.default'),proj:((await n0.exec({cmd:'project.list'})).projects||[]).filter(p=>!p.seed&&!/seed/.test(p.kind||'')&&/marrow/i.test(p.name||'')).length}))()`);
    ok('B: fresh profile is empty', /"proj":0/.test(pre), JSON.parse(pre));
    const r = await b.eval(`(async()=>{${W}const a=n0.app;const u=Uint8Array.from(atob(${JSON.stringify(bytesB64)}),c=>c.charCodeAt(0));const h={kind:'file',name:'marrow.n0project',data:u,queryPermission:async()=>'granted',requestPermission:async()=>'granted',getFile:async()=>new File([u],'marrow.n0project'),createWritable:async()=>({write:async()=>{},close:async()=>{}})};
      const o=await a.files.handle(await h.getFile(),h);await wait(1500);const sl=await a.save.loadSlot(a.projects.current.id,1);const m=a.save.get('mma');const wallet=a.save.get('wallet');
      await n0.exec({cmd:'mma.town',at:'venue'});await wait(1500);const s=n0.exec({cmd:'mma.town.state'});const ch=a.player.character.mats;const t=a.mma.town;const id=m&&m.last;const w1=a.save.get('wallet');t.payout(id);t.payout(id);
      return JSON.stringify({open:o&&o.ok,slot:sl.ok,m:m&&{day:m.day,facts:m.facts,payouts:m.payouts,result:m.bouts[id]&&m.bouts[id].result,look:m.look,car:m.car},wallet,town:s,skin:ch[2].color.getHex(),shorts:ch[1].color.getHex(),walletAfter:a.save.get('wallet'),w1})})()`, 180000);
    const B = JSON.parse(r); const c = B.m || {};
    ok('B: opened the file and loaded the slot', B.slot, { open: B.open });
    ok('B: day, bout result, payout and encounter choice survive', c.day === 2 && c.facts && c.facts.delivery === 'helped' && c.payouts && c.payouts.join() === A.loop.payouts.join() && c.result && c.result.outcome === 'win', { day: c.day, facts: c.facts, payouts: c.payouts });
    ok('B: same character and outfit', B.skin === A.loop.look.skin && B.shorts === A.loop.look.shorts && c.look.top === A.loop.look.top, { skin: B.skin, shorts: B.shorts });
    ok('B: wallet matches and reopening cannot pay twice', B.wallet === A.wallet && B.walletAfter === B.w1 && B.w1 === A.wallet, { wallet: B.wallet, after: B.walletAfter });
    ok('B: car is where it was left (x about 70)', B.town.car && Math.abs(B.town.car.x - 70) < 8 && Math.abs(c.car.x - 70) < 8, { car: B.town.car, saved: c.car });
  } finally { b.close(); }
}
await mkdir('docs/mma/slice3', { recursive: true }); await writeFile('docs/mma/slice3/portable.json', JSON.stringify(out, null, 1));
for (const d of readdirSync(tmpdir())) if (/^n0cdp-/.test(d)) await rm(tmpdir() + '/' + d, { recursive: true, force: true });
process.exit(out.steps.every(s => s.ok) ? 0 : 1);
