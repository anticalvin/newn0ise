/* Where movie frames go: ffmpeg when it works on this computer, otherwise Chrome's own H.264 encoder with the repo's MP4 writer (studio-app/mp4.mjs). */
import {spawn, spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
let ok; export const hasFfmpeg = () => ok ??= !process.env.N0_NO_FFMPEG && spawnSync('ffmpeg', ['-version'], {stdio: 'ignore'}).status === 0;
export async function movieSink(out, {w, h, fps, frames}) {
  if (hasFfmpeg()) {
    const args = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-', ...(out.endsWith('.gif') ? ['-vf', 'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4'] : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']), out], ff = spawn('ffmpeg', args, {stdio: ['pipe', 'ignore', 'pipe']}); let err = ''; ff.stderr.on('data', d => { err += d; }); ff.stdin.on('error', () => {});
    const end = new Promise((yes, no) => { ff.on('error', no); ff.on('close', c => c ? no(Error(`ffmpeg stopped: ${err.trim()}`)) : yes()); }); end.catch(() => {});
    return {write: b => ff.stdin.write(b) ? null : Promise.race([new Promise(r => ff.stdin.once('drain', r)), end]), end: () => { ff.stdin.end(); return end; }, cancel: () => ff.kill()};
  }
  if (out.endsWith('.gif')) throw Error('GIF movies need ffmpeg. Use a name that ends in .mp4, or --frames folder for single pictures.');
  const {launch} = await import('../cdp.mjs'), queue = [], waiting = []; let bytes = null; const give = () => { while (queue.length && waiting.length) { const r = waiting.shift(); r.writeHead(200, {'content-type': 'application/octet-stream'}); r.end(queue.shift()); room.splice(0).forEach(f => f()); } }, room = [];
  const b = await launch({width: 64, height: 64, request: async (q, r) => { if (q.url === '/__movie') { r.writeHead(200, {'content-type': 'text/html'}); r.end('<!doctype html><title>n0 movie</title>'); return true; } if (q.url.startsWith('/__frame')) { waiting.push(r); give(); return true; } if (q.url === '/__done') { const c = []; for await (const x of q) c.push(x); bytes = Buffer.concat(c); r.end('ok'); return true; } return false; }});
  await b.open('/__movie', '!!document.body');
  const work = b.eval(`(async()=>{const {renderMp4}=await import('/studio-app/mp4.mjs');const w=${w},h=${h},c=new OffscreenCanvas(w,h),g=c.getContext('2d'),next=async i=>new ImageData(new Uint8ClampedArray(await(await fetch('/__frame'+i)).arrayBuffer()),w,h);let k=0,f=await next(0);const r=await renderMp4({plan:{width:w,height:h,fps:${fps},frames:${frames}},canvas:c,byteLimit:2e9,draw:()=>g.putImageData(f,0,0),yieldFrame:async()=>{if(++k<${frames})f=await next(k)}});if(!r)return 'This Chrome has no H.264 encoder. Use --frames folder to save pictures.';await fetch('/__done',{method:'POST',body:r});return 'ok'})()`, 36e5);
  work.catch(() => {}); let failed = null; work.then(r => { if (r !== 'ok') failed = Error(String(r)); room.splice(0).forEach(f => f()); });
  return {write: x => { if (failed) throw failed; queue.push(x); give(); return queue.length > 4 ? new Promise(r => room.push(r)) : null; }, end: async () => { const r = await work; b.close(); if (r !== 'ok' || !bytes) throw Error(String(r)); writeFileSync(out, bytes); }, cancel: () => b.close()};
}
