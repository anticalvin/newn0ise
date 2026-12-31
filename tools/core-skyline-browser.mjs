import {createServer} from 'node:http';import {readFile,mkdir} from 'node:fs/promises';import {extname,resolve} from 'node:path';import assert from 'node:assert/strict';import {browser,sleep} from './neural-net-play.mjs';
const base=process.env.BLANK_ASSET_ROOT||resolve(process.cwd(),'../core-photographic-lighting'),M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const s=createServer(async(q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]);if(p.includes('..'))return r.writeHead(404).end();for(const dir of [process.cwd(),base])try{const b=await readFile(dir+(p==='/'?'/core.html':p));return r.writeHead(200,{'content-type':M[extname(p)]||'application/octet-stream'}).end(b);}catch{}r.writeHead(404).end();});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:1120,h:700});await mkdir('previews',{recursive:true});
try{const p=await b.page('http://127.0.0.1:'+s.address().port+'/core.html?start=blank','window.n0&&n0.app.phys.ready&&n0.app.level&&!n0.app.ui.modalOpen()');
const result = await p.eval(`
  const a=n0.app,q=s=>document.querySelector(s);
  q('[data-workspace=Build]').click();
  q('[data-build-tab=game]').click();
  q('[data-skyline]').click();
  const doc=JSON.parse(JSON.stringify(a.lv.exportDoc()));
  const loaded=n0.exec({cmd:'level.load',doc});
  if(!loaded.ok) throw Error(loaded.msg);
  const records=[...a.entities.recs.values()];
  a.hold=true;
  a.setMode('explore');
  a.input.mv.run=true;
  a.input.mv.y=1;
  for(let i=0;i<60;i++) a.fixedStep({},false);
  const out={count:records.length,coins:records.filter(r=>r.prefab==='gadget.collect').length,
    goal:records.find(r=>r.prefab==='gadget.goal')?.parameters.count,
    run:a.player.motionSettings.run,position:a.player.pos.toArray()};
  a.setMode('edit');
  out.after=a.entities.recs.size;
  return out;
`);
console.log(result);
assert.equal(result.count,98);
assert.equal(result.coins,21);
assert.equal(result.goal,12);
assert.equal(result.run,8.4);
assert.equal(result.after,result.count);
assert.ok(result.position[2]<4);
}finally{await b.close();s.close();}
