// Real-input mouse test. Unlike the in-page smoke tests (which dispatch synthetic events), this drives Chrome's own input pipeline over DevTools
// (Input.dispatchMouseEvent / dispatchKeyEvent), so buttons, button masks, pointer capture and the context-menu event behave as for a person with a mouse.
// Checks, in a built city on a blank level: right-drag looks, the context menu is cancelled, left click punches, every gun fires on a real click, aiming
// (hold right) and firing (left) work alone and chorded, nothing invisible sits over the game, and a real click on the HUD still works.
//   node tools/mouse-test.mjs
import { launch } from './cdp.mjs';
// The city is heavy: draw it on the GPU (Metal) on a Mac, where the clicks also last a realistic ~50 ms. --software keeps the CPU renderer.
const gpu = process.platform === 'darwin' && !process.argv.includes('--software');
const b = await launch({ width: 1280, height: 720, ...(gpu ? { gl: 'angle', args: ['--use-angle=metal', '--enable-gpu'] } : {}) });
let fails = 0; const ok = (n, c, d = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (d ? '  ' + d : '')); if (!c) fails++; };
const M = (type, x, y, button = 'none', buttons = 0) => b.send('Input.dispatchMouseEvent', { type, x, y, button, buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
const settle = async ms => { await b.eval(`new Promise(r=>{let n=0;const f=()=>{if(++n>=${Math.max(2, Math.round(ms / 150))})r(1);else requestAnimationFrame(f)};requestAnimationFrame(f)})`); };   // wait in rendered frames, not wall time: software GL runs at 2 to 5 fps
try {
  await b.open('/core.html?start=island'); await settle(1500);
  await b.eval(`(()=>{const a=n0.app;a.ui.startOpen=false;a.ui.xmbOpen=false;a.session.modal(false);n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});return 1})()`);
  await settle(2500); await b.eval(`(()=>{const a=n0.app;a.ui.startOpen=false;a.session.modal(false);a.guns.equip(null);const x=document.getElementById('xmb');if(x)x.style.display='none';document.getElementById('ui').classList.remove('xmb-open');
    window.__ev=[];for(const t of ['contextmenu','pointerdown','pointerup'])window.addEventListener(t,e=>window.__ev.push([t,e.button,e.buttons,e.defaultPrevented&&e.type==='contextmenu']),false);
    window.__punch=0;const tp=a.player.tryAttack.bind(a.player);a.player.tryAttack=(...x)=>{window.__punch++;return tp(...x)};return 1})()`);
  const st = () => b.eval(`JSON.stringify({owner:n0.app.session.owner(),mode:n0.app.mode,cur:n0.app.guns.cur,yaw:n0.app.rig.tYaw,aim:!!(n0.app.aimv&&n0.app.aimHeld||n0.app.aimv&&n0.app.aimv.aimHeld),firing:n0.app.guns.firing,mags:Object.fromEntries(Object.entries(n0.app.guns.inv).map(([k,v])=>[k,v.mag])),punch:window.__punch})`).then(JSON.parse);
  const s0 = await st(); ok('play is running with no menu open', s0.owner === 'play' && s0.mode === 'explore', JSON.stringify({ owner: s0.owner, mode: s0.mode }));
  // nothing invisible over the game
  const top = await b.eval(`(()=>{const r=[];for(const [x,y] of [[640,360],[300,400],[900,500],[640,600],[1100,300]]){const e=document.elementFromPoint(x,y);r.push(e.tagName+(e.id?'#'+e.id:''))}return r.join(',')})()`);
  ok('the game canvas is what is under the pointer (no invisible overlay)', top.split(',').every(t => t === 'CANVAS#c'), top);
  // 1. right-button drag looks, with no browser menu
  await M('mouseMoved', 640, 360); const y0 = (await st()).yaw;
  await M('mousePressed', 640, 360, 'right', 2); for (let i = 1; i <= 12; i++) { await M('mouseMoved', 640 + i * 14, 360, 'right', 2); await settle(30); } await M('mouseReleased', 808, 360, 'right', 0); await settle(300);
  const y1 = (await st()).yaw; ok('real right-button drag turns the camera', Math.abs(y1 - y0) > 0.25, 'yaw ' + y0.toFixed(2) + ' -> ' + y1.toFixed(2));
  const ev = JSON.parse(await b.eval('JSON.stringify(window.__ev)')); const cm = ev.filter(e => e[0] === 'contextmenu');
  ok('the context menu event was cancelled (no Save image / Inspect menu)', cm.length >= 1 && cm.every(e => e[3] === true), JSON.stringify(cm));
  // 2. left click punches
  await M('mousePressed', 640, 360, 'left', 1); await M('mouseReleased', 640, 360, 'left', 0); await settle(400);
  ok('real left click punches', (await st()).punch >= 1, 'punches ' + (await st()).punch);
  // 3. the UI works: every visible button is the topmost thing at its own centre, and a real click on Edit then Play switches the mode
  const unreachable = await b.eval(`(()=>{const bad=[];for(const e of document.querySelectorAll('#ui button')){const r=e.getBoundingClientRect();if(r.width<4||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility==='hidden')continue;const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!(h===e||e.contains(h)))bad.push((e.getAttribute('aria-label')||e.textContent.trim().slice(0,12))+' covered by '+(h&&h.tagName+'.'+h.className))}return bad.join('; ')})()`);
  ok('every HUD button can be clicked (none covered by another layer)', unreachable === '', unreachable);
  const btn = async label => b.eval(`(()=>{const e=[...document.querySelectorAll('#ui button')].find(x=>x.textContent.trim()==='${label}'||x.getAttribute('aria-label')==='${label}');if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const eb = await btn('Edit'); if (eb) { await M('mouseMoved', eb.x, eb.y); await M('mousePressed', eb.x, eb.y, 'left', 1); await M('mouseReleased', eb.x, eb.y, 'left', 0); await settle(600); const m1 = await b.eval('n0.app.mode'); const pb = await btn('Play'); await M('mouseMoved', pb.x, pb.y); await M('mousePressed', pb.x, pb.y, 'left', 1); await M('mouseReleased', pb.x, pb.y, 'left', 0); await settle(900); const m2 = await b.eval('n0.app.mode'); ok('real clicks on Edit then Play switch the mode', m1 === 'edit' && m2 === 'explore', m1 + ' -> ' + m2); await b.eval(`(()=>{const a=n0.app;a.ui.startOpen=false;a.session.modal(false);a.guns.equip(null);return 1})()`); } else ok('Edit button found', false);
  // 4. every gun: real key to draw, real left click to fire; real right-hold aims; chord fires while aiming
  await b.eval(`(()=>{const G=n0.app.guns;for(const id of ['pistol','rifle','shotgun','revolver','smg','repeater'])G.give(id);G.equip(null);return 1})()`);
  const names = ['pistol', 'rifle', 'shotgun', 'revolver', 'smg', 'repeater'];
  for (let k = 0; k < 6; k++) {
    await b.eval(`(()=>{const G=n0.app.guns;G.equip(null);G.cd=0;G.reloadT=0;return 1})()`); await b.tap(String(k + 1)); await settle(500);
    const s = await st(); if (s.cur !== names[k]) { ok('key ' + (k + 1) + ' draws ' + names[k], false, 'cur=' + s.cur); continue; }
    const m0 = s.mags[names[k]]; await M('mouseMoved', 640, 360); await M('mousePressed', 640, 360, 'left', 1); await settle(450); await M('mouseReleased', 640, 360, 'left', 0); await settle(300);
    const m1 = (await st()).mags[names[k]]; ok('real left click fires the ' + names[k], m1 < m0, 'mag ' + m0 + ' -> ' + m1);
  }
  await b.eval(`(()=>{const G=n0.app.guns;G.equip(null);G.cd=0;G.reloadT=0;return 1})()`); await b.tap('1'); await settle(500);
  await M('mouseMoved', 640, 360); await M('mousePressed', 640, 360, 'right', 2); await settle(600);
  const sa = await st(); ok('holding the real right button aims', sa.aim === true, 'aimHeld=' + sa.aim);
  const mA = sa.mags.pistol; await M('mousePressed', 640, 360, 'left', 3); await settle(500); await M('mouseReleased', 640, 360, 'left', 2); await settle(300);
  const sb = await st(); ok('left click while holding right fires and keeps aiming (chord)', sb.mags.pistol < mA && sb.aim === true, 'mag ' + mA + ' -> ' + sb.mags.pistol + ', aim ' + sb.aim);
  await M('mouseReleased', 640, 360, 'right', 0); await settle(400);
  const sc = await st(); ok('releasing the right button stops aiming', sc.aim === false);
  // armed right-drag must still not open a menu
  const cm2 = JSON.parse(await b.eval('JSON.stringify(window.__ev.filter(e=>e[0]=="contextmenu"))')); ok('no un-cancelled context menu at any point', cm2.every(e => e[3] === true), cm2.length + ' events');
  ok('no page errors', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
} catch (e) { console.log('  FAIL threw ' + e.message); fails++; }
b.close(); console.log(fails ? 'mouse-test: ' + fails + ' failed' : 'mouse-test: ok'); process.exit(fails ? 1 : 0);
