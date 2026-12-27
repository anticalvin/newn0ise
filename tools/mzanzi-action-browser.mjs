import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
import { tests as world } from './core-smoke-world.mjs';
import { tests as dens } from './core-smoke-dens.mjs';
const b = await launch({ width:480, height:300, gl:'metal' });
try {
  await b.send('Emulation.setFocusEmulationEnabled', {enabled:true});
  await b.send('Page.addScriptToEvaluateOnNewDocument', {source:`new MutationObserver(function(_,o){
    if(!document.documentElement)return;
    o.disconnect();
    const s=document.createElement('script');
    s.type='importmap';
    s.textContent=JSON.stringify({imports:{three:'/node_modules/three/build/three.module.js',fflate:'/node_modules/fflate/esm/browser.js','three/addons/':'/node_modules/three/examples/jsm/'}});
    document.documentElement.append(s);
  }).observe(document,{childList:true})`});
  for (const [name,url,body] of [...world,...dens].filter(([name])=>/world: guns are real|police: at four stars/.test(name))) {
    await b.open(url);
    const result = await b.eval('('+body+')()', 220000);
    console.log(name, result, b.errors.slice(0,2));
    if (result !== true) console.log(await b.eval(`(()=>{
      const g=n0.geo;
      return {ready:g.ready,frame:g.frameN,hp:g.a.player.hp,pickups:g.brawl.pickups.length,
        foes:g.life.foes.map(f=>[f.ac.hp, f.dropped,f.gun?.shots, Math.hypot(f.who.x-g.walker.x,f.who.z-g.walker.z)])};
    })()`));
    assert.equal(result,true);
    assert.deepEqual(b.errors,[]);
    if (name.startsWith('world:')) {
      // Use a fixed contact fixture after the real crew fight. Exercise the live
      // keyboard listener and HUD without depending on patrol arrival times.
      const escape = await b.eval(`(()=>{
        const w=n0.geo, law=w.life.daily.law, p=w.walker, police=w.police;
        const o={alive:true,ac:{alive:true,hp:90,pos:{x:p.x-w.origin.x,y:p.y,z:p.z-w.origin.z}}};
        const saved=[police.officers,police.stars,law.refused,law.cool];
        try {
          police.officers=[o]; police.stars=1; law.refused=true; law.cool=0;
          for(let i=0;i<10;i++)law.update(.05);
          if(!law.struggle||!law.bar?.isConnected)return 'no contact';
          for(let i=0;i<5;i++)for(const type of ['keydown','keyup'])
            window.dispatchEvent(new KeyboardEvent(type,{key:'e',bubbles:true,cancelable:true}));
          law.update(.05);
          return !law.struggle && !law.bar && law.cool>6 && !law.busy;
        } finally {
          law.endGrip();
          [police.officers,police.stars,law.refused,law.cool]=saved;
        }
      })()`);
      console.log('Keyboard escape and HUD cleanup',escape);
      assert.equal(escape,true);
    }
  }
} finally { b.close(); }
