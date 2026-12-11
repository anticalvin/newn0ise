// Fade between an impostor and the real model (pure maths + the GLSL that uses it). Each sector has a `f` in [0,1] = how much the REAL model is shown. The impostor draws with
// (1-f), the real model with f, both through the same 4x4 ordered-dither threshold ("screen door"): no blending, no sorting, no transparent pass, so it costs nothing extra and
// the two never z-fight (a pixel belongs to one or the other).
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER4[((y & 3) << 2) | (x & 3)];
export const showPixel = (f, x, y) => f > bayer(x, y);          // true: draw this pixel
export const stepFade = (f, dt, dir, secs) => dir > 0 ? Math.min(1, f + dt / secs) : Math.max(0, f - dt / secs);
// uniform `uFade` = share of the REAL model shown (0..1). Real: draw the pixel when uFade > threshold. Impostor (inverse): draw it when uFade <= threshold, so the two always
// partition the pixels exactly (no holes, no double draw, no z-fighting between them). Injected at the start of the fragment main() by fadable() (fadeshader.js).
export const ditherGLSL = inverse => `
  float n0b4 = mod(floor(gl_FragCoord.x), 4.0) + 4.0 * mod(floor(gl_FragCoord.y), 4.0);
  const float n0bt[16] = float[16](0.5,8.5,2.5,10.5,12.5,4.5,14.5,6.5,3.5,11.5,1.5,9.5,15.5,7.5,13.5,5.5);
  float n0th = n0bt[int(n0b4)] / 16.0;
  ${inverse ? 'if (uFade > n0th) discard;' : 'if (uFade <= n0th) discard;'}`;
