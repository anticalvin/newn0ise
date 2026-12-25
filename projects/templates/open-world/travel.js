// Going somewhere at once. The street you stand in pulls away into the map, the map glides across the country, and the place you picked comes up to meet you. Coarse, grainy and out of focus on purpose:
// the world is taken down and built again behind it, and it only opens when the new place is really there.
// The way across is the smoothest one there is for zooming and panning at once (van Wijk and Nuij, 2003). `path` is pure (tools/travel-test.mjs).
const R = 1.35;
/* from one spot to another `d` apart, both seen `w0` wide: returns { S, at(s) } with at(s) = [how far along 0..1, how wide the view is] */
export function path(d, w0, w1 = w0) {
  if (d < w0 * 1e-3) return { S: 1, at: s => [s, w0 * (1 + 1.6 * Math.sin(Math.PI * s))] };
  const b = (w, v, k) => (w1 * w1 - w0 * w0 + k * R ** 4 * d * d) / (2 * v * R * R * d), r = q => Math.log(Math.sqrt(q * q + 1) - q), r0 = r(b(w0, w0, 1)), r1 = r(b(w1, w1, -1)), S = (r1 - r0) / R;
  return { S, at: s => { const q = R * s * S + r0; return [Math.max(0, Math.min(1, w0 * (Math.cosh(r0) * Math.tanh(q) - Math.sinh(r0)) / (R * R * d))), w0 * Math.cosh(r0) / Math.cosh(q)]; } };
}
/* how long it takes to cross: a hop is quick, the whole country a little longer (s) */
export const lasts = km => Math.max(1.5, Math.min(3.1, 1.35 + Math.log10(1 + km) * .58));
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, clamp = v => Math.max(0, Math.min(1, v));

export class Travel {
  constructor(world) { this.w = world; this.on = null; }
  build() {
    if (this.el) return; const el = this.el = document.createElement('div'); el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<style>.z-trip{position:fixed;inset:0;z-index:68;overflow:hidden;background:#0c0e10;opacity:0;visibility:hidden}.z-trip.on{visibility:visible}.z-trip canvas{position:absolute;inset:-4%;width:108%;height:108%}.z-trip .g{image-rendering:pixelated;opacity:.2;mix-blend-mode:overlay}.z-trip p{position:absolute;left:0;right:0;bottom:calc(13vh + env(safe-area-inset-bottom));margin:0;text-align:center;color:#fff;font:700 clamp(28px,4.4vw,60px)/1.05 var(--f-ui,system-ui);letter-spacing:-.035em;text-shadow:0 2px 30px #000a;opacity:0;transition:opacity .5s}.z-trip p.on{opacity:1}</style><canvas class="m"></canvas><canvas class="g"></canvas><p></p>`;
    el.className = 'z-trip'; document.body.append(el); this.map = el.querySelector('.m'); this.grain = el.querySelector('.g'); this.name = el.querySelector('p');
  }
  dust() { const c = this.grain, x = c.getContext('2d'), n = 220, h = 124; if (c.width !== n) { c.width = n; c.height = h; } const d = this.noise ||= x.createImageData(n, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }
  /* somebody chose another place before this trip had left: the newer one wins */
  yield() { if (this.on && !this.on.ran) this.on.off = true; }
  /* run() starts the real move. Short hops and people who asked for less motion get a plain fade. */
  async go(lat, lon, run, label = '') {
    const w = this.w, a = w.a, M = a.map; if (this.on || !w.active || !w.frame) return run(); const me = w.latLon(), cs = Math.cos(lat * Math.PI / 180), km = Math.hypot((lon - me.lon) * cs, lat - me.lat) * 111; if (km < .25 || !M) return run();
    const T = this.on = { t: 0, ran: false }; await M.load().catch(() => {}); if (T.off) { this.on = null; return; } if (!M.ready) { this.on = null; return run(); } this.build(); const el = this.el, cv = a.renderer.domElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    w.aim?.give(); w.brawl.holster(); a.input.keys.clear(); w.shell?.score?.cue?.('open'); this.name.textContent = label || w.placeName?.(lat, lon) || ''; el.classList.add('on'); this.name.classList.remove('on');
    const near = .012, P = path(km / 111, near), long = still ? .4 : lasts(km), hold = q => { cv.style.filter = q ? `blur(${(q * 16).toFixed(1)}px)` : ''; cv.style.transform = q ? `scale(${(1 + q * .16).toFixed(3)})` : ''; };
    const t0 = performance.now(); let last = t0, open = 0, tick = 0;
    try {
      await new Promise(done => {
        const f = now => {
          const dt = Math.min(.25, (now - last) / 1000); last = now; /* taking a city down can stop the page for a moment: the picture waits, it never skips */ T.t += Math.min(.05, dt); if (!w.active) return done();
          const cover = clamp(T.t / .38), s = still ? 1 : ease(clamp((T.t - .22) / long)), [u, wide] = P.at(s);
          if (T.off && !T.ran) return done(); if (cover >= 1 && !T.ran) { T.ran = true; hold(0); run(); T.at = now; }
          if (!T.ran) hold(cover); const there = T.t - .22 > long; if (s > .55) this.name.classList.add('on');
          const ready = T.ran && now - T.at > 700 && w.ready && !w.settling || now - t0 > 40000; if (there && ready) open += dt;
          const drift = there ? 1 / (1 + .16 * (1 - Math.exp(-(T.t - long) * .3))) : 1, v = wide * drift, out = clamp(open / .55);
          if (tick++ % 2 === 0 || out) this.dust(); if (out < 1 && !(there && tick % 3)) M.still(this.map, me.lat + (lat - me.lat) * u, me.lon + (lon - me.lon) * u, v, .42);
          el.style.opacity = String(out ? 1 - ease(out) : ease(cover)); this.map.style.transform = `scale(${(1 + ease(out) * .5).toFixed(3)})`; this.map.style.filter = `blur(${(1.2 + 7 * (1 - cover) + 10 * out).toFixed(1)}px) saturate(.9)`; if (out) { this.name.classList.remove('on'); hold(1 - ease(out)); }
          if (out >= 1) return done(); requestAnimationFrame(f);
        }; requestAnimationFrame(f);
      });
    } finally { hold(0); el.classList.remove('on'); el.style.opacity = '0'; this.on = null; this.last = { km, s: (performance.now() - t0) / 1000 }; }
  }
}
