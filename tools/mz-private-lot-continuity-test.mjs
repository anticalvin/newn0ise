import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {survey} from '../projects/templates/open-world/lots.js';
import {shopfront} from '../projects/templates/open-world/yardkit.js';
import {rasterizeTile,CELL,SURF} from '../projects/templates/open-world/surface.js';
const run=g=>{let p;do p=g.next();while(!p.done);return p.value;};
const root=new URL('../data/world/za/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',root)));
const fixtures=[
 ['capetown','1_5',[966465896,966465894],96],
 ['capetown','2_-9',[914773315,914773223],1],
 ['johannesburg','-3_-6',[1506751946,1506751943],1],
 ['durban','0_-6',[1186802040,1186802039],5],
];
test('two separate owners in a central urban block are not shopfront/open-lot neighbors',()=>{
 const a={kind:'home',zone:'centre'},b={kind:'home',zone:'centre'},lots=[a,b];assert.equal(shopfront({a:1,b:2,privatePair:true},lots),false);assert.equal(shopfront({a:1,b:2,privatePair:false},lots),true);
});
for(const [city,key,pair,otherLanes] of fixtures)test(city+' '+key+' formerly missing inferred boundary is closed without changing public/business lanes',()=>{
 const f=fs.readFileSync(new URL(city+'/t_'+key+'.json',root));assert.equal(crypto.createHash('sha256').update(f).digest('hex'),manifest.regions[city].tiles[key].sha256);
 const t=JSON.parse(f),S=rasterizeTile(t,1000),cls=(x,z)=>S.g[Math.floor(z/CELL)*S.n+Math.floor(x/CELL)],L=run(survey(t,cls,()=>({zone:'suburb'})));
 const owners=pair.map(id=>L.lots.find(l=>l.id===id));assert.ok(owners.every(l=>l?.kind==='home'&&l.land>0));assert.notEqual(owners[0].o,owners[1].o);
 const shared=q=>q.a===owners[0].o&&q.b===owners[1].o||q.a===owners[1].o&&q.b===owners[0].o;
 const walls=L.walls.filter(shared);assert.ok(walls.length>0);assert.ok(walls.every(w=>w.privatePair&&!w.street&&w.a!==w.b));assert.ok(walls.reduce((n,w)=>n+w.L,0)>8);
 const pairs=L.lanes.filter(q=>L.lots[q.a-1]?.kind==='home'&&L.lots[q.b-1]?.kind==='home');assert.equal(pairs.length,0);assert.equal(L.lanes.length,otherLanes);
 // The linked source segments retain one run id per actual connected chain;
 // no width-band settlement can delete the short links of the same boundary.
 for(const w of walls){assert.ok(w.run>0);for(const v of walls){if(v===w)continue;const close=Math.min(Math.hypot(w.x1-v.x0,w.z1-v.z0),Math.hypot(w.x0-v.x1,w.z0-v.z1));if(close<1e-6)assert.equal(w.run,v.run);}}
 console.log(city,key,pair,Math.round(walls.reduce((n,w)=>n+w.L,0)),L.lanes.length);
});
