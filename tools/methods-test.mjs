// Two methods of one name in a class: the second silently takes the place of the first. That once left the player off their own stretcher.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
test('no class of the world names two methods the same', () => {
  const dir = new URL('../projects/templates/open-world/', import.meta.url), bad = []; for (const f of readdirSync(dir)) { if (!f.endsWith('.js')) continue;
    for (const c of readFileSync(new URL(f, dir), 'utf8').split(/\n(?=(?:export )?class )/).slice(1)) { const seen = new Set(); for (const m of c.split('\n}')[0].matchAll(/\n  ((?:async |get |set |static )?\w+)\([^\n]*\) \{/g)) { if (seen.has(m[1])) bad.push(f + ' ' + m[1]); seen.add(m[1]); } } }
  assert.deepEqual(bad, []);
});
