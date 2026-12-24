/* A Lab sketch as a live picture source. The sketch keeps running in its own sandboxed frame (scripts only, no access to this page) and hands over
   finished frames as bitmaps; Effects draws them like camera frames. One frame is asked for at a time, so a slow sketch never queues up. */
export function liveSketch(srcdoc,{onSize,onFrame,onError}) {
  const f = document.createElement('iframe'), cv = document.createElement('canvas'), g = cv.getContext('2d'); let live = true, pic = '', waiting = 0, started = false;
  f.setAttribute('sandbox','allow-scripts'); f.title = 'Lab sketch'; f.tabIndex = -1; f.setAttribute('aria-hidden','true');
  /* on screen but invisible: browsers stop animation in frames that are hidden or scrolled away */
  f.style.cssText = 'position:fixed;left:0;top:0;width:32px;height:32px;border:0;opacity:.01;pointer-events:none;z-index:-1';
  const ask = () => { if (live) { waiting = performance.now(); f.contentWindow?.postMessage({type:'grab'},'*'); } };
  const hear = e => {
    if (e.source !== f.contentWindow || !e.data?.n0ise) return;
    if (e.data.type === 'ready') { if (pic) f.contentWindow.postMessage({type:'photo',url:pic},'*'); ask(); }
    else if (e.data.type === 'error') onError?.(String(e.data.message).slice(0,160));
    else if (e.data.type === 'frame' && e.data.bitmap instanceof ImageBitmap) {
      const b = e.data.bitmap;
      if (cv.width !== b.width || cv.height !== b.height) { cv.width = b.width; cv.height = b.height; started = false; }
      g.clearRect(0,0,cv.width,cv.height); g.drawImage(b,0,0); b.close();
      if (!started) { started = true; onSize(cv); } else onFrame(cv);
      requestAnimationFrame(ask);
    }
  };
  const nudge = setInterval(() => { if (started && performance.now()-waiting > 1500) ask(); },1000);
  addEventListener('message',hear); f.srcdoc = srcdoc; document.body.append(f);
  return {canvas:cv,photo:u => { pic = u; },params:p => f.contentWindow?.postMessage({type:'params',params:p},'*'),stop() { live = false; clearInterval(nudge); removeEventListener('message',hear); f.remove(); }};
}
