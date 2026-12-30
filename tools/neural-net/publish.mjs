// Puts a world made in Core into the Neural-Net, without touching the game: it writes one JSON file into worlds/neural and lists it there.
//   node tools/neural-net/publish.mjs worlds/night-station.n0world --id night-station --style film --about "petrol, coffee, nobody"
//   node tools/neural-net/publish.mjs scene.json --id my-forest --name "My forest" --by Ada --gravity 0.4 --start 0,24,180
//   node tools/neural-net/publish.mjs --remove night-station          node tools/neural-net/publish.mjs --list
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromCoreWithReport } from '../../projects/templates/neural-net/fromcore.js';
import { formatImportAssessment } from '../../projects/templates/neural-net/reality-capabilities.js';
import { publish } from '../../projects/templates/neural-net/worlds.js';
import { readWorldFile } from '../../src/n0world-file.js';
const DIR = fileURLToPath(new URL('../../worlds/neural/', import.meta.url)), INDEX = path.join(DIR, 'index.json');
export const list = () => { try { return JSON.parse(fs.readFileSync(INDEX, 'utf8')).places; } catch { return []; } };
export const readPublished = () => list().flatMap(id => { try { return [[id, JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8'))]]; } catch (e) { console.error('Skipped ' + id + ': ' + e.message); return []; } });
async function main() {
  const a = process.argv.slice(2), arg = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; }, write = ids => fs.writeFileSync(INDEX, JSON.stringify({ format: 'n0.neural-places/1', places: ids }, null, 1) + '\n'); fs.mkdirSync(DIR, { recursive: true });
  if (a.includes('--list')) return console.log(list().join('\n') || 'Nothing published yet.'); if (arg('remove')) { const id = arg('remove'); if (!list().includes(id)) throw Error('Not published: ' + id); fs.rmSync(path.join(DIR, id + '.json'), { force: true }); write(list().filter(x => x !== id)); return console.log('Removed ' + id); }
  const file = a[0]; if (!file || file.startsWith('--')) throw Error('Name a file first: node tools/neural-net/publish.mjs world.n0world --id my-world'); const bytes = fs.readFileSync(file); let doc; if (/\.n0world$/.test(file)) { const r = await readWorldFile(new Uint8Array(bytes)); if (!r.ok) throw Error(r.error); doc = JSON.parse(r.text); } else doc = JSON.parse(bytes.toString('utf8'));
  const n = k => (arg(k) === undefined ? undefined : +arg(k)), s = arg('start')?.split(',').map(Number), id = arg('id') || path.basename(file).replace(/\..*$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-'), laws = {}; if (n('gravity')) laws.g = n('gravity'); if (n('jump')) laws.jump = n('jump'); if (a.includes('--swim')) laws.swim = true;
  const {manifest:m,assessment} = fromCoreWithReport(doc, { name: arg('name'), by: arg('by'), about: arg('about'), style: arg('style'), size: n('size'), start: s && [s[0], s[1], (s[2] || 0) * Math.PI / 180], laws, links: arg('to') ? [{ to: arg('to'), at: [8, 0], label: arg('label') || 'Go on' }] : [] }); console.warn(formatImportAssessment(assessment)); const bad = publish(id, m); if (bad.length) throw Error('This cannot be published. Wrong: ' + bad.join(', '));
  const F = await import('../../src/film/film.js'), f = F.compile(structuredClone(m.scene)); if (f.counts.triangles > 2e7) throw Error('Too heavy: ' + (f.counts.triangles / 1e6).toFixed(0) + ' million triangles. Keep it under 20 million.'); fs.writeFileSync(path.join(DIR, id + '.json'), JSON.stringify(m)); if (!list().includes(id)) write([...list(), id]); console.log(`Published ${m.name} as pub:${id}. In the game, dial "${m.name}".`);
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
