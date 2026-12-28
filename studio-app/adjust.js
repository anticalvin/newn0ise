'use strict';
/* ADJUSTMENTS: one catalogue, one set of parameter definitions, one piece of colour maths per adjustment.
   The Layers inspector (adjustment layers) and the Graph editor (nodes) both read this file, so a setting means the same thing in
   both places and the same numbers give the same pixels. Add an adjustment by adding an entry to DEFS; plugins use register().

   A definition: {label, params:[{k,label,min,max,def,step,unit,t:'num'} | {k,t:'curve'} | {k,t:'lut'}], apply(px,params)}.
   Pixel maths works on sRGB-encoded 8-bit RGBA, in place, and never touches alpha.
   control() builds the shared touch-friendly control: slider + exact numeric entry + range + unit + reset.
   Depends on curves.js (Curves) and, for Color lookup, looks.js (StudioLooks.lutApply) and lutlib.js (the film LUT library). */
const StudioAdjust = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const finite = (v,def,min,max,step = 0) => Number.isFinite(v) ? (step >= 1 ? Math.round(clamp(v,min,max)) : clamp(v,min,max)) : def;
  const num = (k,label,min,max,def,step = 1,unit = '') => ({k,label,min,max,def,step,unit,t:'num'});
  const col = (k,label,def) => ({k,label,def,t:'color'});
  const LUT_NONE = 'Neutral (identity)';
  const toLin = v => v <= .04045 ? v/12.92 : Math.pow((v+.055)/1.055,2.4);
  const toSrgb = v => v <= .0031308 ? v*12.92 : 1.055*Math.pow(v,1/2.4)-.055;
  const luma = (r,g,b) => .2126*r+.7152*g+.0722*b;
  const rgbOf = h => [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const lerp = (a,b,t) => a+(b-a)*t;
  /* HSL on 0..255 channels: h degrees, s and l 0..1 */
  function toHsl(r,g,b) {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (mx+mn)/2, d = mx-mn; let h = 0, s = 0;
    if (d) { s = d/(1-Math.abs(2*l-1)); h = mx === r ? ((g-b)/d+6)%6 : mx === g ? (b-r)/d+2 : (r-g)/d+4; h *= 60; }
    return [h,s,l];
  }
  function fromHsl(h,s,l) {
    h = ((h%360)+360)%360; const c = (1-Math.abs(2*l-1))*s, x = c*(1-Math.abs((h/60)%2-1)), m = l-c/2; let r = 0,g = 0,b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [(r+m)*255,(g+m)*255,(b+m)*255];
  }
  const shiftHsl = (r,g,b,dh,ds,dl) => {
    let [h,s,l] = toHsl(r,g,b); h += dh; s = clamp(ds >= 0 ? s*(1+ds) : s*(1+ds),0,1); l = dl >= 0 ? l+(1-l)*dl : l*(1+dl);
    return fromHsl(h,s,clamp(l,0,1));
  };
  /* separable box blur, three passes (close to a Gaussian). plane: Float32Array w*h. Returns a new plane. */
  function blurPlane(src,w,h,radius) {
    const r = Math.max(1,Math.round(radius*.8)); let a = Float32Array.from(src), b = new Float32Array(src.length);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) { const o = y*w; let acc = 0; for (let x = -r; x <= r; x++) acc += a[o+Math.min(w-1,Math.max(0,x))]; for (let x = 0; x < w; x++) { b[o+x] = acc/(2*r+1); acc += a[o+Math.min(w-1,x+r+1)]-a[o+Math.max(0,x-r)]; } }
      for (let x = 0; x < w; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += b[Math.min(h-1,Math.max(0,y))*w+x]; for (let y = 0; y < h; y++) { a[y*w+x] = acc/(2*r+1); acc += b[Math.min(h-1,y+r+1)*w+x]-b[Math.max(0,y-r)*w+x]; } }
    }
    return a;
  }
  /* integer hash to 0..1; no trig, so it gives the same numbers on every device */
  const grainHash = (x,y,s,c) => { let h = (Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,2246822519)+Math.imul(c|0,3266489917))|0; h = Math.imul(h^(h>>>13),1274126177); h ^= h>>>16; return (h>>>0)/4294967296; };
  const lutTable = (px,t) => { for (let i = 0; i < px.length; i += 4) { px[i] = t[px[i]]; px[i+1] = t[px[i+1]]; px[i+2] = t[px[i+2]]; } };
  const HUES = ['Reds','Yellows','Greens','Cyans','Blues','Magentas'];
  const BW_DEF = [40,60,40,60,20,80];
  const lutNames = () => typeof StudioLutLib !== 'undefined' ? StudioLutLib.list.map(e => e.name) : [LUT_NONE];

  const DEFS = {
    levels: {label:'Levels',group:'Tone',params:[num('black','Black point',0,254,0),num('gamma','Gamma',.1,4,1,.01),num('white','White point',1,255,255)],
      apply(px,p) {
        const t = new Uint8Array(256), span = Math.max(1,p.white-p.black);
        for (let i = 0; i < 256; i++) t[i] = clamp(Math.pow(clamp((i-p.black)/span,0,1),1/p.gamma)*255,0,255);
        for (let i = 0; i < px.length; i += 4) { px[i] = t[px[i]]; px[i+1] = t[px[i+1]]; px[i+2] = t[px[i+2]]; }
      }},
    threshold: {label:'Threshold',group:'Stylise',params:[num('level','Level',0,255,128)],
      apply(px,p) {
        for (let i = 0; i < px.length; i += 4) { const v = Math.round(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]) >= p.level ? 255 : 0; px[i] = px[i+1] = px[i+2] = v; }
      }},
    posterize: {label:'Posterize',group:'Stylise',params:[num('levels','Levels',2,32,4)],
      apply(px,p) {
        const t = new Uint8Array(256);
        for (let i = 0; i < 256; i++) t[i] = Math.round(Math.round(i/255*(p.levels-1))/(p.levels-1)*255);
        for (let i = 0; i < px.length; i += 4) { px[i] = t[px[i]]; px[i+1] = t[px[i+1]]; px[i+2] = t[px[i+2]]; }
      }},
    curves: {label:'Curves',group:'Tone',params:[{k:'curves',label:'Curve',t:'curve'}],
      apply(px,p) { StudioCurves.apply(px,p.curves,px); }},
    brightcontrast: {label:'Brightness / contrast',group:'Tone',params:[num('brightness','Brightness',-100,100,0),num('contrast','Contrast',-100,100,0)],
      apply(px,p) {
        const c = p.contrast*2.55, f = (259*(c+255))/(255*(259-c)), t = new Uint8Array(256);
        for (let i = 0; i < 256; i++) t[i] = clamp(Math.round((i+p.brightness*2.55-128)*f+128),0,255);
        lutTable(px,t);
      }},
    exposure: {label:'Exposure',group:'Tone',params:[num('exposure','Exposure',-4,4,0,.01,'EV'),num('offset','Offset',-.5,.5,0,.005),num('gamma','Gamma',.1,4,1,.01)],
      apply(px,p) {
        const t = new Uint8Array(256), k = Math.pow(2,p.exposure);
        for (let i = 0; i < 256; i++) t[i] = clamp(Math.round(Math.pow(clamp(toSrgb(Math.max(0,toLin(i/255)*k+p.offset)),0,1),1/p.gamma)*255),0,255);
        lutTable(px,t);
      }},
    shadowhighlight: {label:'Shadows / highlights',group:'Tone',params:[num('shadows','Shadows',0,100,35,1,'%'),num('highlights','Highlights',0,100,0,1,'%'),num('radius','Radius',1,200,30,1,'px')],
      apply(px,p,ctx) {
        if (!ctx?.w || (!p.shadows && !p.highlights)) return;
        const n = ctx.w*ctx.h, Y = new Float32Array(n);
        for (let i = 0,j = 0; j < n; i += 4,j++) Y[j] = luma(px[i],px[i+1],px[i+2])/255;
        const B = blurPlane(Y,ctx.w,ctx.h,p.radius*(ctx.scale || 1)), s = p.shadows/100, h = p.highlights/100;
        for (let i = 0,j = 0; j < n; i += 4,j++) {
          const L = B[j], lift = s*(1-L)*(1-L)*.7, drop = h*L*L*.7;
          for (let k = 0; k < 3; k++) { const c = px[i+k]; px[i+k] = clamp(c+(255-c)*lift-c*drop,0,255); }
        }
      }},
    equalize: {label:'Equalize',group:'Tone',params:[],
      apply(px) {
        const hist = new Uint32Array(256); let n = 0;
        for (let i = 0; i < px.length; i += 4) if (px[i+3]) { hist[Math.round(luma(px[i],px[i+1],px[i+2]))]++; n++; }
        if (!n) return;
        const map = new Float32Array(256); let acc = 0;
        for (let i = 0; i < 256; i++) { acc += hist[i]; map[i] = acc/n*255; }
        for (let i = 0; i < px.length; i += 4) {
          const y = Math.round(luma(px[i],px[i+1],px[i+2]));
          if (y === 0) continue; const k = map[y]/y;
          px[i] = clamp(px[i]*k,0,255); px[i+1] = clamp(px[i+1]*k,0,255); px[i+2] = clamp(px[i+2]*k,0,255);
        }
      }},
    vibrance: {label:'Vibrance',group:'Colour',params:[num('vibrance','Vibrance',-100,100,0),num('saturation','Saturation',-100,100,0)],
      apply(px,p) {
        const v = p.vibrance/100, sat = 1+p.saturation/100; if (!v && p.saturation === 0) return;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i+1], b = px[i+2], mx = Math.max(r,g,b), s = mx ? (mx-Math.min(r,g,b))/mx : 0;
          const k = (1+(v >= 0 ? v*(1-s) : v*s))*sat, y = luma(r,g,b);
          px[i] = clamp(y+(r-y)*k,0,255); px[i+1] = clamp(y+(g-y)*k,0,255); px[i+2] = clamp(y+(b-y)*k,0,255);
        }
      }},
    huesat: {label:'Hue / saturation',group:'Colour',params:[num('hue','Hue',-180,180,0,1,'°'),num('saturation','Saturation',-100,100,0),num('lightness','Lightness',-100,100,0)],
      apply(px,p) {
        if (!p.hue && !p.saturation && !p.lightness) return;
        for (let i = 0; i < px.length; i += 4) { const o = shiftHsl(px[i],px[i+1],px[i+2],p.hue,p.saturation/100,p.lightness/100); px[i] = clamp(o[0],0,255); px[i+1] = clamp(o[1],0,255); px[i+2] = clamp(o[2],0,255); }
      }},
    hueband: {label:'Selective HSL',group:'Colour',params:[
      col('target','Sample colour','#ff5030'),num('width','Hue radius',1,180,35,1,'°'),
      num('soft','Feather',0,100,55,1,'%'),num('rotate','Hue shift',-180,180,0,1,'°'),
      num('sat','Saturation',-100,100,0),num('light','Lightness',-100,100,0)],
      apply(px,p) {
        if (!p.rotate && !p.sat && !p.light) return;
        const [target] = toHsl(...rgbOf(p.target)), fade = p.width*p.soft/100;
        for (let i=0;i<px.length;i+=4) {
          const [h,s,l] = toHsl(px[i],px[i+1],px[i+2]);
          const d = Math.abs((h-target+540)%360-180);
          if (d>p.width || !s) continue;
          const t = fade ? Math.min(1,(p.width-d)/fade) : 1;
          // Softly protect nearly neutral colours, whose hue is unstable.
          const w = t*t*(3-2*t)*Math.min(1,s*8);
          const dl = p.light*w/100;
          const rgb = fromHsl(h+w*p.rotate,Math.min(1,s*(1+w*p.sat/100)),l+dl*(dl>0?1-l:l));
          for (let k=0;k<3;k++) px[i+k]=rgb[k];
        }
      }},
    tritonegrade: {label:'Three-way tint',group:'Colour',params:[
      col('low','Shadows','#2052a3'),col('mid','Midtones','#ce705e'),col('high','Highlights','#ffdb86'),
      num('strength','Strength',0,100,0,1,'%'),num('pivot','Midpoint',10,90,50,1,'%')],
      apply(px,p) {
        if (!p.strength) return;
        const colors = [p.low,p.mid,p.high].map(hex=>{
          const c=rgbOf(hex), y=luma(...c);
          return c.map(v=>v-y);
        });
        const pivot=p.pivot/100;
        for (let i=0;i<px.length;i+=4) {
          const y=luma(px[i],px[i+1],px[i+2])/255;
          const j=y<pivot?0:1, t=j?(y-pivot)/(1-pivot):y/pivot;
          const mix=t*t*(3-2*t), weight=p.strength/100*4*y*(1-y);
          for (let k=0;k<3;k++) px[i+k]=clamp(px[i+k]+weight*lerp(colors[j][k],colors[j+1][k],mix),0,255);
        }
      }},
    colorbalance: {label:'Color balance',group:'Colour',params:[
        num('shCR','Shadows: cyan / red',-100,100,0),num('shMG','Shadows: magenta / green',-100,100,0),num('shYB','Shadows: yellow / blue',-100,100,0),
        num('miCR','Midtones: cyan / red',-100,100,0),num('miMG','Midtones: magenta / green',-100,100,0),num('miYB','Midtones: yellow / blue',-100,100,0),
        num('hiCR','Highlights: cyan / red',-100,100,0),num('hiMG','Highlights: magenta / green',-100,100,0),num('hiYB','Highlights: yellow / blue',-100,100,0),
        num('preserve','Preserve luminosity',0,1,1)],
      apply(px,p) {
        if (['shCR','shMG','shYB','miCR','miMG','miYB','hiCR','hiMG','hiYB'].every(k => !p[k])) return;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i+1], b = px[i+2], y0 = luma(r,g,b), l = y0/255, ws = (1-l)*(1-l), wm = 4*l*(1-l), wh = l*l, k = 1.02;
          let R = r+(ws*p.shCR+wm*p.miCR+wh*p.hiCR)*k, G = g+(ws*p.shMG+wm*p.miMG+wh*p.hiMG)*k, B = b+(ws*p.shYB+wm*p.miYB+wh*p.hiYB)*k;
          if (p.preserve) { const y1 = luma(R,G,B); if (y1 > 0) { const m = y0/y1; R *= m; G *= m; B *= m; } }
          px[i] = clamp(R,0,255); px[i+1] = clamp(G,0,255); px[i+2] = clamp(B,0,255);
        }
      }},
    blackwhite: {label:'Black & white',group:'Colour',params:HUES.map((n,i) => num('w'+i,n,-200,300,BW_DEF[i],1,'%')),
      apply(px,p) {
        const W = HUES.map((_,i) => p['w'+i]/100);
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i+1], b = px[i+2], mx = Math.max(r,g,b), mn = Math.min(r,g,b);
          let v = mn;
          if (mx > mn) { const d = mx-mn, h6 = (mx === r ? ((g-b)/d+6)%6 : mx === g ? (b-r)/d+2 : (r-g)/d+4), i0 = Math.floor(h6)%6; v = mn+d*lerp(W[i0],W[(i0+1)%6],h6-Math.floor(h6)); }
          px[i] = px[i+1] = px[i+2] = clamp(v,0,255);
        }
      }},
    photofilter: {label:'Photo filter',group:'Colour',params:[col('color','Filter colour','#ec8a00'),num('density','Density',0,100,25,1,'%'),num('preserve','Preserve luminosity',0,1,1)],
      apply(px,p) {
        const f = rgbOf(p.color).map(v => v/255), d = p.density/100; if (!d) return;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i+1], b = px[i+2]; let R = lerp(r,r*f[0],d), G = lerp(g,g*f[1],d), B = lerp(b,b*f[2],d);
          if (p.preserve) { const y1 = luma(R,G,B); if (y1 > 0) { const m = luma(r,g,b)/y1; R *= m; G *= m; B *= m; } }
          px[i] = clamp(R,0,255); px[i+1] = clamp(G,0,255); px[i+2] = clamp(B,0,255);
        }
      }},
    channelmixer: {label:'Channel mixer',group:'Colour',params:['Red','Green','Blue'].flatMap((out,o) => ['red','green','blue'].map((inp,i) => num('m'+o+i,out+' out: '+inp,-200,200,o === i ? 100 : 0,1,'%'))),
      apply(px,p) {
        const M = [[p.m00,p.m01,p.m02],[p.m10,p.m11,p.m12],[p.m20,p.m21,p.m22]].map(r => r.map(v => v/100));
        for (let i = 0; i < px.length; i += 4) { const r = px[i], g = px[i+1], b = px[i+2]; for (let o = 0; o < 3; o++) px[i+o] = clamp(M[o][0]*r+M[o][1]*g+M[o][2]*b,0,255); }
      }},
    desaturate: {label:'Desaturate',group:'Colour',params:[],apply(px) { for (let i = 0; i < px.length; i += 4) px[i] = px[i+1] = px[i+2] = Math.round(luma(px[i],px[i+1],px[i+2])); }},
    gradientmap: {label:'Gradient map',group:'Colour',params:[col('dark','Shadows','#000000'),col('mid','Midtones','#808080'),col('light','Highlights','#ffffff'),num('midpoint','Midpoint',5,95,50,1,'%')],
      apply(px,p) {
        const A = rgbOf(p.dark), B = rgbOf(p.mid), C = rgbOf(p.light), m = p.midpoint/100*255, T = [];
        for (let y = 0; y < 256; y++) T.push(y <= m ? A.map((a,k) => lerp(a,B[k],y/m)) : B.map((b,k) => lerp(b,C[k],(y-m)/(255-m))));
        for (let i = 0; i < px.length; i += 4) { const c = T[Math.round(luma(px[i],px[i+1],px[i+2]))]; px[i] = c[0]; px[i+1] = c[1]; px[i+2] = c[2]; }
      }},
    replacecolor: {label:'Replace colour',group:'Colour',params:[col('source','Colour to replace','#ff0000'),num('fuzziness','Fuzziness',0,200,40),num('hue','Hue',-180,180,0,1,'°'),num('saturation','Saturation',-100,100,0),num('lightness','Lightness',-100,100,0)],
      apply(px,p) {
        if (!p.hue && !p.saturation && !p.lightness) return;
        const S = rgbOf(p.source), R = p.fuzziness/200*441.67; if (R <= 0) return;
        for (let i = 0; i < px.length; i += 4) {
          const d = Math.hypot(px[i]-S[0],px[i+1]-S[1],px[i+2]-S[2]); if (d >= R) continue;
          const t = 1-d/R, m = t*t*(3-2*t), o = shiftHsl(px[i],px[i+1],px[i+2],p.hue,p.saturation/100,p.lightness/100);
          px[i] = clamp(lerp(px[i],o[0],m),0,255); px[i+1] = clamp(lerp(px[i+1],o[1],m),0,255); px[i+2] = clamp(lerp(px[i+2],o[2],m),0,255);
        }
      }},
    invert: {label:'Invert',group:'Stylise',params:[],apply(px) { for (let i = 0; i < px.length; i += 4) { px[i] = 255-px[i]; px[i+1] = 255-px[i+1]; px[i+2] = 255-px[i+2]; } }},
    /* Grain: deterministic film grain. The pattern is a pure function of (cell x, cell y, seed, channel), so the same seed gives the same grain
       at any render size and in preview and export alike. `size` is in artboard pixels: the grid scales with the render, it does not stay a fixed screen size. */
    grain: {label:'Grain',group:'Stylise',params:[num('amt','Amount',0,100,25,1,'%'),num('size','Size',1,24,2,.5,'px'),num('color','Colour',0,100,0,1,'%'),
        {k:'mode',label:'Blend',t:'sel',opts:['Normal','Overlay','Soft light'],def:'Normal'},num('seed','Seed',0,9999,1)],
      apply(px,p,ctx) {
        const w = ctx?.w || 0; if (!w || p.amt <= 0) return;
        const a = p.amt/100, cell = Math.max(1,p.size*(ctx.scale || 1)), col = p.color/100, seed = p.seed|0, n = px.length/4;
        const soft = c => c <= .25 ? ((16*c-12)*c+4)*c : Math.sqrt(c);
        const blend = (c,g) => {
          if (p.mode === 'Overlay') { const r = c < .5 ? 2*c*g : 1-2*(1-c)*(1-g); return c+(r-c)*a; }
          if (p.mode === 'Soft light') { const r = g <= .5 ? c-(1-2*g)*c*(1-c) : c+(2*g-1)*(soft(c)-c); return c+(r-c)*a; }
          return c+(g-.5)*a*1.2;
        };
        const tri = (x,y,k) => clamp(.5+((grainHash(x,y,seed,k)+grainHash(x,y,seed,k+9))/2-.5)*1.6,0,1);
        for (let j = 0; j < n; j++) {
          const i = j*4, cx = Math.floor((j%w)/cell), cy = Math.floor(Math.floor(j/w)/cell), m = tri(cx,cy,0);
          for (let k = 0; k < 3; k++) px[i+k] = clamp(blend(px[i+k]/255,col ? m+(tri(cx,cy,k+1)-m)*col : m)*255,0,255);
        }
      }},
    unsharp: {label:'Unsharp mask',group:'Filters',graph:false,params:[num('amount','Amount',0,500,100,1,'%'),num('radius','Radius',.1,50,1.5,.1,'px'),num('threshold','Threshold',0,255,0,1)],
      apply(px,p,ctx) {
        if (!ctx?.w || !p.amount) return;
        const n = ctx.w*ctx.h, a = p.amount/100, r = p.radius*(ctx.scale || 1), plane = new Float32Array(n);
        for (let k = 0; k < 3; k++) {
          for (let i = k,j = 0; j < n; i += 4,j++) plane[j] = px[i];
          const B = blurPlane(plane,ctx.w,ctx.h,r);
          for (let i = k,j = 0; j < n; i += 4,j++) { const d = px[i]-B[j]; if (Math.abs(d) >= p.threshold) px[i] = clamp(px[i]+d*a,0,255); }
        }
      }},
    /* Color lookup: a .cube 3D LUT, either one of the built-in film looks (by name) or a loaded file (kept as text in `lut`). */
    lut: {label:'Color lookup',group:'Colour',params:[{k:'lut',label:'Look',t:'lut'},num('amount','Amount',0,100,100,1,'%')],
      apply(px,p) { const cube = p.lut?.cube; if (!cube || p.amount <= 0) return; StudioLooks.lutApply(px,cube,p.amount/100); }}
  };
  const plugins = new Map();   /* id -> definition registered by a plugin (see register) */
  const all = () => Object.assign({},DEFS,Object.fromEntries(plugins));
  const def = kind => all()[kind];
  const kinds = () => Object.keys(all());

  const defaults = kind => {
    const d = def(kind), o = {};
    if (!d) return o;
    for (const p of d.params) o[p.k] = p.t === 'num' || p.t === 'color' || p.t === 'sel' ? p.def : p.t === 'curve' ? StudioCurves.identity() : undefined;
    if (kind === 'lut') o.lut = {name:LUT_NONE,cube:StudioLutLib.cube(LUT_NONE)};
    return o;
  };
  const maxCube = 3e6;
  function normalize(kind,raw) {
    const d = def(kind), out = {};
    if (!d) return out;
    raw = raw && typeof raw === 'object' ? raw : {};
    for (const p of d.params) {
      if (p.t === 'num') out[p.k] = finite(raw[p.k],p.def,p.min,p.max,p.step);
      else if (p.t === 'color') out[p.k] = /^#[0-9a-f]{6}$/i.test(raw[p.k]) ? raw[p.k].toLowerCase() : p.def;
      else if (p.t === 'sel') out[p.k] = p.opts.includes(raw[p.k]) ? raw[p.k] : p.def;
      else if (p.t === 'curve') out[p.k] = StudioCurves.normalize(raw[p.k]);
      else if (p.t === 'lut' && raw[p.k] && typeof raw[p.k].cube === 'string' && raw[p.k].cube.length < maxCube) {
        /* an unreadable cube is kept as the user's own data; rendering reports it instead of dropping it */
        out[p.k] = {name:String(raw[p.k].name || 'LUT').slice(0,80),cube:raw[p.k].cube};
      }
    }
    if (kind === 'levels') out.white = Math.max(out.black+1,out.white);
    if (kind === 'lut' && !out.lut) out.lut = defaults('lut').lut;
    return out;
  }
  const isIdentity = (kind,params) => {
    const d = defaults(kind), p = normalize(kind,params);
    if (kind === 'curves') return StudioCurves.isIdentity(p.curves);
    if (kind === 'lut') return p.amount <= 0 || p.lut.name === LUT_NONE;
    return Object.keys(d).every(k => p[k] === d[k]);
  };
  /* apply an adjustment to RGBA pixels in place; amount (0..1) mixes with the original. Returns px. */
  function apply(kind,px,params,amount = 1,ctx) {
    const d = def(kind); if (!d || amount <= 0) return px;
    const p = normalize(kind,params), src = amount < 1 ? new Uint8ClampedArray(px) : null;
    d.apply(px,p,ctx);
    if (src) for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) px[i+k] = src[i+k]+(px[i+k]-src[i+k])*amount;
    return px;
  }

  /* Plugin path: a plugin adds an adjustment by registering a definition. Only numeric parameters are allowed so Studio can build the
     controls itself; `apply` is a pure function of pixels and parameters. See docs/STUDIO_PLUGINS.md. */
  function register(id,definition) {
    if (!/^[a-z][a-z0-9_.-]{1,64}$/.test(id) || Object.hasOwn(DEFS,id)) throw Error('Choose a unique adjustment id.');
    if (!definition || typeof definition.apply !== 'function' || !Array.isArray(definition.params) || definition.params.some(p => p.t && p.t !== 'num' && p.t !== 'color')) throw Error('An adjustment needs numeric params and an apply function.');
    plugins.set(id,{label:String(definition.label || id).slice(0,40),group:'Plugins',params:definition.params.map(p => p.t === 'color' ? col(p.k,p.label,p.def) : num(p.k,p.label,p.min,p.max,p.def,p.step,p.unit)),apply:definition.apply});
  }
  const unregister = id => plugins.delete(id);
  const isPlugin = id => plugins.has(id);

  /* ---- image mode: a document-level final stage, not a change to any layer ----
     rgb: untouched. gray: Rec. 709 luma of the sRGB values. bitmap: luma >= level becomes white, else black.
     Alpha is kept. Layers keep their colours, vectors and settings, so switching back to RGB restores the picture exactly. */
  const MODES = {rgb:'RGB',gray:'Grayscale',bitmap:'Bitmap (black and white)'};
  function applyMode(px,doc) {
    const m = doc?.mode; if (m !== 'gray' && m !== 'bitmap') return px;
    const level = Number.isFinite(doc.bitmap?.level) ? doc.bitmap.level : 128;
    for (let i = 0; i < px.length; i += 4) {
      const y = Math.round(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]), v = m === 'gray' ? y : (y >= level ? 255 : 0);
      px[i] = px[i+1] = px[i+2] = v;
    }
    return px;
  }

  /* ---- shared control ---- */
  const fmt = (v,step) => String(step < 1 ? Math.round(v*100)/100 : Math.round(v));
  /* opts: {value, disabled, onLive(v), onCommit(v)}. onLive fires while dragging or typing; onCommit fires once, on release or Enter. */
  function colourControl(p,{value,disabled,onLive,onCommit}) {
    const el = document.createElement('div'); el.className = 'adjctl';
    const head = document.createElement('div'); head.className = 'adjctl-head';
    const label = document.createElement('span'); label.className = 'fieldlabel'; label.textContent = p.label;
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'adjctl-reset'; reset.textContent = 'Reset'; reset.setAttribute('aria-label','Reset '+p.label);
    head.append(label,reset);
    const row = document.createElement('div'); row.className = 'adjctl-row';
    const input = document.createElement('input'); input.type = 'color'; input.className = 'adjctl-colour'; input.value = value; input.disabled = disabled; input.setAttribute('aria-label',p.label);
    const hex = document.createElement('span'); hex.className = 'adjctl-hex muted'; hex.textContent = value;
    row.append(input,hex); el.append(head,row);
    const show = v => { input.value = v; hex.textContent = v; reset.disabled = disabled || v === p.def; }; show(value);
    input.addEventListener('input',() => { hex.textContent = input.value; onLive?.(input.value); reset.disabled = input.value === p.def; });
    input.addEventListener('change',() => onCommit?.(input.value));
    reset.onclick = () => { show(p.def); onLive?.(p.def); onCommit?.(p.def); };
    return {el,set:show};
  }
  function control(p,opts) {
    if (p.t === 'color') return colourControl(p,opts);
    let {value,disabled = false} = opts; const {onLive,onCommit} = opts;
    const el = document.createElement('div'); el.className = 'adjctl';
    const head = document.createElement('div'); head.className = 'adjctl-head';
    const label = document.createElement('span'); label.className = 'fieldlabel'; label.textContent = p.label;
    const range = document.createElement('span'); range.className = 'adjctl-range muted'; range.textContent = fmt(p.min,p.step)+' to '+fmt(p.max,p.step)+(p.unit ? ' '+p.unit : '');
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'adjctl-reset'; reset.textContent = 'Reset'; reset.setAttribute('aria-label','Reset '+p.label+' to '+fmt(p.def,p.step));
    head.append(label,range,reset);
    const row = document.createElement('div'); row.className = 'adjctl-row';
    const slider = document.createElement('input'); slider.type = 'range'; slider.className = 'slider'; slider.min = p.min; slider.max = p.max; slider.step = p.step; slider.setAttribute('aria-label',p.label);
    const field = document.createElement('input'); field.type = 'number'; field.className = 'field adjctl-num'; field.min = p.min; field.max = p.max; field.step = p.step; field.inputMode = 'decimal'; field.setAttribute('aria-label',p.label+' value');
    row.append(slider,field); el.append(head,row);
    let current = value;
    const show = v => { current = v; slider.value = v; if (document.activeElement !== field) field.value = fmt(v,p.step); reset.disabled = disabled || v === p.def; };
    slider.disabled = field.disabled = disabled;
    show(value);
    slider.addEventListener('input',() => { const v = clamp(slider.valueAsNumber,p.min,p.max); show(v); field.value = fmt(v,p.step); onLive?.(v); });
    slider.addEventListener('change',() => onCommit?.(current));
    const enter = () => {
      const v = field.valueAsNumber;
      if (!Number.isFinite(v)) { field.value = fmt(current,p.step); return; }
      const next = clamp(v,p.min,p.max); show(next); field.value = fmt(next,p.step);
      if (next !== value) { onLive?.(next); onCommit?.(next); value = next; }
    };
    field.addEventListener('change',enter);
    field.addEventListener('keydown',e => { if (e.key === 'Enter') { e.preventDefault(); field.blur(); } });
    reset.onclick = () => { show(p.def); onLive?.(p.def); onCommit?.(p.def); value = p.def; };
    slider.addEventListener('change',() => { value = current; });
    return {el,set:show};
  }
  return {col,MODES,applyMode,defs:DEFS,def,kinds,defaults,normalize,isIdentity,apply,register,unregister,isPlugin,control,num,LUT_NONE,lutNames};
})();
