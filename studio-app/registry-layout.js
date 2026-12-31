'use strict';
/* Registry batch 1a: placement and structure. Align, fit, distribute, group, clip an adjustment, masks, crop, colour mode.
   Data only (no pixels): these edit the same fields the editor's panels edit, and the renderer already draws them. */
(() => {
  const R = StudioRegistry, {n,P,fail,round,D,FX,MAX_LAYERS} = R.kit;
  const L = (c,a,types) => c.find(a.layer,types);
  const SIDES = ['left','center','right','top','middle','bottom'];
  /* the box a layer covers, in canvas pixels. Text is estimated (about 0.56 em per character) because there is no font engine here: check the preview. */
  const box = (c,l) => {
    const s = (l.scale || 100)/100; let w, h;
    if (l.type === 'text') { const lines = String(l.text).split('\n'); w = Math.max(...lines.map(t => t.length))*l.fontSize*.56; h = lines.length*l.fontSize*1.16; }
    else if (l.type === 'shape' || l.type === 'image') { w = l.width; h = l.height; }
    else fail(`"${l.id}" is a ${l.type} layer; this tool works on text, shape and image layers.`);
    w *= s; h *= s; const cx = c.W/2+l.x, cy = c.H/2+l.y; return {w,h,cx,cy};
  };
  R.define('layer.align','Align to the canvas','Layout','Align a text, shape or image layer to a canvas edge or centre, with an optional margin in pixels. Text width is estimated, so check the preview.',
    {layer:{...P.layer,required:true},to:{type:'string',enum:SIDES,required:true,description:'left, center, right (horizontal) or top, middle, bottom (vertical).'},margin:n(0,4096,0,'Distance from the edge, pixels.')},
    (c,a) => { const l = L(c,a), b = box(c,l);
      if (a.to === 'left') l.x = round(a.margin+b.w/2-c.W/2); else if (a.to === 'right') l.x = round(c.W-a.margin-b.w/2-c.W/2); else if (a.to === 'center') l.x = 0;
      else if (a.to === 'top') l.y = round(a.margin+b.h/2-c.H/2); else if (a.to === 'bottom') l.y = round(c.H-a.margin-b.h/2-c.H/2); else l.y = 0;
      return {layer:l.id,x:round(l.x+c.W/2),y:round(l.y+c.H/2)}; },{target:'layer',example:{layer:'text-1',to:'center'}});
  R.define('layer.fill','Fade the fill, keep the effects','Layers','Fill opacity, like Photoshop: fades the layer itself but leaves its shadow, glow and outline at full strength. For fading everything use layer.set opacity.',
    {layer:{...P.layer,required:true},amount:n(0,100,100,'Percent. 100 is normal, 0 leaves only the effects.')},
    (c,a) => { const l = c.find(a.layer); if (['background','adjustment','group','crt'].includes(l.type)) fail(`"${l.id}" is a ${l.type} layer and has no fill opacity.`); if (a.amount >= 100) delete l.fillOpacity; else l.fillOpacity = a.amount; return {layer:l.id}; },{target:'layer',example:{layer:'text-1',amount:40}});
  R.define('text.layout','Align lines and set leading','Layout','Line alignment and line height of a text layer with more than one line.',
    {layer:{...P.layer,required:true},align:{type:'string',enum:['left','center','right'],description:'How the lines sit against each other.'},lineHeight:n(.6,2.5,undefined,'Line height as a multiple of the size. 1.16 is normal.')},
    (c,a) => { const l = c.find(a.layer,['text']); if (a.align) { if (a.align === 'left') delete l.align; else l.align = a.align; } if (a.lineHeight !== undefined) l.lineHeight = a.lineHeight; return {layer:l.id}; },{target:'layer',example:{layer:'text-1',align:'center',lineHeight:1}});
  R.define('layer.distribute','Distribute layers evenly','Layout','Space three or more layers evenly along an axis between the outermost two (their centres).',
    {layers:{type:'array',items:{type:'string'},minItems:3,maxItems:40,required:true,description:'Layer ids.'},axis:{type:'string',enum:['horizontal','vertical'],required:true,description:'Direction to spread along.'}},
    (c,a) => { const ls = a.layers.map(id => c.find(id)), k = a.axis === 'horizontal' ? 'x' : 'y'; if (ls.some(l => ['background','adjustment'].includes(l.type))) fail('Only movable layers can be distributed.');
      ls.sort((p,q) => p[k]-q[k]); const lo = ls[0][k], hi = ls.at(-1)[k]; ls.forEach((l,i) => { l[k] = round(lo+(hi-lo)*i/(ls.length-1)); }); return {changed:ls.map(l => l.id)}; },
    {target:'layer',example:{layers:['text-1','shape-1','text-1'],axis:'vertical'},skipExample:true});
  R.define('layer.fit','Fit or fill the canvas','Layout','Scale an image or shape to cover (fill, may crop) or contain (fit inside) the canvas and centre it.',
    {layer:{...P.layer,required:true},mode:{type:'string',enum:['cover','contain'],default:'cover',description:'cover fills the canvas; contain fits inside it.'}},
    (c,a) => { const l = L(c,a,['image','shape']), k = (a.mode === 'cover' ? Math.max : Math.min)(c.W/l.width,c.H/l.height); l.width = round(l.width*k); l.height = round(l.height*k); l.x = 0; l.y = 0; l.scale = 100; return {layer:l.id}; },{target:'layer',example:{layer:'shape-1'}});
  R.define('layer.crop','Crop an image layer','Layout','Show only part of an image: left, top, right, bottom are fractions (0 to 1) removed from each side.',
    {layer:{...P.layer,required:true},left:n(0,.95,0,'Fraction removed from the left.'),top:n(0,.95,0,'From the top.'),right:n(0,.95,0,'From the right.'),bottom:n(0,.95,0,'From the bottom.')},
    (c,a) => { const l = L(c,a,['image']); if (a.left+a.right >= 1 || a.top+a.bottom >= 1) fail('The crop leaves nothing: left+right and top+bottom must each be under 1.');
      const w = 1-a.left-a.right, h = 1-a.top-a.bottom; const prev = l.crop || [0,0,1,1]; const aw = l.width/prev[2], ah = l.height/prev[3];
      l.crop = [a.left,a.top,w,h]; l.width = round(aw*w); l.height = round(ah*h); return {layer:l.id,crop:l.crop}; },{target:'layer',example:{layer:'image-1',left:.1,right:.1}});
  R.define('layer.group','Group layers','Layout','Put layers, or whole groups, in a named group. The group sits where the highest member was; members keep their order.',
    {layers:{type:'array',items:{type:'string'},minItems:1,maxItems:60,required:true,description:'Ids of the layers to group.'},name:{...P.name,default:'Group'},id:P.id},
    (c,a) => { const picked = a.layers.map(id => c.find(id)); if (picked.some(l => l.type === 'background')) fail('The background cannot be grouped.');
      const all = c.project.layers, ls = picked.filter(l => !D.parentsOf(all,l).some(g => picked.includes(g))), family = D.familyOf(all,ls.map(l => l.id)), top = Math.min(...ls.map(l => all.indexOf(l))), around = ls.map(l => D.parentsOf(all,l).map(g => g.id)), common = around[0].find(id => around.every(p => p.includes(id))); const ordered = all.filter(l => family.has(l.id)); ordered.forEach(l => all.splice(all.indexOf(l),1));
      if (all.length+ordered.length+1 > MAX_LAYERS) fail(`A project holds at most ${MAX_LAYERS} layers.`);
      const g = D.layer('group',{id:c.newId(a.id,'group'),name:a.name}); ls.forEach(l => { l.group = g.id; }); if (common) g.group = common; all.splice(top,0,g,...ordered); return {layer:g.id}; },{target:'new',example:{layers:['text-1','shape-1']}});
  R.define('layer.ungroup','Ungroup','Layout','Dissolve a group, keeping its layers.',{layer:{...P.layer,required:true}},
    (c,a) => { const g = L(c,a,['group']); for (const l of c.project.layers) if (l.group === g.id) { if (g.group) l.group = g.group; else delete l.group; } c.project.layers.splice(c.project.layers.indexOf(g),1); return {deleted:g.id}; },{target:'layer',example:{layer:'group-1'},skipExample:true});
  R.define('adjust.clip','Clip an adjustment to a layer','Adjust · Other','Make an adjustment layer affect only the pixels of one layer (instead of everything below). Pass target:"" to unclip.',
    {layer:{...P.layer,required:true},target:{type:'string',description:'Id of the layer whose pixels it should affect; empty to remove.'}},
    (c,a) => { const l = L(c,a,['adjustment']); if (!a.target) delete l.clip; else { const why = D.clipRefusal(c.project.layers,l,a.target); if (why) fail(why); l.clip = a.target; } return {layer:l.id,clip:l.clip || null}; },{target:'layer',example:{layer:'exposure-1',target:'text-1'}});
  R.define('mask.set','Mask a layer','Masks','Hide part of a layer with a non-destructive mask: rect or ellipse (x,y,w,h in canvas pixels, feather softens the edge), gradient (fade from one point to another), or layer (use another layer\'s alpha or brightness). invert flips it.',
    {layer:{...P.layer,required:true},kind:{type:'string',enum:['rect','ellipse','gradient','layer'],required:true,description:'Mask kind.'},x:n(-16384,16384,undefined,'Left edge of a rect/ellipse, canvas pixels. Default: 20% in.'),y:n(-16384,16384,undefined,'Top edge. Default: 20% in.'),w:n(1,16384,undefined,'Width. Default 60% of the canvas.'),h:n(1,16384,undefined,'Height. Default 60%.'),feather:n(0,2000,undefined,'Soft edge, pixels.'),
      fromX:n(-16384,16384,undefined,'Gradient start x, canvas pixels (fully visible).'),fromY:n(-16384,16384,undefined,'Gradient start y.'),toX:n(-16384,16384,undefined,'Gradient end x (fully hidden).'),toY:n(-16384,16384,undefined,'Gradient end y.'),ref:{type:'string',description:'For kind layer: id of the layer that acts as the mask.'},channel:{type:'string',enum:['alpha','luma'],default:'alpha',description:'For kind layer.'},invert:{type:'boolean',default:false,description:'Show what is hidden and hide what is shown.'}},
    (c,a) => { const l = L(c,a); if (l.locked) fail('Unlock the layer before changing its mask.'); if (!FX.canMask(l)) fail(`A ${l.type} layer cannot be masked.`);
      let m; if (a.kind === 'layer') { if (!a.ref) fail('mask.set: kind "layer" needs ref (a layer id).'); const why = FX.maskRefusal(c.project.layers,l,a.ref); if (why) fail(why); m = {kind:'layer',ref:a.ref,channel:a.channel,invert:a.invert}; }
      else if (a.kind === 'gradient') { const d = FX.newMask('gradient',c.W,c.H); m = {...d,invert:a.invert}; if (a.fromX !== undefined || a.fromY !== undefined) m.from = [a.fromX ?? d.from[0],a.fromY ?? d.from[1]]; if (a.toX !== undefined || a.toY !== undefined) m.to = [a.toX ?? d.to[0],a.toY ?? d.to[1]]; }
      else { const d = FX.newMask(a.kind,c.W,c.H); m = {...d,invert:a.invert,...(a.x !== undefined ? {x:a.x} : {}),...(a.y !== undefined ? {y:a.y} : {}),...(a.w !== undefined ? {w:a.w} : {}),...(a.h !== undefined ? {h:a.h} : {}),...(a.feather !== undefined ? {feather:a.feather} : {})}; }
      const ok = FX.normalizeMask(m); if (!ok) fail('That mask is not valid.'); l.mask = ok; return {layer:l.id,mask:ok}; },{target:'layer',example:{layer:'shape-1',kind:'ellipse'}});
  R.define('mask.clear','Remove a mask','Masks','Remove the mask from a layer.',{layer:{...P.layer,required:true}},(c,a) => { const l = L(c,a); if (l.locked) fail('Unlock the layer before changing its mask.'); delete l.mask; return {layer:l.id}; },{target:'layer',example:{layer:'shape-1'}});
  R.define('canvas.colour_mode','Colour mode','Canvas','Set the document to full colour (rgb), grayscale (gray) or black and white (bitmap, with a threshold level 0-255).',
    {mode:{type:'string',enum:['rgb','gray','bitmap'],required:true,description:'Mode.'},level:n(0,255,128,'Bitmap threshold.')},
    (c,a) => { delete c.project.mode; if (a.mode !== 'rgb') { c.project.mode = a.mode; c.project.bitmap = {level:a.level}; } return {mode:a.mode}; },{target:'canvas',example:{mode:'gray'}});
  R.define('canvas.ppi','Print resolution','Canvas','Set pixels per inch (affects physical units and export metadata).',{ppi:{...n(1,2400,undefined,'Pixels per inch.'),required:true}},(c,a) => { c.project.ppi = a.ppi; return {ppi:a.ppi}; },{target:'canvas',example:{ppi:300}});
})();
