#!/usr/bin/env node
/* n0ise design CLI: the same service as the MCP server, no server to run.
     node tools/design/cli.mjs templates
     node tools/design/cli.mjs make <spec.json | template-name> [--asset id=fixture|id=./file.png|id="a prompt"] [--text layerId="New text"] [--out dir]
     node tools/design/cli.mjs revise <draftId> <revision> '<ops json>' [--out dir]
     node tools/design/cli.mjs list
     node tools/design/cli.mjs serve [--port 8800]          (Studio + MCP + REST, prints an Open link for the latest draft)
   Each make/revise renders the real Studio, writes preview.png and project.n0studio.json to --out (default tmp/design-out/<draft>) and prints layers and layout warnings. */
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './server.mjs';
import {enforceCliAccess} from '../cli-access.mjs';
await enforceCliAccess();
const root = resolve(dirname(fileURLToPath(import.meta.url)),'..','..'), tdir = join(root,'studio-app','starter','templates');
const [cmd,...rest] = process.argv.slice(2);
const flags = {}, pos = []; for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (a.startsWith('--')) { const k = a.slice(2); (flags[k] ||= []).push(k === 'port' || k === 'out' ? rest[++i] : rest[++i]); } else pos.push(a); }
const die = m => { console.error(m); process.exit(1); };
const templates = async () => (await readdir(tdir).catch(() => [])).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/,'')).sort();

async function report(r,out,svc) {
  const d = out || join(root,'tmp','design-out',r.draft_id); await mkdir(d,{recursive:true});
  const png = await svc.resolveLink(r.links.preview); await writeFile(join(d,'preview.png'),png);
  const proj = await fetch(r.links.project_download.replace('?download=1','')).then(x => x.arrayBuffer()).catch(() => null);
  if (proj) await writeFile(join(d,'project.n0studio.json'),Buffer.from(proj));
  console.log(`draft ${r.draft_id}  revision ${r.revision}  ${r.canvas.width}x${r.canvas.height}`);
  console.log('layers (top first):'); for (const l of r.layers) console.log(`  ${l.id.padEnd(14)} ${l.type}${l.text ? '  "'+l.text+'"' : ''}`);
  console.log('preview  ', join(d,'preview.png')); if (proj) console.log('project  ', join(d,'project.n0studio.json'),'(open with File > Open in Studio)');
  if (r.warnings?.length) { console.log('LAYOUT WARNINGS (look at the preview, then revise):'); for (const w of r.warnings) console.log('  -',w.message); } else console.log('layout check: no problems found');
}
async function assetsFrom(list = []) {
  const o = {}; for (const a of list) { const i = a.indexOf('='); if (i < 1) die('--asset needs id=value'); const id = a.slice(0,i), v = a.slice(i+1);
    o[id] = v === 'fixture' ? {fixture:'subject'} : /\.(png|webp|jpe?g)$/i.test(v) ? {base64:(await readFile(resolve(v))).toString('base64')} : {generate:{prompt:v}}; }
  return o;
}
if (cmd === 'templates') { for (const t of await templates()) { const s = JSON.parse(await readFile(join(tdir,t+'.json'),'utf8')); console.log(t.padEnd(16),`${s.canvas.width}x${s.canvas.height}`,s.layers.filter(l => l.type === 'text').map(l => l.id).join(', ')); } process.exit(0); }
if (!['make','revise','list','serve'].includes(cmd)) die('Usage: cli.mjs templates | make <spec|template> | revise <draft> <rev> <ops> | list | serve');

const s = await startServer({port:cmd === 'serve' ? Number(flags.port?.[0] || 8800) : 0}).catch(e => die('Could not start: '+e.message));
const done = async code => { await s.close(); process.exit(code); };
try {
  if (cmd === 'make') {
    if (!pos[0]) die('make needs a spec file or a template name (see: templates).');
    const file = (await templates()).includes(pos[0]) ? join(tdir,pos[0]+'.json') : resolve(pos[0]);
    const spec = JSON.parse(await readFile(file,'utf8'));
    for (const t of flags.text || []) { const i = t.indexOf('='), l = spec.layers.find(x => x.id === t.slice(0,i)); if (!l || l.type !== 'text') die(`--text: no text layer "${t.slice(0,i)}".`); l.text = t.slice(i+1); }
    const assets = {...(spec.assets || {}),...await assetsFrom(flags.asset)}; delete spec.assets;
    const needs = spec.layers.filter(l => l.type === 'image' && !assets[l.asset]).map(l => l.asset);
    if (needs.length) die(`This design needs image asset(s): ${[...new Set(needs)].join(', ')}. Pass --asset ${needs[0]}=fixture | ./file.png | "a prompt".`);
    await report(await s.service.create({spec,assets}),flags.out?.[0],s.service);
  } else if (cmd === 'revise') {
    const [draft,rev,ops] = pos; if (!draft || !rev || !ops) die("revise <draftId> <revision> '<ops json>'");
    await report(await s.service.revise({draft,expectedRevision:Number(rev),operations:JSON.parse(ops)}),flags.out?.[0],s.service);
  } else if (cmd === 'list') {
    for (const d of await s.service.recent(30)) console.log(d.draft_id,'rev',d.revision,`${d.canvas.width}x${d.canvas.height}`,d.updated,d.name || '');
  } else {
    const latest = (await s.service.recent(1))[0];
    console.log(`n0ise design server on ${s.base}\n  Studio   ${s.base}/studio-app.html   (File > Assistant shows connect snippets and your drafts)\n  MCP      ${s.base}/mcp\n  REST     ${s.base}/openapi.json`);
    if (latest) console.log('  Latest   ',latest.links.open_in_n0ise ?? `${s.base}/studio-app.html#draft=${latest.links.preview.split('/d/')[1].split('/')[0]}&api=${encodeURIComponent(s.base)}`);
    await new Promise(() => {});
  }
  await done(0);
} catch (e) { console.error(e.design ? e.message : e.stack); await done(1); }
