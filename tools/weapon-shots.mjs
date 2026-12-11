// Screenshot helpers for the weapon work (not asserted; for a human to look at). Run: node tools/core-smoke.mjs none --shots-weapons[=sheet|game]
// Called from core-smoke.mjs with the page driver. Writes PNGs to docs/weapons/.
export async function shots(mode, { ev, send, open, sleep, writeFile, mkdir, join, root }) {
  const out = join(root, 'docs', 'weapons'); await mkdir(out, { recursive: true });
  const snap = async name => { const s = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(out, name + '.png'), Buffer.from(s.data, 'base64')); console.log('  shot', name); };
  if (mode === 'guns') {
    await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 760, deviceScaleFactor: 1, mobile: false });
    await open('/core.html?start=blank'); await sleep(1500);
    const r = await ev(`(async()=>{const THREE=await import('three');const GM=await import('/src/core/gunmodels.js');await GM.preloadGuns();
      document.body.innerHTML='';document.body.style.cssText='background:#222;margin:0;display:grid;grid-template-columns:repeat(4,370px);gap:4px';
      const rd=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rd.setSize(370,370);const info={};
      for(const id of GM.GUN_IDS){const m=GM.makeGun(id);if(!m){info[id]='null';continue;}const sc=new THREE.Scene();sc.background=new THREE.Color(0x303236);sc.add(new THREE.HemisphereLight(0xffffff,0x555555,2.2));const d=new THREE.DirectionalLight(0xffffff,2);d.position.set(4,3,4);sc.add(d);sc.add(m.group);
        const mark=(p,c)=>{const q=new THREE.Mesh(new THREE.SphereGeometry(0.012,10,8),new THREE.MeshBasicMaterial({color:c,depthTest:false}));q.position.set(...p);q.renderOrder=9;sc.add(q);};
        mark(m.rhand,0xff3030);mark(m.lhand,0x30ff30);mark([0,0,0],0xffffff);m.parts.muzzle.getWorldPosition(new THREE.Vector3());mark(m.parts.muzzle.position.toArray(),0x3090ff);mark(m.sight,0xffee00);mark(m.lmag,0xff30ff);
        for(const k of ['mag','slide','pump','cylinder']){if(m.parts[k]){m.parts[k].traverse(o=>{if(o.isMesh){const mt=(Array.isArray(o.material)?o.material[0]:o.material).clone();mt.emissive=new THREE.Color(0x884400);o.material=mt;}});}}
        const L=m.len*1.25;const cam=new THREE.OrthographicCamera(-L*.55,L*.55,L*.55,-L*.55,-50,50);cam.position.set(10,0,0);cam.up.set(0,1,0);cam.lookAt(0,-L*0.1,0);cam.position.y=-L*0.1;rd.render(sc,cam);
        const cv=document.createElement('canvas');cv.width=cv.height=370;const x=cv.getContext('2d');x.drawImage(rd.domElement,0,0);x.fillStyle='#fff';x.font='13px monospace';x.fillText(id+' parts:'+Object.keys(m.parts).join(','),6,16);document.body.appendChild(cv);info[id]={parts:Object.keys(m.parts),lhand:m.lhand,sight:m.sight,ads:m.ads};}
      return info})()`);
    console.log(JSON.stringify(r)); await snap('gun-sheet');
  }
  if (mode === 'sheet') {
    await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 700, deviceScaleFactor: 1, mobile: false });
    await open('/core.html?start=blank'); await sleep(1500);
    const r = await ev(`(async()=>{const THREE=await import('three');const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
      const ids=${JSON.stringify(process.env.IDS?process.env.IDS.split(','):['pistol','revolver','smg','rifle','repeater','shotgun','machete'])};document.body.innerHTML='';document.body.style.cssText='background:#222;margin:0;display:grid;grid-template-columns:repeat(4,370px);gap:4px';
      const rd=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rd.setSize(370,330);const info={};
      for(const id of ids){const g=await new GLTFLoader().loadAsync('/assets/core/weapons/'+id+'.glb');const o=g.scene;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());info[id]={size:sz.toArray().map(v=>+v.toFixed(3)),min:b.min.toArray().map(v=>+v.toFixed(3)),max:b.max.toArray().map(v=>+v.toFixed(3))};
        const sc=new THREE.Scene();sc.background=new THREE.Color(0x303236);sc.add(new THREE.HemisphereLight(0xffffff,0x555555,2.2));const d=new THREE.DirectionalLight(0xffffff,2);d.position.set(2,3,4);sc.add(d);o.position.sub(c);sc.add(o);
        const L=Math.max(sz.x,sz.y,sz.z);const cam=new THREE.OrthographicCamera(-L*.6,L*.6,L*.5,-L*.5,-50,50);const ax=sz.x<sz.z?'x':'z';
        const cv=document.createElement('canvas');cv.width=370;cv.height=330;const x=cv.getContext('2d');
        if(sz.z>sz.x)cam.position.set(10,0,0);else cam.position.set(0,0,10);
        cam.up.set(0,1,0);cam.lookAt(0,0,0);rd.render(sc,cam);x.drawImage(rd.domElement,0,0);
        x.fillStyle='#fff';x.font='13px monospace';x.fillText(id+' '+info[id].size.join('x'),6,16);x.fillText((sz.z>sz.x?'view from +X (right=-Z)':'view from +Z (right=+X)'),6,32);document.body.appendChild(cv);}
      return info})()`);
    console.log(JSON.stringify(r));
    await snap('model-sheet');
  }
  if (mode === 'game') {
    const VPS = [['desktop', 1280, 720, false], ['phone', 390, 844, true]];
    const only = (process.env.SHOTS || '').split(',').filter(Boolean);
    for (const [vp, w, h, mob] of VPS.filter(v => !process.env.VP || v[0] === process.env.VP)) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: mob });
      await open('/core.html?start=blank'); await sleep(2500);
      await ev(`(async()=>{const a=n0.app;for(let i=0;i<60&&!a.phys.ready;i++)await new Promise(r=>setTimeout(r,250));a.ui.hideStart&&a.ui.hideStart();window.__n=a;const P=a.player;P.pos.set(0,P.groundAt(0,0),0);P.prev.copy(P.pos);a.phys.teleport(P);a.fx.unlock&&a.fx.unlock();return 1})()`);
      const shot = async (name, code, wait = 900) => { if (only.length && !only.some(o => o.endsWith('!') ? name === o.slice(0, -1) : name.includes(o))) return; const r = await ev(`(async()=>{const a=n0.app,P=a.player,G=a.guns,S=a.shooter,V=a.aimv;${code}})()`); await sleep(wait); await snap(name + '-' + vp);
        if (/^tps?-/.test(name) && process.env.ZOOM !== '0') { const c = await ev(`(()=>{const a=n0.app,P=a.player;const v=P.character.chest.getWorldPosition(new (P.pos.constructor)()).project(a.camera);return {x:(v.x*.5+.5)*innerWidth,y:(-v.y*.5+.5)*innerHeight}})()`); if (c && c.x) { const cl = { x: Math.max(0, c.x - 130), y: Math.max(0, c.y - 110), width: 260, height: 220, scale: 3 }; const z = await send('Page.captureScreenshot', { format: 'png', clip: cl }); await writeFile(join(out, name + '-' + vp + '-zoom.png'), Buffer.from(z.data, 'base64')); } } if (r !== true && r !== undefined) console.log('   ', name, JSON.stringify(r)); };
      const tp = (id, aim) => `a.mode!=='explore'&&a.setMode('explore');if(S.active)S.exit();G.reset();G.give('${id}');if(G.cur!=='${id}')G.equip('${id}');V.locked=${aim};a.cam.yaw=0.5;if(${aim})V.press(true);else V.press(false);for(let i=0;i<30;i++)await new Promise(r=>requestAnimationFrame(r));return {cur:G.cur}`;
      for (const id of ['pistol', 'rifle', 'shotgun', 'machete']) {
        await shot('tp-' + id + '-hip', tp(id, false), 1200);
        await shot('tp-' + id + '-aim', tp(id, true), 1600);
      }
      // side views (the character keeps facing where it aimed, the camera swings round) and reload beats
      const side = (id, extra = '') => tp(id, true).replace('return {cur:G.cur}', `await new Promise(r=>setTimeout(r,500));G.faceAim=()=>{};a.cam.yaw+=1.15;${extra};for(let i=0;i<20;i++)await new Promise(r=>requestAnimationFrame(r));return {cur:G.cur}`);
      for (const id of ['pistol', 'rifle', 'shotgun', 'machete', 'smg', 'revolver', 'repeater']) await shot('tps-' + id, side(id), 900);
      for (const id of ['rifle', 'pistol', 'shotgun']) for (const p of [0.1, 0.3, 0.5, 0.7, 0.86]) await shot('tps-' + id + '-reload-' + String(p).replace('.', ''), side(id, `G.inv['${id}'].mag=1;G.inv['${id}'].reserve=50;G.cd=0;G.arsenal.reload();G.arsenal.step=()=>null;G.arsenal.reloadT=G.arsenal.def('${id}').reload*(1-${p});`), 600);
      await ev(`(()=>{const G=n0.app.guns;G.arsenal.step=Object.getPrototypeOf(G.arsenal).step;G.faceAim=Object.getPrototypeOf(G).faceAim})()`);
      const fp = (id, extra = '') => `G.reset();await S.enter({equip:'${id}'});S.exit&&0;a.mode!=='explore'&&0;await new Promise(r=>setTimeout(r,900));${extra};return {armed:S.armed,w:S.wid}`;
      for (const id of ['pistol', 'smg', 'rifle', 'repeater', 'shotgun', 'revolver', 'machete']) {
        await shot('fp-' + id + '-hip', `if(S.active)S.exit();` + fp(id), 600);
        if (id !== 'machete') await shot('fp-' + id + '-ads', `S.adsHold=true;await new Promise(r=>setTimeout(r,900));return 1`, 300);
      }
      // reload phases, frozen by pinning the arsenal timer
      for (const id of ['rifle', 'pistol', 'shotgun', 'revolver']) {
        for (const p of [0.1, 0.25, 0.45, 0.6, 0.85]) {
          await shot('fp-' + id + '-reload-' + String(p).replace('.', ''), `if(S.active)S.exit();` + fp(id, `S.adsHold=false;S.ammo['${id}'].mag=1;S.ammo['${id}'].reserve=50;S.arsenal.cd=0;S.arsenal.reload();S.arsenal.step=()=>null;S.arsenal.reloadT=S.WEAPONS['${id}'].reload*(1-${p});`), 500);
        }
        await ev(`n0.app.shooter.arsenal.step=Object.getPrototypeOf(n0.app.shooter.arsenal).step`);
      }
      await ev(`(async()=>{const S=n0.app.shooter;if(S.active)S.exit()})()`);
    }
  }
  if (mode === 'dbg') {
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await open('/core.html?start=blank'); await sleep(2500);
    const r = await ev(`(async()=>{const a=n0.app,P=a.player,G=a.guns;for(let i=0;i<60&&!a.phys.ready;i++)await new Promise(r=>setTimeout(r,250));a.mode!=='explore'&&a.setMode('explore');const out={};
      for(const id of ['pistol','rifle','shotgun','smg','machete']){G.reset();G.give(id);if(G.cur!==id)G.equip(id);await new Promise(r=>setTimeout(r,800));for(let i=0;i<10;i++)await new Promise(r=>requestAnimationFrame(r));
        const c=P.character,g=c.gun;const hand=c.weaponHand().end.getWorldPosition(new (P.pos.constructor)());const gm=c.gunMount;let box=null;if(gm){const THREE_B=new (P.pos.constructor)();box=null;}
        let meshes=0,vis=0;g&&g.traverse(o=>{if(o.isMesh){meshes++;if(o.visible)vis++}});const m=c.muzzleWorld(new (P.pos.constructor)());
        out[id]={gun:!!g,rig:!!c.gunRig,meshes,vis,hand:hand.toArray().map(v=>+v.toFixed(2)),muzzle:m.toArray().map(v=>+v.toFixed(2)),dist:+m.distanceTo(hand).toFixed(2),kind:c.gunKind,aimW:c.aimW};}
      return out})()`);
    console.log(JSON.stringify(r, null, 0));
  }
}
