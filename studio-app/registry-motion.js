'use strict';
/* Registry: motion and live effects. Entrances, exits, loops, keyframes, tempo, one-call animation, and the GPU effects of the Effects page on any layer.
   Data only, like the rest of the registry: the renderer plays it, and the exact-frame exporter turns it into an MP4. */
(() => {
  const R = StudioRegistry, {n,P,fail,round} = R.kit, A = StudioAnim, G = StudioGraph;
  const DRAWN = ['text','shape','image','video','path','brush','gradient','procedure','procgraph','scene'];
  const plain = Object.keys(A.ins).filter(k => !A.ins[k].text), letters = Object.keys(A.ins).filter(k => A.ins[k].text), eases = Object.keys(A.ease);
  /* leave the saved playhead where everything has arrived, so previews and PNGs never catch a half-hidden design */
  const settle = c => { const p = c.project, t = A.settled(p); if ((p.time || 0) < t) p.time = t; };
  const end = (which,title,verb) => R.define('motion.'+which,title,'Motion',`${verb} Works on any drawn layer: ${plain.join(', ')}. Text only: ${letters.join(', ')}. style "none" removes it. The layer keeps its place and stays editable.`,
    {layer:{...P.layer,required:true},style:{type:'string',enum:['none',...Object.keys(A.ins)],required:true,description:'Preset.'},length:n(.05,20,undefined,'Seconds. Default: what suits the preset.'),delay:n(0,60,undefined,which === 'in' ? 'Seconds to wait before it arrives.' : 'Seconds before the end at which it has gone.'),ease:{type:'string',enum:eases,description:'Movement curve.'}},
    (c,a) => { const l = c.find(a.layer,DRAWN); if (a.style !== 'none' && A.ins[a.style].text && l.type !== 'text') fail(`"${a.style}" works on text. For a ${l.type} layer use ${plain.join(', ')}.`);
      l.anim ??= {}; if (a.style === 'none') delete l.anim[which]; else l.anim[which] = {p:a.style,d:a.length,e:a.ease,delay:a.delay}; A.prune(l); settle(c); return {layer:l.id}; },{target:'layer',example:{layer:'text-1',style:which === 'in' ? 'letters' : 'fade',length:1}});
  end('in','Animate a layer in','How a layer arrives.'); end('out','Animate a layer out','How a layer leaves at the end of its clip.');
  R.define('motion.loop','Keep a layer moving','Motion','Continuous motion in time with the project tempo: float, pulse, beat (a kick on every beat), sway, spin, orbit, wiggle, shake, flicker, blink, zoom (slow push). style "none" removes it.',
    {layer:{...P.layer,required:true},style:{type:'string',enum:['none',...Object.keys(A.loops)],required:true,description:'Preset.'},amount:n(-2,2,1,'1 is normal, 2 is double, negative reverses.'),beats:n(.125,128,undefined,'Beats per cycle. Default suits the preset.')},
    (c,a) => { const l = c.find(a.layer,DRAWN); l.anim ??= {}; if (a.style === 'none') delete l.anim.loop; else l.anim.loop = {p:a.style,amt:a.amount,beats:a.beats}; A.prune(l); return {layer:l.id}; },{target:'layer',example:{layer:'text-1',style:'beat'}});
  R.define('motion.keys','Keyframe a property','Motion','Set the keyframes of one property of one layer; replaces that property\'s earlier keys. x and y are canvas pixels from the top-left, like everywhere else; scale and opacity are percent; rotation is degrees. A 3D model layer also has cam.orbit and cam.tilt (degrees) and cam.zoom (0.3 to 3): orbit from 0 to 360 with linear ease is one full turn. An effect control is fx.<effect node id>.<control> (see effect.add). An empty list removes the track.',
    {layer:{...P.layer,required:true},property:{type:'string',maxLength:120,required:true,description:'x, y, scale, rotation, opacity, cam.orbit, cam.tilt, cam.zoom or fx.<node>.<control>.'},keys:{type:'array',maxItems:200,required:true,items:{type:'object',properties:{t:{type:'number',description:'Seconds on the timeline.'},v:{type:'number'},ease:{type:'string',enum:eases}},required:['t','v']},description:'e.g. [{"t":0,"v":100},{"t":2,"v":900,"ease":"spring"}]. ease shapes the move to the next key.'}},
    (c,a) => { const l = c.find(a.layer,DRAWN); if (A.read(l,a.property) === undefined) fail(`"${a.property}" is not a property of "${l.id}". Use x, y, scale, rotation, opacity, cam.orbit, cam.tilt or cam.zoom (3D models) or fx.<effect node id>.<control>.`);
      const shift = a.property === 'x' ? -c.W/2 : a.property === 'y' ? -c.H/2 : 0; l.anim ??= {}; l.anim.tracks ??= {}; delete l.anim.tracks[a.property];
      a.keys.forEach((k,i) => { if (!k || !Number.isFinite(k.t) || k.t < 0 || !Number.isFinite(k.v)) fail(`keys[${i}] needs a time t (seconds, 0 or more) and a number v.`); if (k.ease && !A.ease[k.ease]) fail(`keys[${i}].ease must be one of ${eases.join(', ')}.`); A.setKey(l,a.property,k.t,k.v+shift,k.ease); });
      A.prune(l); A.applyTracks(l,c.project.time || 0); return {layer:l.id,keys:a.keys.length}; },{target:'layer',example:{layer:'text-1',property:'y',keys:[{t:0,v:1400},{t:1,v:540,ease:'spring'}]}});
  R.define('motion.auto','Animate everything','Motion','One call that brings every layer in, in reading order, headlines by word or letter. The background stays still. Styles: smooth, punchy, calm, playful, sharp.',
    {style:{type:'string',enum:['smooth','punchy','calm','playful','sharp'],default:'smooth',description:'Overall feel.'}},(c,a) => { const count = A.auto(c.project,a.style); if (!count) fail('Add layers before animating.'); settle(c); return {animated:count,settledAt:c.project.time}; },{example:{style:'punchy'}});
  R.define('motion.timing','Length and tempo','Motion','Timeline length in seconds, frame rate and tempo. Loops follow the tempo.',{duration:n(1,600,undefined,'Seconds.'),fps:n(1,60,undefined,'Frames per second.'),bpm:n(20,300,undefined,'Beats per minute.')},
    (c,a) => { const p = c.project; if (a.duration !== undefined) p.duration = a.duration; if (a.fps !== undefined) p.fps = Math.round(a.fps); if (a.bpm !== undefined) p.bpm = a.bpm; settle(c); return {duration:p.duration,fps:p.fps,bpm:p.bpm || 120}; },{example:{duration:6,bpm:120}});
  R.define('layer.clip','When a layer is on screen','Motion','Show a layer only from start for length seconds, to build scenes and cuts.',{layer:{...P.layer,required:true},start:n(0,600,0,'Seconds.'),length:n(.1,600,undefined,'Seconds. Default: to the end.')},
    (c,a) => { const l = c.find(a.layer,DRAWN); l.start = round(a.start); l.dur = round(a.length ?? Math.max(.1,c.project.duration-a.start)); if (l.start+l.dur > c.project.duration) c.project.duration = Math.min(600,Math.ceil(l.start+l.dur)); return {layer:l.id}; },{target:'layer',example:{layer:'text-1',start:2,length:3}});

  /* ---- live effects ---- */
  const list = () => typeof StudioEffectCatalog === 'undefined' ? [] : StudioEffectCatalog;
  const def = id => { const q = String(id).toLowerCase(), all = list(), d = all.find(e => e.id === id) || all.find(e => e.name.toLowerCase() === q); if (d) return d;
    const near = all.filter(e => (e.id+' '+e.name+' '+e.family).toLowerCase().includes(q)).slice(0,8).map(e => e.id); fail(`No live effect "${id}".${near.length ? ' Close: '+near.join(', ')+'.' : ''} Call effect.find to search.`); };
  function values(d,given,base) {
    const out = {...base}; for (const [k,v] of Object.entries(given || {})) {
      const p = d.params.find(x => x.k === k || x.label?.toLowerCase() === k.toLowerCase()); if (!p) fail(`${d.id} has no control "${k}". It has ${d.params.map(x => x.k+' ('+x.label+')').join(', ')}.`);
      if (p.type === 'color') { if (!/^#[0-9a-f]{6}$/i.test(v)) fail(`${k} must be a #rrggbb colour.`); out[p.k] = v.toLowerCase(); }
      else if (p.type === 'switch') out[p.k] = v ? 1 : 0;
      else if (p.type === 'choice') { const i = typeof v === 'number' ? v : p.options.findIndex(o => o.toLowerCase() === String(v).toLowerCase()); if (!Number.isInteger(i) || i < 0 || i >= p.options.length) fail(`${k} must be one of ${p.options.join(', ')}.`); out[p.k] = i; }
      else { if (!Number.isFinite(v) || v < p.min || v > p.max) fail(`${k} must be a number from ${p.min} to ${p.max}.`); out[p.k] = v; }
    } return out;
  }
  const vals = {type:'object',description:'Controls by key or label, e.g. {"amt":60}. Anything left out keeps its default.',additionalProperties:true};
  R.define('effect.find','Search live effects','Effects','Find live effects by word (name, family or what it does) and see their controls. Changes nothing.',{query:{type:'string',maxLength:60,description:'e.g. print, glitch, film, warp. Empty lists the families.'}},
    (c,a) => { const q = (a.query || '').toLowerCase().split(/\s+/).filter(Boolean); if (!q.length) { const f = {}; for (const e of list()) f[e.family] = (f[e.family] || 0)+1; return {families:f}; }
      const hits = list().filter(e => q.every(w => (e.id+' '+e.name+' '+e.family+' '+e.about).toLowerCase().includes(w))); return {found:hits.length,effects:hits.slice(0,12)}; },{example:{query:'print'}});
  R.define('effect.add','Add a live effect','Effects','Put a GPU effect from the Effects page on a layer. It stays live and editable, stacks in the order added, and its number controls can be keyframed with motion.keys using the returned "path" plus the control key.',
    {layer:{...P.layer,required:true},effect:{type:'string',maxLength:80,required:true,description:'Effect id or name from effect.find.'},values:vals},
    (c,a) => { const l = c.find(a.layer,DRAWN), d = def(a.effect), used = new Set((l.chain?.nodes || []).map(x => x.id)); let i = 1; while (used.has('e'+i)) i++;
      l.chain ??= G.create(l.type); G.insertEffect(l.chain,'e'+i,d.id,values(d,a.values,Object.fromEntries(d.params.map(p => [p.k,p.def])))); return {layer:l.id,node:'e'+i,path:`fx.e${i}.`,controls:d.params.map(p => p.k)}; },{target:'layer',example:{layer:'text-1',effect:'threshold'}});
  const node = (l,id) => { const all = (l.chain?.nodes || []).filter(x => x.type === 'effect'), x = id ? all.find(z => z.id === id) : all.at(-1); if (!x) fail(all.length ? `"${l.id}" has no effect "${id}". It has ${all.map(z => z.id+' ('+z.params.effect+')').join(', ')}.` : `"${l.id}" has no live effects.`); return x; };
  const which = {type:'string',maxLength:80,description:'Effect node id from effect.add. Default: the last one.'};
  R.define('effect.set','Change a live effect','Effects','Change controls of an effect already on a layer, or switch it off and on.',{layer:{...P.layer,required:true},node:which,values:vals,enabled:{type:'boolean',description:'false bypasses the effect.'}},
    (c,a) => { const l = c.find(a.layer,DRAWN), x = node(l,a.node); x.params.values = values(def(x.params.effect),a.values,x.params.values); if (a.enabled === false) x.params.disabled = true; else if (a.enabled) delete x.params.disabled; return {layer:l.id,node:x.id,values:x.params.values}; },{target:'layer'});
  R.define('effect.remove','Remove a live effect','Effects','Take one effect off a layer and join up the rest.',{layer:{...P.layer,required:true},node:which},
    (c,a) => { const l = c.find(a.layer,DRAWN), x = node(l,a.node), g = l.chain, into = g.edges.find(e => e.to === x.id), out = g.edges.filter(e => e.from === x.id); g.nodes = g.nodes.filter(z => z !== x); g.edges = g.edges.filter(e => e.to !== x.id && e.from !== x.id); if (into) for (const e of out) g.edges.push({...e,from:into.from,out:into.out}); return {layer:l.id}; },{target:'layer'});
})();
