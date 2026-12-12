// First-person gun shots with the skinned character arms. Run: node tools/fp-shots.mjs [outDir] [ids] [phone]
import { launch } from './cdp.mjs'; import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'docs/ascension/fp'; mkdirSync(out, { recursive: true });
const ids = (process.argv[3] || 'pistol,rifle,shotgun').split(','), phone = process.argv[4] === 'phone';
const b = await launch(phone ? { width: 390, height: 844, mobile: true } : { width: 1100, height: 620, mobile: false }); await b.open('/core.html?start=blank'); const ev = b.eval;
console.log(await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;window.__w=wait;for(let i=0;i<120&&!(a.phys.ready&&a.bchars&&a.bchars.userT);i++)await wait(500);return JSON.stringify({ready:!!a.bchars.userT,failed:a.bchars.failed})})()`));
for (const id of ids) {
  const r = await ev(`(async()=>{const a=n0.app,S=a.shooter,G=a.guns;a.ui.hideStart&&a.ui.hideStart();if(S.active)S.exit();G.reset();await S.enter({equip:'${id}'});await window.__w(2500);for(let i=0;i<300;i++){S.update(1/60);if(i%20===0)await Promise.resolve()}await window.__w(1200);document.querySelectorAll('.toast,#toast,.hint,[class*=toast],[class*=hint]').forEach(e=>e.style.display='none');const k=S.skinArms;return JSON.stringify({ready:k.ready,err:k.error,tris:k.tris,total:k.total})})()`);
  console.log(id, r); await b.shot(out + '/fp-' + id + (phone ? '-phone' : '') + '.png');
}
// debug views of the same pose from outside the head (viewmodel scene, custom camera)
for (const id of ids) {
  await ev(`(async()=>{const a=n0.app,S=a.shooter,G=a.guns;if(S.active)S.exit();G.reset();await S.enter({equip:'${id}'});await window.__w(2500);for(let i=0;i<300;i++){S.update(1/60);if(i%20===0)await Promise.resolve()}return 1})()`);
  for (const [n, pos, tgt] of [['side', [1.0, -0.1, -0.35], [0, -0.22, -0.4]], ['top', [0.05, 0.9, -0.3], [0, -0.25, -0.4]], ['back', [0.2, 0.15, 0.9], [0, -0.25, -0.4]]]) {
    await ev(`(async()=>{const a=n0.app,S=a.shooter;const T=S.vmCam.constructor,Q=S.vmCam.quaternion.constructor,Vv=S.vmCam.position.constructor;const c=S.__dbg||(S.__dbg=new T(50,innerWidth/innerHeight,0.01,8));window.__real=S.vmCam;
      S.__off=new Vv(...${JSON.stringify(pos)});S.__tgt=new Vv(...${JSON.stringify(tgt)});if(!S.__loop){S.__loop=true;const f=()=>{const r=S.vmCam,o=S.__off.clone().applyQuaternion(r.quaternion).add(r.position),t=S.__tgt.clone().applyQuaternion(r.quaternion).add(r.position);c.position.copy(o);c.up.set(0,1,0).applyQuaternion(r.quaternion);c.lookAt(t);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();c.updateMatrixWorld();requestAnimationFrame(f)};f()}a.post.overlayCamera=c;await window.__w(1500);return 1})()`);
    await b.shot(out + '/dbg-' + id + '-' + n + (phone ? '-phone' : '') + '.png');
  }
  await ev(`(()=>{const a=n0.app;a.post.overlayCamera=window.__real;return 1})()`);
}
await b.close();
