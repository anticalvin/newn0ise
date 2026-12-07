/* Dev helpers for the in-app browser (not shipped logic): T(state, cam) sets a look and a camera; SHEET(ids, opts) renders a contact sheet of hair or beard ids. Load: import('/tools/dev/helpers.js') */
window.T=async(o,cam,wait=2200)=>{const H=window.__hum,TH=window.__three;const S=structuredClone(H.S);Object.assign(S,o);S.pose=S.pose||'A-pose';await window.__setState(S);await new Promise(r=>setTimeout(r,wait));
  for(const id of ['panel','top'])document.getElementById(id).style.visibility='hidden';const Tn=H.root.position.constructor;const c=(typeof cam==='function'?cam():cam)||{t:[0,1.5,0],d:1.2,dir:[.35,.05,1]};
  window.__cam.snapCam(new Tn(...c.t),c.d,new Tn(...c.dir).normalize());TH.camera.clearViewOffset();TH.camera.updateProjectionMatrix();const im=document.getElementById('sheetimg');if(im)im.remove();await new Promise(r=>setTimeout(r,600));return JSON.stringify(H.groom&&H.groom().stats());};
window.HEADCAM=(d=.8,dir=[.45,.05,1],dy=.02)=>{const H=window.__hum;const ep=H.root.getObjectByName('Eye.L').getWorldPosition(new (H.root.position.constructor)());return {t:[0,ep.y+dy,0],d,dir};};
window.SHEET=async(ids,o={})=>{await new Promise(r=>setTimeout(r,800));const H=window.__hum,cv=document.getElementById('fc'),Tn=H.root.position.constructor,TH=window.__three;TH.camera.clearViewOffset();for(const id of ['panel','top'])document.getElementById(id).style.visibility='hidden';
  const old=document.getElementById('sheetimg');if(old)old.remove();
  const cols=o.cols||4,tw=o.w||200,th=o.h||250,rows=Math.ceil(ids.length/cols);const sh=document.createElement('canvas');sh.width=cols*tw;sh.height=rows*th;const g=sh.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,sh.width,sh.height);
  const S0=structuredClone(H.S);const base=o.state||{};
  for(let i=0;i<ids.length;i++){const S=structuredClone(S0);Object.assign(S,base);S.pose='A-pose';const id=ids[i];
    if(id.startsWith('b:'))S.beard={style:id,color:o.beardColor||'#2a1a10'};else S.hair={...(S.hair||{}),style:id,color:(base.hair&&base.hair.color)||S.hair.color};if(o.hair)S.hair={...S.hair,...o.hair};
    await window.__setState(S);await new Promise(r=>setTimeout(r,o.wait||2200));
    const c=o.cam||HEADCAM(o.d||.8,o.dir||[.45,.05,1],o.dy??.02);window.__cam.snapCam(new Tn(c.t[0],c.t[1],c.t[2]),c.d,new Tn(...c.dir).normalize());TH.camera.clearViewOffset();TH.camera.updateProjectionMatrix();
    await new Promise(r=>setTimeout(r,500));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const sc=Math.max(tw/cv.width,th/cv.height);const w=cv.width*sc,h=cv.height*sc;g.save();g.beginPath();g.rect((i%cols)*tw,Math.floor(i/cols)*th,tw,th);g.clip();g.drawImage(cv,(i%cols)*tw-(w-tw)/2,Math.floor(i/cols)*th-(h-th)/2,w,h);g.restore();g.fillStyle='#fff';g.font='11px monospace';g.fillText(id,(i%cols)*tw+6,Math.floor(i/cols)*th+14);}
  const img=document.createElement('img');img.id='sheetimg';img.src=sh.toDataURL('image/jpeg',.88);img.style.cssText='position:fixed;inset:0;z-index:99;width:100vw;height:100vh;object-fit:contain;background:#111';document.body.appendChild(img);window.__sheet=sh;return 'ok';};
