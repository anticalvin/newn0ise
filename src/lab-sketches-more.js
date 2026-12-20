/* More Lab sketches. Fourteen families of generative studies, each written once as a p5 template and filled in with the
   constants that make one variation (a superformula's m and n, an automaton's rule, an attractor's coefficients...).
   The result is ordinary p5 code in the editor: the constants sit at the top, so every sketch is a starting point.
   Every sketch reads the shared controls (params.speed, density, scale, hue, sat, bright, trail). */
(function () {
  'use strict';
  const H = 'function setup() {\n  createCanvas(700, 700);\n  colorMode(HSB, 360, 100, 100, 100);\n}\n';
  const FADE = '  noStroke(); fill(0, 0, 4, max(4, 100 - params.trail)); rect(0, 0, width, height);\n';
  const out = { presets: {}, labels: {}, groups: [] };
  const fam = (name, items) => {
    const keys = [];
    for (const [key, label, code] of items) { out.presets[key] = code; out.labels[key] = label; keys.push(key); }
    out.groups.push([name, keys]);
  };
  const j = v => JSON.stringify(v);

  /* superformula: [m, n1, n2, n3] */
  const SF = [[3,4.5,10,10],[4,12,15,15],[5,2,7,7],[6,1,1,6],[7,2,8,4],[8,.5,.5,8],[3,.5,1.7,1.7],[4,1,1,1],[5,1,1,1],[6,2,2,2],[7,3,4,17],[9,.3,.3,.3],[12,15,20,3],[16,.5,.5,16],[2,1,4,8],[3,1,1,1],[11,4,9,9],[5,.3,.3,.3],[6,60,55,1000],[19,9,14,11],[4,1,7,8],[8,3,1,1],[10,.25,.25,.25],[13,1,1,13],[7,8,4,4],[2,.5,.5,.5],[18,5,7,7],[5,9,2,20],[24,3,3,3],[6,.2,1.7,1.7]];
  fam('Superformula', SF.map((v, i) => ['sf' + i, 'Superformula ' + (i + 1) + ' · m ' + v[0], H + `const M = ${v[0]}, N1 = ${v[1]}, N2 = ${v[2]}, N3 = ${v[3]};
function sf(a, m) { const t1 = pow(abs(cos(m * a / 4)), N2), t2 = pow(abs(sin(m * a / 4)), N3); return pow(t1 + t2, -1 / N1); }
function draw() {
${FADE}  translate(width / 2, height / 2); noFill(); strokeWeight(1.2);
  const layers = max(3, floor(params.density / 6)), t = frameCount * 0.004 * params.speed;
  for (let k = 0; k < layers; k++) {
    const f = 1 - k / layers, m = M + sin(t + k * 0.05) * 0.5;
    stroke((params.hue + k * 4) % 360, params.sat, params.bright, 30 + 60 * f);
    beginShape();
    for (let a = 0; a <= TAU + 0.01; a += 0.01) { const r = sf(a, m) * 120 * params.scale * 0.5 * f; vertex(r * cos(a + t * 0.3), r * sin(a + t * 0.3)); }
    endShape();
  }
}`]));

  /* harmonograph: [f1, f2, f3, f4, damping] */
  const HG = [[2,3,3,2,.002],[3,2,1,3,.003],[2.01,3,3,2,.0015],[1,3,2,1,.002],[3,4,4,3,.0025],[5,4,4,5,.002],[2,1,1,2,.001],[3,3.01,2,2,.002],[4,3,2,3,.0018],[1,2,2,1,.0012],[6,5,5,6,.003],[2,5,5,2,.0022],[3,5,4,2,.002],[1.01,1,2,2,.0016],[7,6,6,7,.003],[4,4.02,3,3,.002],[5,3,3,5,.0024],[2,7,7,2,.0026],[3,1,3,1.01,.0014],[8,7,7,8,.0032],[1,4,4,1,.0018],[6,4,4,6,.0024],[2,2.005,3,3,.001],[9,8,8,9,.0035],[5,2,2,5,.002],[3,7,7,3,.0028],[4,5,5,4,.002],[1,5,5,1,.0021],[7,3,3,7,.0027],[2,9,9,2,.0034]];
  fam('Harmonograph', HG.map((v, i) => ['hg' + i, 'Harmonograph ' + (i + 1) + ' · ' + v[0] + ':' + v[1], H + `const F = ${j(v.slice(0, 4))}, D = ${v[4]};
function draw() {
  background(0, 0, 4); translate(width / 2, height / 2); noFill(); strokeWeight(0.9);
  const ph = frameCount * 0.003 * params.speed, A = 150 * params.scale * 0.5, steps = 1200 + params.density * 40;
  beginShape();
  for (let i = 0; i < steps; i++) {
    const t = i * 0.05, e = exp(-D * t);
    const x = A * (sin(F[0] * t + ph) + sin(F[2] * t + 1.3)) * e, y = A * (sin(F[1] * t) + sin(F[3] * t + ph * 0.7)) * e;
    stroke((params.hue + i * 0.04) % 360, params.sat, params.bright, 70 * e + 10);
    vertex(x, y);
  }
  endShape();
}`]));

  /* Maurer rose: [n, d] */
  const MR = [[2,39],[3,47],[4,31],[5,97],[6,71],[7,19],[2,29],[3,13],[4,71],[5,23],[6,29],[7,59],[8,11],[9,17],[3,89],[4,121],[5,37],[6,107],[7,71],[2,71],[8,73],[9,59],[3,137],[5,163],[6,151]];
  fam('Maurer rose', MR.map((v, i) => ['mr' + i, 'Maurer rose n ' + v[0] + ' d ' + v[1], H + `const N = ${v[0]}, D = ${v[1]};
function draw() {
  background(0, 0, 4); translate(width / 2, height / 2); noFill();
  const R = 140 * params.scale * 0.5, d = D + sin(frameCount * 0.005 * params.speed) * 2;
  strokeWeight(0.8); stroke(params.hue, params.sat * 0.6, params.bright, 60); beginShape();
  for (let k = 0; k <= 360; k++) { const a = radians(k * d), r = R * sin(N * a); vertex(r * cos(a), r * sin(a)); }
  endShape();
  strokeWeight(2.2); stroke((params.hue + 40) % 360, params.sat, params.bright); beginShape();
  for (let k = 0; k <= 360; k++) { const a = radians(k), r = R * sin(N * a); vertex(r * cos(a), r * sin(a)); }
  endShape();
}`]));

  /* elementary cellular automata: rule */
  const CA = [30,45,57,60,73,75,86,89,90,99,101,102,105,106,109,110,124,126,129,135,137,145,147,149,150,153,165,169,182,193];
  fam('Automata', CA.map(r => ['ca' + r, 'Rule ' + r + ' automaton', `const RULE = ${r};
let row = [], y = 0, n = 0;
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); background(0, 0, 4); noStroke(); reset(); }
function reset() { n = floor(40 + params.density * 1.6); row = new Array(n).fill(0); if (RULE % 2) for (let i = 0; i < n; i++) row[i] = random() < 0.5 ? 1 : 0; else row[floor(n / 2)] = 1; y = 0; background(0, 0, 4); }
function draw() {
  const s = width / n, per = max(1, floor(params.speed * 3));
  for (let k = 0; k < per; k++) {
    for (let i = 0; i < n; i++) if (row[i]) { fill((params.hue + y * 0.4) % 360, params.sat, params.bright); rect(i * s, y * s, s + 0.5, s + 0.5); }
    const next = row.map((_, i) => (RULE >> ((row[(i - 1 + n) % n] << 2) | (row[i] << 1) | row[(i + 1) % n])) & 1);
    row = next; y++;
    if (y * s > height) { y = 0; fill(0, 0, 4, 100 - params.trail); rect(0, 0, width, height); }
  }
  if (n !== floor(40 + params.density * 1.6)) reset();
}`]));

  /* strange attractors: [kind, a, b, c, d] (0 Clifford, 1 de Jong) */
  const AT = [[0,-1.4,1.6,1,.7],[0,1.1,-1.32,-1.03,1.54],[0,1.6,-.6,-1.2,1.6],[0,1.7,1.7,.06,1.2],[0,1.3,1.7,.5,1.4],[0,-1.8,-2,-.5,-.9],[0,-1.7,1.3,-.1,-1.21],[0,1.5,-1.8,1.6,.9],[0,-1.24,-1.25,-1.81,-1.91],[0,1.4,1.56,1.4,-6.56],[0,-2.24,.43,-.65,-2.43],[0,2.01,-2.53,1.61,-.33],[0,-1.9,-1.9,-1.9,-1],[1,1.4,-2.3,2.4,-2.1],[1,2.01,-2.53,1.61,-.33],[1,-2,-2,-1.2,2],[1,-.827,-1.637,1.659,-.943],[1,-2.24,.43,-.65,-2.43],[1,1.641,1.902,.316,1.525],[1,.970,-1.899,1.381,-1.506],[1,-2.7,-.09,-.86,-2.2],[1,-.709,1.638,.452,1.740],[1,1.4,1.56,1.4,-6.56],[1,2.879,-.966,.765,.744],[1,-2.5,-2.5,-1.5,2.5]];
  fam('Attractors', AT.map((v, i) => ['at' + i, (v[0] ? 'De Jong ' : 'Clifford ') + 'attractor ' + (i + 1), `const K = ${v[0]}, A = ${v[1]}, B = ${v[2]}, C = ${v[3]}, D = ${v[4]};
let x = 0.1, y = 0.1;
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); background(0, 0, 4); }
function draw() {
  if (params.trail < 90) { noStroke(); fill(0, 0, 4, 2); rect(0, 0, width, height); }
  const s = 140 * params.scale * 0.5, w = sin(frameCount * 0.002 * params.speed) * 0.05;
  strokeWeight(1); translate(width / 2, height / 2);
  for (let i = 0; i < 400 + params.density * 40; i++) {
    const nx = K ? sin((A + w) * y) - cos(B * x) : sin((A + w) * y) + C * cos(A * x);
    const ny = K ? sin(C * x) - cos(D * y) : sin(B * x) + D * cos(B * y);
    x = nx; y = ny;
    stroke((params.hue + (x + y) * 30 + 360) % 360, params.sat, params.bright, 8); point(x * s * (K ? 1 : 0.6), y * s * (K ? 1 : 0.6));
  }
}`]));

  /* spirograph gears: [R, r, pen] */
  const SG = [[96,35,60],[100,63,45],[120,45,90],[105,41,70],[90,22,40],[110,71,55],[96,52,80],[130,47,30],[84,30,74],[120,77,95],[100,17,60],[96,64,24],[105,84,60],[150,52,49],[80,51,33],[144,96,91],[100,37,100],[120,89,40],[96,29,71],[105,32,48],[132,71,35],[90,65,90],[110,13,47],[128,83,66],[100,79,20]];
  fam('Spirograph', SG.map((v, i) => ['sg' + i, 'Spirograph ' + v[0] + '/' + v[1], H + `const R = ${v[0]}, r = ${v[1]}, PEN = ${v[2]};
function draw() {
  background(0, 0, 4); translate(width / 2, height / 2); noFill(); strokeWeight(1.1);
  const k = params.scale * 0.85, spin = frameCount * 0.003 * params.speed, turns = r / gcd(R, r);
  const steps = floor(turns * (80 + params.density));
  beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * TAU * turns;
    stroke((params.hue + i / steps * 120) % 360, params.sat, params.bright, 80);
    vertex(k * ((R - r) * cos(t + spin) + PEN * cos((R - r) / r * t)), k * ((R - r) * sin(t + spin) - PEN * sin((R - r) / r * t)));
  }
  endShape();
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }`]));

  /* recursive trees: [angle, shrink, branches, sway] */
  const TR = [[25,.7,2,.2],[18,.75,2,.4],[35,.66,2,.1],[45,.62,2,.3],[20,.72,3,.2],[30,.6,3,.5],[60,.55,2,.2],[15,.78,2,.6],[40,.68,2,0],[22,.7,3,.35],[90,.58,2,.1],[12,.8,2,.3],[33,.64,3,.15],[50,.6,2,.45],[28,.69,2,.8],[70,.52,3,.2],[24,.74,2,.25],[38,.63,2,.6],[16,.76,3,.4],[55,.57,2,.05]];
  fam('Trees', TR.map((v, i) => ['tr' + i, 'Branching tree ' + (i + 1), H + `const ANG = ${v[0]}, SHRINK = ${v[1]}, KIDS = ${v[2]}, SWAY = ${v[3]};
function branch(len, depth, t) {
  strokeWeight(max(0.6, depth * 0.9)); stroke((params.hue + (10 - depth) * 12) % 360, params.sat * (0.4 + depth * 0.06), params.bright, 85);
  line(0, 0, 0, -len); translate(0, -len);
  if (depth <= 0 || len < 3) return;
  for (let k = 0; k < KIDS; k++) {
    push(); const a = radians(-ANG * (KIDS - 1) / 2 + ANG * k + (KIDS === 1 ? 0 : 0)) + sin(t + depth) * SWAY * 0.2;
    rotate(KIDS === 2 ? (k ? 1 : -1) * radians(ANG) + sin(t + depth) * SWAY * 0.2 : a); branch(len * SHRINK, depth - 1, t); pop();
  }
}
function draw() {
  background(0, 0, 4); translate(width / 2, height * 0.95);
  branch(140 * params.scale * 0.5, min(KIDS === 3 ? 8 : 11, 4 + floor(params.density / 22)), frameCount * 0.01 * params.speed);
}`]));

  /* op art: [mode, freq] */
  const OP = [[0,8],[0,14],[1,10],[1,18],[2,12],[2,24],[3,9],[3,16],[4,20],[4,32],[5,6],[5,12],[6,10],[6,20],[7,14],[7,26],[0,22],[1,30],[2,40],[3,28]];
  const OPN = ['Bulge lines', 'Concentric squares', 'Checker warp', 'Radial stripes', 'Wave columns', 'Dot lattice', 'Twisted rings', 'Zigzag field'];
  fam('Op art', OP.map((v, i) => ['op' + i, OPN[v[0]] + ' ' + v[1], H + `const MODE = ${v[0]}, FREQ = ${v[1]};
function draw() {
  background(0, 0, 96); const t = frameCount * 0.01 * params.speed, s = params.scale * 0.5;
  noFill(); stroke(params.hue, params.sat * 0.3, 8); strokeWeight(2);
  if (MODE === 0) for (let y = 0; y < height; y += 700 / (FREQ * 2)) { beginShape(); for (let x = 0; x <= width; x += 6) { const d = dist(x, y, width / 2, height / 2); vertex(x, y + sin(d * 0.02 * s - t) * 30 * exp(-d * 0.004)); } endShape(); }
  if (MODE === 1) { rectMode(CENTER); for (let k = FREQ * 2; k > 0; k--) { push(); translate(width / 2, height / 2); rotate(sin(t + k * 0.2) * 0.1 * s); fill(k % 2 ? 0 : 100); noStroke(); rect(0, 0, k * 700 / FREQ / 2, k * 700 / FREQ / 2); pop(); } }
  if (MODE === 2) { noStroke(); const c = 700 / FREQ; for (let y = 0; y < FREQ; y++) for (let x = 0; x < FREQ; x++) { const d = dist(x, y, FREQ / 2, FREQ / 2), w = c * (0.6 + 0.4 * sin(d * 0.6 * s - t)); fill((x + y) % 2 ? 0 : 100); rect(x * c + (c - w) / 2, y * c + (c - w) / 2, w, w); } }
  if (MODE === 3) { noStroke(); translate(width / 2, height / 2); for (let k = 0; k < FREQ * 2; k++) { fill(k % 2 ? 0 : 100); const a = TAU / (FREQ * 2), tw = sin(t) * 0.3 * s; arc(0, 0, 1100, 1100, k * a + tw, (k + 1) * a + tw); } fill(0, 0, 96); circle(0, 0, 60); }
  if (MODE === 4) for (let x = 0; x < width; x += 700 / FREQ) { beginShape(); for (let y = 0; y <= height; y += 5) vertex(x + sin(y * 0.02 * s + x * 0.02 + t) * 12, y); endShape(); }
  if (MODE === 5) { noStroke(); fill(0); const c = 700 / (FREQ * 2); for (let y = c / 2; y < height; y += c) for (let x = c / 2; x < width; x += c) circle(x, y, c * (0.3 + 0.6 * (0.5 + 0.5 * sin(dist(x, y, width / 2, height / 2) * 0.03 * s - t)))); }
  if (MODE === 6) { translate(width / 2, height / 2); for (let k = 1; k < FREQ; k++) { beginShape(); for (let a = 0; a <= TAU + 0.05; a += 0.05) { const r = k * 700 / FREQ / 2 + sin(a * 6 + t + k * 0.4) * 8 * s; vertex(r * cos(a), r * sin(a)); } endShape(); } }
  if (MODE === 7) for (let y = 0; y < height; y += 700 / FREQ) { beginShape(); for (let x = 0; x <= width; x += 700 / FREQ / 2) vertex(x, y + ((x / (700 / FREQ / 2)) % 2 ? 1 : -1) * 10 * s * (0.5 + 0.5 * sin(t + y * 0.02))); endShape(); }
}`]));

  /* particle flow: [noise scale, curl, mode, hue spread] */
  const PF = [[.003,0,0,40],[.006,1,0,80],[.002,0,1,30],[.008,1,1,120],[.004,0,2,60],[.005,1,2,20],[.0015,0,0,200],[.01,1,0,40],[.003,1,1,90],[.007,0,2,140],[.0025,1,0,10],[.009,0,1,60],[.004,1,2,180],[.0035,0,0,100],[.006,0,1,25],[.002,1,2,70],[.005,0,0,160],[.0045,1,1,50],[.0075,0,2,30],[.003,1,0,240],[.0055,0,1,15],[.0028,1,2,110],[.0065,0,0,75],[.0042,1,1,35],[.0018,0,2,130]];
  const PFN = ['Silk', 'Smoke', 'Comets'];
  fam('Particle flows', PF.map((v, i) => ['pf' + i, PFN[v[2]] + ' flow ' + (i + 1), `const NS = ${v[0]}, CURL = ${v[1]}, MODE = ${v[2]}, SPREAD = ${v[3]};
let P = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); background(0, 0, 4); }
function draw() {
  const n = 200 + params.density * 8; while (P.length < n) P.push({ x: random(width), y: random(height), l: random(50, 300) }); P.length = n;
  noStroke(); fill(0, 0, 4, MODE === 1 ? 3 : max(2, 12 - params.trail * 0.12)); rect(0, 0, width, height);
  strokeWeight(MODE === 2 ? 2 : 1);
  for (const p of P) {
    const z = frameCount * 0.002 * params.speed, s = NS * params.scale * 0.5;
    let a = noise(p.x * s, p.y * s, z) * TAU * 2;
    if (CURL) { const e = 1, n1 = noise(p.x * s, (p.y + e) * s, z) - noise(p.x * s, (p.y - e) * s, z), n2 = noise((p.x + e) * s, p.y * s, z) - noise((p.x - e) * s, p.y * s, z); a = atan2(-n2, n1); }
    const v = 1 + params.speed * 1.5, ox = p.x, oy = p.y; p.x += cos(a) * v; p.y += sin(a) * v; p.l--;
    stroke((params.hue + noise(p.x * 0.002, p.y * 0.002) * SPREAD) % 360, params.sat, params.bright, MODE === 0 ? 25 : MODE === 1 ? 10 : 60);
    line(ox, oy, p.x, p.y);
    if (p.l < 0 || p.x < 0 || p.x > width || p.y < 0 || p.y > height) { p.x = random(width); p.y = random(height); p.l = random(50, 300); }
  }
}`]));

  /* tilings: [kind, variant] */
  const TL = [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2],[3,0],[3,1],[3,2],[4,0],[4,1],[4,2],[5,0],[5,1],[5,2],[6,0],[6,1]];
  const TLN = ['Diagonal maze', 'Quarter circles', 'Hex weave', 'Triangle field', 'Smith tiles', 'Woven grid', 'Rotating squares'];
  fam('Tilings', TL.map((v, i) => ['tl' + i, TLN[v[0]] + ' ' + (v[1] + 1), H + `const KIND = ${v[0]}, VAR = ${v[1]};
function draw() {
  background(0, 0, 4); const c = max(12, floor(80 - params.density * 0.35)) * (0.6 + VAR * 0.3), t = frameCount * 0.004 * params.speed;
  strokeWeight(KIND === 5 ? c * 0.3 : 2 + VAR); noFill();
  for (let y = 0; y < height + c; y += c) for (let x = 0; x < width + c; x += c) {
    const n = noise(x * 0.01 * params.scale, y * 0.01 * params.scale, t), h = (params.hue + n * 90) % 360;
    stroke(h, params.sat, params.bright); push(); translate(x, y);
    if (KIND === 0) n > 0.5 ? line(0, 0, c, c) : line(c, 0, 0, c);
    if (KIND === 1) { if (n > 0.5) { arc(0, 0, c, c, 0, HALF_PI); arc(c, c, c, c, PI, PI + HALF_PI); } else { arc(c, 0, c, c, HALF_PI, PI); arc(0, c, c, c, PI + HALF_PI, TAU); } }
    if (KIND === 2) { const r = c * 0.5; translate((floor(y / c) % 2) * r, 0); beginShape(); for (let k = 0; k < 6; k++) vertex(r + r * 0.9 * cos(k * PI / 3 + n * PI), r + r * 0.9 * sin(k * PI / 3 + n * PI)); endShape(CLOSE); }
    if (KIND === 3) { noStroke(); fill(h, params.sat, params.bright * n); n > 0.5 ? triangle(0, 0, c, 0, 0, c) : triangle(c, 0, c, c, 0, c); }
    if (KIND === 4) { const q = floor(n * 4); rotate(q * HALF_PI); translate(q === 1 || q === 2 ? -c : 0, q >= 2 ? -c : 0); arc(0, 0, c, c, 0, HALF_PI); arc(c, c, c, c, PI, PI + HALF_PI); }
    if (KIND === 5) { stroke(h, params.sat, ((floor(x / c) + floor(y / c)) % 2 ? 1 : 0.5) * params.bright); (floor(x / c) + floor(y / c)) % 2 ? line(0, c / 2, c, c / 2) : line(c / 2, 0, c / 2, c); }
    if (KIND === 6) { rectMode(CENTER); translate(c / 2, c / 2); rotate(n * TAU + t); rect(0, 0, c * 0.7, c * 0.7); }
    pop();
  }
}`]));

  /* moiré: [kind, offset] */
  const MO = [[0,20],[0,45],[0,80],[1,3],[1,7],[1,12],[2,10],[2,25],[2,40],[3,4],[3,9],[3,15],[0,120],[1,18],[2,60]];
  const MON = ['Ring moiré', 'Rotated grids', 'Line moiré', 'Spiral moiré'];
  fam('Moiré', MO.map((v, i) => ['mo' + i, MON[v[0]] + ' ' + v[1], H + `const KIND = ${v[0]}, OFF = ${v[1]};
function draw() {
  background(0, 0, 96); noFill(); stroke(params.hue, params.sat * 0.2, 6); strokeWeight(1.4);
  const t = frameCount * 0.01 * params.speed, gap = max(3, 14 - params.density * 0.06) * params.scale * 0.5;
  for (let pass = 0; pass < 2; pass++) {
    push(); translate(width / 2 + (pass ? OFF * cos(t) : 0), height / 2 + (pass ? OFF * sin(t) * 0.6 : 0));
    if (KIND === 0) for (let r = gap; r < 600; r += gap) circle(0, 0, r * 2);
    if (KIND === 1) { rotate(pass ? radians(OFF) + sin(t) * 0.05 : 0); for (let x = -500; x < 500; x += gap) line(x, -500, x, 500); }
    if (KIND === 2) { rotate(pass ? sin(t) * radians(OFF) * 0.1 : 0); for (let y = -500; y < 500; y += gap) { beginShape(); for (let x = -500; x <= 500; x += 20) vertex(x, y + (pass ? sin(x * 0.01 + t) * OFF * 0.3 : 0)); endShape(); } }
    if (KIND === 3) { rotate(pass ? t * 0.2 : 0); beginShape(); for (let a = 0; a < OFF * 20; a += 0.08) vertex(a * gap * 0.16 * cos(a), a * gap * 0.16 * sin(a)); endShape(); }
    pop();
  }
}`]));

  /* epicycle drawings and polar blobs: [petals, rings, amp] */
  const PB = [[3,8,.2],[5,12,.15],[7,6,.3],[2,16,.1],[4,10,.25],[6,14,.12],[8,9,.2],[9,7,.35],[11,12,.08],[3,20,.06],[5,5,.4],[6,18,.09],[4,24,.05],[7,11,.18],[10,8,.22],[12,6,.28],[2,9,.4],[13,10,.1],[5,22,.07],[8,15,.13],[3,12,.3],[6,7,.33],[9,13,.11],[4,6,.45],[7,19,.06]];
  fam('Polar blobs', PB.map((v, i) => ['pb' + i, 'Polar blob ' + v[0] + ' petals', H + `const PET = ${v[0]}, RINGS = ${v[1]}, AMP = ${v[2]};
function draw() {
  background(0, 0, 4); translate(width / 2, height / 2); noFill(); const t = frameCount * 0.01 * params.speed;
  for (let k = RINGS; k > 0; k--) {
    const base = k / RINGS * 280 * params.scale * 0.5; strokeWeight(1.5);
    stroke((params.hue + k * (params.density / 10)) % 360, params.sat, params.bright, 30 + 70 * k / RINGS);
    beginShape();
    for (let a = 0; a <= TAU + 0.02; a += 0.02) {
      const r = base * (1 + AMP * sin(PET * a + t + k * 0.3) + AMP * 0.5 * (noise(cos(a) + 1, sin(a) + 1, t * 0.3 + k * 0.1) - 0.5));
      vertex(r * cos(a), r * sin(a));
    }
    endShape(CLOSE);
  }
}`]));

  /* Lissajous tables and grids of curves: [cols, kind] */
  const LJ = [[4,0],[5,0],[6,0],[7,0],[8,0],[4,1],[5,1],[6,1],[7,1],[8,1],[3,2],[4,2],[5,2],[6,2],[7,2]];
  const LJN = ['Lissajous table', 'Rose table', 'Spiral table'];
  fam('Curve tables', LJ.map((v, i) => ['lj' + i, LJN[v[1]] + ' ' + v[0] + '×' + v[0], H + `const COLS = ${v[0]}, KIND = ${v[1]};
function draw() {
  background(0, 0, 4); const c = width / COLS, R = c * 0.38, t = frameCount * 0.01 * params.speed; noFill(); strokeWeight(1.2);
  for (let j = 0; j < COLS; j++) for (let i = 0; i < COLS; i++) {
    push(); translate(c * (i + 0.5), c * (j + 0.5)); stroke((params.hue + (i + j) * 12) % 360, params.sat, params.bright, 85);
    beginShape();
    for (let a = 0; a <= TAU * (KIND === 2 ? 4 : 1) + 0.02; a += 0.02) {
      if (KIND === 0) vertex(R * sin((i + 1) * a + t), R * sin((j + 1) * a));
      if (KIND === 1) { const r = R * cos((i + 1) / (j + 1) * a * 4 + t); vertex(r * cos(a * 4), r * sin(a * 4)); }
      if (KIND === 2) { const r = R * a / (TAU * 4); vertex(r * cos(a * (i + 1) * 0.5 + t), r * sin(a * (j + 1) * 0.5)); }
    }
    endShape(); pop();
  }
}`]));

  /* orbits and particles systems: [bodies, kind] */
  const OB = [[3,0],[5,0],[8,0],[12,0],[4,1],[6,1],[9,1],[14,1],[3,2],[5,2],[7,2],[10,2],[6,3],[9,3],[16,3]];
  const OBN = ['Orbit chains', 'Bead rings', 'Swing lines', 'Pulsing lattice'];
  fam('Orbits', OB.map((v, i) => ['ob' + i, OBN[v[1]] + ' ' + v[0], `const BODIES = ${v[0]}, KIND = ${v[1]};
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); background(0, 0, 4); }
function draw() {
  noStroke(); fill(0, 0, 4, max(3, 100 - params.trail)); rect(0, 0, width, height); translate(width / 2, height / 2);
  const t = frameCount * 0.01 * params.speed, s = params.scale * 0.5;
  if (KIND === 0) { let x = 0, y = 0; for (let k = 0; k < BODIES; k++) { const r = 160 * s / (k + 1), a = t * (k + 1) * (k % 2 ? -1 : 1); const nx = x + r * cos(a), ny = y + r * sin(a); stroke((params.hue + k * 25) % 360, params.sat, params.bright, 60); strokeWeight(1); line(x, y, nx, ny); x = nx; y = ny; } noStroke(); fill(params.hue, params.sat, params.bright); circle(x, y, 4); }
  if (KIND === 1) for (let k = 1; k <= BODIES; k++) { const n = k * 6; for (let m = 0; m < n; m++) { const a = m / n * TAU + t * (1 / k) * (k % 2 ? 1 : -1), r = k * 22 * s; fill((params.hue + k * 18) % 360, params.sat, params.bright, 80); circle(r * cos(a), r * sin(a), 2 + params.density * 0.03); } }
  if (KIND === 2) { strokeWeight(1.2); for (let k = 0; k < BODIES * 8; k++) { const a = t + k * 0.08, r1 = 260 * s, x1 = r1 * cos(a * 1.0), y1 = r1 * sin(a * 1.0), x2 = r1 * cos(a * BODIES / 2 + PI), y2 = r1 * sin(a * BODIES / 2 + PI); stroke((params.hue + k * 3) % 360, params.sat, params.bright, 20); line(x1, y1, x2, y2); } }
  if (KIND === 3) { const g = BODIES; for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) { const d = dist(i, j, 0, 0), r = 4 + 6 * (0.5 + 0.5 * sin(d * 0.8 - t * 3)); fill((params.hue + d * 10) % 360, params.sat, params.bright, 85); circle(i * 300 * s / g, j * 300 * s / g, r * (params.density / 90)); } }
}`]));

  window.labMoreSketches = out;
})();
