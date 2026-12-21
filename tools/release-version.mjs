// The installed app polls version.json. Fingerprint browser code, not tests, docs or the whole world dataset.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function releaseVersion(root = process.cwd()) {
  const files = [];
  const entries = rel => readdirSync(join(root, rel), { withFileTypes: true });
  const walk = rel => {
    for (const e of entries(rel)) {
      const path = rel + '/' + e.name;
      if (e.name.startsWith('.') || e.name === 'node_modules' || path === 'studio-app/test') continue;
      if (e.isDirectory()) walk(path);
      else if (e.isFile() && !/\.md$/i.test(e.name)) files.push(path);
    }
  };
  // Studio loads its own JS/CSS directly; the engine also loads nested WASM and glue.
  for (const dir of ['ui', 'src', 'studio-app', 'assets/engine']) walk(dir);
  for (const e of entries('assets')) {
    if (e.isFile() && /\.js$/.test(e.name)) files.push('assets/' + e.name);
  }
  // Root styles, shared scripts, manifests and worker scripts are also served directly.
  for (const e of entries('.')) {
    if (e.isFile() && (/\.(?:html|js|css|webmanifest)$/.test(e.name) || e.name === 'icon.svg')) files.push(e.name);
  }
  const hash = createHash('sha1');
  for (const path of files.sort()) hash.update(path).update(readFileSync(join(root, path)));
  return hash.digest('hex').slice(0, 10);
}
