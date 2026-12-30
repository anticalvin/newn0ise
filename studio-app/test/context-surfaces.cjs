'use strict';
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
(async () => {
  const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
  try {
    const p=await b.newPage({viewport:{width:1280,height:850}}), errors=[];
    p.on('pageerror',e=>{errors.push(e.message); console.error('pageerror',e.message);});
    p.setDefaultTimeout(15000);
    await p.goto(url); await p.waitForFunction(()=>!!window.n0iseStudio);
    await p.locator('#launchRatio').selectOption('custom');
    await p.locator('#launchWidth').fill('384'); await p.locator('#launchHeight').fill('384');
    await p.locator('#launchCreate').click(); await p.locator('#launcher').waitFor({state:'hidden'});
    const menu=p.locator('#studioContext'), item=name=>menu.getByRole('menuitem',{name,exact:true});
    const right=async selector=>{await p.locator(selector).click({button:'right'});await menu.waitFor({state:'visible'});};
    await right('.railTabs');
    await item('New layer…').waitFor(); assert.equal(await item('Deselect').isEnabled(),false);
    await p.keyboard.press('Escape'); await menu.waitFor({state:'hidden'});
    await p.evaluate(()=>window.n0iseCommands.run('Layer','New solid'));
    const opacity=p.locator('#opacity');
    await opacity.fill('45');
    await p.waitForFunction(()=>window.n0iseStudio.layer(window.n0iseStudio.layers[0].id).opacity===45);
    await right('#sAppearance .sect-head');
    await item('Reset opacity to 100%').click();
    await p.waitForFunction(()=>window.n0iseStudio.layer(window.n0iseStudio.layers[0].id).opacity===100);
    await p.locator('#undo').click(); await p.waitForFunction(()=>window.n0iseStudio.layer(window.n0iseStudio.layers[0].id).opacity===45);
    await p.locator('#sTransform .sect-head').focus();
    await p.keyboard.press('Shift+F10'); await menu.waitFor({state:'visible'});
    await item('Reset transform').waitFor(); await p.keyboard.press('Escape');
    assert.equal(await p.locator('#sTransform .sect-head').evaluate(el=>el===document.activeElement),true);
    await right('.documentbar .docactions'); await item('Grid and snapping…').waitFor();
    await p.keyboard.press('Escape');
    // Normal text editing keeps its native context menu instead of opening Studio.
    await p.locator('#docname').dispatchEvent('contextmenu',{bubbles:true,button:2});
    assert.equal(await menu.isVisible(),false);
    await p.locator('#viewtabs [data-view=graph]').click();
    await right('#graphFit'); await item('Fit graph').waitFor();
    await item('Fit graph').click(); assert.equal(await menu.isVisible(),false);
    // A dock-header contextual control owns the event and is not overridden by a generic one.
    await p.locator('#inspHead').click({button:'right'}); assert.equal(await menu.isVisible(),false);
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!!window.n0iseMotion && !!window.n0iseMotionUI);
    await p.locator('#liveDesk').click(); const mixer=p.locator('#broadcast');
    await mixer.waitFor({state:'visible'});
    const monitor=await mixer.locator('.monitor canvas').boundingBox();
    assert.ok(monitor); await p.mouse.click(monitor.x+monitor.width/2,monitor.y+monitor.height/2,{button:'right'});
    const live=mixer.getByRole('menu',{name:'Live mixer actions'}); await live.waitFor();
    await live.getByRole('menuitem',{name:'Save program PNG'}).waitFor();
    await live.getByRole('menuitem',{name:'Done',exact:true}).click(); await mixer.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('PASS: native n0ise contextual menus on layer rail, inspector, document and graph header; disabled actions, keyboard focus, native text input and undo preserved.');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
