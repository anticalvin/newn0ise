/* One image-generation call for the subject, as a standalone transparent PNG. Server-side key, hourly limit, in-flight and on-disk
   de-duplication (an identical brief is never generated twice), result inspected before use. Only the brief is sent: no document, no user data. */
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {Design} from './studio.mjs';

export function createImageGen({dir,env = process.env,fetchImpl = fetch}) {
  const model = env.N0_IMAGE_MODEL || 'gpt-image-1', base = env.OPENAI_BASE_URL || 'https://api.openai.com', size = '1024x1536';
  const limit = Number(env.N0_IMAGE_LIMIT_PER_HOUR || 6), window = [], inflight = new Map();
  const stats = {calls:0,cacheHits:0};
  const frame = brief => 'A single subject, centred, isolated on a fully transparent background. No text, no letters, no logo, no border, no ground shadow plane, no background scene. Subject: ' + brief;
  async function run(brief,key) {
    if (!env.OPENAI_API_KEY) { const e = Error('Image generation is not configured on this server. Set OPENAI_API_KEY, or supply the subject as base64 or a fixture.'); e.design = true; throw e; }
    const now = Date.now(); while (window.length && now-window[0] > 36e5) window.shift();
    if (window.length >= limit) { const e = Error(`Image generation limit reached (${limit} per hour). Reuse an existing asset or try again later.`); e.design = true; throw e; }
    window.push(now); stats.calls++;
    const res = await fetchImpl(base+'/v1/images/generations',{method:'POST',headers:{authorization:'Bearer '+env.OPENAI_API_KEY,'content-type':'application/json','idempotency-key':key},
      body:JSON.stringify({model,prompt:frame(brief),size,background:'transparent',output_format:'png',n:1})});
    if (!res.ok) { const e = Error('The image service refused the request ('+res.status+'). The design was not created.'); e.design = true; throw e; }
    const data = (await res.json()).data?.[0]?.b64_json; if (typeof data !== 'string') { const e = Error('The image service returned no image.'); e.design = true; throw e; }
    const bytes = Buffer.from(data,'base64'), info = Design.inspectImage(bytes);
    if (!info.alpha) { const e = Error('The generated image has no transparent background. Try a simpler subject brief.'); e.design = true; throw e; }
    return bytes;
  }
  return {
    stats,
    /* brief -> {bytes, cached}. Same brief (and model, size) = same asset, from memory, disk or one network call. */
    async subject(brief) {
      if (typeof brief !== 'string' || brief.trim().length < 3 || brief.length > 800) { const e = Error('The subject brief must be 3–800 characters.'); e.design = true; throw e; }
      const key = createHash('sha256').update(model+'|'+size+'|'+brief.trim()).digest('hex').slice(0,40), file = join(dir,'imagecache',key+'.png');
      try { const bytes = await readFile(file); stats.cacheHits++; return {bytes,cached:true}; } catch {}
      if (!inflight.has(key)) inflight.set(key,(async () => { const bytes = await run(brief.trim(),key); await mkdir(join(dir,'imagecache'),{recursive:true}); await writeFile(file,bytes); return bytes; })().finally(() => inflight.delete(key)));
      return {bytes:await inflight.get(key),cached:false};
    }
  };
}
