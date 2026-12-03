/* n0ise design server. One service, three doors:
     MCP over HTTP   POST /mcp          (Claude, ChatGPT, Cursor, any MCP client; tools: create_studio_design, revise_studio_design)
     MCP over stdio  node tools/design/stdio.mjs   (local clients that launch a process)
     REST + OpenAPI  POST /api/designs, POST /api/designs/revise   (anything that can call HTTP; see openapi.json)
   Plus the private link routes GET /d/<token>/project.n0studio.json | preview.png and a read-only copy of Studio itself.
   node tools/design/server.mjs   env: PORT (8800), PUBLIC_BASE_URL, N0_DESIGN_KEY (bearer for /mcp and /api), N0_DESIGN_DIR, OPENAI_API_KEY, N0_LINK_TTL_MS */
import http from 'node:http';
import net from 'node:net';
import {readFile,stat} from 'node:fs/promises';
import {join,extname,resolve} from 'node:path';
import {timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {repoRoot} from './studio.mjs';
import {createService} from './core.mjs';
import {createRenderer} from './render.mjs';
import {createImageGen} from './imagegen.mjs';
import {handleRpc} from './mcp.mjs';

const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
const PUBLIC_PATHS = [/^\/studio-app\.html$/,/^\/studio-app\//,/^\/src\//,/^\/ui\//,/^\/assets\//,/^\/touch-guard\.js$/,/^\/icon\.svg$/,/^\/glass\.(css|js)$/,/^\/manifest\.webmanifest$/,/^\/index\.html$/];

export async function startServer({port = Number(process.env.PORT || 8800),dir = process.env.N0_DESIGN_DIR || join(repoRoot,'tmp','designs'),publicBase,key = process.env.N0_DESIGN_KEY,env = process.env,render,imagegen,ttlMs,now} = {}) {
  if (!port) port = await new Promise(ok => { const t = net.createServer().listen(0,'127.0.0.1',() => { const p = t.address().port; t.close(() => ok(p)); }); });
  const base = publicBase || env.PUBLIC_BASE_URL || `http://127.0.0.1:${port}`;
  imagegen ||= createImageGen({dir,env});
  render ||= createRenderer({studioUrl:`http://127.0.0.1:${port}`,env});
  const service = await createService({dir,publicBase:base.replace(/\/$/,''),render,imagegen,ttlMs,now}).init();
  const authed = req => { if (!key) return true; const h = req.headers.authorization || '', want = 'Bearer '+key; return h.length === want.length && timingSafeEqual(Buffer.from(h),Buffer.from(want)); };
  const json = (res,status,body,headers = {}) => { res.writeHead(status,{'content-type':'application/json','cache-control':'no-store',...headers}); res.end(JSON.stringify(body)); };
  const readBody = (req,max = 12e6) => new Promise((ok,no) => { const parts = []; let n = 0; req.on('data',c => { n += c.length; if (n > max) { no(Object.assign(Error('Request too large.'),{status:413})); req.destroy(); } else parts.push(c); }); req.on('end',() => ok(Buffer.concat(parts).toString('utf8'))); req.on('error',no); });
  const errBody = e => ({error:{code:e.code || (e.design ? 'invalid' : 'server'),message:e.design ? e.message : 'The design server hit an unexpected error. Nothing was saved.'}});
  const status = e => e.code === 'not_found' ? 404 : e.code === 'stale' || e.code === 'conflict' ? 409 : e.design ? 400 : 500;

  const server = http.createServer(async (req,res) => {
    try {
      const url = new URL(req.url,'http://x'), p = url.pathname;
      const link = /^\/d\/([A-Za-z0-9_-]+)\/([\w.-]+)$/.exec(p);
      if (link) {
        if (req.method === 'OPTIONS') { res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-methods':'GET','access-control-max-age':'600'}); return res.end(); }
        const r = await service.resolve(link[1],link[2]);
        const h = {'access-control-allow-origin':'*','cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
        if (r.status !== 200) { res.writeHead(r.status,{...h,'content-type':'text/plain'}); return res.end(r.status === 410 ? 'This link has expired.' : 'Not found.'); }
        res.writeHead(200,{...h,'content-type':r.type,...(url.searchParams.has('download') ? {'content-disposition':'attachment; filename="design.n0studio.json"'} : {})}); return res.end(r.body);
      }
      if (p === '/api/ping') return json(res,200,{n0ise_design:true,auth:!!key},key ? {'access-control-allow-origin':'*'} : {});
      if (key && p.startsWith('/api/') && req.method === 'OPTIONS') { res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST','access-control-max-age':'600'}); return res.end(); }
      if (p === '/mcp' || p.startsWith('/api/')) {
        if (!authed(req)) return json(res,401,{error:{code:'unauthorized',message:'Missing or wrong bearer key.'}},{'www-authenticate':'Bearer'});
        if (p === '/mcp') {
          if (req.method !== 'POST') return json(res,405,{error:{code:'method',message:'Use POST with a JSON-RPC body.'}},{allow:'POST'});
          let msg; try { msg = JSON.parse(await readBody(req)); } catch (e) { return json(res,e.status || 400,{jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}); }
          const out = Array.isArray(msg) ? (await Promise.all(msg.map(m => handleRpc(m,service)))).filter(Boolean) : await handleRpc(msg,service);
          if (!out || (Array.isArray(out) && !out.length)) { res.writeHead(202); return res.end(); }
          return json(res,200,out);
        }
        if (req.method === 'GET' && p === '/api/drafts') return json(res,200,{drafts:await service.recent(Number(url.searchParams.get('limit')) || 12)},key ? {'access-control-allow-origin':'*'} : {});
        if (req.method === 'POST' && (p === '/api/designs' || p === '/api/designs/revise')) {
          let body; try { body = JSON.parse(await readBody(req)); } catch { return json(res,400,{error:{code:'invalid',message:'The body must be JSON.'}}); }
          if (!body || typeof body !== 'object' || Array.isArray(body)) return json(res,400,{error:{code:'invalid',message:'The body must be a JSON object.'}});
          try { return json(res,200,await (p === '/api/designs' ? service.create(body) : service.revise({draft:body.draft,expectedRevision:body.expectedRevision,operations:body.operations,idempotency_key:body.idempotency_key}))); }
          catch (e) { return json(res,status(e),errBody(e)); }
        }
        return json(res,404,{error:{code:'not_found',message:'No such route.'}});
      }
      if (p === '/openapi.json') { res.writeHead(200,{'content-type':'application/json'}); return res.end(await readFile(join(repoRoot,'tools','design','openapi.json'),'utf8').then(t => t.replaceAll('{{BASE}}',base))); }
      if (p === '/' ) { res.writeHead(302,{location:'/studio-app.html'}); return res.end(); }
      if (req.method === 'GET' && PUBLIC_PATHS.some(re => re.test(p))) {
        const f = resolve(join(repoRoot,decodeURIComponent(p)));
        if (f.startsWith(repoRoot) && (await stat(f).catch(() => null))?.isFile()) { res.writeHead(200,{'content-type':TYPES[extname(f)] || 'application/octet-stream','cache-control':'no-store'}); return res.end(await readFile(f)); }
      }
      res.writeHead(404,{'content-type':'text/plain'}); res.end('Not found.');
    } catch (e) { try { json(res,e.status || 500,errBody(e)); } catch {} }
  });
  await new Promise(ok => server.listen(port,'127.0.0.1',ok));
  return {server,service,render,port:server.address().port,base,close:async () => { await new Promise(ok => server.close(ok)); await render.close?.(); }};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await startServer();
  console.log(`n0ise design server on ${s.base}  (MCP: ${s.base}/mcp, REST: ${s.base}/api/designs, Studio: ${s.base}/studio-app.html)`);
  if (!process.env.N0_DESIGN_KEY && process.env.PUBLIC_BASE_URL) console.warn('Warning: PUBLIC_BASE_URL is set but N0_DESIGN_KEY is not, so anyone with the URL can create designs.');
}
