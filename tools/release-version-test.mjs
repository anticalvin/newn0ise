import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { releaseVersion } from './release-version.mjs';

test('a runtime-only release changes the installed app marker; tests, docs and the marker itself do not', t => {
  const root = mkdtempSync(join(tmpdir(), 'n0-release-version-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const write = (name, value) => {
    const p = join(root, name); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, value);
  };
  const shipped = ['ui/update.js', 'src/app.js', 'studio-app/context-menu.js', 'studio-app/style.css',
    'studio-app/starter/templates/poster.json', 'assets/engine/n0engine_bg.wasm', 'assets/core.js',
    'index.html', 'glass.css', 'seg.worker.js', 'board.webmanifest'];
  for (const name of shipped) write(name, 'v1');
  const clean = releaseVersion(root);
  for (const name of shipped) {
    write(name, 'v2');
    assert.notEqual(releaseVersion(root), clean, name);
    write(name, 'v1');
    assert.equal(releaseVersion(root), clean, name);
  }
  for (const name of ['studio-app/test/pan.cjs', 'studio-app/REVIEW.md', 'studio-app/node_modules/tmp.js', 'docs/note.md', 'version.json']) write(name, 'v2');
  assert.equal(releaseVersion(root), clean);
});
