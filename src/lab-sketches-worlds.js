/* Simulation and world sketches: growth, flocks, cloth, terrain, fireworks, water, cities, soft bodies and more.
   Same rules as lab-sketches-more.js: ordinary p5 code with the constants at the top, and every sketch reads the shared
   controls (params.speed, density, scale, hue, sat, bright, trail). Work per frame is capped so phones keep up. */
(function () {
  'use strict';
  const out = window.labMoreSketches; if (!out) return;
  const H = 'function setup() {\n  createCanvas(700, 700);\n  colorMode(HSB, 360, 100, 100, 100);\n';
  const FADE = '  noStroke(); fill(0, 0, 4, max(4, 100 - params.trail)); rect(0, 0, width, height);\n';
  const fam = (name, items) => { const keys = []; for (const [key, label, code] of items) { out.presets[key] = code; out.labels[key] = label; keys.push(key); } out.groups.push([name, keys]); };

  /* reaction and diffusion on a small grid, drawn as pixels: [feed, kill, name] */
  const RD = [[.0367,.0649,'Coral'],[.0545,.062,'Fingerprint'],[.03,.062,'Dividing cells'],[.039,.058,'Holes'],[.029,.057,'Maze'],[.0245,.0545,'Zebra'],[.078,.061,'Worms'],[.025,.06,'Spots']];
  fam('Growth', RD.map((v, i) => ['rd' + i, v[2], `const FEED = ${v[0]}, KILL = ${v[1]}, N = 140;
let a = new Float32Array(N * N).fill(1), b = new Float32Array(N * N), a2 = new Float32Array(N * N), b2 = new Float32Array(N * N), img;
${H}  randomSeed(${i + 3}); img = createImage(N, N);
  for (let k = 0; k < 26; k++) { const x = floor(random(10, N - 10)), y = floor(random(10, N - 10)); for (let j = -3; j <= 3; j++) for (let q = -3; q <= 3; q++) b[(y + j) * N + x + q] = 1; }
}
function step() {
  for (let y = 0; y < N; y++) { const u = ((y + N - 1) % N) * N, d = ((y + 1) % N) * N, m = y * N;
    for (let x = 0; x < N; x++) { const l = (x + N - 1) % N, r = (x + 1) % N, i = m + x;
      const la = (a[m + l] + a[m + r] + a[u + x] + a[d + x]) * 0.2 + (a[u + l] + a[u + r] + a[d + l] + a[d + r]) * 0.05 - a[i];
      const lb = (b[m + l] + b[m + r] + b[u + x] + b[d + x]) * 0.2 + (b[u + l] + b[u + r] + b[d + l] + b[d + r]) * 0.05 - b[i];
      const f = a[i] * b[i] * b[i];
      a2[i] = a[i] + la - f + FEED * (1 - a[i]); b2[i] = b[i] + lb * 0.5 + f - (KILL + FEED) * b[i];
    } }
  [a, a2] = [a2, a]; [b, b2] = [b2, b];
}
function draw() {
  const n = max(1, min(16, round(10 * params.speed))); for (let k = 0; k < n; k++) step();
  const lo = color(params.hue, params.sat, 7), hi = color((params.hue + 25) % 360, params.sat * 0.6, params.bright), L = [red(lo), green(lo), blue(lo)], U = [red(hi), green(hi), blue(hi)];
  img.loadPixels();
  for (let i = 0; i < N * N; i++) { const x = i % N, s = b[i], e = (b[i] - b[x ? i - 1 : i]) * 2.2, t = constrain(s * 3.2, 0, 1); for (let c = 0; c < 3; c++) img.pixels[i * 4 + c] = constrain(L[c] + (U[c] - L[c]) * t + e * 255, 0, 255); img.pixels[i * 4 + 3] = 255; }
  img.updatePixels(); image(img, 0, 0, width, height);
}`]));

  /* flocks: [align, cohere, separate, trail shape] */
  const FL = [['Starlings',1,.9,1.2,0],['Fish school',1.4,1.3,1.6,1],['Paper planes',.7,.3,1.5,2],['Fireflies',.15,.25,1.4,3],['Ribbons',1.5,.5,1,4],['Swarm',.3,1.8,1.7,0]];
  fam('Flocks', FL.map((v, i) => ['flk' + i, v[0], `const ALIGN = ${v[1]}, COHERE = ${v[2]}, SEPARATE = ${v[3]}, LOOK = ${v[4]}, SIGHT = 52;
let birds = [];
${H}  background(0, 0, 4); randomSeed(${i + 1});
}
function draw() {
${FADE}  const want = min(260, max(30, floor(params.density * 4)));
  while (birds.length < want) birds.push({ x: random(width), y: random(height), vx: random(-2, 2), vy: random(-2, 2), p: random(100), h: [] }); birds.length = want;
  const grid = new Map(), key = (x, y) => floor(x / SIGHT) + ',' + floor(y / SIGHT);
  for (const b of birds) { const k = key(b.x, b.y); (grid.get(k) || grid.set(k, []).get(k)).push(b); }
  const sp = params.speed;
  for (const b of birds) {
    let n = 0, ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0;
    for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) for (const o of grid.get(key(b.x + q * SIGHT, b.y + j * SIGHT)) || []) { if (o === b) continue; const dx = o.x - b.x, dy = o.y - b.y, d = sqrt(dx * dx + dy * dy); if (d > SIGHT || d < 0.01) continue; n++; ax += o.vx; ay += o.vy; cx += dx; cy += dy; if (d < 20) { sx -= dx / d * (20 - d); sy -= dy / d * (20 - d); } }
    if (n) { b.vx += (ax / n - b.vx) * 0.05 * ALIGN + cx / n * 0.0016 * COHERE + sx * 0.012 * SEPARATE; b.vy += (ay / n - b.vy) * 0.05 * ALIGN + cy / n * 0.0016 * COHERE + sy * 0.012 * SEPARATE; }
    const w = noise(b.x * 0.004, b.y * 0.004, frameCount * 0.004) * TAU * 2; b.vx += cos(w) * 0.05; b.vy += sin(w) * 0.05;
    b.vx += (width / 2 - b.x) * 0.00012; b.vy += (height / 2 - b.y) * 0.00012;
    const s = sqrt(b.vx * b.vx + b.vy * b.vy) || 1, lim = constrain(s, 1.6, 3.6); b.vx *= lim / s; b.vy *= lim / s; b.x += b.vx * sp; b.y += b.vy * sp;
    let hop = false; if (b.x < -20) { b.x = width + 20; hop = true; } if (b.x > width + 20) { b.x = -20; hop = true; } if (b.y < -20) { b.y = height + 20; hop = true; } if (b.y > height + 20) { b.y = -20; hop = true; }
    const hu = (params.hue + atan2(b.vy, b.vx) * 14 + 360) % 360, z = params.scale * 2.4;
    if (LOOK === 4) { if (hop) b.h = []; b.h.push([b.x, b.y]); if (b.h.length > 22) b.h.shift(); noFill(); for (let k = 1; k < b.h.length; k++) { stroke(hu, params.sat, params.bright, k * 3); strokeWeight(k * 0.14 * z * 0.5); line(...b.h[k - 1], ...b.h[k]); } continue; }
    noStroke(); fill(hu, params.sat, params.bright, 85);
    if (LOOK === 3) { const g = pow(max(0, sin(frameCount * 0.05 * sp + b.p)), 4); fill(hu, params.sat, params.bright, 10 * g); circle(b.x, b.y, 26 * z * 0.5); fill(hu, params.sat * 0.4, 100, 90 * g); circle(b.x, b.y, z * 1.6); continue; }
    push(); translate(b.x, b.y); rotate(atan2(b.vy, b.vx));
    if (LOOK === 0) triangle(z * 2, 0, -z, z * 0.7, -z, -z * 0.7);
    if (LOOK === 1) { ellipse(0, 0, z * 4.4, z * 1.5); triangle(-z * 1.8, 0, -z * 3.2, z * sin(frameCount * 0.3 + b.p), -z * 3, -z * 0.8); }
    if (LOOK === 2) { triangle(z * 3, 0, -z * 1.6, z * 1.5, -z * 0.9, 0); fill(hu, params.sat * 0.5, params.bright * 0.7, 90); triangle(z * 3, 0, -z * 1.6, -z * 1.5, -z * 0.9, 0); }
    pop();
  }
}`]));

  /* landscapes in perspective: [kind] */
  const LD = [['Flying over mountains',0],['Night city flight',1],['Dune sea',2],['Ocean swell',3],['Canyon run',4],['Ice field',5]];
  fam('Landscapes', LD.map((v, i) => ['land' + i, v[0], `const KIND = ${v[1]}, ROWS = 46, COLS = 54;
${H}  noiseSeed(${i * 7 + 5});
}
function high(x, z) {
  if (KIND === 2) { const r = noise(x * 0.06 + z * 0.03, z * 0.05) * 3; return pow(1 - abs((r % 1) * 2 - 1), 1.6) * 5; }
  if (KIND === 3) { const t = frameCount * 0.03 * params.speed; return (sin(x * 0.35 + t) + sin(z * 0.5 - t * 1.3) + 2 * noise(x * 0.16, z * 0.16, t * 0.35)) * 1.1; }
  const n = noise(x * 0.07 + 40, z * 0.07) + noise(x * 0.2 + 9, z * 0.2) * 0.4 + noise(x * 0.5, z * 0.5) * 0.12;
  if (KIND === 4) return min(1, pow(abs(x + sin(z * 0.1) * 5) / 7, 2)) * n * 9;
  if (KIND === 5) return floor(n * 9) * 0.85;
  return pow(n, 2.8) * 13;
}
function draw() {
  const hz = height * 0.4, move = frameCount * 0.09 * params.speed, base = floor(move), f = move - base, tall = params.scale * 0.55;
  noStroke(); for (let y = 0; y < hz + 60; y += 6) { const t = y / (hz + 60); fill((params.hue + 200 * (KIND === 3 ? 0.1 : 0) + 30 * t) % 360, params.sat * (0.9 - 0.5 * t), 6 + params.bright * 0.62 * t * t); rect(0, y, width, 7); }
  fill((params.hue + 30) % 360, params.sat * 0.35, 100, 95); circle(width * 0.68, hz * 0.62, 62); fill((params.hue + 30) % 360, params.sat * 0.4, 100, 8); for (let k = 1; k < 5; k++) circle(width * 0.68, hz * 0.62, 62 + k * 34);
  if (KIND === 1) { fill(params.hue, params.sat * 0.5, 9); rect(0, hz + 20, width, height); }
  const P = (x, h, d) => { const s = 520 / d; return [width / 2 + x * s, hz + (7.4 - h * tall) * s]; };
  for (let r = ROWS; r > 1; r--) {
    const d = r - f + 1.2, z = base + r, d2 = d + 1, fog = pow(r / ROWS, 1.5);
    for (let c = -COLS / 2; c < COLS / 2; c++) {
      const w = 1 + r * 0.028, x0 = c * w, x1 = (c + 1) * w, h00 = high(x0, z), h10 = high(x1, z), h01 = high(x0, z + 1), h11 = high(x1, z + 1);
      if (KIND === 1) {
        const X = c * 2.6, q = noise((c + 200) * 7.3, z * 5.1), h = 1 + pow(q, 2.4) * 20, wd = 1.5 + q * 0.6; if (c === 0 || z % 7 === 0) { if (c === 0) { const p = P(X, 0, d); fill(z % 2 ? 6 : 48, z % 2 ? 80 : 20, 100, 90); circle(p[0] + (z % 2 ? 9 : -9) * 20 / d, p[1], max(1.5, 26 / d)); } continue; }
        const A = P(X - wd / 2, 0, d), B = P(X + wd / 2, h, d), s0 = X > 0 ? -wd / 2 : wd / 2, C = P(X + s0, h, d + 0.8), D = P(X + s0, 0, d + 0.8), sx = X > 0 ? A[0] : B[0]; if (B[0] < 0 && C[0] < 0 || A[0] > width && C[0] > width) continue;
        fill(params.hue, params.sat * 0.6, lerp(17, 42, fog)); quad(sx, A[1], sx, B[1], C[0], C[1], D[0], D[1]); fill(params.hue, params.sat * 0.6, lerp(7 + q * 7, 36, fog)); rect(A[0], B[1], B[0] - A[0], A[1] - B[1]);
        const nx = r > 26 ? 3 : 5, ny = min(16, floor(h * 1.5)); for (let i = 0; i < nx; i++) for (let j = 1; j < ny; j++) if (noise(c * 9 + i * 3, z * 7, j * 5) > 0.5) { fill((params.hue + (noise(i, j, z) > 0.55 ? 190 : 20)) % 360, params.sat * 0.5, 100, 95 * (1 - fog)); rect(lerp(A[0], B[0], (i + 0.3) / nx), lerp(B[1], A[1], (j - 0.3) / ny), (B[0] - A[0]) / nx * 0.45, (A[1] - B[1]) / ny * 0.45); }
        continue;
      }
      const a = P(x0, h00, d), b = P(x1, h10, d), e = P(x1, h11, d2), g = P(x0, h01, d2); if (max(a[0], b[0], e[0], g[0]) < 0 || min(a[0], b[0], e[0], g[0]) > width) continue;
      const lit = constrain(0.52 + (h01 - h11) * 0.24 + (h00 - h01) * 0.16, 0.06, 1.25), hue2 = (params.hue + (KIND === 0 && h00 > 6 ? 0 : h00 * 4)) % 360, snow = KIND === 0 ? constrain((h00 - 5.4) / 2, 0, 1) : KIND === 5 ? 0.6 : 0;
      fill(hue2, params.sat * (1 - snow * 0.85) * (1 - fog * 0.5), lerp(params.bright * lit * (0.5 + snow * 0.55), params.bright * 0.62, fog));
      quad(...a, ...b, ...e, ...g);
    }
  }
}`]));

  /* cloth and rope: [kind] */
  const CL = [['Flag',0],['Curtain',1],['Net and ball',2],['Hanging ropes',3]];
  fam('Cloth and rope', CL.map((v, i) => ['clt' + i, v[0], `const KIND = ${v[1]}, W = KIND === 3 ? 18 : 30, HN = KIND === 0 ? 18 : 24, GAP = KIND === 3 ? 34 : 17;
let P = [];
${H}  const ox = (width - (W - 1) * GAP) / 2, oy = KIND === 4 ? 420 : KIND === 0 ? 150 : 60;
  for (let y = 0; y < HN; y++) for (let x = 0; x < W; x++) { const pin = KIND === 0 ? x === 0 : KIND === 4 ? (y === 0 && (x === 0 || x === W - 1)) || (y === HN - 1 && (x === 0 || x === W - 1)) : y === 0 && (KIND !== 1 || x % 3 === 0); const px = ox + x * GAP, py = oy + y * (KIND === 4 ? 7 : KIND === 3 ? 20 : GAP), pz = 0; P.push({ x: px, y: py, z: pz, ox: px, oy: py, oz: pz, pin }); }
}
function link(a, b, len) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 1, k = (d - len) / d * 0.5; if (!a.pin) { a.x += dx * k * (b.pin ? 2 : 1); a.y += dy * k * (b.pin ? 2 : 1); a.z += dz * k * (b.pin ? 2 : 1); } if (!b.pin) { b.x -= dx * k * (a.pin ? 2 : 1); b.y -= dy * k * (a.pin ? 2 : 1); b.z -= dz * k * (a.pin ? 2 : 1); } }
function draw() {
  background(0, 0, 4); const t = frameCount * 0.02 * params.speed, rest = KIND === 3 ? 20 : GAP, bx = width / 2 + sin(t * 0.8) * 190, by = KIND === 4 ? 300 + 190 * abs(sin(t * 1.4)) : 300 + sin(t * 1.3) * 60, R = 62;
  P.forEach((p, i) => { if (p.pin) return; const x = i % W, g = noise(p.x * 0.006, p.y * 0.006, t) - 0.42, vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985, vz = (p.z - p.oz) * 0.985; p.ox = p.x; p.oy = p.y; p.oz = p.z; const wind = KIND === 0 ? 0.95 : 0.16 * sin(t * 0.9); p.x += vx + wind * (0.4 + g); p.y += vy + (KIND === 0 ? 0.1 + 0.16 * sin(t * 2.2 - x * 0.42) : 0.24); p.z += vz + g * (KIND === 2 ? 0.5 : 0.16); });
  for (let k = 0; k < 5; k++) for (let y = 0; y < HN; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (KIND !== 3 && x < W - 1) link(P[i], P[i + 1], GAP); if (y < HN - 1) link(P[i], P[i + W], rest); }
  if (KIND === 2) for (const p of P) { const dx = p.x - bx, dy = p.y - by, dz = KIND === 4 ? 0 : p.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 1; if (d < R && !p.pin) { p.x = bx + dx / d * R; p.y = by + dy / d * R; if (KIND !== 4) p.z = (dz / d || 1) * R; } }
  if (KIND === 2 || KIND === 4) { noStroke(); for (let k = 12; k > 0; k--) { fill((params.hue + 180) % 360, params.sat * 0.7, params.bright * (1.05 - k * 0.07)); circle(bx - (12 - k) * 1.6, by - (12 - k) * 1.9, R * 1.9 * k / 12); } }
  if (KIND === 3) { noFill(); for (let x = 0; x < W; x++) { stroke((params.hue + x * 4) % 360, params.sat, params.bright, 90); strokeWeight(5 * params.scale * 0.5); beginShape(); curveVertex(P[x].x, P[x].y); for (let y = 0; y < HN; y++) curveVertex(P[y * W + x].x, P[y * W + x].y); const e = P[(HN - 1) * W + x]; curveVertex(e.x, e.y); endShape(); noStroke(); fill((params.hue + x * 4) % 360, params.sat * 0.5, 100); circle(e.x, e.y, 13); noFill(); } return; }
  if (KIND === 2) { stroke(params.hue, params.sat * 0.6, params.bright, 85); strokeWeight(1.3); for (let y = 0; y < HN; y++) for (let x = 0; x < W; x++) { const a = P[y * W + x]; if (x < W - 1) { const b = P[y * W + x + 1]; line(a.x, a.y, b.x, b.y); } if (y < HN - 1) { const b = P[(y + 1) * W + x]; line(a.x, a.y, b.x, b.y); } } return; }
  for (let y = 0; y < HN - 1; y++) for (let x = 0; x < W - 1; x++) { const a = P[y * W + x], b = P[y * W + x + 1], c = P[(y + 1) * W + x + 1], d = P[(y + 1) * W + x], ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - a.x, vy = d.y - a.y, vz = d.z - a.z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = sqrt(nx * nx + ny * ny + nz * nz) || 1, k = constrain(abs(nx * 0.5 - ny * 0.35 + nz * 0.8) / l, 0, 1); const band = KIND === 0 ? floor(y / 6) * 40 : KIND === 1 ? (x % 6 < 3 ? 0 : 14) : 0; const q = color((params.hue + band) % 360, params.sat, params.bright * (0.22 + 0.8 * k)); fill(q); stroke(q); strokeWeight(0.8); quad(a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y); }
}`]));

  /* fire, sparks and light: [kind] */
  const FW = [['Fireworks',0],['Fountain',1],['Meteor shower',2],['Campfire',3],['Sparkler',4],['Galaxy',5]];
  fam('Fire and light', FW.map((v, i) => ['spk' + i, v[0], `const KIND = ${v[1]};
let S = [], clock = 0;
${H}  background(0, 0, 4); randomSeed(${i + 2});
}
const add = (x, y, vx, vy, life, h, size) => { if (S.length < 1400) S.push({ x, y, vx, vy, life, max: life, h, size }); };
function draw() {
  blendMode(BLEND); noStroke(); fill(0, 0, 4, max(10, 100 - params.trail)); rect(0, 0, width, height); blendMode(ADD);
  const sp = params.speed, n = params.density / 30, z = params.scale * 0.5; clock += sp; const hu = params.hue;
  if (KIND === 0 && (!S.length || random() < 0.05 * n * sp)) { const x = random(120, width - 120), y = random(100, 330), h = (hu + random(-70, 70) + 360) % 360, k = 60 + floor(random(50)), ring = random() < 0.35; for (let i = 0; i < k; i++) { const a = random(TAU), s = ring ? 3.6 : sqrt(random()) * 4.4; add(x, y, cos(a) * s * z, sin(a) * s * z, random(50, 95), h, random(2, 3.6)); } }
  if (KIND === 1) for (let i = 0; i < 9 * n; i++) { const a = -HALF_PI + random(-0.22, 0.22) + sin(clock * 0.012) * 0.25; const s = random(8, 12.2) * sqrt(z); add(width / 2, height - 70, cos(a) * s, sin(a) * s, 130, (hu + random(25)) % 360, random(1.5, 3.4)); }
  if (KIND === 2 && random() < 0.11 * n * sp) add(random(-200, width), -10, random(5, 9), random(5, 9), 110, (hu + random(40)) % 360, random(2, 5) * z);
  if (KIND === 3) for (let i = 0; i < 7 * n; i++) add(width / 2 + randomGaussian() * 46 * z, height - 130, random(-0.3, 0.3), random(-3.8, -1.6), random(35, 80), (hu + random(-14, 26) + 360) % 360, random(14, 40) * z);
  if (KIND === 4) { const a0 = clock * 0.03, x = width / 2 + cos(a0) * 190, y = height / 2 + sin(a0 * 2) * 110; for (let i = 0; i < 12 * n; i++) { const a = random(TAU), s = random(1, 6); add(x, y, cos(a) * s, sin(a) * s, random(8, 26), (hu + random(30)) % 360, random(1, 2.6)); } }
  if (KIND === 5) { const k = floor(1300 * n); for (let i = 0; i < min(2200, k); i++) { const r = pow((i * 0.618034) % 1, 0.7) * 300 * z, arm = (i % 3) * TAU / 3, a = arm + r * 0.013 + clock * 0.004 * (1 + 60 / (r + 40)) + (noise(i) - 0.5) * 1.3, x = cos(a) * r, y = sin(a) * r * 0.45; fill((hu + r * 0.25) % 360, params.sat * min(1, r / 160), params.bright, 60); circle(width / 2 + x * 0.94 - y * 0.35, height / 2 + y + x * 0.28, 1 + noise(i * 3) * 2.6); } for (let k2 = 1; k2 < 9; k2++) { fill((hu + 20) % 360, params.sat * 0.4, params.bright, 5); circle(width / 2, height / 2, k2 * 19 * z); } return; }
  S = S.filter(p => { p.life -= sp; p.x += p.vx * sp; p.y += p.vy * sp; if (KIND === 0) { p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.035 * sp; } if (KIND === 1) { p.vy += 0.16 * sp; if (p.y > height - 66 && p.vy > 0) { p.vy *= -0.28; p.vx *= 0.6; p.life -= 30; } } if (KIND === 3) p.vx += (noise(p.x * 0.012, p.y * 0.012, clock * 0.02) - 0.5) * 0.32 + (width / 2 - p.x) * 0.0016; if (KIND === 4) p.vy += 0.1;
    const t = max(0, p.life / p.max); if (KIND === 2) { stroke(p.h, params.sat * 0.6, params.bright, 80 * t); strokeWeight(p.size * 0.5); line(p.x, p.y, p.x - p.vx * 7, p.y - p.vy * 7); noStroke(); fill(p.h, params.sat * 0.2, 100, 90 * t); circle(p.x, p.y, p.size); }
    else { noStroke(); if (KIND === 3) { fill(p.h, params.sat, params.bright, 9 * t); circle(p.x, p.y, p.size * (0.5 + t)); } else { fill(p.h, params.sat, params.bright, 16 * t); circle(p.x, p.y, p.size * 3.4); fill(p.h, params.sat * 0.45, 100, 95 * t); circle(p.x, p.y, p.size); } } return p.life > 0 && p.y < height + 40; });
  blendMode(BLEND); if (KIND === 3) { for (let k = -2; k <= 2; k++) { push(); translate(width / 2 + k * 6, height - 104 + abs(k) * 5); rotate(k * 0.33); fill(20, 55, 17); rect(-84, -9, 168, 18, 9); fill(16, 70, 42); circle(82, 0, 14); pop(); } }
}`]));

  /* water and soft things: [kind] */
  const WT = [['Rain on a pond',0],['Lava lamp',1],['Jelly blobs',2],['Sand timer',3],['Bubbles',4]];
  fam('Water and soft bodies', WT.map((v, i) => ['wet' + i, v[0], [
`let R = [];
${H}  randomSeed(4);
}
function draw() {
  background(params.hue, params.sat * 0.75, 9); const sp = params.speed; noFill();
  if (random() < params.density / 260 * sp) { const d = pow(random(), 0.6); R.push({ x: random(width), y: height * 0.18 + d * height * 0.82, d, t: 0 }); }
  noStroke(); for (let y = 0; y < height; y += 5) { const t = y / height; fill(params.hue, params.sat * (0.35 + 0.4 * t), params.bright * (0.42 - 0.34 * t)); const w = sin(y * 0.13 - frameCount * 0.02 * sp) * 7 * t; rect(w - 8, y, width + 16, 5); }
  fill(params.hue, params.sat * 0.15, 100, 40); for (let y = 120; y < height; y += 9) { const w = 40 + (y - 120) * 0.18; rect(width * 0.62 - w / 2 + (noise(y * 0.09, frameCount * 0.02 * sp) - 0.5) * 60, y, w * noise(y, frameCount * 0.03 * sp) * 1.7, 2.4, 2); } noFill();
  R = R.filter(r => { r.t += sp; const s = (0.25 + r.d) * params.scale * 0.5; for (let k = 0; k < 4; k++) { const q = r.t * 1.8 - k * 13; if (q <= 0) continue; const a = max(0, 90 - r.t * 1.1 - k * 14); stroke(params.hue, params.sat * 0.25, params.bright, a); strokeWeight(2.1 * s); ellipse(r.x, r.y, q * 2.4 * s, q * 0.85 * s); stroke(params.hue, params.sat, 5, a * 0.7); ellipse(r.x, r.y + 2.4 * s, q * 2.4 * s, q * 0.85 * s); } if (r.t < 9) { stroke(0, 0, 100, 70); strokeWeight(1.4); line(r.x, r.y - (9 - r.t) * 22 * s, r.x, r.y - (9 - r.t) * 22 * s - 26 * s); } return r.t < 84; });
}`,
`const N = 88; let img, B = [];
${H}  randomSeed(9); img = createImage(N, N); for (let i = 0; i < 11; i++) B.push([random(1), random(TAU), random(0.5, 1.2), random(0.045, 0.095)]);
}
function draw() {
  const t = frameCount * 0.006 * params.speed, n = max(3, min(11, floor(params.density / 4))), z = params.scale * 0.5, P = B.slice(0, n).map(b => [0.5 + sin(t * b[2] * 1.7 + b[1]) * 0.2 + (b[0] - 0.5) * 0.2, 0.5 + sin(t * b[2] + b[1] * 3) * 0.46, b[3] * z]);
  const c0 = color((params.hue + 190) % 360, params.sat * 0.9, 16), c1 = color(params.hue, params.sat, params.bright), c2 = color((params.hue + 38) % 360, params.sat * 0.8, 100), A = [c0, c1, c2].map(c => [red(c), green(c), blue(c)]);
  img.loadPixels();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; let f = 0; for (const p of P) f += p[2] * p[2] / ((u - p[0]) * (u - p[0]) + (v - p[1]) * (v - p[1]) + 1e-4); f += 0.02 / (1.04 - v) * 0.6 + 0.012 / (v + 0.05) * 0.5; const e = constrain((f - 0.86) * 7, 0, 1), g = constrain((f - 1) * 0.55 + (1 - v) * 0.1 + v * 0.3, 0, 1), i = (y * N + x) * 4, back = 0.6 + 1.5 * v; for (let k = 0; k < 3; k++) img.pixels[i + k] = lerp(A[0][k] * back, lerp(A[1][k] * 0.75, A[2][k], g), e); img.pixels[i + 3] = 255; }
  img.updatePixels(); image(img, 0, 0, width, height);
}`,
`const K = 26; let J = [];
${H}  randomSeed(6);
}
function draw() {
  background(0, 0, 4); const n = max(2, min(9, floor(params.density / 8))), sp = min(2.5, params.speed);
  while (J.length < n) { const r = random(38, 74) * params.scale * 0.5, x = random(120, width - 120), y = -random(700), pts = []; for (let i = 0; i < K; i++) { const a = i / K * TAU; pts.push([x + cos(a) * r, y + sin(a) * r, 0, 0]); } J.push({ r, pts, h: random(70) }); } J.length = n;
  for (let s = 0; s < 4; s++) for (const b of J) { let cx = 0, cy = 0, A = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % K]; cx += p[0]; cy += p[1]; A += p[0] * q[1] - q[0] * p[1]; }); cx /= K; cy /= K; b.cx = cx; b.cy = cy; const push2 = (PI * b.r * b.r - abs(A) / 2) * 0.0011, L = TAU * b.r / K;
    b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % K], o = b.pts[(i + K - 1) % K], dx = q[0] - p[0], dy = q[1] - p[1], d = sqrt(dx * dx + dy * dy) || 1, k = (d - L) * 0.12; p[2] += dx / d * k; p[3] += dy / d * k; q[2] -= dx / d * k; q[3] -= dy / d * k; const nx = q[1] - o[1], ny = o[0] - q[0], l = sqrt(nx * nx + ny * ny) || 1; p[2] += nx / l * push2 * 2; p[3] += ny / l * push2 * 2 + 0.045 * sp; p[2] += ((o[0] + q[0]) / 2 - p[0]) * 0.03; p[3] += ((o[1] + q[1]) / 2 - p[1]) * 0.03; });
    for (const o of J) if (o !== b && o.cx) for (const p of b.pts) { const dx = p[0] - o.cx, dy = p[1] - o.cy, d = sqrt(dx * dx + dy * dy) || 1; if (d < o.r) { const f = (o.r - d) * 0.05; p[2] += dx / d * f; p[3] += dy / d * f; } }
    for (const p of b.pts) { p[2] *= 0.985; p[3] *= 0.985; p[0] += p[2] * 0.5 * sp; p[1] += p[3] * 0.5 * sp; if (p[1] > height - 40) { p[1] = height - 40; p[3] *= -0.3; p[2] *= 0.8; } if (p[0] < 20) { p[0] = 20; p[2] *= -0.4; } if (p[0] > width - 20) { p[0] = width - 20; p[2] *= -0.4; } } }
  if (frameCount % 260 === 0) for (const b of J) { const kx = random(-3, 3), ky = random(-11, -6); for (const p of b.pts) { p[2] += kx; p[3] += ky; } }
  for (const b of J) { const h = (params.hue + b.h) % 360, S = b.pts, sh = (sc, dx, dy) => { beginShape(); for (let i = 0; i < K + 3; i++) { const p = S[i % K]; curveVertex(b.cx + (p[0] - b.cx) * sc + dx, b.cy + (p[1] - b.cy) * sc + dy); } endShape(); }; noStroke(); for (let q = 0; q < 8; q++) { fill(h, params.sat * (1 - q * 0.05), params.bright * (0.45 + q * 0.075)); sh(1 - q * 0.1, -q * b.r * 0.035, -q * b.r * 0.045); } fill(0, 0, 100, 70); ellipse(b.cx - b.r * 0.38, b.cy - b.r * 0.46, b.r * 0.34, b.r * 0.2); }
}`,
`const N = 116; let g = new Uint8Array(N * N), img, wall = new Uint8Array(N * N);
${H}  img = createImage(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = abs(y - N / 2) / (N / 2), w = 2.2 + pow(v, 0.75) * 40; if (abs(x - N / 2 + 0.5) > w || y < 5 || y > N - 6) wall[y * N + x] = 1; else if (y < N * 0.42 && y > N * 0.16) g[y * N + x] = 1 + (y * 2) % 60; }
}
function draw() {
  const n = max(1, min(8, round(2 * params.speed)));
  for (let k = 0; k < n; k++) { let moved = 0; for (let y = N - 2; y >= 0; y--) { const flip = random() < 0.5; for (let q = 0; q < N; q++) { const x = flip ? q : N - 1 - q, i = y * N + x; if (!g[i]) continue; const free = j => !g[j] && !wall[j], s = random() < 0.5 ? 1 : -1; const to = free(i + N) ? i + N : free(i + N + s) ? i + N + s : free(i + N - s) ? i + N - s : 0; if (to) { g[to] = g[i]; g[i] = 0; moved++; } } } if (!moved) g.reverse(); }
  img.loadPixels(); const a = color(params.hue, params.sat, params.bright), b = color((params.hue + 28) % 360, params.sat * 0.7, params.bright), A = [red(a), green(a), blue(a)], B = [red(b), green(b), blue(b)];
  for (let i = 0; i < N * N; i++) { const s = g[i], w = wall[i], e = w && (!wall[i + 1] || !wall[i - 1]), k = s ? 0.72 + ((i * 7919) % 97) / 300 : 0, t = s / 60; for (let c = 0; c < 3; c++) img.pixels[i * 4 + c] = s ? lerp(A[c], B[c], t) * k : e ? 190 : w ? 9 : 24; img.pixels[i * 4 + 3] = 255; }
  img.updatePixels(); noSmooth(); image(img, 0, 0, width, height); noStroke(); fill(20, 45, 32); rect(70, 6, width - 140, 28, 8); rect(70, height - 34, width - 140, 28, 8);
}`,
`let B = [];
${H}  randomSeed(8);
}
function draw() {
  background(params.hue, params.sat * 0.6, 9); const n = min(90, floor(params.density)), sp = params.speed;
  while (B.length < n) B.push({ x: random(width), y: random(height * 1.3), r: random(8, 52) * params.scale * 0.5, p: random(TAU) }); B.length = n; B.sort((a, b) => a.r - b.r);
  for (const b of B) { b.y -= (0.4 + 22 / (b.r + 14)) * sp; b.x += sin(frameCount * 0.02 * sp + b.p) * 0.7; if (b.y < -b.r) { b.y = height + b.r; b.x = random(width); }
    const w = 1 + 0.04 * sin(frameCount * 0.09 * sp + b.p); push(); translate(b.x, b.y); scale(w, 2 - w); noFill(); for (let k = 0; k < 7; k++) { stroke((params.hue + k * 34 + b.p * 40 + frameCount * 0.4) % 360, params.sat * 0.8, params.bright, 34 - k * 3); strokeWeight(b.r * 0.055); arc(0, 0, (b.r - k * b.r * 0.045) * 2, (b.r - k * b.r * 0.045) * 2, b.p + k * 0.35, b.p + 4.6 + k * 0.22); }
    noStroke(); fill(params.hue, params.sat * 0.4, params.bright, 5); circle(0, 0, b.r * 2); fill(0, 0, 100, 85); push(); translate(-b.r * 0.46, -b.r * 0.5); rotate(-0.75); ellipse(0, 0, b.r * 0.36, b.r * 0.17); pop(); fill(0, 0, 100, 34); circle(b.r * 0.46, b.r * 0.48, b.r * 0.15); pop(); }
}`][v[1]]]));

  /* machines and cities seen from above or in section: [kind] */
  const CT = [['Living map',0],['Clockwork',1],['Subway lines',2],['Piano roll',3],['Solar system',4],['Kaleidoscope garden',5]];
  fam('Machines and maps', CT.map((v, i) => ['mach' + i, v[0], [
`let L = [], cars = [];
${H}  randomSeed(12); const cut = (x, y, w, h, d) => { if (d > 6 || (w < 66 && h < 66) || (d > 3 && random() < 0.12)) { L.push([x, y, w, h, random()]); return; } const t = random(0.36, 0.64), g = d < 2 ? 16 : d < 4 ? 9 : 5; if (w > h) { cars.push([x + w * t, y, x + w * t, y + h, g]); cut(x, y, w * t - g / 2, h, d + 1); cut(x + w * t + g / 2, y, w * (1 - t) - g / 2, h, d + 1); } else { cars.push([x, y + h * t, x + w, y + h * t, g]); cut(x, y, w, h * t - g / 2, d + 1); cut(x, y + h * t + g / 2, w, h * (1 - t) - g / 2, d + 1); } }; cut(-160, -160, 1020, 1020, 0);
}
function draw() {
  background(0, 0, 13); translate(width / 2, height / 2); scale(0.7 + params.scale * 0.18); rotate(-0.24); translate(-width / 2, -height / 2); const t = frameCount * params.speed; noStroke();
  for (const [x, y, w, h, r] of L) { if (r < 0.17) { fill((params.hue + 95) % 360, params.sat * 0.6, params.bright * 0.42); rect(x, y, w, h, 3); fill((params.hue + 95) % 360, params.sat * 0.7, params.bright * 0.62); for (let k = 0; k < w * h / 260; k++) circle(x + 5 + noise(k * 7, r * 99) * (w - 10), y + 5 + noise(k * 3 + 50, r * 99) * (h - 10), 7); continue; } fill(params.hue, params.sat * 0.2, 25); rect(x, y, w, h, 2); const m = max(1, round(w / 26)), n = max(1, round(h / 26)), cw = w / m, ch = h / n; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const q = noise(x + i * 31, y + j * 17), e = q * 11; fill(0, 0, 5, 60); rect(x + i * cw + 2 + e * 0.6, y + j * ch + 2 + e * 0.7, cw - 4, ch - 4); fill((params.hue + q * 40) % 360, params.sat * (0.25 + 0.4 * q), params.bright * (0.42 + q * 0.6)); rect(x + i * cw + 2, y + j * ch + 2, cw - 4, ch - 4, 1); fill(params.hue, params.sat * 0.3, params.bright * 0.36, 60); rect(x + i * cw + cw * 0.3, y + j * ch + ch * 0.3, cw * 0.22, ch * 0.22); } }
  cars.forEach(([x0, y0, x1, y1, g], i) => { const len = dist(x0, y0, x1, y1), n = floor(len / 260 * params.density / 6) + 1; for (let k = 0; k < n; k++) for (const s of [1, -1]) { const q = ((k / n + s * t * 0.9 / len + i * 0.37) % 1 + 1) % 1, off = s * g * 0.22, v = x0 === x1, X = lerp(x0, x1, q) + (v ? off : 0), Y = lerp(y0, y1, q) + (v ? 0 : -off); fill(s > 0 ? 48 : 4, s > 0 ? 18 : 82, 100, 92); rect(X - (v ? 1.2 : 2.6), Y - (v ? 2.6 : 1.2), v ? 2.4 : 5.2, v ? 5.2 : 2.4, 1); } });
}`,
`let G = [];
${H}  randomSeed(3); G.push({ x: 350, y: 350, z: 24, a: 0, s: 1 });
  for (let k = 0; k < 900 && G.length < 34; k++) { const p = random(G), z = random([9, 12, 16, 20, 28, 34]), d = (p.z + z) * 3.05, a = random(TAU), x = p.x + cos(a) * d, y = p.y + sin(a) * d; if (x < -40 || y < -40 || x > 740 || y > 740 || G.some(o => o !== p && dist(o.x, o.y, x, y) < (o.z + z) * 3.05 + 9)) continue; G.push({ x, y, z, s: -p.s * p.z / z, a: a + PI + PI / z - p.a * -1 * p.z / z + (a * p.z / z) }); }
}
function draw() {
  background(params.hue, params.sat * 0.2, 7); const t = frameCount * 0.008 * params.speed;
  G.forEach((g, i) => { const R = g.z * 3.05, h = (params.hue + (i % 5) * 9) % 360; push(); translate(g.x, g.y); for (const [o, l] of [[5, 0], [0, 1]]) { push(); translate(o, o); rotate(g.a + t * g.s * 1); noStroke(); fill(h, params.sat * (l ? 0.7 : 0.4), l ? params.bright * (0.55 + (i % 4) * 0.12) : 3, l ? 100 : 60); beginShape(); for (let k = 0; k < g.z; k++) { const w = TAU / g.z; for (const [q, r] of [[-0.27, -3.2], [-0.15, 3], [0.15, 3], [0.27, -3.2]]) vertex(cos((k + q) * w) * (R + r), sin((k + q) * w) * (R + r)); } endShape(CLOSE); if (l) { fill(params.hue, params.sat * 0.25, 9); const s = g.z > 14 ? 5 : 0; for (let k = 0; k < s; k++) { const a = k / s * TAU; beginShape(); for (let q = 0; q <= 6; q++) vertex(cos(a + 0.18 + q / 6 * 0.9) * (R - 13), sin(a + 0.18 + q / 6 * 0.9) * (R - 13)); for (let q = 6; q >= 0; q--) vertex(cos(a + 0.28 + q / 6 * 0.7) * R * 0.34, sin(a + 0.28 + q / 6 * 0.7) * R * 0.34); endShape(CLOSE); } fill(h, params.sat * 0.4, params.bright); circle(0, 0, R * 0.36); fill(params.hue, params.sat * 0.3, 9); circle(0, 0, R * 0.14); noFill(); stroke(0, 0, 100, 18); strokeWeight(1); circle(0, 0, R * 1.8); } pop(); } pop(); });
}`,
`let T = [];
${H}  randomSeed(21); const U = 35, D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  for (let k = 0; k < 9; k++) { let d = floor(random(8)), x = 10 + floor(random(-4, 5)), y = 10 + floor(random(-4, 5)); const go = (x, y, d) => { const p = []; for (let i = 0; i < 26; i++) { if (random() < 0.24) d = (d + random([1, 7])) % 8; const nx = x + D[d][0], ny = y + D[d][1]; if (nx < 1 || ny < 1 || nx > 19 || ny > 19) { d = (d + 3) % 8; continue; } x = nx; y = ny; p.push([x * U, y * U]); } return p; }; T.push([...go(x, y, d).reverse(), [x * U, y * U], ...go(x, y, (d + 4) % 8)]); }
}
function draw() {
  background(0, 0, 96 - params.trail * 0.02); const n = max(2, min(9, floor(params.density / 6))), t = frameCount * 0.02 * params.speed, W = 5 + params.scale * 2;
  T.slice(0, n).forEach((l, i) => { const h = (params.hue + i * 360 / n) % 360, off = (i - n / 2) * 1.5; stroke(h, max(30, params.sat), params.bright * 0.86); strokeWeight(W); strokeJoin(ROUND); noFill(); beginShape(); l.forEach(p => vertex(p[0] + off, p[1] + off)); endShape(); });
  T.slice(0, n).forEach((l, i) => { const h = (params.hue + i * 360 / n) % 360, off = (i - n / 2) * 1.5; stroke(0, 0, 12); strokeWeight(2.4); fill(0, 0, 100); l.forEach((p, k) => { if (k % 4 === 0 || k === l.length - 1) circle(p[0] + off, p[1] + off, W * 1.25); }); for (let c = 0; c < 2; c++) { const m = l.length - 1, u = abs(((t * 0.8 + i * 3 + c * m) % (2 * m)) - m), k = min(m - 1, floor(u)), f = u - k, a = l[k], b = l[k + 1]; push(); translate(lerp(a[0], b[0], f) + off, lerp(a[1], b[1], f) + off); rotate(atan2(b[1] - a[1], b[0] - a[0])); noStroke(); fill(0, 0, 10); rect(-15, -W * 0.8, 30, W * 1.6, 4); fill(h, 30, 100); for (let q = 0; q < 4; q++) rect(-11 + q * 6, -W * 0.35, 4, W * 0.7, 1); pop(); } });
}`,
`const SCALE = [0, 2, 3, 5, 7, 8, 10]; let N = [];
${H}  randomSeed(14); let d = 14; for (let b = 0; b < 128; b++) { if (random() < 0.62) { d = constrain(d + floor(random(-3, 4)), 4, 27); N.push([b, d, random([1, 1, 2, 3])]); } if (b % 8 === 0) for (const o of [0, 2, 4]) N.push([b, floor(b / 16) % 4 + o + 1, 7]); }
}
function draw() {
  background(params.hue, params.sat * 0.35, 6); const W = 34 * params.scale * 0.5, t = frameCount * 0.045 * params.speed, x0 = 210, RH = height / 30; noStroke();
  for (let r = 0; r < 30; r++) { const black = [1, 3, 6].includes(r % 7); fill(params.hue, params.sat * 0.3, black ? 8 : 11); rect(0, height - (r + 1) * RH, width, RH - 1); }
  for (let b = ceil(t) - 8; b < t + 24; b++) { fill(0, 0, 100, b % 8 === 0 ? 16 : 5); rect(x0 + (b - t) * W, 0, 1, height); }
  const now = t % 128; for (const [b, r, l] of N) for (const c of [-128, 0, 128]) { const x = x0 + (b + c - now) * W; if (x > width || x + l * W < 0) continue; const on = x <= x0 && x + l * W > x0, y = height - (r + 1) * RH, h = (params.hue + r * 7) % 360; if (on) { const e = 1 - (x0 - x) / (l * W); for (let k = 1; k < 5; k++) { fill(h, params.sat, params.bright, 9 * e); rect(x - k * 5, y - k * 5, l * W - 3 + k * 10, RH + k * 10, 6 + k * 4); } fill(h, params.sat * 0.35, 100, 60 * e); circle(x0 + 2, y + RH / 2 - noise(frameCount * 0.3, r) * 14, 5 + 26 * e * e); } fill(h, params.sat * (on ? 0.4 : 0.85), params.bright * (on ? 1.1 : x < x0 ? 0.45 : 0.85)); rect(x, y + 1, l * W - 3, RH - 3, 5); }
  fill(0, 0, 100, 85); rect(x0, 0, 2, height);
}`,
`const PL = [[46, 7, 4.1, 30], [70, 11, 1.6, 45], [102, 12, 1, 205], [136, 9, 0.53, 12], [196, 30, 0.21, 32], [258, 24, 0.12, 48], [308, 16, 0.075, 185]];
${H}
}
function draw() {
${FADE}  translate(width / 2, height / 2); const t = frameCount * 0.012 * params.speed, z = params.scale * 0.5, tilt = 0.42; randomSeed(5); for (let k = 0; k < params.density * 3; k++) { fill(0, 0, 100, random(10, 70)); circle(random(-350, 350), random(-350, 350), random(0.6, 2)); }
  noFill(); for (const [r] of PL) { stroke(params.hue, params.sat * 0.2, params.bright, 22); strokeWeight(1); ellipse(0, 0, r * 2 * z, r * 2 * z * tilt); } noStroke();
  const orb = (x, y, r, h, s) => { for (let k = 0; k < 10; k++) { fill(h, s * (1 - k * 0.05), params.bright * (0.16 + k * 0.095)); const q = k / 10, d = sqrt(x * x + y * y) || 1; circle(x - x / d * r * q * 0.42, y - y / d * r * q * 0.42, r * 2 * (1 - q * 0.9)); } };
  const items = PL.map(([r, s, v, h], i) => { const a = t * v + i * 2.1; return { x: cos(a) * r * z, y: sin(a) * r * z * tilt, s: s * z * (1 + 0.16 * sin(a)), h: (h + params.hue) % 360, i, d: sin(a) }; }); items.push({ sun: 1, d: 0 }); items.sort((a, b) => a.d - b.d);
  for (const p of items) { if (p.sun) { for (let k = 9; k > 0; k--) { fill((params.hue + 42) % 360, params.sat * 0.7, 100, 6); circle(0, 0, (50 + k * 11) * z); } fill((params.hue + 48) % 360, params.sat * 0.35, 100); circle(0, 0, 48 * z); continue; } const ring = (from) => { noFill(); stroke(p.h, params.sat * 0.4, params.bright, 75); strokeWeight(p.s * 0.28); arc(p.x, p.y, p.s * 3.6, p.s * 1.1, from, from + PI); noStroke(); }; if (p.i === 5) ring(PI); orb(p.x, p.y, p.s, p.h, params.sat * 0.7); if (p.i === 4) { fill(p.h, params.sat * 0.8, params.bright * 0.5, 26); for (const q of [-0.35, 0.05, 0.4]) ellipse(p.x, p.y + p.s * q, p.s * 1.85 * sqrt(1 - q * q), p.s * 0.16); } if (p.i === 5) ring(0); if (p.i === 2) { const m = t * 9; fill(0, 0, 82); circle(p.x + cos(m) * 22 * z, p.y + sin(m) * 22 * z * tilt, 5 * z); } }
}`,
`${H}
}
function draw() {
${FADE}  translate(width / 2, height / 2); const n = 6 + 2 * floor(params.density / 18), t = frameCount * 0.007 * params.speed, z = params.scale * 0.5;
  for (let s = 0; s < n; s++) { push(); rotate(s / n * TAU + t * 0.12); if (s % 2) scale(1, -1);
    for (let k = 0; k < 11; k++) { const u = noise(k * 5, t), w = noise(k * 5 + 40, t), r = (26 + k * 29) * z, a = (u - 0.5) * 1.5, x = cos(a) * r, y = sin(a) * r, q = (9 + w * 40) * z, h = (params.hue + k * 13 + u * 60) % 360; push(); translate(x, y); rotate(t * (k % 2 ? 2 : -2) + k); noStroke(); if (k % 3 === 0) for (let p = 0; p < 6; p++) { rotate(TAU / 6); fill(h, params.sat, params.bright, 60); ellipse(q * 0.5, 0, q, q * 0.36); fill(h, params.sat * 0.3, 100, 40); ellipse(q * 0.42, 0, q * 0.5, q * 0.07); } else if (k % 3 === 1) { noFill(); stroke(h, params.sat, params.bright, 80); strokeWeight(1.6); for (let p = 1; p < 5; p++) circle(0, 0, q * p * 0.34); } else { fill((h + 150) % 360, params.sat * 0.8, params.bright, 65); beginShape(); vertex(-q, 0); bezierVertex(-q * 0.3, -q * 0.6, q * 0.5, -q * 0.4, q, 0); bezierVertex(q * 0.5, q * 0.4, -q * 0.3, q * 0.6, -q, 0); endShape(); } fill((h + 40) % 360, params.sat * 0.5, 100, 90); noStroke(); circle(0, 0, q * 0.2); pop(); } pop(); }
}`][v[1]]]));
})();
