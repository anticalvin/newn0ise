'use strict';
/* Studio viewport maths, kept free of the DOM so it can be tested. A viewport is {zoom, pan:{x,y}, fitted}.
   "Viewport lock" freezes whatever transform is on screen: wheel, trackpad pinch, touch pinch and pan are all ignored until you unlock.
   Fit is the one explicit exception: it recomputes the fitted transform and the lock stays on. */
const StudioViewport = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  /* The fitted transform for an artboard of w x h inside a stage of sw x sh. The artboard fills the stage when their ratios match; otherwise it is
     centred with an even margin. `foot` is the height at the bottom of the stage covered by a floating toolbar (0 on phones, where the tools have their own row).
     Small artboards are enlarged to fill the space too, up to 400%, so a new canvas always arrives at a useful size. */
  function fitTransform(w,h,sw,sh,phone = false,foot = 66) {
    const flush = Math.abs((w/h)/(sw/sh)-1) < .03, pad = phone ? 12 : 30, below = phone ? 0 : Math.min(foot,sh*.25);
    const zoom = flush ? Math.max(.01,Math.min(sw/w,sh/h)) : clamp(Math.min((sw-pad)/w,(sh-pad-below)/h),.01,4);
    return {zoom,pan:{x:0,y:flush || phone ? 0 : -below/2},flush};
  }
  /* Phones: the stage is the whole screen and the bars float over it. The artwork is as large as the screen allows, then centred in the part between the
     bars (top..bottom, in stage pixels) as far as it can move without leaving the screen. */
  function fitPhone(w,h,sw,sh,top = 0,bottom = sh) {
    const zoom = clamp(Math.min(sw/w,sh/h),.01,4), room = Math.max(0,(sh-h*zoom)/2);
    return {zoom,pan:{x:0,y:clamp((top+bottom)/2-sh/2,-room,room)},flush:Math.abs((w/h)/(sw/sh)-1) < .03};
  }
  /* A blank "Fill workspace" canvas follows the stage while it is still empty. The first layer fixes its size, because resizing then would move artwork. */
  const followsStage = (auto,doc,view) => !!auto && view === 'canvas' && !doc.layers.length && (doc.artboards?.length || 1) < 2;
  const create = (locked = false) => ({zoom:1,pan:{x:0,y:0},fitted:true,locked:!!locked,blocked:0});
  /* every input path asks here first; false means the lock swallowed it */
  function allow(v,kind) { if (!v.locked) return true; v.blocked++; return false; }
  /* zoom about a screen point; returns the new viewport, or the same one when locked */
  function zoomAbout(v,{x,y,stage,w,h,value,anchorLocked}) {
    if (v.locked) { v.blocked++; return v; }
    const r = stage, px = (x-(r.left+r.width/2)-v.pan.x)/v.zoom+w/2, py = (y-(r.top+r.height/2)-v.pan.y)/v.zoom+h/2;
    const zoom = clamp(value,Math.min(.05,v.zoom),4);
    return {...v,zoom,fitted:false,pan:{x:x-r.left-r.width/2-(px-w/2)*zoom,y:y-r.top-r.height/2-(py-h/2)*zoom}};
  }
  return {clamp,fitTransform,fitPhone,followsStage,create,allow,zoomAbout};
})();
