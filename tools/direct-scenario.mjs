#!/usr/bin/env node
// Scout -> Direct -> Play, one seeded scenario, real browser input. Output is one short JSON object.
//   node tools/direct-scenario.mjs [--scene=first-light|blank] [--gpu] [--verbose] [--save-fixture] [--out=dir]
// Steps use real key presses, mouse clicks and the Direct panel; the agent side goes through the same n0.exec gateway the MCP tools wrap.
import { launch } from './cdp.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return [m[1], m[2] || true]; }));
const scene = args.scene || 'first-light', gpu = !!args.gpu || (process.platform === 'darwin' && !args.soft), verbose = !!args.verbose;
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = args.out || join(root, 'tools/out/direct');
mkdirSync(out, { recursive: true });
let commit = 'unknown'; try { commit = execSync('git rev-parse --short HEAD', { cwd: root }).toString().trim(); } catch (e) { /* not a checkout */ }
const report = { ok: true, commit, scene, seed: 1, controller: 'keyboard+mouse', renderer: gpu ? 'gpu' : 'swiftshader', steps: [], failed: null, elapsedMs: 0 };
const t0 = Date.now(); const log = [];
const b = await launch(gpu ? { width: 1100, height: 620, args: ['--enable-gpu', '--use-angle=metal'], gl: 'metal' } : { width: 640, height: 360 });
const X = (cmd) => b.eval(`JSON.stringify(n0.exec(${JSON.stringify(cmd)}))`).then(s => { try { return JSON.parse(s); } catch (e) { return { ok: false, msg: String(s) }; } });
const until = async (expr, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await b.eval(expr)) return true; await b.sleep(150); } return false; };
const clickEl = async sel => { await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(e)e.scrollIntoView({block:'center',inline:'center',behavior:'instant'})})()`); await b.sleep(500); const r = await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); if (!r) throw new Error('no element ' + sel); await b.click(r[0], r[1]); if (process.env.DBG) console.error('click', sel, r, await b.eval(`(()=>{const e=document.elementFromPoint(${r[0]},${r[1]});return e?e.tagName+'.'+e.className+' in '+(e.closest('[id]')||{}).id:null})()`)); };
const setField = (sel, v) => b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.value=${JSON.stringify(v)};e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
async function step(name, fn) {
  if (!report.ok) return; const s = Date.now();
  try { const r = await fn(); report.steps.push({ step: name, ms: Date.now() - s, ...(verbose && r !== undefined ? { detail: r } : {}) }); }
  catch (e) {
    report.ok = false; const shot = join(out, 'fail-' + name.replace(/\W+/g, '-') + '.png'); try { await b.shot(shot); } catch (e2) { /* page gone */ }
    report.failed = { step: name, assertion: String(e.message || e), expected: e.expected !== undefined ? e.expected : 'no error', actual: e.actual !== undefined ? e.actual : String(e.message || e), screenshot: shot, errors: b.errors.slice(0, 3) }; report.steps.push({ step: name, ms: Date.now() - s, failed: true });
  }
}
const expect = (name, actual, expected) => { const ok = typeof expected === 'function' ? expected(actual) : JSON.stringify(actual) === JSON.stringify(expected); if (!ok) { const e = new Error(name); e.expected = typeof expected === 'function' ? expected.toString().slice(0, 100) : expected; e.actual = actual; throw e; } };
const fl = scene === 'first-light';
const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]);
const walkState = () => b.eval(`(()=>{
  const g=window.__fl, s=g?.session, p=s?.player;
  return p ? { pos:[p.x,p.z], tick:s.tick, frames:g.stats.frames, keys:[...g.input.keys],
    viewfinder:n0.app.capture.viewfinderOpen && !!document.querySelector('#cap-viewfinder'),
    focus:document.activeElement?.tagName, modal:g.modal, owner:n0.app.session.owner() } : null;
})()`);
async function walkFirstLight(key, minimum, viewfinder = false) {
  const start = await walkState();
  if (!start?.pos) throw new Error('First Light player not available');
  let state = start, metres = 0, held = false, viewfinderStayedOpen = start.viewfinder;
  const deadline = Date.now() + 35000;
  // A short wall-clock pulse can land entirely between rendered frames in SwiftShader.
  // Keep the real key held until the player walks or the simulation has had a fair chance.
  await b.key(key, 'keyDown');
  try {
    do {
      state = await walkState();
      if (!state?.pos) throw new Error('First Light player disappeared during movement');
      metres = dist(start.pos, state.pos); held ||= state.keys.includes(key);
      viewfinderStayedOpen &&= state.viewfinder;
      if ((held && metres > minimum) || (viewfinder && !viewfinderStayedOpen) || state.tick - start.tick >= 30) break;
      await b.sleep(150);
    } while (Date.now() < deadline);
  } finally { await b.key(key, 'keyUp'); }
  return { metres, held, viewfinderStayedOpen, ticks: state.tick - start.tick, frames: state.frames - start.frames, focus: state.focus, modal: state.modal, owner: state.owner };
}

try {
  await step('boot', async () => {
    const ok = await b.open(fl ? '/core.html?start=first-light&fldebug' : '/core.html?start=blank', fl ? '!!document.querySelector("[data-act=begin]")' : undefined);
    expect('page loaded', ok, true);
    if (fl) { await clickEl('[data-act="begin"]'); await b.sleep(1200); } else {
      expect('editable Blank scene, not the paused project chooser', await until(`n0.app.terrain.preset === 'blank' && !n0.app.ui.startOpen && !n0.app.ui.xmbOpen`, 6000), true);
      await clickEl('#mode [data-m="explore"]');
      expect('Blank Play session started', await until(`n0.app.mode === 'explore'`, 6000), true);
    }
    expect('no page errors', b.errors.length, 0);
  });

  // ---- scout: viewfinder, movement stays live, still ----
  await step('scout:viewfinder', async () => {
    if (fl) { await b.tap('c'); } else { await b.eval(`n0.app.capture.viewfinder()`); }
    expect('viewfinder open', await until(`!!document.querySelector('#cap-viewfinder, #cap-controls')`, 5000), true);
  });
  await step('scout:move-with-viewfinder', async () => {
    if (!fl) return 'skipped: blank scene has no walking player';
    const walk = await walkFirstLight('s', 0.4, true);
    expect('player moved while viewfinder open', walk, w => w.metres > 0.4 && w.held && w.viewfinderStayedOpen);
    return walk;
  });
  await step('scout:still', async () => {
    const before = new Set(((await X({ cmd: 'direction.state' })).stills || []).map(s => s.id));
    // Exercise the shutter itself. Do not prime it with a separate capture command that could satisfy this check.
    await clickEl('#vf-shot');
    let still; for (let k = 0; k < 40 && !still; k++) { await b.sleep(400); const state = await X({ cmd: 'direction.state' }); still = (state.stills || []).find(s => !before.has(s.id) && s.thumb); }
    expect('the real shutter stored a NEW still with a thumbnail', !!still, true);
  });
  await step('scout:walk-take', async () => {
    if (!fl) { await X({ cmd: 'capture.take', action: 'start' }); await b.sleep(700); await X({ cmd: 'capture.take', action: 'mark' }); await b.sleep(800); await X({ cmd: 'capture.take', action: 'stop' }); await b.sleep(300); }
    else {
    await clickEl('#cap-rec'); await b.sleep(200); expect('recording started', await b.eval(`n0.exec({cmd:'capture.take',action:'state'}).recording`), true);
    await b.hold('s', 700); await b.mouse('mouseMoved', 320, 180); await b.mouse('mousePressed', 320, 180); await b.mouse('mouseMoved', 420, 180); await b.mouse('mouseReleased', 420, 180); await b.hold('d', 500);
    await clickEl('#cap-mark'); await b.hold('s', 600); await clickEl('#cap-rec'); await b.sleep(400); }
    const st = await X({ cmd: 'direction.state' }), takes = st.takes || [];
    expect('one take with a marker and keys', [takes.length, takes[0] && takes[0].markers >= 1, takes[0] && takes[0].keys > 3], [1, true, true]);
  });
  await step('scout:close-viewfinder', async () => { if (fl) { await b.key('Escape'); await b.key('Escape', 'keyUp'); } else await clickEl('#vf-done'); expect('viewfinder closed', await until(`!document.querySelector('#cap-viewfinder')`, 3000), true); });

  // ---- direct: agent drafts three shots from the take ----
  let take, draft;
  await step('agent:propose-three-shots', async () => {
    const st = await X({ cmd: 'direction.state' }); take = st.takes[0];
    const d = take.dur, cuts = [0, d * .34, d * .67, d];
    const anchors = fl
      ? [['counter', [26, 2.8, 21]], ['doorside', [23.4, 1.2, 27.4]], ['door', [25, 2.8, 26]], ['outside', [25, 1.2, 30.4]], ['street', [25, 3, 36]]]
      : [['a', [0, 1.6, 0]], ['b', [4, 1.6, 4]]];
    const cmds = [];
    if (fl) cmds.push({ cmd: 'direction.role', id: 'shopkeeper', kind: 'actor', bind: 'ped.shopkeeper' }, { cmd: 'direction.role', id: 'player', kind: 'actor', bind: 'player' });
    for (const [id, p] of anchors) cmds.push({ cmd: 'direction.anchor', id, pos: p, yaw: 0 });
    if (fl) cmds.push({ cmd: 'direction.end', anchor: 'outside', role: 'player' });
    const sh = fl ? [
      { dialogue: { role: 'shopkeeper', text: 'Closing up.' }, action: { role: 'shopkeeper', do: 'door.close', target: 'store.door' } },
      { action: { role: 'shopkeeper', do: 'walk', to: 'doorside' } },
      { action: { role: 'shopkeeper', do: 'door.open', target: 'store.door', at: 0.1 }, audio: { id: 'bell', mode: 'cue', at: 0.1 } }] : [{}, {}, {}];
    sh.forEach((o, i) => cmds.push({ cmd: 'direction.shot', id: 's' + (i + 1), take: take.id, trim: [Math.floor(cuts[i] * 100) / 100, Math.floor(cuts[i + 1] * 100) / 100], ...(fl ? { look: 'shopkeeper' } : {}), ...o }));
    const r = await X({ cmd: 'direction.propose', label: 'three shots from the walk', commands: cmds });
    if (!r.ok) { const e = new Error('propose'); e.expected = 'ok'; e.actual = r.msg + ' @' + r.path; throw e; } expect('draft accepted', r.changed.length > 3, true); draft = r.draft;
    const pv = await X({ cmd: 'direction.preview', draft, times: [0.2, d * .5, d - 0.2] });
    expect('preview returns frames', pv.ok && (pv.frames || []).length, 3);
    const s0 = await X({ cmd: 'direction.state' }); expect('propose did not touch the project', (s0.shots || []).length, 0);
  });
  await step('agent:apply-one-undo', async () => {
    const a = await X({ cmd: 'direction.apply', draft }); expect('applied', a.ok, true);
    expect('three shots', (await X({ cmd: 'direction.state' })).shots.length, 3);
    await X({ cmd: 'undo' }); expect('one undo removes the whole draft', (await X({ cmd: 'direction.state' })).shots.length, 0);
    await X({ cmd: 'redo' }); expect('redo restores it', (await X({ cmd: 'direction.state' })).shots.length, 3);
  });

  // ---- human edits the last shot in the panel ----
  let revBefore;
  await step('human:edit-last-shot-in-panel', async () => {
    await b.eval(`n0.direct.open()`); await until(`document.querySelectorAll('.dr-card').length===3`, 5000); expect('panel shows three cards', await b.eval(`document.querySelectorAll('.dr-card').length`), 3);
    // the panel redraws itself when preview frames arrive; on a slow software run that can swap the card between mouse-down and mouse-up, so a person would just click again
    let shown = false; for (let k = 0; k < 4 && !shown; k++) { await clickEl('.dr-card:last-of-type'); shown = await until(`!!document.querySelector('[data-k="cut"]')`, 4000); }
    expect('inspector shows', shown, true);
    revBefore = (await X({ cmd: 'direction.state' })).rev;
    await setField('[data-k="cut"]', 'dissolve'); await setField('[data-g="trim"] [data-k="out"]', String(Math.floor(take.dur * 9) / 10)); await b.sleep(300);
    const s3 = (await X({ cmd: 'direction.state' })).shots[2];
    expect('human changed cut and trim', [s3.cut, s3.trim && s3.trim[1] <= take.dur * .9 + 0.01 ? true : JSON.stringify(s3.trim) + ' vs ' + take.dur], ['dissolve', true]);
  });
  await step('agent:reads-revision-changes-only-audio', async () => {
    const rd = await X({ cmd: 'direction.read', shot: 's3' }); expect('agent sees the human edit', rd.shot.cut, 'dissolve');
    const before = JSON.stringify((await X({ cmd: 'direction.state' })).shots[2]);
    const p = await X({ cmd: 'direction.propose', label: 'swap audio cue', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'street', mode: 'ambience', at: 0.1 } } }] });
    expect('only the audio line changes', [p.ok, p.changed, p.diff.length, /audio/.test(p.diff[0])], [true, ['shot:s3'], 1, true]);
    const ok = await X({ cmd: 'direction.apply', draft: p.draft }); expect('applied', ok.ok, true);
    const after = (await X({ cmd: 'direction.state' })).shots[2]; const was = JSON.parse(before);
    expect('human cut and trim survive', [after.cut, JSON.stringify(after.trim)], [was.cut, JSON.stringify(was.trim)]);
  });
  await step('agent:stale-draft-stops', async () => {
    const p = await X({ cmd: 'direction.propose', commands: [{ cmd: 'direction.patch', kind: 'shot', id: 's3', set: { audio: { id: 'bell' } } }] });
    await setField('[data-k="cut"]', 'cut'); await b.sleep(200);
    const a = await X({ cmd: 'direction.apply', draft: p.draft }); expect('stale draft stops for review', [a.ok, a.code], [false, 'direction.stale']);
    await X({ cmd: 'direction.discard', draft: p.draft });
  });

  // ---- play, skip, swap, save, reopen, export ----
  const OUT = `(()=>{const o=n0.app.sequence.stage().outcome();return JSON.stringify(o)})()`;
  const settle = async () => { expect('sequence finishes', await until(`!n0.app.sequence.active`, 90000), true); await b.sleep(300); return JSON.parse(await b.eval(OUT)); };
  const check = (o) => { expect('door open', o.doors['store.door'], true); expect('street ambience', o.ambience, 'street'); expect('dialogue said once', o.said.length, 1); expect('player at the end anchor', dist(o.player, [25, 30.4]) < 1.6, true); expect('keeper at the doorside', o.keeper && dist(o.keeper, [23.4, 27.4]) < 1.6, true); };
  let played, project;
  await step('play:trigger-key-runs-sequence', async () => {
    if (!fl) return 'skipped: blank scene has no stage outcome';
    expect('trigger set', (await X({ cmd: 'direction.trigger', at: [26, 24.5], radius: 3, key: 'k', once: true })).ok, true);
    await b.eval(`__fl.session.player.x=26;__fl.session.player.z=24.5;0`); await b.sleep(900);
    expect('prompt shows near the counter', await until(`!!document.querySelector('#seq-prompt')&&document.querySelector('#seq-prompt').style.display!=='none'`, 4000), true);
    await b.tap('k'); expect('sequence active after the key', await until(`n0.app.sequence.active`, 3000), true);
    played = await settle(); check(played); await b.shot(join(out, 'after-play.png'));
    project = (await X({ cmd: 'direction.export' })).project; expect('project exported', !!project && project.shots.length, 3);
    return played;
  });
  await step('play:control-returns-without-reset', async () => {
    if (!fl) return 'skipped';
    const walk = await walkFirstLight('d', 0.3);
    expect('player walks again after the sequence', walk, w => w.metres > 0.3 && w.held);
    return walk;
  });

  const fresh = async (fn) => { const b2 = await launch(gpu ? { width: 1100, height: 620, args: ['--enable-gpu', '--use-angle=metal'], gl: 'metal' } : { width: 1100, height: 620 }); try { return await fn(b2); } finally { await b2.close(); } };
  await step('play:skip-same-outcome', async () => {
    if (!fl) return 'skipped';
    const o = await fresh(async b2 => { await b2.open('/core.html?start=first-light&fldebug', '!!document.querySelector("[data-act=begin]")'); await b2.eval(`document.querySelector('[data-act="begin"]').click();new Promise(r=>setTimeout(r,1200))`);
      await b2.eval(`n0.exec({cmd:'direction.load',project:${JSON.stringify(project)}})`); await b2.eval(`n0.exec({cmd:'sequence.play'})`); await b2.sleep(300);
      await b2.key('Escape'); await b2.key('Escape', 'keyUp'); await b2.sleep(1200); const st = await b2.eval(`JSON.stringify(n0.exec({cmd:'sequence.state'}))`);
      return { o: JSON.parse(await b2.eval(`(()=>JSON.stringify(n0.app.sequence.stage().outcome()))()`)), st: JSON.parse(st) }; });
    check(o.o); expect('skip lands the same outcome as play', [o.o.doors, o.o.ambience, o.o.said.length], [played.doors, played.ambience, played.said.length]);
  });
  await step('play:blank-scene-sequence-and-skip', async () => {
    if (fl) return 'skipped: covered by First Light steps';
    const r = await X({ cmd: 'sequence.play' }); expect('plays in a blank scene', r.ok, true);
    expect('finishes', await until(`!n0.app.sequence.active`, 30000), true);
    expect('plays again and skips cleanly', [(await X({ cmd: 'sequence.play' })).ok, (await X({ cmd: 'sequence.skip' })).ok, await b.eval(`!n0.app.sequence.active`)], [true, true, true]);
    project = (await X({ cmd: 'direction.export' })).project; expect('project has three shots', project.shots.length, 3);
  });
  await step('swap:performer-and-preview', async () => {
    if (!fl) return 'skipped: blank scene has no performer role';
    const sw = await X({ cmd: 'direction.swap', id: 'shopkeeper', bind: 'ped.regular' }); expect('swap ok', sw.ok, true);
    const pv = await X({ cmd: 'direction.preview', times: [0.3, 1.2] }); expect('preview works after the swap', [pv.ok, (pv.frames || []).length], [true, 2]);
    await X({ cmd: 'undo' });
  });
  await step('save:fixture', async () => {
    const file = join(out, 'closing-time.direction.json'); writeFileSync(file, JSON.stringify(project, null, 1)); report.fixture = file;
    if (args['save-fixture']) { const dst = join(root, 'tools/fixtures/closing-time.direction.json'); mkdirSync(dirname(dst), { recursive: true }); writeFileSync(dst, JSON.stringify(project, null, 1)); }
  });
  /* until the sequence is over, however slowly a software renderer draws it: reading the outcome half way through is not a result */
  const finished = async b2 => { const end = Date.now() + 420e3; while (await b2.eval(`n0.app.sequence.active`)) { if (Date.now() > end) throw Object.assign(new Error('sequence still playing after 420 s'), { expected: 'finished', actual: 'playing' }); await b2.sleep(300); } };
  await step('reopen:clean-profile-plays-same', async () => {
    if (!fl) return 'skipped';
    const o = await fresh(async b2 => { await b2.open('/core.html?start=first-light&fldebug', '!!document.querySelector("[data-act=begin]")'); await b2.eval(`document.querySelector('[data-act="begin"]').click();new Promise(r=>setTimeout(r,1200))`);
      await b2.eval(`n0.exec({cmd:'direction.load',project:${JSON.stringify(JSON.parse(readFileSync(report.fixture, 'utf8')))}})`); await b2.eval(`n0.exec({cmd:'sequence.play'})`);
      await finished(b2); return JSON.parse(await b2.eval(`(()=>JSON.stringify(n0.app.sequence.stage().outcome()))()`)); });
    check(o);
  });
  await step('export:player-plays-the-sequence', async () => {
    if (!fl) return 'skipped';
    const r = await b.eval(`(async()=>{const r=await n0.exec({cmd:'project.exportPlayer',route:'first-light',returnHtml:true,download:false});return typeof r==='string'?r:(r&&r.html)||JSON.stringify(r).slice(0,200)})()`);
    expect('exported html', /^\s*<!doctype html>/i.test(r) ? true : String(r).slice(0, 200), true);
    const file = join(out, 'player.html'); writeFileSync(file, r);
    const o = await fresh(async b2 => { const ok = await b2.open('/tools/out/direct/player.html', '!!document.querySelector("[data-act=begin]")'); if (!ok) throw Object.assign(new Error('player'), { expected: 'player boots', actual: b2.errors.slice(0, 2) });
      await b2.eval(`document.querySelector('[data-act="begin"]').click();new Promise(r=>setTimeout(r,1200))`); await b2.eval(`n0.exec({cmd:'sequence.play'})`);
      await finished(b2); return JSON.parse(await b2.eval(`(()=>JSON.stringify(n0.app.sequence.stage().outcome()))()`)); });
    check(o);
  });
} finally {
  report.elapsedMs = Date.now() - t0;
  if (verbose) report.logs = b.logs.slice(-40);
  try { await b.close(); } catch (e) { /* closed */ }
  console.log(JSON.stringify(report, null, verbose ? 2 : 0)); process.exit(report.ok ? 0 : 1);
}
