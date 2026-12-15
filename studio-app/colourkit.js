'use strict';
/* Colour kit: the pure maths behind Studio's colour views, harmonies and multi-stop gradients. No DOM, so it is unit tested headless.
   CIE Lab uses D65 (what sRGB is defined against). CMYK is a simple device conversion with a total-ink limit: it previews how a colour
   may print, it is not an ICC profile. Gradient stops are {at:0..1,color:'#rrggbb'}, always sorted, at least two. */
const StudioColourKit = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const lin = c => { c /= 255; return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4; };
  const unlin = c => 255*(c <= .0031308 ? 12.92*c : 1.055*Math.max(0,c)**(1/2.4)-.055);
  const hex = rgb => '#'+rgb.map(n => clamp(Math.round(n),0,255).toString(16).padStart(2,'0')).join('');
  const rgb = c => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim()); if (!m) return null; let h = m[1]; if (h.length === 3) h = [...h].map(x => x+x).join(''); return [0,2,4].map(i => parseInt(h.slice(i,i+2),16)); };
  const WHITE = [.95047,1,1.08883];
  const f = t => t > 216/24389 ? Math.cbrt(t) : (24389/27*t+16)/116;
  const finv = t => t**3 > 216/24389 ? t**3 : (116*t-16)/(24389/27);
  function rgbToLab(r,g,b) {
    const R = lin(r),G = lin(g),B = lin(b);
    const x = (.4124564*R+.3575761*G+.1804375*B)/WHITE[0], y = .2126729*R+.7151522*G+.072175*B, z = (.0193339*R+.119192*G+.9503041*B)/WHITE[2];
    const fx = f(x),fy = f(y),fz = f(z);
    return [116*fy-16,500*(fx-fy),200*(fy-fz)];
  }
  function labToRgb(L,a,b) {
    const fy = (L+16)/116, fx = fy+a/500, fz = fy-b/200;
    const x = finv(fx)*WHITE[0], y = L > 8 ? fy**3 : L/(24389/27), z = finv(fz)*WHITE[2];
    const R = 3.2404542*x-1.5371385*y-.4985314*z, G = -.969266*x+1.8760108*y+.041556*z, B = .0556434*x-.2040259*y+1.0572252*z;
    return [R,G,B].map(v => clamp(Math.round(unlin(v)),0,255));
  }
  const labInGamut = (L,a,b) => { const fy = (L+16)/116, fx = fy+a/500, fz = fy-b/200, x = finv(fx)*WHITE[0], y = L > 8 ? fy**3 : L/(24389/27), z = finv(fz)*WHITE[2];
    return [3.2404542*x-1.5371385*y-.4985314*z,-.969266*x+1.8760108*y+.041556*z,.0556434*x-.2040259*y+1.0572252*z].every(v => v >= -.0005 && v <= 1.0005); };
  const deltaE = (p,q) => Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);

  /* HSB is HSV under the name designers use. Values: H 0..360, S and B 0..100 */
  function rgbToHsb(r,g,b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r,g,b),min = Math.min(r,g,b),d = max-min; let H = 0;
    if (d) { H = max === r ? ((g-b)/d)%6 : max === g ? (b-r)/d+2 : (r-g)/d+4; H = (H*60+360)%360; }
    return [H,max ? d/max*100 : 0,max*100];
  }
  function hsbToRgb(H,S,B) {
    S = clamp(S,0,100)/100; B = clamp(B,0,100)/100; H = ((H%360)+360)%360;
    const k = n => { const q = (n+H/60)%6; return Math.round(255*B*(1-S*Math.max(0,Math.min(q,4-q,1)))); };
    return [k(5),k(3),k(1)];
  }

  /* CMYK 0..100. Total ink is limited (default 300%) by lifting black, so the preview never promises ink that presses will not lay down. */
  function rgbToCmyk(r,g,b,limit = 300) {
    const R = r/255,G = g/255,B = b/255,k = 1-Math.max(R,G,B);
    if (k >= 1) return [0,0,0,100];
    let c = (1-R-k)/(1-k)*100, m = (1-G-k)/(1-k)*100, y = (1-B-k)/(1-k)*100, K = k*100;
    const total = c+m+y+K;
    if (total > limit) { const over = (total-limit)/3; c -= over; m -= over; y -= over; K += 0; }
    return [c,m,y,K].map(v => clamp(v,0,100));
  }
  const cmykToRgb = (c,m,y,k) => [c,m,y].map(v => Math.round(255*(1-clamp(v,0,100)/100)*(1-clamp(k,0,100)/100)));
  /* what the colour looks like once printed: out-of-gamut inks are squeezed and the result is slightly flatter than the screen colour */
  function printPreview(color) {
    const v = rgb(color); if (!v) return null;
    const out = cmykToRgb(...rgbToCmyk(...v)).map((n,i) => Math.round(n*.96+v[i]*0+8*(1-n/255)*0));
    const flat = out.map(n => Math.round(n*.94+255*.015));
    return {hex:hex(flat),shift:deltaE(rgbToLab(...v),rgbToLab(...flat))};
  }

  /* harmonies, built in HSB so they follow the colour wheel designers know */
  const SETS = {
    complement:[180],split:[150,210],triad:[120,240],tetrad:[90,180,270],square:[90,180,270],analogous:[-30,30],
    rectangle:[60,180,240]
  };
  function harmony(color,kind) {
    const v = rgb(color); if (!v) return [];
    const [h,s,b] = rgbToHsb(...v);
    if (kind === 'monochrome') return [-30,-15,15,30].map(d => hex(hsbToRgb(h,s,clamp(b+d,6,100))));
    return (SETS[kind] || []).map(d => hex(hsbToRgb(h+d,s,b)));
  }
  const harmonies = Object.keys(SETS).concat('monochrome');

  /* WCAG */
  const luminance = c => { const v = rgb(c) || [0,0,0]; return .2126*lin(v[0])+.7152*lin(v[1])+.0722*lin(v[2]); };
  const contrast = (a,b) => { const x = luminance(a),y = luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const grade = r => r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large' : 'Fail';
  /* nearest readable lightness: nudges the colour in Lab until it reaches the wanted ratio against the background */
  function fixContrast(color,background,target = 4.5) {
    const v = rgb(color); if (!v || contrast(color,background) >= target) return color;
    const [L,a,b] = rgbToLab(...v), dark = luminance(background) > .5;
    for (let l = L; dark ? l >= 0 : l <= 100; l += dark ? -1 : 1) { const c = hex(labToRgb(l,a,b)); if (contrast(c,background) >= target) return c; }
    return dark ? '#000000' : '#ffffff';
  }

  /* gradients */
  const defaultStops = (start = '#e9e5db',end = '#101112') => [{at:0,color:start},{at:1,color:end}];
  function normalizeStops(stops,fallback = defaultStops()) {
    const list = (Array.isArray(stops) ? stops : []).filter(s => s && Number.isFinite(s.at) && rgb(s.color)).slice(0,16)
      .map(s => ({at:clamp(s.at,0,1),color:hex(rgb(s.color))})).sort((a,b) => a.at-b.at);
    return list.length >= 2 ? list : fallback;
  }
  function stopsOf(g) { return g?.stops ? normalizeStops(g.stops,defaultStops(g.start,g.end)) : defaultStops(g?.start,g?.end); }
  function sample(stops,t) {
    const s = normalizeStops(stops); t = clamp(t,0,1);
    if (t <= s[0].at) return s[0].color;
    for (let i = 1; i < s.length; i++) if (t <= s[i].at) {
      const a = s[i-1],b = s[i],u = b.at === a.at ? 1 : (t-a.at)/(b.at-a.at),p = rgb(a.color),q = rgb(b.color);
      return hex(p.map((n,j) => n+(q[j]-n)*u));
    }
    return s[s.length-1].color;
  }
  function addStop(stops,at) { const s = normalizeStops(stops); at = clamp(at,0,1); return normalizeStops([...s,{at,color:sample(s,at)}]); }
  function removeStop(stops,index) { const s = normalizeStops(stops); return s.length > 2 ? s.filter((_,i) => i !== index) : s; }
  function reverseStops(stops) { return normalizeStops(normalizeStops(stops).map(s => ({at:1-s.at,color:s.color}))); }
  const css = (stops,angle = 90) => `linear-gradient(${angle}deg,${normalizeStops(stops).map(s => `${s.color} ${(s.at*100).toFixed(1)}%`).join(',')})`;

  return {hex,rgb,rgbToLab,labToRgb,labInGamut,deltaE,rgbToHsb,hsbToRgb,rgbToCmyk,cmykToRgb,printPreview,harmony,harmonies,
    luminance,contrast,grade,fixContrast,defaultStops,normalizeStops,stopsOf,sample,addStop,removeStop,reverseStops,css};
})();
