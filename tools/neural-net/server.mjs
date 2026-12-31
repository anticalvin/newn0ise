// The Neural-Net server: one process that serves the game and runs the room everyone shares. No dependencies: Node's http and a small RFC 6455 endpoint.
//   node tools/neural-net/server.mjs                 this computer only: http://localhost:8790/neural-net.html
//   node tools/neural-net/server.mjs --lan           anyone on the same network can join; the address is printed
//   PORT=8080 HOST=0.0.0.0 node tools/neural-net/server.mjs --data /data/neural-net.json --origin https://n0ise.art      behind TLS on a host, for the internet
// Options: --port, --data <file> (possessions, records, the cabinet), --origin <url,url> (which sites may connect; same host always may), --no-files (sockets only).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRoom } from '../../projects/templates/neural-net/room.js';
import { LIMITS } from '../../projects/templates/neural-net/data.js';
import { publish } from '../../projects/templates/neural-net/worlds.js';
import { readPublished } from './publish.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const OPEN = /^\/(?:neural-net\.html|core\.html|touch-guard\.js|manifest\.webmanifest|version\.json|icon\.svg|favicon\.ico|(?:assets|ui|projects|worlds\/neural)\/[\w./-]+)$/;   // what a visitor may read: the game, not the repository

export function fileStore(file) {
  let data = {}; try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw new Error('Cannot read ' + file + ': ' + e.message); }
  let timer = null; const flush = () => { timer = null; const t = file + '.tmp'; fs.writeFileSync(t, JSON.stringify(data)); fs.renameSync(t, file); };
  return { get: k => (Object.hasOwn(data, k) ? data[k] : null), set: (k, v) => { if (v === null) delete data[k]; else data[k] = structuredClone(v); timer ||= setTimeout(flush, 800); }, flush: () => { if (timer) { clearTimeout(timer); flush(); } } };
}
// without --data, people are remembered until the server stops: a dropped line still comes back to the same pockets
export function memoryStore(max = 5000) { const m = new Map(); return { get: k => (m.has(k) ? structuredClone(m.get(k)) : null), set(k, v) { m.delete(k); if (v === null) return; m.set(k, structuredClone(v)); if (m.size > max) m.delete([...m.keys()].find(x => x !== 'world')); }, flush() {} }; }
const frame = (op, body) => { const n = body.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null; if (!h) throw new Error('message too large'); return Buffer.concat([h, body]); };

for (const [id, m] of readPublished()) { const bad = publish(id, m); if (bad.length) console.error('Not published: ' + id + ' (' + bad.join(', ') + ')'); }
export async function serve({ port = 8790, host = '127.0.0.1', data = null, origins = [], files = true, rules, hz = 60, quiet = false } = {}) {
  const store = data ? fileStore(data) : memoryStore(), room = createRoom({ store, rules, rankRandom: () => ({token:crypto.randomBytes(16).toString('hex'),seed:crypto.randomInt(1,0x7fffffff)}), rankOwner:key=>crypto.createHash('sha256').update('nn-ranked-v1:'+key).digest('hex') }), socks = new Set(), perIp = new Map();
  const server = http.createServer((q, r) => {
    const send = (code, body, type = 'text/plain') => { r.writeHead(code, { 'content-type': type, 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' }); r.end(body); };
    if (q.method !== 'GET' && q.method !== 'HEAD') return send(405, 'GET only');
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { return send(400, 'Bad address'); }
    if (p === '/neural-net/health') return send(200, JSON.stringify({ ok: true, players: room.players.size, max: LIMITS.players }), 'application/json');
    if (p === '/') { r.writeHead(302, { location: '/neural-net.html' }); return r.end(); }
    if (!files || !OPEN.test(p) || p.includes('..')) return send(404, 'Not here');
    const f = path.join(ROOT, p); fs.stat(f, (e, s) => { if (e || !s.isFile()) return send(404, 'Not here'); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-length': s.size, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); if (q.method === 'HEAD') return r.end(); fs.createReadStream(f).on('error', () => r.destroy()).pipe(r); });
  });
  server.on('upgrade', (q, sock) => {
    const refuse = (c, t) => { sock.end(`HTTP/1.1 ${c} ${t}\r\nConnection: close\r\n\r\n`); }, key = q.headers['sec-websocket-key'], origin = q.headers.origin, ip = q.socket.remoteAddress || '?';
    if (new URL(q.url, 'http://x').pathname !== '/neural-net/ws' || !key || (q.headers.upgrade || '').toLowerCase() !== 'websocket') return refuse(404, 'Not Found');
    if (origin) { let h = null; try { h = new URL(origin).host; } catch { /* refused below */ } if (h !== q.headers.host && !origins.includes(origin)) return refuse(403, 'Forbidden'); }
    if ((perIp.get(ip) || 0) >= 12) return refuse(429, 'Too Many Requests'); perIp.set(ip, (perIp.get(ip) || 0) + 1);
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); sock.setNoDelay(true);
    const c = { sock, id: null, alive: Date.now(), born: Date.now(), buf: Buffer.alloc(0) }; socks.add(c); let done = false;
    const bye = () => { if (done) return; done = true; socks.delete(c); perIp.set(ip, perIp.get(ip) - 1); if (!perIp.get(ip)) perIp.delete(ip); if (c.id) room.leave(c.id); sock.destroy(); }; c.bye = bye;
    const send = m => { if (!done && sock.writable && sock.writableLength < 262144) sock.write(frame(1, Buffer.from(JSON.stringify(m)))); };   // a client that cannot keep up misses snapshots instead of filling memory
    const text = s => { let m; try { m = JSON.parse(s); } catch { return bye(); } if (!m || typeof m !== 'object') return bye(); if (!c.id) { if (m.k !== 'hello') return bye(); c.id = room.join(send, m); if (!c.id) setTimeout(bye, 200); } else room.message(c.id, m); };
    sock.on('data', d => {
      c.alive = Date.now(); c.buf = c.buf.length ? Buffer.concat([c.buf, d]) : d;
      while (c.buf.length >= 2 && !done) {
        const b0 = c.buf[0], b1 = c.buf[1], op = b0 & 15; let n = b1 & 127, at = 2; if (!(b1 & 128) || !(b0 & 128) || n === 127) return bye();   // clients must mask; nothing the game sends is split or that long
        if (n === 126) { if (c.buf.length < 4) return; n = c.buf.readUInt16BE(2); at = 4; } if (n > LIMITS.bytes) return bye(); if (c.buf.length < at + 4 + n) return;
        const mask = c.buf.subarray(at, at + 4), body = Buffer.from(c.buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= mask[i & 3]; c.buf = c.buf.subarray(at + 4 + n);
        if (op === 8) return bye(); if (op === 9) { sock.write(frame(10, body)); continue; } if (op === 1) text(body.toString('utf8')); else if (op !== 10) return bye();
      }
    });
    sock.on('close', bye); sock.on('error', bye); sock.on('end', bye);
  });
  let last = performance.now(); const tick = setInterval(() => { const n = performance.now(); room.step((n - last) / 1000); last = n; }, 1000 / hz);
  const beat = setInterval(() => { const n = Date.now(); for (const c of [...socks]) { if (n - c.alive > 15000 || (!c.id && n - c.born > 5000)) c.bye(); else if (c.sock.writable) c.sock.write(frame(9, Buffer.alloc(0))); } }, 4000);
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, host, ok); });
  const at = server.address().port; if (!quiet) { console.log(`NEURAL-NET  http://localhost:${at}/neural-net.html`); if (host === '0.0.0.0') for (const l of Object.values(os.networkInterfaces())) for (const a of l || []) if (a.family === 'IPv4' && !a.internal) console.log(`On this network:  http://${a.address}:${at}/neural-net.html`); }
  return { room, port: at, url: `ws://127.0.0.1:${at}/neural-net/ws`, close: async () => { clearInterval(tick); clearInterval(beat); for (const c of [...socks]) c.bye(); store && store.flush(); await new Promise(r => server.close(r)); } };
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = n => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : undefined; };
  const s = await serve({ port: +(opt('port') || process.env.PORT || 8790), host: a.includes('--lan') ? '0.0.0.0' : process.env.HOST || '127.0.0.1', data: opt('data') || null, origins: (opt('origin') || '').split(',').filter(Boolean), files: !a.includes('--no-files') });
  for (const g of ['SIGINT', 'SIGTERM']) process.on(g, () => s.close().then(() => process.exit(0)));
}
