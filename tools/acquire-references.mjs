#!/usr/bin/env node
// Reproducible acquisition of LEVIATHAN reference repositories (untrusted data).
// Usage: node tools/acquire-references.mjs [--only=1,4] [--no-clone]
// Safety: never executes anything from a cloned tree. Hooks disabled, LFS smudge skipped,
// submodules NOT initialised (recorded instead), shallow (depth 1) to bound disk use.
// Writes references/manifest.json (commit hash, licence guess, size, status). Large trees are gitignored.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ref = path.join(root, 'references');
const sources = JSON.parse(fs.readFileSync(path.join(ref, 'sources.json'), 'utf8'));
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean).map(Number);
const noClone = process.argv.includes('--no-clone');
const env = { ...process.env, GIT_LFS_SKIP_SMUDGE: '1', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1' };
const git = (args, cwd) => spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.file.allow=never', '-c', 'core.fsmonitor=false', ...args], { cwd, env, encoding: 'utf8', timeout: 900000 });
const SPDX = [
  [/GNU AFFERO GENERAL PUBLIC LICENSE/i, 'AGPL-3.0'], [/GNU LESSER GENERAL PUBLIC LICENSE/i, 'LGPL'], [/GNU GENERAL PUBLIC LICENSE/i, 'GPL'],
  [/Eclipse Public License/i, 'EPL-2.0'], [/Mozilla Public License/i, 'MPL-2.0'], [/Apache License/i, 'Apache-2.0'],
  [/Permission is hereby granted, free of charge/i, 'MIT'], [/BSD 3-Clause|Redistribution and use in source and binary forms/i, 'BSD'],
  [/ISC License|Permission to use, copy, modify, and\/or distribute/i, 'ISC'], [/This is free and unencumbered software/i, 'Unlicense'],
  [/Creative Commons/i, 'CC (see file)'], [/zlib/i, 'Zlib']];
function licence(dir) {
  const names = fs.readdirSync(dir).filter(n => /^(licen[cs]e|copying|unlicense)/i.test(n));
  const pkg = path.join(dir, 'package.json'); let pkgLic = null;
  try { pkgLic = JSON.parse(fs.readFileSync(pkg, 'utf8')).license || null; } catch {}
  let spdx = null, file = null;
  for (const n of names) { try { const t = fs.readFileSync(path.join(dir, n), 'utf8').slice(0, 6000); for (const [re, id] of SPDX) if (re.test(t)) { spdx = id; break; } file = n; if (spdx) break; } catch {} }
  return { file, detected: spdx, packageJson: pkgLic, reusable: !!(spdx || pkgLic) };
}
function du(dir) { const r = spawnSync('du', ['-sk', dir], { encoding: 'utf8' }); return parseInt(r.stdout, 10) * 1024 || 0; }
function count(dir) { const r = spawnSync('git', ['-C', dir, 'ls-files'], { encoding: 'utf8', maxBuffer: 1 << 28 }); return r.stdout.split('\n').filter(Boolean).length; }
const manifestPath = path.join(ref, 'manifest.json');
let prev = {}; try { prev = Object.fromEntries(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).repositories.map(r => [r.id, r])); } catch {}
const auditPath = path.join(ref, 'audit.json'); const audit = fs.existsSync(auditPath) ? JSON.parse(fs.readFileSync(auditPath, 'utf8')).repos : {};   // hand-written audit, merged in; licence detection above is only a first pass
const out = [];
for (const s of sources) {
  if (only.length && !only.includes(s.id)) { if (prev[s.id]) out.push(prev[s.id]); continue; }
  const dest = path.join(ref, 'repositories', s.cat, s.repo.split('/')[1]);
  const rec = { id: s.id, name: s.name, upstream: `https://github.com/${s.repo}`, category: s.cat, focus: s.focus, path: path.relative(root, dest), status: 'pending' };
  if (!noClone && !fs.existsSync(path.join(dest, '.git'))) {
    const r = git(['clone', '--depth', '1', '--no-tags', '--no-recurse-submodules', rec.upstream, dest], root);
    if (r.status !== 0) { rec.status = 'acquisition failure'; rec.error = (r.stderr || '').trim().split('\n').slice(-2).join(' | '); out.push(rec); console.log(`#${s.id} FAIL ${s.repo}: ${rec.error}`); continue; }
  }
  if (!fs.existsSync(path.join(dest, '.git'))) { rec.status = 'not cloned'; out.push(rec); continue; }
  rec.status = 'cloned';
  rec.commit = git(['rev-parse', 'HEAD'], dest).stdout.trim();
  rec.commitDate = git(['log', '-1', '--format=%cI'], dest).stdout.trim();
  rec.defaultBranch = git(['rev-parse', '--abbrev-ref', 'HEAD'], dest).stdout.trim();
  rec.shallow = true;
  rec.licence = licence(dest);
  rec.submodules = fs.existsSync(path.join(dest, '.gitmodules')) ? fs.readFileSync(path.join(dest, '.gitmodules'), 'utf8').match(/url\s*=\s*(\S+)/g)?.map(x => x.replace(/url\s*=\s*/, '')) : [];
  rec.lfs = /filter=lfs/.test(fs.existsSync(path.join(dest, '.gitattributes')) ? fs.readFileSync(path.join(dest, '.gitattributes'), 'utf8') : '');
  rec.files = count(dest); rec.bytesOnDisk = du(dest);
  rec.installScripts = (() => { try { const p = JSON.parse(fs.readFileSync(path.join(dest, 'package.json'), 'utf8')); return Object.keys(p.scripts || {}).filter(k => /^(pre|post)?install$|^prepare$/.test(k)); } catch { return []; } })();
  if (audit[s.id]) rec.audit = audit[s.id];
  out.push(rec); console.log(`#${s.id} ok ${s.repo} ${rec.commit.slice(0, 9)} lic=${rec.licence.detected || rec.licence.packageJson || 'NONE'} ${(rec.bytesOnDisk / 1e6).toFixed(0)}MB`);
}
fs.writeFileSync(manifestPath, JSON.stringify({ generated: new Date().toISOString(), note: 'Cloned trees are untrusted data, gitignored. Nothing from them was executed.', repositories: out }, null, 2) + '\n');
