'use strict';
/* Timeline view maths for Studio Motion (no DOM, so it can be tested). pps = pixels per second.
   Limits come from the sequence length and the visible width, so a 10 minute sequence can be zoomed out to fit and a 2 second one can be zoomed in far enough to place single frames. */
const StudioTimelineView = (() => {
  const PAD = 60;                                   /* room after the end mark */
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const fitPps = (duration,width) => Math.max(.02,(Math.max(width,120)-PAD)/Math.max(duration,.1));
  /* zoom out to at most half of "fit" (so the whole sequence always fits with room to spare); zoom in to at least 400, or 8 frames per 100 px, whichever is larger */
  function limits(duration,width,fps = 30) {
    const fit = fitPps(duration,width);
    return {min:Math.min(fit*.5,8),max:Math.max(400,fps*40),fit};
  }
  /* keep the time under a screen point fixed while zooming: returns {pps, scrollLeft} */
  function zoomAround(view,factor,anchorPx,lim) {
    const pps = clamp(view.pps*factor,lim.min,lim.max), t = (view.scrollLeft+anchorPx)/view.pps;
    return {pps,scrollLeft:Math.max(0,t*pps-anchorPx)};
  }
  /* show [start, end] seconds across the visible width with a little margin; short ranges are not zoomed past the limit */
  function fitRange(start,end,width,lim,margin = .08) {
    const span = Math.max(end-start,.05), usable = Math.max(width,120)*(1-margin*2);
    const pps = clamp(usable/span,lim.min,lim.max), scrollLeft = Math.max(0,start*pps-width*margin);
    return {pps,scrollLeft};
  }
  const fitSequence = (duration,width,lim) => ({pps:clamp(fitPps(duration,width),lim.min,lim.max),scrollLeft:0});
  /* a pinch: finger distance ratio, anchored at the midpoint */
  const pinch = (view,startDist,dist,midPx,lim,base) => zoomAround({pps:base.pps,scrollLeft:base.scrollLeft},dist/Math.max(startDist,1),midPx,lim);
  /* where the playhead should be kept while playing, so zoom and scroll stay predictable: scroll only when it leaves the visible window */
  function followPlayhead(view,t,width,margin = 40) {
    const px = t*view.pps;
    if (px > view.scrollLeft+width-margin || px < view.scrollLeft) return Math.max(0,px-margin);
    return view.scrollLeft;
  }
  /* ---- clip edits from the playhead, shared by the context menu: all return plain numbers, rounded to the millisecond ---- */
  const MIN_CLIP = .1, ms = n => Math.round(n*1000)/1000;
  const inside = (clip,t,edge = .05) => t > clip.start+edge && t < clip.start+clip.dur-edge;
  /* cut the beginning off at t: the clip starts later and (for video) its media offset moves with it */
  function trimIn(clip,t,trim = 0) {
    if (!inside(clip,t,MIN_CLIP/2)) return null;
    return {start:ms(t),dur:ms(clip.start+clip.dur-t),trim:ms(trim+(t-clip.start))};
  }
  function trimOut(clip,t) { return inside(clip,t,MIN_CLIP/2) ? {start:clip.start,dur:ms(t-clip.start)} : null; }
  /* what the menu offers for one clip. enabled is false when it cannot apply right now; reason says why in plain words */
  function clipMenu({clip,time,locked = false,visible = true,duration = 8}) {
    const at = inside(clip,time), inClip = inside(clip,time,MIN_CLIP/2);
    return [
      {id:'split',label:'Split at playhead',enabled:!locked && at,reason:'Move the playhead inside the clip.'},
      {id:'trimIn',label:'Trim start to playhead',enabled:!locked && inClip,reason:'Move the playhead inside the clip.'},
      {id:'trimOut',label:'Trim end to playhead',enabled:!locked && inClip,reason:'Move the playhead inside the clip.'},
      {id:'toPlayhead',label:'Move start to playhead',enabled:!locked && Math.abs(clip.start-time) > .001 && time+clip.dur <= duration+600,reason:'The clip already starts here.'},
      {id:'duplicate',label:'Duplicate after clip',enabled:true},
      {id:'visible',label:visible ? 'Hide' : 'Show',enabled:true},
      {id:'lock',label:locked ? 'Unlock' : 'Lock',enabled:true},
      {id:'delete',label:'Delete',enabled:!locked,reason:'Unlock the clip first.'}
    ];
  }
  /* what the menu offers on empty timeline: playing, fitting, importing */
  const trackMenu = ({playing,hasSelection}) => [
    {id:'play',label:playing ? 'Pause' : 'Play',enabled:true},{id:'fit',label:'Fit sequence',enabled:true},
    {id:'fitSelection',label:'Zoom to selection',enabled:!!hasSelection,reason:'Select a clip first.'},
    {id:'import',label:'Import video…',enabled:true}
  ];
  /* A stalled browser storage/image/font load must not trap the export
     modal. The caller owns the abort controller; clear listeners and timer
     regardless of whether readiness, cancellation or timeout wins. */
  function waitForExportReady(work,signal,timeoutMs=30000) {
    return new Promise((resolve,reject)=>{
      let timer;
      const clean=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);};
      const finish=(ok,value)=>{clean();(ok?resolve:reject)(value);};
      const abort=()=>{const e=Error('Export canceled.');e.name='AbortError';finish(false,e);};
      if(signal?.aborted)return abort();
      signal?.addEventListener('abort',abort,{once:true});
      timer=setTimeout(()=>finish(false,Error('Export preparation took too long. Try again or reconnect the source.')),timeoutMs);
      Promise.resolve().then(()=>{if(signal?.aborted){abort();return;}return work();}).then(value=>finish(true,value),error=>finish(false,error));
    });
  }
  return {waitForExportReady,PAD,MIN_CLIP,inside,trimIn,trimOut,clipMenu,trackMenu,clamp,fitPps,limits,zoomAround,fitRange,fitSequence,pinch,followPlayhead};
})();
