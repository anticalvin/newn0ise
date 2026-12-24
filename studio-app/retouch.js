'use strict';
/* Pixel retouching: the brushes a photo editor needs, on plain RGBA arrays (Uint8ClampedArray, w*h*4). No DOM, so every tool is tested headless.
   A stroke is opened on a surface {w,h,data}, fed points in pixel coordinates, and closed. Paint-like tools work from the untouched copy plus a coverage
   plane, so crossing your own stroke never doubles it up; tools that build (smudge, liquify, blur) work on the live pixels.
   `gate` is an optional Uint8 selection plane the size of the surface: nothing outside it changes. Colours are straight, never premultiplied. */
const StudioRetouch = (() => {
  const clamp = (n,a,b) => n < a ? a : n > b ? b : n;
  const TOOLS = ['paint','erase','restore','clone','heal','remove','dodge','burn','saturate','desaturate','smudge','blur','sharpen','push','bloat','pinch','twirl'];
  const LIVE = new Set(['smudge','blur','sharpen','push','bloat','pinch','twirl']);
  const surface = (w,h,data) => ({w,h,data:data || new Uint8ClampedArray(w*h*4)});
  /* 1 in the core, easing to 0 at the rim. hardness 0..100 */
  function falloff(d,r,hardness) {
    if (d >= r) return 0;
    const core = r*clamp(hardness,0,100)/100; if (d <= core) return clamp(r-d+.5,0,1);
    const t = 1-(d-core)/(r-core); return t*t*(3-2*t);
  }
  const lum = (r,g,b) => .2126*r+.7152*g+.0722*b;

  function sample(src,w,h,x,y,out) {   /* bilinear, clamped, alpha-weighted so transparent pixels never bleed their hidden colour */
    x = clamp(x,0,w-1); y = clamp(y,0,h-1);
    const x0 = x|0, y0 = y|0, x1 = Math.min(w-1,x0+1), y1 = Math.min(h-1,y0+1), fx = x-x0, fy = y-y0;
    let r = 0,g = 0,b = 0,a = 0;
    const add = (i,k) => { const al = src[i+3]*k; r += src[i]*al; g += src[i+1]*al; b += src[i+2]*al; a += al; };
    add((y0*w+x0)*4,(1-fx)*(1-fy)); add((y0*w+x1)*4,fx*(1-fy)); add((y1*w+x0)*4,(1-fx)*fy); add((y1*w+x1)*4,fx*fy);
    if (a > 0) { out[0] = r/a; out[1] = g/a; out[2] = b/a; } else { out[0] = src[(y0*w+x0)*4]; out[1] = src[(y0*w+x0)*4+1]; out[2] = src[(y0*w+x0)*4+2]; }
    out[3] = a; return out;
  }

  /* opts: tool, size (diameter, px), hardness, strength 0..100, color [r,g,b], offset [dx,dy] from brush to source (clone, heal), original (restore), range */
  function stroke(surf,opts) {
    const {w,h,data} = surf, tool = TOOLS.includes(opts.tool) ? opts.tool : 'paint', live = LIVE.has(tool);
    const base = live ? null : data.slice(), cover = live ? null : new Uint8Array(w*h), gate = opts.gate || null;
    const radius = Math.max(.5,(opts.size || 20)/2), hardness = opts.hardness ?? 60, power = clamp(opts.strength ?? 100,0,100)/100, color = opts.color || [0,0,0], off = opts.offset || [0,0];
    let last = null, carry = null, box = null; const px = [0,0,0,0];
    const grow = (x0,y0,x1,y1) => { box = box ? [Math.min(box[0],x0),Math.min(box[1],y0),Math.max(box[2],x1),Math.max(box[3],y1)] : [x0,y0,x1,y1]; return [x0,y0,x1,y1]; };
    const area = (x,y,r) => { const x0 = clamp(Math.floor(x-r),0,w), y0 = clamp(Math.floor(y-r),0,h), x1 = clamp(Math.ceil(x+r)+1,0,w), y1 = clamp(Math.ceil(y+r)+1,0,h); return x1 > x0 && y1 > y0 ? grow(x0,y0,x1,y1) : null; };
    const allowed = i => gate ? gate[i]/255 : 1;

    function put(i,k) {   /* one pixel of a coverage tool, always computed from the untouched copy */
      const o = i*4, x = i%w, y = (i-x)/w, a0 = base[o+3];
      if (tool === 'paint') { const a = k+a0/255*(1-k); if (a > 0) for (let c = 0; c < 3; c++) data[o+c] = (color[c]*k+base[o+c]*(a0/255)*(1-k))/a; data[o+3] = a*255; return; }
      if (tool === 'erase') { data[o+3] = a0*(1-k); return; }
      if (tool === 'restore') { const s = opts.original; if (!s) return; for (let c = 0; c < 4; c++) data[o+c] = base[o+c]+(s[o+c]-base[o+c])*k; return; }
      if (tool === 'clone' || tool === 'heal') {
        const sx = x+off[0], sy = y+off[1]; if (sx < 0 || sy < 0 || sx > w-1 || sy > h-1) return;
        sample(base,w,h,sx,sy,px); const sa = px[3]/255*k, a = sa+a0/255*(1-sa); if (a > 0) for (let c = 0; c < 3; c++) data[o+c] = (px[c]*sa+base[o+c]*(a0/255)*(1-sa))/a; data[o+3] = a*255; return;
      }
      if (tool === 'remove') { data[o] = base[o]*(1-k*.45)+255*k*.45; data[o+1] = base[o+1]*(1-k*.45)+69*k*.45; data[o+2] = base[o+2]*(1-k*.45)+58*k*.45; data[o+3] = Math.max(a0,k*140); return; }   /* a red veil while you paint; finish() fills it */
      const r = base[o], g = base[o+1], b = base[o+2], L = lum(r,g,b)/255;
      if (tool === 'dodge' || tool === 'burn') {
        const range = opts.range === 'shadows' ? (1-L)*(1-L) : opts.range === 'highlights' ? L*L : 1-Math.abs(L-.5)*1.2, e = k*.6*clamp(range,0,1);
        for (let c = 0; c < 3; c++) { const v = base[o+c]/255; data[o+c] = 255*(tool === 'dodge' ? v+(1-v)*v*e*1.6+e*.05*(1-v) : v*(1-e*.75)); } return;
      }
      const f = tool === 'saturate' ? 1+k : 1-k, y1 = lum(r,g,b); data[o] = y1+(r-y1)*f; data[o+1] = y1+(g-y1)*f; data[o+2] = y1+(b-y1)*f;
    }
    function dab(x,y,p) {
      const r = radius*(opts.pressureSize ? .25+.75*p : 1), at = area(x,y,r); if (!at) return; const [x0,y0,x1,y1] = at;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
        const f = falloff(Math.hypot(xx-x,yy-y),r,hardness); if (!f) continue;
        const i = yy*w+xx, v = Math.round(f*255*(opts.pressureFlow ? p : 1)); if (v <= cover[i]) continue;
        cover[i] = v; put(i,v/255*(tool === 'remove' ? 1 : power)*allowed(i));
      }
    }
    /* live tools read a private copy of the patch under the brush, so the result never depends on scan order */
    function patch(x,y,r,pad) {
      const x0 = clamp(Math.floor(x-r)-pad,0,w), y0 = clamp(Math.floor(y-r)-pad,0,h), x1 = clamp(Math.ceil(x+r)+pad+1,0,w), y1 = clamp(Math.ceil(y+r)+pad+1,0,h), pw = x1-x0, ph = y1-y0;
      if (pw < 1 || ph < 1) return null; const d = new Uint8ClampedArray(pw*ph*4); for (let yy = 0; yy < ph; yy++) d.set(data.subarray(((y0+yy)*w+x0)*4,((y0+yy)*w+x1)*4),yy*pw*4);
      return {x0,y0,w:pw,h:ph,d};
    }
    const mix = (o,to,k) => {   /* blend straight colours by alpha so soft edges stay clean */
      const a = data[o+3], b = to[3], na = a+(b-a)*k; if (na > 0) for (let c = 0; c < 3; c++) data[o+c] = (data[o+c]*a*(1-k)+to[c]*b*k)/(a*(1-k)+b*k || 1); data[o+3] = na;
    };
    function liveDab(x,y,dx,dy) {
      const r = radius;
      if (tool === 'smudge') {
        const n = Math.ceil(r)*2+1, half = Math.ceil(r); if (!carry) { carry = new Float32Array(n*n*4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { sample(data,w,h,x+i-half,y+j-half,px); carry.set(px,(j*n+i)*4); } return; }
        const at = area(x,y,r); if (!at) return; const cx = Math.round(x), cy = Math.round(y);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const xx = cx+i-half, yy = cy+j-half; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const f = falloff(Math.hypot(xx-x,yy-y),r,hardness)*allowed(yy*w+xx); if (!f) continue;
          const c = (j*n+i)*4, o = (yy*w+xx)*4, under = [data[o],data[o+1],data[o+2],data[o+3]]; mix(o,[carry[c],carry[c+1],carry[c+2],carry[c+3]],f*power*.92);
          for (let q = 0; q < 4; q++) carry[c+q] = carry[c+q]*(.55+.42*power)+under[q]*(.45-.42*power);
        }
        return;
      }
      if (tool === 'blur' || tool === 'sharpen') {
        const s = patch(x,y,r,2), at = area(x,y,r); if (!s || !at) return; const to = [0,0,0,0];
        for (let yy = at[1]; yy < at[3]; yy++) for (let xx = at[0]; xx < at[2]; xx++) {
          const f = falloff(Math.hypot(xx-x,yy-y),r,hardness)*allowed(yy*w+xx)*power; if (!f) continue; let R = 0,G = 0,B = 0,A = 0,n = 0;
          for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = (clamp(yy-s.y0+j,0,s.h-1)*s.w+clamp(xx-s.x0+i,0,s.w-1))*4, a = s.d[q+3]; R += s.d[q]*a; G += s.d[q+1]*a; B += s.d[q+2]*a; A += a; n++; }
          if (!A) continue; to[0] = R/A; to[1] = G/A; to[2] = B/A; to[3] = A/n; const o = (yy*w+xx)*4;
          if (tool === 'blur') mix(o,to,f*.6); else for (let c = 0; c < 3; c++) data[o+c] = data[o+c]+(data[o+c]-to[c])*f*.35;
        }
        return;
      }
      /* liquify: each pixel reads from where it came from */
      const move = Math.hypot(dx,dy), s = patch(x,y,r,Math.ceil(move)+2), at = area(x,y,r); if (!s || !at || (tool === 'push' && !move)) return;
      for (let yy = at[1]; yy < at[3]; yy++) for (let xx = at[0]; xx < at[2]; xx++) {
        const ux = xx-x, uy = yy-y, d = Math.hypot(ux,uy); if (d >= r) continue; const t = 1-(d/r)*(d/r), f = t*t*power*allowed(yy*w+xx); let sx = xx, sy = yy;
        if (tool === 'push') { sx -= dx*f; sy -= dy*f; } else if (tool === 'twirl') { const a = f*.16*(opts.reverse ? -1 : 1), c = Math.cos(a), q = Math.sin(a); sx = x+ux*c+uy*q; sy = y-ux*q+uy*c; } else { const k = 1+(tool === 'bloat' ? -1 : 1)*f*.1; sx = x+ux*k; sy = y+uy*k; }
        sample(s.d,s.w,s.h,sx-s.x0,sy-s.y0,px); const o = (yy*w+xx)*4; data[o] = px[0]; data[o+1] = px[1]; data[o+2] = px[2]; data[o+3] = px[3];
      }
    }
    const step = Math.max(.75,radius*(tool === 'push' || tool === 'smudge' ? .18 : hardness > 85 ? .12 : .2));
    function to(x,y,p = 1) {
      if (!last) { last = {x,y,p}; if (live) { if (tool !== 'push') liveDab(x,y,0,0); } else dab(x,y,p); return flush(); }
      const dx = x-last.x, dy = y-last.y, d = Math.hypot(dx,dy), n = Math.floor(d/step); if (!n) { if (live && !d && tool !== 'push') liveDab(x,y,0,0); return flush(); }
      for (let i = 1; i <= n; i++) { const t = i*step/d, xx = last.x+dx*t, yy = last.y+dy*t; if (live) liveDab(xx,yy,dx/d*step,dy/d*step); else dab(xx,yy,last.p+(p-last.p)*t); }
      last = {x:last.x+dx*n*step/d,y:last.y+dy*n*step/d,p}; return flush();
    }
    let total = null; const flush = () => { const b = box; box = null; if (b) total = total ? [Math.min(total[0],b[0]),Math.min(total[1],b[1]),Math.max(total[2],b[2]),Math.max(total[3],b[3])] : b; return b; };
    function finish() {
      if (total && tool === 'heal') healSeam(data,base,cover,w,h,total,off,power,gate);
      if (total && tool === 'remove') { data.set(base); const hole = new Uint8Array(w*h); for (let i = 0; i < hole.length; i++) hole[i] = cover[i] > 40 && allowed(i) > .5 ? 1 : 0; inpaint(surf,hole,opts); }
      return total;
    }
    return {to,finish,get bounds() { return total; }};
  }

  /* healing: keep the source's texture, take the target's colour. The colour difference along the rim is spread smoothly across the inside (a membrane). */
  function healSeam(data,base,cover,w,h,box,off,power,gate) {
    const x0 = Math.max(0,box[0]-1), y0 = Math.max(0,box[1]-1), x1 = Math.min(w,box[2]+1), y1 = Math.min(h,box[3]+1), bw = x1-x0, bh = y1-y0; if (bw < 3 || bh < 3) return;
    const inside = new Uint8Array(bw*bh), diff = new Float32Array(bw*bh*3), px = [0,0,0,0];
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const i = y*bw+x, g = (y+y0)*w+x+x0; inside[i] = cover[g] > 8 ? 1 : 0; const sx = clamp(x+x0+off[0],0,w-1), sy = clamp(y+y0+off[1],0,h-1); sample(base,w,h,sx,sy,px);
      if (!inside[i]) for (let c = 0; c < 3; c++) diff[i*3+c] = base[g*4+c]-px[c];
    }
    solveMembrane(diff,inside,bw,bh,3);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const i = y*bw+x, g = (y+y0)*w+x+x0; if (!inside[i]) continue; const k = Math.min(1,cover[g]/160)*power*(gate ? gate[g]/255 : 1), sx = clamp(x+x0+off[0],0,w-1), sy = clamp(y+y0+off[1],0,h-1); sample(base,w,h,sx,sy,px);
      for (let c = 0; c < 3; c++) data[g*4+c] = base[g*4+c]+(px[c]+diff[i*3+c]-base[g*4+c])*k; data[g*4+3] = base[g*4+3];
    }
  }
  /* Laplace's equation with fixed values outside `inside`: solved coarse to fine, so a big spot settles in a few sweeps */
  function solveMembrane(v,inside,w,h,ch) {
    if (Math.min(w,h) > 12) {
      const cw = (w+1)>>1, chh = (h+1)>>1, cv = new Float32Array(cw*chh*ch), ci = new Uint8Array(cw*chh);
      for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { let n = 0; const o = (y*cw+x)*ch; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const xx = x*2+i, yy = y*2+j; if (xx >= w || yy >= h || inside[yy*w+xx]) continue; n++; for (let c = 0; c < ch; c++) cv[o+c] += v[(yy*w+xx)*ch+c]; } if (n) for (let c = 0; c < ch; c++) cv[o+c] /= n; else ci[y*cw+x] = 1; }
      solveMembrane(cv,ci,cw,chh,ch); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside[y*w+x]) for (let c = 0; c < ch; c++) v[(y*w+x)*ch+c] = cv[((y>>1)*cw+(x>>1))*ch+c];
    }
    for (let it = 0; it < 24; it++) for (let y = 0; y < h; y++) for (let x = (y+it)&1; x < w; x += 2) {
      const i = y*w+x; if (!inside[i]) continue;
      for (let c = 0; c < ch; c++) { let s = 0,n = 0; if (x) { s += v[(i-1)*ch+c]; n++; } if (x < w-1) { s += v[(i+1)*ch+c]; n++; } if (y) { s += v[(i-w)*ch+c]; n++; } if (y < h-1) { s += v[(i+w)*ch+c]; n++; } if (n) v[i*ch+c] = s/n; }
    }
  }

  function random(seed) { let s = seed>>>0 || 1; return () => { s ^= s<<13; s >>>= 0; s ^= s>>>17; s ^= s<<5; s >>>= 0; return s/4294967296; }; }
  /* Content-aware fill: PatchMatch over an image pyramid (Barnes et al. 2009; Wexler et al. 2007 voting), written from the papers.
     The hole takes texture from around it. Work happens on a crop scaled to `limit` px, then full-resolution pixels are copied through the match field. */
  function inpaint(surf,hole,{limit = 220,seed = 7} = {}) {
    const {w,h,data} = surf; let x0 = w,y0 = h,x1 = 0,y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (hole[y*w+x]) { if (x < x0) x0 = x; if (x >= x1) x1 = x+1; if (y < y0) y0 = y; if (y >= y1) y1 = y+1; }
    if (x1 <= x0) return false;
    const pad = Math.max(24,Math.round(Math.max(x1-x0,y1-y0)*.9)), cx0 = Math.max(0,x0-pad), cy0 = Math.max(0,y0-pad), cx1 = Math.min(w,x1+pad), cy1 = Math.min(h,y1+pad), cw = cx1-cx0, chh = cy1-cy0;
    const scale = Math.min(1,limit/Math.max(cw,chh)), lw = Math.max(8,Math.round(cw*scale)), lh = Math.max(8,Math.round(chh*scale));
    /* area-average down; a low pixel is a hole if any of it is, and a source only if all of it is known and opaque */
    const rgb = new Float32Array(lw*lh*3), miss = new Uint8Array(lw*lh), count = new Float32Array(lw*lh);
    for (let y = 0; y < chh; y++) { const ly = Math.min(lh-1,y*lh/chh|0); for (let x = 0; x < cw; x++) { const lx = Math.min(lw-1,x*lw/cw|0), i = ly*lw+lx, g = (y+cy0)*w+x+cx0, o = g*4; if (hole[g]) { miss[i] = 1; continue; } if (data[o+3] < 8) { if (miss[i] !== 1) miss[i] = 2; continue; } rgb[i*3] += data[o]; rgb[i*3+1] += data[o+1]; rgb[i*3+2] += data[o+2]; count[i]++; } }
    let known = 0; for (let i = 0; i < lw*lh; i++) { if (count[i]) for (let c = 0; c < 3; c++) rgb[i*3+c] /= count[i]; if (!miss[i]) known++; }
    const nnf = known > 60 ? patchFill(rgb,miss,lw,lh,random(seed)) : null; if (!nnf) solveFlat(rgb,miss,lw,lh);
    /* back up to full size: follow the match to real pixels for detail, corrected towards the low-res result; feather the rim */
    const sx = cw/lw, sy = chh/lh, sharp = nnf && scale < .999, out = [0,0,0,0], low = (x,y,c) => { x = clamp(x,0,lw-1); y = clamp(y,0,lh-1); const a = x|0,b = y|0,a1 = Math.min(lw-1,a+1),b1 = Math.min(lh-1,b+1),fx = x-a,fy = y-b; return (rgb[(b*lw+a)*3+c]*(1-fx)+rgb[(b*lw+a1)*3+c]*fx)*(1-fy)+(rgb[(b1*lw+a)*3+c]*(1-fx)+rgb[(b1*lw+a1)*3+c]*fx)*fy; };
    const srcData = data.slice();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const g = y*w+x; if (!hole[g]) continue; const fx = (x-cx0+.5)/sx-.5, fy = (y-cy0+.5)/sy-.5, o = g*4; for (let c = 0; c < 3; c++) out[c] = low(fx,fy,c);
      if (sharp) { const lx = clamp(Math.round(fx),0,lw-1), ly = clamp(Math.round(fy),0,lh-1), m = nnf[ly*lw+lx]; if (m >= 0) { const mx = m%lw, my = (m-mx)/lw, qx = clamp(Math.round(x+(mx-lx)*sx),0,w-1), qy = clamp(Math.round(y+(my-ly)*sy),0,h-1), q = qy*w+qx; if (!hole[q] && srcData[q*4+3] > 8) { const ax = (qx-cx0+.5)/sx-.5, ay = (qy-cy0+.5)/sy-.5; for (let c = 0; c < 3; c++) out[c] += clamp(srcData[q*4+c]-low(ax,ay,c),-60,60); } } }
      data[o] = out[0]; data[o+1] = out[1]; data[o+2] = out[2]; data[o+3] = 255;
    }
    return true;
  }
  function solveFlat(rgb,miss,w,h) { const inside = miss.map(m => m ? 1 : 0); solveMembrane(rgb,inside,w,h,3); }
  function patchFill(rgb,miss,w,h,rand) {
    const levels = [{rgb,miss,w,h}];
    while (Math.min(levels.at(-1).w,levels.at(-1).h) > 24 && levels.length < 6) {
      const p = levels.at(-1), nw = p.w>>1, nh = p.h>>1, r = new Float32Array(nw*nh*3), m = new Uint8Array(nw*nh);
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { const i = y*nw+x; let n = 0,s = 0; for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const q = (y*2+j)*p.w+x*2+k; if (p.miss[q]) { s = Math.max(s,p.miss[q] === 1 ? 2 : 1); continue; } n++; for (let c = 0; c < 3; c++) r[i*3+c] += p.rgb[q*3+c]; } if (n) for (let c = 0; c < 3; c++) r[i*3+c] /= n; m[i] = s === 2 ? 1 : s === 1 ? 2 : 0; }
      if (!m.some(v => !v)) break; levels.push({rgb:r,miss:m,w:nw,h:nh});
    }
    let prev = null;
    for (let li = levels.length-1; li >= 0; li--) {
      const L = levels[li], {w:W,h:H,rgb:C,miss:M} = L, R = Math.min(W,H) > 14 ? 3 : 2, n = W*H, holes = [], src = new Uint8Array(n);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y*W+x; if (M[i] === 1) holes.push(i); let ok = x >= R && y >= R && x < W-R && y < H-R; for (let j = -R; ok && j <= R; j++) for (let k = -R; k <= R; k++) if (M[i+j*W+k]) { ok = false; break; } src[i] = ok ? 1 : 0; }
      const sources = []; for (let i = 0; i < n; i++) if (src[i]) sources.push(i); if (sources.length < 8) { if (li) continue; return null; }
      const near = new Uint8Array(n), todo = []; for (const i of holes) { const x = i%W, y = (i-x)/W; for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const xx = x+k, yy = y+j; if (xx >= 0 && yy >= 0 && xx < W && yy < H && !near[yy*W+xx]) { near[yy*W+xx] = 1; todo.push(yy*W+xx); } } } todo.sort((a,b) => a-b);
      const map = new Int32Array(n).fill(-1), cost = new Float32Array(n).fill(1e12), dist = (a,b,best) => {
        const ax = a%W, ay = (a-ax)/W; let s = 0; for (let j = -R; j <= R; j++) { for (let k = -R; k <= R; k++) { const p = (clamp(ay+j,0,H-1)*W+clamp(ax+k,0,W-1))*3, q = (b+j*W+k)*3, d0 = C[p]-C[q], d1 = C[p+1]-C[q+1], d2 = C[p+2]-C[q+2]; s += d0*d0+d1*d1+d2*d2; } if (s >= best) return s; } return s; };
      if (prev) for (const i of holes) { const x = i%W, y = (i-x)/W, px = Math.min(prev.w-1,x>>1), py = Math.min(prev.h-1,y>>1), m = prev.map[py*prev.w+px]; if (m >= 0) { const mx = m%prev.w, my = (m-mx)/prev.w, q = clamp(my*2+(y&1),0,H-1)*W+clamp(mx*2+(x&1),0,W-1); if (src[q]) map[i] = q; } const p3 = (py*prev.w+px)*3, from = map[i] >= 0 ? C : prev.rgb, f = map[i] >= 0 ? map[i]*3 : p3; for (let c = 0; c < 3; c++) C[i*3+c] = from[f+c]; }
      else solveFlat(C,M,W,H);
      for (const i of todo) if (map[i] < 0) { const x = i%W, y = (i-x)/W, m = prev ? prev.map[Math.min(prev.h-1,y>>1)*prev.w+Math.min(prev.w-1,x>>1)] : -1; let q = -1; if (m >= 0) { const mx = m%prev.w; q = clamp((m-mx)/prev.w*2+(y&1),0,H-1)*W+clamp(mx*2+(x&1),0,W-1); } map[i] = q >= 0 && src[q] ? q : sources[rand()*sources.length|0]; }
      const rounds = li === 0 ? 3 : 6;
      for (let em = 0; em < rounds; em++) {
        for (const i of todo) cost[i] = dist(i,map[i],1e12);
        for (let it = 0; it < 3; it++) {
          const back = it&1, len = todo.length;
          for (let t = 0; t < len; t++) {
            const i = todo[back ? len-1-t : t], x = i%W, dir = back ? 1 : -1; const attempt = q => { if (q >= 0 && q < n && src[q] && q !== map[i]) { const d = dist(i,q,cost[i]); if (d < cost[i]) { cost[i] = d; map[i] = q; } } };
            if (x+dir >= 0 && x+dir < W && map[i+dir] >= 0) attempt(map[i+dir]-dir); if (i+dir*W >= 0 && i+dir*W < n && map[i+dir*W] >= 0) attempt(map[i+dir*W]-dir*W);
            for (let r = Math.max(W,H); r >= 1; r >>= 1) { const mx = map[i]%W, my = (map[i]-mx)/W, qx = clamp(mx+Math.round((rand()*2-1)*r),0,W-1), qy = clamp(my+Math.round((rand()*2-1)*r),0,H-1); attempt(qy*W+qx); }
          }
        }
        const sum = new Float32Array(holes.length*4); let scale2 = 0; for (const i of todo) scale2 += cost[i]; scale2 = scale2/todo.length+1;
        holes.forEach((i,hi) => { const x = i%W, y = (i-x)/W; for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const xx = x+k, yy = y+j; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const m = map[yy*W+xx]; if (m < 0) continue; const q = (m-j*W-k)*3, wgt = Math.exp(-cost[yy*W+xx]/scale2*2)+1e-5; for (let c = 0; c < 3; c++) sum[hi*4+c] += C[q+c]*wgt; sum[hi*4+3] += wgt; } });
        holes.forEach((i,hi) => { if (sum[hi*4+3]) for (let c = 0; c < 3; c++) C[i*3+c] = sum[hi*4+c]/sum[hi*4+3]; });
      }
      prev = {w:W,h:H,map,rgb:C};
    }
    return prev?.map || null;
  }

  /* perspective: maps the unit square onto four corners [tl,tr,br,bl]; row-major 3x3 */
  function homography(c) {
    const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = c, dx1 = x1-x2, dx2 = x3-x2, dx3 = x0-x1+x2-x3, dy1 = y1-y2, dy2 = y3-y2, dy3 = y0-y1+y2-y3, det = dx1*dy2-dx2*dy1; if (Math.abs(det) < 1e-9) return null;
    const g = (dx3*dy2-dx2*dy3)/det, k = (dx1*dy3-dx3*dy1)/det; return [x1-x0+g*x1,x3-x0+k*x3,x0,y1-y0+g*y1,y3-y0+k*y3,y0,g,k,1];
  }
  function invert3(m) { const [a,b,c,d,e,f,g,h,i] = m, A = e*i-f*h, B = f*g-d*i, C = d*h-e*g, t = a*A+b*B+c*C; if (Math.abs(t) < 1e-12) return null; return [A/t,(c*h-b*i)/t,(b*f-c*e)/t,B/t,(a*i-c*g)/t,(c*d-a*f)/t,C/t,(b*g-a*h)/t,(a*e-b*d)/t]; }
  /* draws src into a new surface of ow x oh with its corners at `corners` (output pixels); edges are antialiased by 2x2 coverage */
  function perspective(src,corners,ow,oh) {
    const H = homography(corners), inv = H && invert3(H), out = surface(ow,oh); if (!inv) return out; const px = [0,0,0,0];
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      let r = 0,g = 0,b = 0,a = 0; for (let s = 0; s < 4; s++) { const X = x+.25+(s&1)*.5, Y = y+.25+(s>>1)*.5, q = inv[6]*X+inv[7]*Y+inv[8]; if (q <= 0) continue; const u = (inv[0]*X+inv[1]*Y+inv[2])/q, v = (inv[3]*X+inv[4]*Y+inv[5])/q; if (u < 0 || v < 0 || u > 1 || v > 1) continue; sample(src.data,src.w,src.h,u*src.w-.5,v*src.h-.5,px); r += px[0]*px[3]; g += px[1]*px[3]; b += px[2]*px[3]; a += px[3]; }
      if (a) { const o = (y*ow+x)*4; out.data[o] = r/a; out.data[o+1] = g/a; out.data[o+2] = b/a; out.data[o+3] = a/4; }
    }
    return out;
  }
  return {TOOLS,LIVE,surface,falloff,stroke,inpaint,homography,invert3,perspective};
})();
