import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const m=read(process.argv[2]||'.well-known/n0ise-navigation.json'), r=m.routes, c=m.contracts;
assert.equal(m.schemaVersion,1); assert.equal(m.base,'https://n0ise.art/');
for(const [id,x] of Object.entries(r)){
  assert.ok(x.path.startsWith('/')&&fs.existsSync(x.file)&&x.entry&&x.kind,id);
  assert.ok(r[x.exit]&&(x.links||[]).every(k=>r[k]),id);
}
for(const [a,b,detail] of m.handoffs)assert.ok(r[a]&&r[b]&&detail);
for(const p of new Set([...m.sources,...Object.values(m.entrypoints),c.three.docs,c.core.docs]))
  assert.ok(fs.existsSync(({'/agents':'agents.html','/hub':'hub.html'})[p]||p.slice(1)),p);
// Public discovery: homepage's machine-readable help link and explicit guide,
// map and schema links for people and agents already on /agents or /llms.txt.
const home=fs.readFileSync('index.html','utf8'), agents=fs.readFileSync('agents.html','utf8'), llms=fs.readFileSync('llms.txt','utf8');
const mapPath='.well-known/n0ise-navigation.json';
assert.ok(home.includes('rel="help" type="application/json" href="/'+mapPath+'"'));
for(const path of [mapPath,'.well-known/n0ise-navigation.schema.json','docs/AGENT-NAVIGATION.md']){
  assert.ok(fs.existsSync(path),path);
  assert.ok(agents.includes('href="'+path+'"'),path+' not linked from /agents');
  assert.ok(llms.includes('](https://n0ise.art/'+path+')'),path+' not linked from /llms.txt');
}
assert.ok(fs.readFileSync('studio.html','utf8').split('</script>')[0].includes('3d.html'));
const rest=Object.fromEntries(Object.entries(read('openapi.json').paths).flatMap(([path,ops])=>Object.entries(ops).map(([method,x])=>[x.operationId,method.toUpperCase()+' '+path])));
assert.deepEqual(rest,c.rest.operations);
const card=read('.well-known/mcp.json');assert.deepEqual(card,read('.well-known/mcp/server-card.json'));
assert.equal(read('mcp.json').mcpServers.n0ise.url,c.mcp.url);assert.equal(card.transport.url,c.mcp.url);
assert.deepEqual(card.tools.map(x=>x.name).sort(),[...c.mcp.declaredTools].sort());
const names=new Set(read('.well-known/n0ise-tools.json').tools.map(x=>x.name));
assert.equal(names.size,c.studio.countAtSnapshot);assert.ok(c.studio.examples.every(n=>names.has(n)));
console.log(`${Object.keys(r).length} route entries, ${m.handoffs.length} handoffs, ${names.size} Studio operations verified`);
