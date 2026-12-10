// Agent side over the REAL MCP bridge: stdio client -> tools/mcp/server.mjs -> websocket -> the page. Reads the take, proposes three shots, applies, then revises only audio.
import { launch } from './cdp.mjs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), req = createRequire(join(root, 'tools/mcp/package.json'));
const { Client } = await import(req.resolve('@modelcontextprotocol/sdk/client/index.js')); const { StdioClientTransport } = await import(req.resolve('@modelcontextprotocol/sdk/client/stdio.js'));
const client = new Client({ name: 'direct-check', version: '1' }); await client.connect(new StdioClientTransport({ command: 'node', args: [join(root, 'tools/mcp/server.mjs')] }));
const call = async (name, a) => { const r = await client.callTool({ name, arguments: a }); const t = r.content && r.content[0] && r.content[0].text; try { return JSON.parse(t); } catch (e) { return { raw: t }; } };
const b = await launch({ width: 900, height: 560 }); const res = []; const ok = (n, c, d) => { res.push({ step: n, ok: !!c, ...(c ? {} : { actual: d }) }); };
try {
  await b.open('/core.html?start=first-light&fldebug&mcp=ws://127.0.0.1:8787', '!!document.querySelector("[data-act=begin]")'); await b.eval(`document.querySelector('[data-act="begin"]').click();new Promise(r=>setTimeout(r,1500))`);
  await b.eval(`n0.exec({cmd:'direction.takeadd',id:'t1',label:'Walk',keys:[[0,24,1.6,22,0,0,57],[1,24,1.6,23,0,0,57],[2,24,1.6,24,0,0,57],[3,24,1.6,25,0,0,57]],markers:[{t:1.5,label:'door'}]});0`);
  const find = await call('n0_direct_find', {}); ok('find answers', find && !find.raw?.includes('rror'), find);
  const rd = await call('n0_direct_read', { from: 0, to: 3 }); ok('read returns rev', rd && (rd.rev !== undefined || (rd.result && rd.result.rev !== undefined)), rd);
  const P = await call('n0_direct_propose', { label: 'three shots', commands: [
    { cmd: 'direction.anchor', id: 'counter', pos: [26, 2.8, 21], yaw: 0 }, { cmd: 'direction.anchor', id: 'door', pos: [25, 2.8, 26], yaw: 0 },
    { cmd: 'direction.shot', id: 's1', take: 't1', trim: [0, 1] }, { cmd: 'direction.shot', id: 's2', take: 't1', trim: [1, 2] }, { cmd: 'direction.shot', id: 's3', take: 't1', trim: [2, 3] }] });
  const d = P.draft || (P.result && P.result.draft); ok('propose returns a draft', !!d, P);
  const A = await call('n0_direct_apply', { draft: d }); ok('apply', A.ok !== false && !A.raw?.includes('rror'), A);
  await b.eval(`n0.exec({cmd:'direction.patch',kind:'shot',id:'s3',set:{cut:'dissolve',dur:0.8}});0`);   // the human changes the last shot
  const rd2 = await call('n0_direct_read', { shot: 's3' }); const s3 = rd2.shot || (rd2.result && rd2.result.shot); ok('agent reads the human edit', s3 && s3.cut === 'dissolve', rd2);
  const P2 = await call('n0_direct_propose', { label: 'audio cue only', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'bell', mode: 'cue', at: 0.2 } } }] });
  const d2 = P2.draft || (P2.result && P2.result.draft); const A2 = await call('n0_direct_apply', { draft: d2 }); ok('audio-only revision applies', A2.ok !== false && !A2.raw?.includes('rror'), A2);
  const fin = await b.eval(`JSON.stringify(n0.exec({cmd:'direction.state'}).shots.map(s=>[s.id,s.cut||'cut',s.dur||s.trim,s.audio&&s.audio.id]))`);
  ok('human cut survives the agent edit', JSON.parse(fin)[2][1] === 'dissolve' && JSON.parse(fin)[2][3] === 'bell', fin);
  let refused = false; try { await call('n0_direct_propose', { commands: [{ cmd: 'sequence.play' }] }); } catch (e) { refused = /direction\.\* editing commands/.test(String(e.message)); } ok('non-direction command refused by the tool schema', refused, 'accepted');
} catch (e) { ok('exception', false, String(e.message || e)); }
finally { await b.close(); await client.close(); const failed = res.find(r => !r.ok); console.log(JSON.stringify({ ok: !failed, via: 'mcp', steps: res.length, failed: failed || null })); process.exit(failed ? 1 : 0); }
