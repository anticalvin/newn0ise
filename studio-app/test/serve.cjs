/* Static server for the Studio browser tests: node studio-app/test/serve.cjs [port]   (default 8791)
   python3 -m http.server resets connections when a page asks for 30+ scripts at once, which shows up as "StudioDocument is not defined".
   This one has a deep listen backlog and keep-alive, so the Playwright suites are repeatable. No dependencies. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname,'..','..'), port = +process.argv[2] || 8791;
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.cjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
http.createServer((q,r) => {
  let f = path.join(root,decodeURIComponent(q.url.split('?')[0]));
  if (f.endsWith(path.sep)) f = path.join(f,'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end('not found'); }
  r.setHeader('content-type',types[path.extname(f)] || 'application/octet-stream'); r.setHeader('cache-control','no-store');
  fs.createReadStream(f).pipe(r);
}).listen({port,backlog:1024,host:'127.0.0.1'},() => console.log('serving',root,'on http://127.0.0.1:'+port));
