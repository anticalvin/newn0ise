'use strict';
/* Registry batch 1b: composing. Gradients, text warp and spacing, centred multi-line text, quick backdrops. Data only; the renderer already draws all of it. */
(() => {
  const R = StudioRegistry, {n,P,fail,hex,round,D,F} = R.kit;
  const stopsSpec = {type:'array',minItems:2,maxItems:16,items:{type:'object',properties:{at:{type:'number',minimum:0,maximum:1},color:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'}},required:['at','color']},description:'Colour stops, e.g. [{"at":0,"color":"#ff3b30"},{"at":1,"color":"#101010"}].'};
  R.define('gradient.add','Add a gradient','Layers','Add a linear or radial gradient layer covering the canvas. Linear runs from a point to a point (canvas pixels; default top to bottom); radial runs from the centre of "from" out to the "to" distance. Use 2 to 16 stops.',
    {kind:{type:'string',enum:['linear','radial'],default:'linear',description:'Gradient type.'},stops:{...stopsSpec,required:true},fromX:n(-32768,32768,undefined,'Start x. Default: middle.'),fromY:n(-32768,32768,undefined,'Start y. Default: top.'),toX:n(-32768,32768,undefined,'End x. Default: middle.'),toY:n(-32768,32768,undefined,'End y. Default: bottom.'),
      opacity:n(0,100,undefined,'Opacity, percent.'),blend:{type:'string',enum:null,description:'Blend mode id.'},id:P.id,name:P.name},
    (c,a) => { const stops = a.stops.map((s,i) => { if (!s || typeof s.at !== 'number' || s.at < 0 || s.at > 1) fail(`stops[${i}].at must be a number from 0 to 1.`); return {at:s.at,color:hex(s.color,`stops[${i}].color`)}; }).sort((p,q) => p.at-q.at);
      const g = {kind:a.kind,radialMode:'center',from:[round((a.fromX ?? c.W/2)-c.W/2),round((a.fromY ?? 0)-c.H/2)],to:[round((a.toX ?? c.W/2)-c.W/2),round((a.toY ?? c.H)-c.H/2)],start:stops[0].color,end:stops.at(-1).color,stops};
      const l = c.add(D.layer('gradient',{id:c.newId(a.id,'gradient'),name:a.name || 'Gradient',gradient:g,...(a.opacity !== undefined ? {opacity:a.opacity} : {}),...(a.blend ? {blend:a.blend} : {})})); return {layer:l.id}; },
    {target:'new',example:{stops:[{at:0,color:'#ff3b30'},{at:1,color:'#101010'}]}});
  R.define('text.style','Text spacing and warp','Text','Letter spacing (pixels, can be negative) and an editable warp (arc, arch, bulge, flag, wave, rise, fisheye) with a bend from -100 to 100. The text stays text. warp:"none" removes it.',
    {layer:{...P.layer,required:true},letterSpacing:n(-200,1000,undefined,'Extra space between letters, pixels.'),warp:{type:'string',enum:['none','arc','arch','bulge','flag','wave','rise','fisheye'],description:'Warp style.'},bend:n(-100,100,30,'Warp strength.')},
    (c,a) => { const l = c.find(a.layer,['text']); if (a.letterSpacing !== undefined) { if (a.letterSpacing) l.letterSpacing = Math.round(a.letterSpacing); else delete l.letterSpacing; }
      if (a.warp === 'none') delete l.warp; else if (a.warp) l.warp = {style:a.warp,bend:a.bend}; return {layer:l.id}; },{target:'layer',example:{layer:'text-1',warp:'arc',bend:40}});
  R.define('text.stack','Centred lines of text','Text','Add several text lines as separate layers, each centred on x, stacked down from y with a line height. The reliable way to centre multi-line text. Ids are <id>-1, <id>-2, ...',
    {lines:{type:'array',items:{type:'string',minLength:1,maxLength:200},minItems:1,maxItems:12,required:true,description:'The lines, top to bottom.'},font:{type:'string',enum:null,default:'Inter',description:'A Studio font.'},fontSize:n(8,600,64,'Size in pixels.'),fontWeight:n(100,900,undefined,'Weight.'),fill:P.colour('#ffffff'),x:P.x,y:{...P.y,description:'Centre of the first line. Default: so the stack is centred on the canvas.'},lineHeight:n(.6,3,1.15,'Multiple of the font size.'),id:{...P.id,description:'Base id for the lines.'}},
    (c,a) => { if (a.fontWeight !== undefined) { const w = Math.round(a.fontWeight/100)*100; if (!F.weights(a.font).includes(w)) fail(`${a.font} has no weight ${a.fontWeight}. It has ${F.weights(a.font).join(', ')}.`); a.fontWeight = w; }
      const step = a.fontSize*a.lineHeight, y0 = a.y ?? (c.H/2-step*(a.lines.length-1)/2), base = a.id ?? 'line', out = [];
      a.lines.forEach((t,i) => { const id = c.newId(a.id ? `${base}-${i+1}` : undefined,'line'); out.push(c.add(D.layer('text',{id,name:t.slice(0,24),...c.pos({x:a.x,y:y0+step*i}),text:t,font:a.font,fontSize:a.fontSize,fill:a.fill,...(a.fontWeight ? {fontWeight:a.fontWeight} : {})})).id); });
      return {layers:out,changed:out}; },{target:'new',example:{lines:['SUMMER','SALE'],font:'Anton',fontSize:180}});
})();
