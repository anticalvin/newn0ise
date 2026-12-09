// Frame-time percentiles (gate 08 measurement tool, node only). Usage: node tools/frame-times.mjs times.json
//   times.json = array of frame times in ms, collected in the page with:  const t=[];let l=performance.now();(function f(n){t.push(n-l);l=n;requestAnimationFrame(f)})(l);  then copy JSON.stringify(t)
// Reports mean, p50, p95, p99, worst and the share of frames over 16.7 / 33.3 ms. It reports whatever hardware produced the numbers: say which one when you quote them.
import { readFileSync } from 'node:fs';
export function percentiles(ms) {
  const s = [...ms].filter(Number.isFinite).sort((a, b) => a - b), n = s.length; if (!n) throw new Error('no frames');
  const q = f => s[Math.min(n - 1, Math.floor(f * n))], over = x => s.filter(v => v > x).length / n;
  return { frames: n, mean: s.reduce((a, b) => a + b, 0) / n, p50: q(0.5), p95: q(0.95), p99: q(0.99), worst: s[n - 1], over16_7: over(16.7), over33_3: over(33.3) };
}
if (import.meta.url === `file://${process.argv[1]}` && process.argv[2]) { const r = percentiles(JSON.parse(readFileSync(process.argv[2], 'utf8'))); console.log(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(3)]))); }
