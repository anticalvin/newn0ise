/* What a tool needs to be a view of a signal document. It says what can be driven, takes live values, and says when it changed.
   Values are 0..1 of the target's own range. A tool never writes them into its project: when the wire goes, its own settings are back.
   Same-origin only (BroadcastChannel), nothing leaves the browser. */
export const CHANNEL = 'n0ise-signal';
export function plug(view, {targets = () => [], drive = () => {}, stop = () => {}, undo, redo, save, load, picture, show, starter} = {}) {
  if (typeof BroadcastChannel === 'undefined') return {changed() {}, on: false};
  const room = new URLSearchParams(location.search).get('signal') || '', bc = new BroadcastChannel(CHANNEL + room); let last = null, pic = 0, quiet = false, told = '';
  const say = m => { try { bc.postMessage({from: view, ...m}); } catch (e) { /* closed */ } }, hello = () => { let t = []; try { t = targets(); } catch (e) { /* not ready yet */ } told = JSON.stringify(t); say({type: 'hello', targets: t, can: {undo: !!undo, save: !!save, picture: !!picture, show: !!show}}); };
  const P = {on: false, values: {}, changed() { if (!quiet) say({type: 'changed'}); clearTimeout(P.t); P.t = setTimeout(hello, 400); }, hello};
  const end = () => { if (!P.on) return; P.on = false; P.values = {}; stop(); };
  bc.onmessage = async e => {
    const m = e.data; if (!m || m.from !== 'host') return; if (m.type === 'who') return hello(); if (m.type === 'bye') return end();
    if (m.type === 'drive') { globalThis.n0heard = m.heard || {}; const v = m.drives && m.drives[view]; clearTimeout(last); last = setTimeout(end, 1500); if (!v || !Object.keys(v).length) return end(); P.on = true; P.values = v; drive(v); return; }
    if (m.to !== view) return;
    try {
      if (m.type === 'undo' || m.type === 'redo') { quiet = true; try { (m.type === 'undo' ? undo : redo)?.(); } finally { setTimeout(() => { quiet = false; hello(); }, 60); } }
      if (m.type === 'save') say({type: 'project', id: m.id, project: save ? await save() : null});
      if (m.type === 'load' && load) { quiet = true; try { await load(m.project); say({type: 'loaded', id: m.id}); } finally { setTimeout(() => { quiet = false; hello(); }, 400); } }
      if (m.type === 'picture' && picture && performance.now() - pic > 45) { pic = performance.now(); const c = picture(); if (c && c.width) { const k = Math.min(1, 768 / Math.max(c.width, c.height)), b = await createImageBitmap(c, {resizeWidth: Math.max(1, Math.round(c.width * k)), resizeHeight: Math.max(1, Math.round(c.height * k))}); say({type: 'picture', to: m.want, target: m.target, bitmap: b}); b.close(); } }
    } catch (err) { say({type: 'trouble', id: m.id, text: err.message}); }
  };
  if (show) { const b2 = new BroadcastChannel(CHANNEL + room); b2.onmessage = e => { const m = e.data; if (m && m.type === 'picture' && m.to === view) show(m.target, m.bitmap); }; }
  if (room && starter) setTimeout(async () => { try { if (!told || told === '[]') await starter(); } catch (e) { /* the tool still opens as usual */ } hello(); }, 900);   /* inside Signals an empty tool opens with something to move */
  setTimeout(hello, 0); if (room) setInterval(() => { if (document.hidden) return; try { if (JSON.stringify(targets()) !== told) hello(); } catch (e) { /* not ready yet */ } }, 1200); return P;
}
export const mix = (t, v) => t.min + (t.max - t.min) * Math.min(1, Math.max(0, v));
