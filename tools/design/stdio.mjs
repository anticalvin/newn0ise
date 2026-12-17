/* MCP over stdio for clients that launch a local process:  node tools/design/stdio.mjs
   (uses the same service; links point at PUBLIC_BASE_URL or the local Studio the process serves). */
import {createInterface} from 'node:readline';
import {startServer} from './server.mjs';
import {handleRpc} from './mcp.mjs';
const s = await startServer({port:Number(process.env.PORT || 0) || 0});
const rl = createInterface({input:process.stdin});
for await (const line of rl) {
  if (!line.trim()) continue;
  let msg; try { msg = JSON.parse(line); } catch { process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}})+'\n'); continue; }
  const out = Array.isArray(msg) ? (await Promise.all(msg.map(m => handleRpc(m,s.service,s.agent)))).filter(Boolean) : await handleRpc(msg,s.service,s.agent);
  if (out && (!Array.isArray(out) || out.length)) process.stdout.write(JSON.stringify(out)+'\n');
}
await s.close();
