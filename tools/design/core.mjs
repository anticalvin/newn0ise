/* The design service: drafts, revisions, assets, short-lived links. Transport-agnostic (MCP, REST and tests all call this). */
import {createHash,randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {Design} from './studio.mjs';
import {repoRoot} from './studio.mjs';

const b64u = n => randomBytes(n).toString('base64url');
const sha = v => createHash('sha256').update(v).digest('hex');
const fail = (msg,code = 'invalid') => { const e = Error(msg); e.design = true; e.code = code; throw e; };
const plain = v => JSON.parse(JSON.stringify(v));
const FIXTURES = {subject:join(repoRoot,'studio-app','starter','design-subject.png')};

export function createService({dir,publicBase,render,imagegen,ttlMs = Number(process.env.N0_LINK_TTL_MS || 30*60e3),now = () => Date.now()}) {
  const locks = new Map(), tokens = new Map(), idem = new Map(); let ready;
  const draftDir = id => { if (!/^[A-Za-z0-9_-]{22}$/.test(id)) fail('There is no such design draft.','not_found'); return join(dir,'drafts',id); };
  const load = async () => {
    await mkdir(join(dir,'drafts'),{recursive:true});
    for (const [name,map] of [['tokens',tokens],['idem',idem]]) { try { for (const [k,v] of Object.entries(JSON.parse(await readFile(join(dir,name+'.json'),'utf8')))) map.set(k,v); } catch {} }
  };
  const persist = (name,map) => writeFile(join(dir,name+'.json'),JSON.stringify(Object.fromEntries(map)));
  const once = async (id,fn) => { const prev = locks.get(id) || Promise.resolve(), run = prev.catch(() => {}).then(fn); locks.set(id,run); try { return await run; } finally { if (locks.get(id) === run) locks.delete(id); } };

  async function readDraft(id) { try { return JSON.parse(await readFile(join(draftDir(id),'draft.json'),'utf8')); } catch (e) { if (e.design) throw e; fail('There is no such design draft.','not_found'); } }
  async function loadAssets(d) {
    const out = {};
    for (const [id,a] of Object.entries(d.assets)) out[id] = {mime:a.mime,width:a.width,height:a.height,alpha:a.alpha,bytes:await readFile(join(draftDir(d.id),'assets',a.file))};
    return out;
  }
  async function resolveAsset(id,src,stats) {
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(id)) fail(`Asset id "${String(id).slice(0,40)}" is not valid.`);
    if (!src || typeof src !== 'object') fail(`Asset "${id}" must be {fixture}, {generate:{prompt}} or {base64}.`);
    let bytes;
    if (src.fixture) { if (!FIXTURES[src.fixture]) fail(`Unknown fixture "${String(src.fixture).slice(0,30)}". Available: ${Object.keys(FIXTURES).join(', ')}.`); bytes = await readFile(FIXTURES[src.fixture]); }
    else if (src.generate) { const g = await imagegen.subject(src.generate.prompt); bytes = g.bytes; stats.generated += g.cached ? 0 : 1; stats.reused += g.cached ? 1 : 0; }
    else if (typeof src.base64 === 'string') { if (src.base64.length > 11e6 || !/^[A-Za-z0-9+/=]+$/.test(src.base64)) fail(`Asset "${id}" is not valid base64 or is too large.`); bytes = Buffer.from(src.base64,'base64'); }
    else fail(`Asset "${id}" must be {fixture}, {generate:{prompt}} or {base64}.`);
    const info = plain(Design.inspectImage(bytes));
    return {id,...info,bytes};
  }
  async function issue(draft,revision) {
    const token = b64u(24), exp = now()+ttlMs; tokens.set(sha(token),{draft,revision,exp});
    for (const [k,v] of tokens) if (v.exp < now()-24*36e5) tokens.delete(k);
    await persist('tokens',tokens); return {token,exp};
  }
  async function result(d,revision,{token,exp},extra = {}) {
    const rev = d.revisions[revision-1];
    return {draft_id:d.id,revision,canvas:d.spec.canvas,layers:Design.summary(d.spec),assets:Object.entries(d.assets).map(([id,a]) => ({id,mime:a.mime,width:a.width,height:a.height,sha256:a.sha})),
      links:{open_in_n0ise:`${publicBase}/studio-app.html#draft=${token}&api=${encodeURIComponent(publicBase)}`,project_download:`${publicBase}/d/${token}/project.n0studio.json?download=1`,preview:`${publicBase}/d/${token}/preview.png`},
      link_expires_at:new Date(exp).toISOString(),preview_sha256:rev.previewSha,...extra};
  }
  async function snapshot(d,revision,spec,assets) {
    const {project,spec:clean} = Design.compile(spec,assets);
    const out = await render(project), png = Buffer.isBuffer(out) ? out : out.png, warnings = Buffer.isBuffer(out) ? [] : out.warnings || [];
    const dims = readPngSize(png); if (dims[0] !== clean.canvas.width || dims[1] !== clean.canvas.height) fail(`The preview came out ${dims.join(' × ')}, not ${clean.canvas.width} × ${clean.canvas.height}. The design was not saved.`,'render');
    const rd = join(draftDir(d.id),'rev-'+revision); await mkdir(rd,{recursive:true});
    await writeFile(join(rd,'project.n0studio.json'),JSON.stringify(project)); await writeFile(join(rd,'preview.png'),png);
    return {clean,previewSha:sha(png),warnings};
  }
  const readPngSize = b => [b.readUInt32BE(16),b.readUInt32BE(20)];

  return {
    stats:{created:0,revised:0},
    async init() { ready ||= load(); await ready; return this; },
    async create({spec,assets = {},idempotency_key}) {
      await this.init();
      if (idempotency_key !== undefined && (typeof idempotency_key !== 'string' || !/^[\w.:-]{6,80}$/.test(idempotency_key))) fail('idempotency_key must be 6–80 characters.');
      const specHash = sha(JSON.stringify([spec,assets])), prior = idempotency_key && idem.get('c:'+idempotency_key);
      if (prior) { if (prior.hash !== specHash) fail('This idempotency_key was already used for a different design.','conflict'); const d = await readDraft(prior.draft); return result(d,prior.revision,await issue(d.id,prior.revision),{replayed:true}); }
      if (!assets || typeof assets !== 'object' || Array.isArray(assets) || Object.keys(assets).length > 8) fail('assets must be an object with at most 8 entries.');
      const stats = {generated:0,reused:0}, resolved = {};
      for (const [id,src] of Object.entries(assets)) resolved[id] = await resolveAsset(id,src,stats);
      Design.validate(spec,resolved);                       /* before any image is persisted or any preview is rendered */
      const id = b64u(16), d = {id,created:new Date(now()).toISOString(),revision:1,assets:{},spec:null,revisions:[]};
      await mkdir(join(draftDir(id),'assets'),{recursive:true});
      for (const a of Object.values(resolved)) { const file = a.id+'.'+(a.mime === 'image/png' ? 'png' : a.mime === 'image/webp' ? 'webp' : 'jpg'); await writeFile(join(draftDir(id),'assets',file),a.bytes); d.assets[a.id] = {file,mime:a.mime,width:a.width,height:a.height,alpha:a.alpha,sha:sha(a.bytes)}; }
      const snap = await snapshot(d,1,spec,resolved);
      d.spec = snap.clean; d.revisions.push({revision:1,previewSha:snap.previewSha,at:d.created});
      await writeFile(join(draftDir(id),'draft.json'),JSON.stringify(d));
      if (idempotency_key) { idem.set('c:'+idempotency_key,{hash:specHash,draft:id,revision:1}); await persist('idem',idem); }
      this.stats.created++;
      return result(d,1,await issue(id,1),{images_generated:stats.generated,images_reused:stats.reused,warnings:snap.warnings});
    },
    async revise({draft,expectedRevision,operations,idempotency_key}) {
      await this.init();
      if (!Number.isInteger(expectedRevision) || expectedRevision < 1) fail('expectedRevision must be the revision you last received.');
      if (idempotency_key !== undefined && (typeof idempotency_key !== 'string' || !/^[\w.:-]{6,80}$/.test(idempotency_key))) fail('idempotency_key must be 6–80 characters.');
      return once(draft,async () => {
        const d = await readDraft(draft), key = idempotency_key && 'r:'+draft+':'+idempotency_key, opsHash = sha(JSON.stringify([expectedRevision,operations]));
        const prior = key && idem.get(key);
        if (prior) { if (prior.hash !== opsHash) fail('This idempotency_key was already used for different changes.','conflict'); return result(d,prior.revision,await issue(d.id,prior.revision),{replayed:true,images_generated:0}); }
        if (expectedRevision !== d.revision) fail(`This draft is at revision ${d.revision}, not ${expectedRevision}. Fetch the latest layers and apply your change again.`,'stale');
        const assets = await loadAssets(d), next = Design.revise(d.spec,operations);      /* patch applied to a copy */
        const revision = d.revision+1, snap = await snapshot(d,revision,next,assets);     /* validated, compiled and rendered before anything is committed */
        const nd = {...d,revision,spec:snap.clean,revisions:[...d.revisions,{revision,previewSha:snap.previewSha,at:new Date(now()).toISOString()}]};
        const tmp = join(draftDir(d.id),'draft.json.tmp'); await writeFile(tmp,JSON.stringify(nd)); await rename(tmp,join(draftDir(d.id),'draft.json'));
        if (key) { idem.set(key,{hash:opsHash,draft:d.id,revision}); await persist('idem',idem); }
        this.stats.revised++;
        return result(nd,revision,await issue(d.id,revision),{images_generated:0,changed:[...new Set(operations.map(o => o.id))],warnings:snap.warnings});
      });
    },
    /* a link token -> a file of one immutable revision, or why not. Unknown and expired are different answers only to the link holder. */
    async resolve(token,file) {
      await this.init();
      if (!/^[A-Za-z0-9_-]{20,80}$/.test(token || '') || !['project.n0studio.json','preview.png'].includes(file)) return {status:404};
      const t = tokens.get(sha(token)); if (!t) return {status:404};
      if (t.exp < now()) return {status:410};
      try { return {status:200,body:await readFile(join(draftDir(t.draft),'rev-'+t.revision,file)),type:file.endsWith('.png') ? 'image/png' : 'application/json'}; } catch { return {status:404}; }
    },
    /* the preview bytes behind a link this service just issued (for inline images in tool results) */
    async resolveLink(url) { const m = /\/d\/([A-Za-z0-9_-]+)\/(preview\.png)/.exec(url); const r = m && await this.resolve(m[1],m[2]); return r?.status === 200 ? r.body : null; },
    /* newest drafts first, each with fresh links to its latest revision (for the Studio inbox) */
    async recent(limit = 12) {
      await this.init(); const out = [];
      for (const id of await readdir(join(dir,'drafts')).catch(() => [])) { try { const d = await readDraft(id); out.push(d); } catch {} }
      out.sort((a,b) => (b.revisions.at(-1)?.at || b.created).localeCompare(a.revisions.at(-1)?.at || a.created));
      const list = []; for (const d of out.slice(0,Math.min(50,Math.max(1,limit | 0)))) { const r = await result(d,d.revision,await issue(d.id,d.revision)); list.push({draft_id:d.id,name:d.spec.name,revision:d.revision,canvas:d.spec.canvas,updated:d.revisions.at(-1)?.at || d.created,links:r.links,link_expires_at:r.link_expires_at}); }
      return list;
    },
    async draftInfo(id) { await this.init(); const d = await readDraft(id); return {revision:d.revision,spec:d.spec}; }
  };
}
