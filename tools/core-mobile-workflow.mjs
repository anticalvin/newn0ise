#!/usr/bin/env node
// Actual launcher, drawer and canvas input; no DOM click() shortcuts.
// CHROME=/path/to/chrome node tools/core-mobile-workflow.mjs
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';

const BOX = `e=>{if(!e)return null;const r=e.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2),hit=document.elementFromPoint(x,y);return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,w:r.width,h:r.height,x,y,hit:hit===e||e.contains(hit),target:hit?.id||hit?.localName,text:e.textContent.trim().slice(0,22)}}`;
function controls(b, touch) {
  const box = sel => b.eval(`(${BOX})(document.querySelector(${JSON.stringify(sel)}))`);
  const wait = async (fn, msg) => { const until = Date.now() + 17000; do { const r = await fn(); if (r) return r; await b.sleep(125); } while (Date.now() < until); throw new Error(msg); };
  const tapAt = async (x, y) => {
    if (!touch) return b.click(x, y);
    // Queue both events in order. Waiting for SwiftShader to acknowledge down can turn a tap into a long-press.
    await Promise.all([
      b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 3 }] }),
      b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    ]);
  };
  const tap = async (sel, msg = sel) => { const r = await wait(async () => { const q = await box(sel); return q?.hit && q.w > 0 && q.h > 0 ? q : null; }, `Could not tap ${msg}`); await tapAt(r.x, r.y); return r; };
  const ask = (expr, msg) => wait(async () => await b.eval(expr) === true, msg);
  return { box, tapAt, tap, ask };
}
const tray = '.ws-details', close = `${tray} [data-action="close"]`, reopen = '.ws-reopen-tools', mobileNav = '.ws-mobile-nav';
const play = '#mode [data-m="explore"]', edit = '#mode [data-m="edit"]';
const nextEntity = `${tray} .tiles .tile`;
const chromiumTouch = async b => b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
async function launchBlank(b, c) {
  assert.ok(await b.open('/core.html', `!!window.n0?.xmb?.isOpen&&!!document.querySelector('#x-cats .x-cat')`));
  if (await b.eval(`n0.xmb.state.layer==='boot'`)) await c.tap('#x-boot');
  await c.ask(`document.querySelector('#x-boot').hidden`, 'Title screen did not clear');
  await c.tap('#x-cats [data-c="1"]', 'Create');
  await c.ask(`document.querySelector('#x-cols .x-col.cur')?.getAttribute('aria-label')==='Create'`, 'Create not active');
  const item = '#x-cols .x-col[aria-label="Create"] .x-item.cur';
  assert.match((await c.box(item)).text, /^Blank level/);
  await c.tap(item, 'Blank level');
  if (await b.eval(`n0.xmb.isOpen&&n0.xmb.state.layer==='ctx'`)) await c.tap('#x-ctx [data-k="0"]', 'Open Blank level');
  await c.ask(`n0.app.level&&!n0.xmb.isOpen&&document.querySelector('#xmb').hidden&&n0.app.mode==='edit'&&n0.workspace.workspace==='Build'`, 'Blank did not open in Build');
}
async function trayFits(b, c, width, compact = true) {
  const t = await c.box(tray), x = await c.box(close);
  assert.ok(t && t.w > 0 && t.left >= 0 && t.right <= width, `Build drawer clipped horizontally: ${JSON.stringify(t)}`);
  assert.ok(x && x.hit && (!compact || (x.w >= 44 && x.h >= 44)), `Close inside Build drawer is unreachable: ${JSON.stringify(x)}`);
  return { drawer: t, close: x };
}
async function phoneFlow() {
  const b = await launch({ width: 320, height: 568, mobile: true });
  try {
    await chromiumTouch(b);
    const c = controls(b, true), { tap, tapAt, ask, box } = c;
    await launchBlank(b, c);
    assert.deepEqual(await b.eval('[innerWidth,innerHeight,navigator.maxTouchPoints]'), [320,568,5]);
    await b.eval(`window.__testTouch=0; addEventListener('pointerdown',e=>{if(e.isTrusted&&e.pointerType==='touch')window.__testTouch++},true);0`);
    const portrait = await trayFits(b, c, 320);
    assert.equal(await b.eval(`getComputedStyle(document.querySelector('#dh-speed')).pointerEvents`), 'none', 'Hidden speedometer intercepts editor touches');
    const header = await box('.top');
    assert.ok(header.h < 142 && (await box(play)).h >= 44 && (await box(edit)).h >= 44, `Compact mode/header: ${JSON.stringify(header)}`);

    // Close after browsing deep enough that the heading used to scroll out of sight.
    await b.eval(`document.querySelector('${nextEntity}').scrollIntoView({block:'center',behavior:'instant'});0`);
    await ask(`document.querySelector('${tray}').scrollTop>80`, 'Build catalogue was not scrolled');
    const scroll = await b.eval(`document.querySelector('${tray}').scrollTop`);
    await trayFits(b, c, 320);
    await tap(close); await ask(`!document.querySelector('${tray}').getClientRects().length`, 'Close did not clear the canvas');
    assert.ok((await box(reopen)).h >= 44, 'Show tools is not touch-sized');
    await tap(reopen); await trayFits(b, c, 320);
    assert.ok(Math.abs(await b.eval(`document.querySelector('${tray}').scrollTop`) - scroll) <= 2, 'Show tools lost the scroll position');

    await tap(mobileNav);
    await ask(`document.querySelector('${mobileNav}').getAttribute('aria-expanded')==='true'`, 'Workspace picker did not open');
    await ask(`!!document.querySelector('[data-workspace="Scene"] span').getClientRects().length`, 'Scene appeared as an unlabeled icon');
    const outside = await b.eval(`(()=>{for(let y=20;y<innerHeight;y+=30)for(let x=innerWidth-20;x>0;x-=25)if(document.elementFromPoint(x,y)?.classList.contains('ws-nav-backdrop'))return [x,y];return null})()`);
    assert.ok(outside, 'No tappable backdrop for Workspaces'); await tapAt(...outside);
    await ask(`document.querySelector('${mobileNav}').getAttribute('aria-expanded')==='false'&&n0.app.entities.recs.size===0`, 'Outside tap did not close without editing');

    // A native pointercancel (e.g. the browser takes over a palette scroll) must not
    // arm a later, unrelated touch that only meant to orbit the camera.
    const kit = await box(nextEntity);
    assert.ok(kit?.hit, 'Kit tile is not reachable before cancellation');
    const nativeTouch = (type, point, id) => b.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{x:point[0],y:point[1],id}] : [] });
    await b.eval(`window.__cancelledKitTouch=false;addEventListener('pointercancel',e=>{if(e.isTrusted&&e.target.closest('.tile'))window.__cancelledKitTouch=true},{once:true,capture:true});0`);
    await nativeTouch('touchStart', [kit.x,kit.y], 3);
    await nativeTouch('touchCancel');
    const orbit = await b.eval(`(()=>{for(let y=150;y<innerHeight-65;y+=10)if(document.elementFromPoint(178,y)?.id==='c'&&document.elementFromPoint(228,y)?.id==='c')return [178,y];return null})()`);
    assert.ok(orbit, 'No free canvas orbit span after dismissing Workspaces');
    await nativeTouch('touchStart', orbit, 4);
    await nativeTouch('touchMove', [orbit[0]+50,orbit[1]], 4);
    await nativeTouch('touchEnd');
    assert.equal(await b.eval(`window.__cancelledKitTouch&&!n0.app.editor.S.pending&&n0.app.entities.recs.size===0`), true, 'Canceled tile touch leaked into the unrelated canvas orbit');

    const tile = await tap(nextEntity, 'first kit piece');
    await ask('!!n0.app.editor.S.pending', 'First tile did not arm placement');
    const points = await b.eval(`(()=>{const r=[];for(let y=150;y<innerHeight-52;y+=12)for(let x=70;x<innerWidth;x+=35)if(document.elementFromPoint(x,y)?.id==='c')r.push([x,y]);return r;})()`);
    assert.ok(points.length > 10, 'Drawer leaves too little tappable canvas');
    for (const i of [0.5, 0.4, 0.6]) { await tapAt(...points[Math.floor(points.length*i)]); if (await b.eval('n0.app.entities.recs.size===1')) break; }
    assert.equal(await b.eval('n0.app.entities.recs.size'), 1, 'One finger tap did not place exactly one piece');
    const setup = await b.eval(`JSON.stringify(n0.app.entities.serialize())`), id = JSON.parse(setup)[0].id;
    await tap(mobileNav); await tap('[data-workspace="Scene"]');
    const row = `[data-entity=${JSON.stringify(id)}]`;
    await b.eval(`document.querySelector(${JSON.stringify(row)}).scrollIntoView({block:'center',behavior:'instant'});0`);
    await tap(row);
    await ask(`${JSON.stringify(id)}===n0.app.editor.selected()[0]&&!n0.app.editor.S.pending`, 'Placed piece was not selectable or stamping leaked into Scene');

    // Landscape keeps the same active project and actor while moving the drawer beside the world.
    await b.send('Emulation.setDeviceMetricsOverride', { width:844,height:390,deviceScaleFactor:1,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90} });
    await ask('innerWidth===844&&innerHeight===390', 'Landscape did not resize the actual page');
    const landscape = await trayFits(b, c, 844);
    assert.ok(landscape.drawer.left >= 474 && landscape.drawer.top >= (await box('.top')).bottom, `Landscape drawer overlays viewport/header: ${JSON.stringify(landscape)}`);
    assert.ok((await box(play)).h >= 44 && (await box(play)).hit, 'Landscape Play is too small or occluded');
    await tap(play);
    await ask(`n0.app.mode==='explore'&&n0.app.play.playing&&!document.querySelector('${tray}').getClientRects().length`, 'Play did not own the viewport');
    await tap(edit);
    await ask(`n0.app.mode==='edit'&&!n0.app.play.playing&&${JSON.stringify(id)}===n0.app.editor.selected()[0]`, 'Returning to Edit lost selection');
    assert.equal(await b.eval(`JSON.stringify(n0.app.entities.serialize())`), setup, 'Play changed the authored piece');
    assert.ok(await b.eval('window.__testTouch>=10'), 'The phone flow must use trusted touch input');
    assert.deepEqual(b.errors, []);
    return { portrait, landscape, headerHeight: header.h, placed: tile.text, game: 'Play → Edit returned to the same selected piece' };
  } finally { await b.close(); }
}
async function desktopFlow() {
  const b = await launch({ width: 1280, height: 720 });
  try {
    const c = controls(b, false);
    assert.ok(await b.open('/core.html?start=blank', `!!(window.n0?.app?.level&&window.n0?.app?.mode==='edit'&&window.n0?.workspace?.workspace==='Build'&&document.querySelector('.ws-details .tile'))`));
    const d = await trayFits(b, c, 1280, false);
    assert.equal(d.drawer.w, 360, 'Desktop Build inspector was resized');
    assert.equal((await c.box('.ws-mobile-actions')).w, 0, 'Touch actions exposed on desktop');
    assert.ok((await c.box('.ws-viewtag [data-view="plan"]')).hit, 'Desktop view actions became unreachable');
    // Preserve the existing mouse drag-and-drop path as well as the new touch cancellation guard.
    await b.eval(`document.querySelector('${nextEntity}').scrollIntoView({block:'center',behavior:'instant'});0`);
    const tile = await c.box(nextEntity);
    assert.ok(tile?.hit, 'Desktop tile not reachable');
    assert.equal(await b.eval(`document.elementFromPoint(620,315)?.id`), 'c', 'Desktop drop target not on canvas');
    await b.mouse('mouseMoved', tile.x, tile.y); await b.mouse('mousePressed', tile.x, tile.y);
    await b.mouse('mouseMoved', 620,315); await b.mouse('mouseReleased', 620,315);
    await c.ask(`n0.app.entities.recs.size===1&&!n0.app.editor.S.pending`, 'Desktop palette drag no longer places one piece');
    await c.tap(play); await c.ask(`n0.app.play.playing`, 'Desktop Play unavailable');
    await c.tap(edit); await c.ask(`!n0.app.play.playing&&n0.app.mode==='edit'`, 'Desktop Edit unavailable');
    assert.deepEqual(b.errors, []);
    return d;
  } finally { await b.close(); }
}
console.log(JSON.stringify({phone:await phoneFlow(), desktop:await desktopFlow()}, null, 2));
