// End-to-end safety net: a local save failure must not turn "Export" into a copy of yesterday's board.
// Set CHROME to a Chromium executable; the existing CDP driver serves this checkout on loopback.
import assert from 'node:assert/strict';
import {mkdtemp, readdir, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launch} from './cdp.mjs';

const b = await launch({ width: 390, height: 844, mobile: true, args: ['--disable-webgl'] });
const downloads = await mkdtemp(join(tmpdir(), 'n0-board-recovery-'));
async function until(check, label) {
  for (let i = 0; i < 120; i++) { const value = await check(); if (value) return value; await b.sleep(50); }
  throw Error('Timed out: ' + label);
}
try {
  assert.equal(await b.open('/board.html?mobile=1', '!!window.n0board?.lib'), true);
  await b.send('Page.setDownloadBehavior', {behavior: 'allow', downloadPath: downloads});
  await b.eval("document.querySelector('#newBoard').click()");
  await until(()=>b.eval('!!window.n0board.cur'), 'new board opens');
  // Independent, temporary profile: only fail writes to this board's document/draft.
  await b.eval(`(() => {
    const kv = n0board.lib.kv, put = kv.put.bind(kv);
    kv.put = (store, ...args) => ['docs','drafts'].includes(store)
      ? Promise.reject(new DOMException('Test: full', 'QuotaExceededError')) : put(store, ...args);
    window.resumeBoardWrites = () => { kv.put = put; };
    n0board.cur.view.addAt('rect', 20, 20);
    document.querySelector('#cv').focus();
  })()`);
  await b.send('Input.dispatchKeyEvent', { type:'keyDown', key:'s', code:'KeyS', modifiers:2 });
  await b.send('Input.dispatchKeyEvent', { type:'keyUp', key:'s', code:'KeyS', modifiers:2 });
  await until(()=>b.eval("document.querySelector('#saveState').dataset.state==='error'"), 'failed save is visible');
  const falseSaved = await b.eval("[...document.querySelectorAll('#toasts .toast')].some(t=>t.textContent==='Saved')");
  await b.eval("document.querySelector('#toasts button').click()");
  const filename = await until(async()=> (await readdir(downloads)).find(f=>f.endsWith('.n0board')), 'recovery file download');
  const archive = JSON.parse(await readFile(join(downloads, filename),'utf8'));
  const archived = Object.keys(archive.boards[0].doc.objects).length;
  const expected = await b.eval('Object.keys(n0board.cur.board.toJSON().objects).length');
  console.log(JSON.stringify({falseSaved, archivedObjects:archived, openObjects:expected}));
  assert.equal(archived, expected, 'recovery export must contain the edit even if every write fails');
  assert.equal(falseSaved, false, 'shortcut must not confirm a failed save');
  // Back must not silently throw away the only working copy. Escape is a safe cancel.
  await b.eval("document.querySelector('#back').click()");
  await until(()=>b.eval(`!!document.querySelector('[role="dialog"][aria-label="Changes are not saved"]')`), 'recovery prompt on navigating away');
  await b.tap('Escape');
  await until(()=>b.eval("!!n0board.cur && location.hash.slice(1)===n0board.cur.id"), 'cancel keeps board selected');
  assert.equal(await b.eval('Object.keys(n0board.cur.board.toJSON().objects).length'), expected);
  await b.eval("window.resumeBoardWrites(); document.querySelector('#cv').focus()");
  await b.send('Input.dispatchKeyEvent', { type:'keyDown', key:'s', code:'KeyS', modifiers:2 });
  await b.send('Input.dispatchKeyEvent', { type:'keyUp', key:'s', code:'KeyS', modifiers:2 });
  await until(()=>b.eval("document.querySelector('#saveState').textContent==='Saved' && [...document.querySelectorAll('#toasts .toast')].some(t=>t.textContent==='Saved')"), 'successful save is acknowledged');
  assert.equal(await b.eval('(async()=>Object.keys((await n0board.lib.loadDoc(n0board.cur.id)).doc.objects).length)()'), expected);
  console.log('PASS: local writes failed, current editable board was downloaded anyway, and retry saved it.');
} finally { await b.close(); }
