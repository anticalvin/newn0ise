/* Lab page: the p5 sketch editor, runner, drawers and export. A classic script (not a module); lab.html loads it in place of the old inline block. */
/* read before the seed takes over the address (src/lab-live.js uses it) */
const cameFrom=(location.hash.match(/^#from=(effects|studio)$/)||[])[1]||'';
const presets={
flow:`function setup() {
  createCanvas(700, 700);
  background(6, 9, 9);
  colorMode(HSB, 360, 100, 100, 100);
}
function draw() {
  noStroke();
  fill(0, 0, 0, 5);
  rect(0, 0, width, height);
  const count = floor(params.density / 2);
  for (let i = 0; i < count; i++) {
    let x = random(width), y = random(height);
    let a = noise(x * params.scale / 200, y * params.scale / 200, frameCount * 0.002 * params.speed) * TAU * 2;
    let len = 4 + params.speed * 6;
    stroke((params.hue + a * 18) % 360, 70, 95, 60);
    strokeWeight(1.2);
    line(x, y, x + cos(a) * len, y + sin(a) * len);
  }
}`,
orbit:`function setup() {
  createCanvas(700, 700);
  colorMode(HSB, 360, 100, 100, 100);
}
function draw() {
  background(5, 8, 8, 100);
  translate(width / 2, height / 2);
  noFill();
  for (let i = 0; i < params.density; i++) {
    let t = frameCount * 0.008 * params.speed + i * 0.19;
    let r = 40 + i * 2.6;
    let x = cos(t * 0.73) * r;
    let y = sin(t * 1.13) * r;
    stroke((params.hue + i * 1.8) % 360, 65, 95, 65);
    strokeWeight(1);
    circle(x, y, 4 + 12 * sin(t * params.scale) ** 2);
  }
}`,
grid:`function setup() {
  createCanvas(700, 700);
  colorMode(HSB, 360, 100, 100, 100);
}
function draw() {
  background(5, 8, 8);
  const step = max(9, 70 - params.density / 3);
  noFill();
  for (let y = step; y < height; y += step) {
    for (let x = step; x < width; x += step) {
      let n = noise(x * params.scale / 180, y * params.scale / 180, frameCount * 0.007 * params.speed);
      stroke((params.hue + n * 95) % 360, 75, 95, 75);
      strokeWeight(1);
      push();
      translate(x, y);
      rotate(n * TAU);
      line(-step * n * .4, 0, step * n * .4, 0);
      pop();
    }
  }
}`
};

const H0="function setup() {\n  createCanvas(700, 700);\n  colorMode(HSB, 360, 100, 100, 100);\n  noStroke();\n}\n";
Object.assign(presets,{
halftone:H0+`function draw() {
  background(0, 0, 6);
  const s = max(6, floor(64 - params.density * 0.3));
  for (let y = s / 2; y < height; y += s) for (let x = s / 2; x < width; x += s) {
    const b = lum(x / width, y / height + sin(frameCount * 0.02 * params.speed) * 0.02);
    fill(params.hue, params.sat * 0.5, params.bright);
    circle(x, y, s * b * 1.2);
  }
}`,
pixels:H0+`function draw() {
  background(0, 0, 4);
  const s = max(5, floor(70 - params.density * 0.35));
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    const c = px(x / width, y / height), b = lum(x / width, y / height);
    if (c) fill(rgbc(c)); else fill((params.hue + b * 60) % 360, params.sat, b * params.bright);
    rect(x, y, s - 1, s - 1);
  }
}`,
text:H0+`const ramp = ' .:-=+*#%@';
function draw() {
  background(0, 0, 4);
  textFont('monospace'); textAlign(CENTER, CENTER);
  const s = max(8, floor(40 - params.density * 0.15)); textSize(s);
  for (let y = s / 2; y < height; y += s) for (let x = s / 2; x < width; x += s) {
    const b = constrain(lum(x / width, y / height) + sin(frameCount * 0.03 * params.speed + x * 0.01) * 0.05, 0, 0.999);
    fill(params.hue, params.sat * 0.4, params.bright);
    text(ramp[floor(b * ramp.length)], x, y);
  }
}`,
waves:H0+`function draw() {
  background(0, 0, 5, 100 - params.trail);
  noFill(); strokeWeight(1.3);
  const rows = floor(params.density / 3) + 10, gap = height / rows;
  for (let r = 0; r < rows; r++) {
    stroke(params.hue, params.sat * 0.5, params.bright, 85);
    beginShape();
    for (let x = 0; x <= width; x += 5) {
      const b = lum(x / width, r / rows);
      vertex(x, r * gap + 12 - (b * 34 + noise(x * 0.01 * params.scale, r * 0.3, frameCount * 0.01 * params.speed) * 30) * (1 - r / rows * 0.2));
    }
    endShape();
  }
}`,
spiral:H0+`function draw() {
  background(0, 0, 5, 100 - params.trail);
  translate(width / 2, height / 2);
  const n = params.density * 7;
  for (let i = 0; i < n; i++) {
    const a = i * 0.618034 * TAU + frameCount * 0.002 * params.speed;
    const r = sqrt(i / n) * 330;
    fill((params.hue + i * 0.15) % 360, params.sat, params.bright, 80);
    circle(cos(a) * r, sin(a) * r, 2 + params.scale * 1.6 * (i / n) * 3);
  }
}`,
bubbles:H0+`function draw() {
  background(0, 0, 5, 100 - params.trail);
  for (let i = 0; i < params.density; i++) {
    const t = frameCount * 0.004 * params.speed;
    const x = noise(i * 9.1, t) * width, y = noise(i * 3.7, t + 40) * height;
    const d = 20 + noise(i * 1.3, t * 2) * 60 * params.scale;
    fill((params.hue + i * 3) % 360, params.sat * 0.8, params.bright, 18);
    circle(x, y, d);
    fill((params.hue + i * 3) % 360, params.sat * 0.5, 100, 40);
    circle(x - d * 0.18, y - d * 0.2, d * 0.18);
  }
}`,
kaleido:H0+`function draw() {
  background(0, 0, 5, 100 - params.trail);
  translate(width / 2, height / 2);
  const seg = 6 + floor(params.scale);
  for (let k = 0; k < seg; k++) {
    push(); rotate(TAU / seg * k); if (k % 2) scale(1, -1);
    for (let i = 0; i < params.density / 3; i++) {
      const t = frameCount * 0.01 * params.speed + i * 0.35;
      fill((params.hue + i * 7) % 360, params.sat, params.bright, 70);
      circle(60 + i * 8 + sin(t) * 40, cos(t * 1.3) * 60, 6 + noise(i, t) * 22);
    }
    pop();
  }
}`,
lissajous:H0+`function draw() {
  background(0, 0, 5, 100 - max(params.trail, 85));
  translate(width / 2, height / 2); noFill(); strokeWeight(1.4);
  const t = frameCount * 0.01 * params.speed;
  for (let j = 0; j < 5; j++) {
    stroke((params.hue + j * 18) % 360, params.sat, params.bright, 80);
    beginShape();
    for (let a = 0; a < TAU; a += 0.02) vertex(sin(a * (3 + j) + t) * 300, sin(a * (2 + floor(params.scale)) + t * 1.3 + j) * 300);
    endShape();
  }
}`,
ripple:H0+`function draw() {
  background(0, 0, 5);
  noFill(); strokeWeight(1.5);
  for (let k = 0; k < 4; k++) {
    const cx = width * (0.2 + 0.6 * noise(k * 5, frameCount * 0.002 * params.speed)), cy = height * (0.2 + 0.6 * noise(k * 5 + 9, frameCount * 0.002 * params.speed));
    for (let r = 0; r < params.density; r++) {
      const d = (r * 8 + frameCount * params.speed * 1.5) % (params.density * 8);
      stroke((params.hue + k * 30) % 360, params.sat, params.bright, 70 - d / (params.density * 8) * 70);
      circle(cx, cy, d * params.scale * 0.5);
    }
  }
}`,
truchet:H0+`function draw() {
  background(0, 0, 5);
  const s = max(14, floor(90 - params.density * 0.4)); noFill(); strokeWeight(2.2);
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    const n = noise(x * 0.01 * params.scale, y * 0.01 * params.scale, frameCount * 0.004 * params.speed);
    stroke((params.hue + n * 80) % 360, params.sat, params.bright);
    if (n > 0.5) { arc(x, y, s, s, 0, HALF_PI); arc(x + s, y + s, s, s, PI, PI + HALF_PI); }
    else { arc(x + s, y, s, s, HALF_PI, PI); arc(x, y + s, s, s, PI + HALF_PI, TAU); }
  }
}`
});
const LABELS={flow:'Flow field',orbit:'Orbital study',grid:'Signal grid',halftone:'Halftone dots',pixels:'Pixels',text:'Text tones',waves:'Line waves',spiral:'Spiral bloom',bubbles:'Soft bubbles',kaleido:'Kaleidoscope',lissajous:'Lissajous threads',ripple:'Ripples',truchet:'Truchet tiles'};
const PHOTO=['halftone','pixels','text','waves'];

Object.assign(presets,{
boids:H0+`let B = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); noStroke(); for (let i = 0; i < 220; i++) B.push({ p: createVector(random(width), random(height)), v: p5.Vector.random2D() }); }
function draw() {
  background(0, 0, 5, 100 - max(params.trail, 40));
  const n = floor(params.density * 1.2);
  for (let i = 0; i < n; i++) {
    const a = B[i], c = createVector(), al = createVector(), sp = createVector(); let k = 0;
    for (let j = 0; j < n; j += 3) { if (i === j) continue; const b = B[j], d = a.p.dist(b.p); if (d < 60) { c.add(b.p); al.add(b.v); k++; if (d < 18) sp.add(p5.Vector.sub(a.p, b.p)); } }
    if (k) { c.div(k).sub(a.p).mult(0.002); al.div(k).mult(0.04); a.v.add(c).add(al).add(sp.mult(0.01)); }
    a.v.limit(1.2 + params.speed * 1.4).add(p5.Vector.fromAngle(noise(a.p.x * 0.005, a.p.y * 0.005, frameCount * 0.003) * TAU * 2).mult(0.05));
    a.p.add(a.v); a.p.x = (a.p.x + width) % width; a.p.y = (a.p.y + height) % height;
    fill((params.hue + a.v.heading() * 20) % 360, params.sat, params.bright, 85);
    push(); translate(a.p.x, a.p.y); rotate(a.v.heading()); triangle(7, 0, -5, 3.5 * params.scale / 2, -5, -3.5 * params.scale / 2); pop();
  }
}`,
attractor:H0+`let pts = [];
function draw() {
  background(0, 0, 4, 100 - max(params.trail, 70));
  const a = -1.4 + sin(frameCount * 0.002 * params.speed) * 0.25, b = 1.6, c = 1.0 + cos(frameCount * 0.0017 * params.speed) * 0.2, d = 0.7;
  let x = 0.1, y = 0.1;
  for (let i = 0; i < params.density * 120; i++) {
    const nx = sin(a * y) + c * cos(a * x), ny = sin(b * x) + d * cos(b * y);
    x = nx; y = ny;
    if (i > 20) { fill((params.hue + i * 0.004) % 360, params.sat, params.bright, 18); rect(width / 2 + x * 110 * params.scale / 2, height / 2 + y * 110 * params.scale / 2, 1.5, 1.5); }
  }
}`,
life:H0+`let g, W, Hh, cell = 7;
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); noStroke(); W = floor(width / cell); Hh = floor(height / cell); g = Array.from({ length: W }, () => Array.from({ length: Hh }, () => random() < 0.25 ? 1 : 0)); }
function draw() {
  if (frameCount % max(1, floor(7 - params.speed * 1.2)) === 0) {
    const n = g.map(c => c.slice());
    for (let x = 0; x < W; x++) for (let y = 0; y < Hh; y++) { let s = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) s += g[(x + i + W) % W][(y + j + Hh) % Hh]; n[x][y] = g[x][y] ? (s === 2 || s === 3 ? 1 : 0) : (s === 3 ? 1 : 0); }
    g = n; if (frameCount % 240 === 0) for (let i = 0; i < 300; i++) g[floor(random(W))][floor(random(Hh))] = 1;
  }
  background(0, 0, 5);
  for (let x = 0; x < W; x++) for (let y = 0; y < Hh; y++) if (g[x][y]) { fill((params.hue + x * 0.4 + y * 0.2) % 360, params.sat, params.bright); rect(x * cell, y * cell, cell - 1, cell - 1); }
}`,
rules:H0+`let rows = [], rule = 30, w = 175, cs = 4;
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); noStroke(); rows = [Array.from({ length: w }, (_, i) => i === floor(w / 2) ? 1 : 0)]; }
function draw() {
  background(0, 0, 5);
  rule = [30, 90, 110, 150, 45, 73][floor(params.scale) % 6];
  for (let k = 0; k < params.speed * 2 + 1; k++) {
    const p = rows[rows.length - 1], n = p.map((_, i) => (rule >> (p[(i - 1 + w) % w] * 4 + p[i] * 2 + p[(i + 1) % w])) & 1);
    rows.push(n); if (rows.length > 175) rows.shift();
  }
  for (let r = 0; r < rows.length; r++) for (let i = 0; i < w; i++) if (rows[r][i]) { fill((params.hue + r * 0.8) % 360, params.sat, params.bright); rect(i * cs, r * cs, cs - 0.5, cs - 0.5); }
}`,
voronoi:H0+`function draw() {
  background(0, 0, 5);
  const n = 8 + floor(params.density / 8), seeds = [];
  for (let i = 0; i < n; i++) seeds.push([noise(i * 7.1, frameCount * 0.003 * params.speed) * width, noise(i * 3.3, frameCount * 0.003 * params.speed + 50) * height]);
  const s = 10;
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    let b = 1e9, b2 = 1e9, bi = 0;
    for (let i = 0; i < n; i++) { const d = dist(x, y, seeds[i][0], seeds[i][1]); if (d < b) { b2 = b; b = d; bi = i; } else if (d < b2) b2 = d; }
    const edge = constrain((b2 - b) / 28, 0, 1);
    fill((params.hue + bi * 28) % 360, params.sat * (0.4 + 0.6 * edge), params.bright * (0.3 + 0.7 * edge));
    rect(x, y, s, s);
  }
}`,
metaballs:H0+`function draw() {
  background(0, 0, 4);
  const n = 5 + floor(params.density / 25), s = 7, balls = [];
  for (let i = 0; i < n; i++) balls.push([noise(i * 5.3, frameCount * 0.004 * params.speed) * width, noise(i * 9.1, frameCount * 0.004 * params.speed + 20) * height, 40 + noise(i) * 60 * params.scale / 2]);
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    let v = 0; for (const b of balls) v += (b[2] * b[2]) / (sq(x - b[0]) + sq(y - b[1]) + 1);
    if (v > 0.9) { fill((params.hue + v * 30) % 360, params.sat, constrain(params.bright * (0.3 + v * 0.35), 0, 100)); rect(x, y, s, s); }
  }
}`,
plasma:H0+`function draw() {
  const s = 8, t = frameCount * 0.02 * params.speed;
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    const u = x / width * params.scale * 3, v = y / height * params.scale * 3;
    const val = sin(u * 3 + t) + sin(v * 2.4 - t * 1.3) + sin((u + v) * 2 + t * 0.7) + sin(dist(u, v, 1.5 + sin(t * 0.3), 1.5) * 4);
    fill((params.hue + val * 40 + 360) % 360, params.sat, params.bright * (0.45 + 0.1 * val + 0.2));
    rect(x, y, s, s);
  }
}`,
interfere:H0+`function draw() {
  const s = 7, t = frameCount * 0.05 * params.speed, A = [width * 0.35, height * 0.5], B2 = [width * 0.65 + sin(t * 0.2) * 80, height * 0.5];
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    const v = sin(dist(x, y, A[0], A[1]) * 0.05 * params.scale - t) + sin(dist(x, y, B2[0], B2[1]) * 0.05 * params.scale - t);
    fill((params.hue + v * 25 + 360) % 360, params.sat * 0.8, params.bright * (0.5 + v * 0.25));
    rect(x, y, s, s);
  }
}`,
starfield:H0+`let S = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); noStroke(); for (let i = 0; i < 600; i++) S.push([random(-1, 1), random(-1, 1), random()]); }
function draw() {
  background(0, 0, 3, 100 - max(params.trail, 55));
  const n = params.density * 3;
  for (let i = 0; i < n; i++) {
    const a = S[i]; a[2] -= 0.004 * params.speed; if (a[2] <= 0.02) { a[0] = random(-1, 1); a[1] = random(-1, 1); a[2] = 1; }
    const x = width / 2 + a[0] / a[2] * 220, y = height / 2 + a[1] / a[2] * 220, r = (1 - a[2]) * 3.2 * params.scale / 2;
    fill((params.hue + a[2] * 60) % 360, params.sat * 0.6, params.bright, 90); circle(x, y, r);
  }
}`,
tree:H0+`function branch(len, d, ang) {
  if (d === 0 || len < 3) return;
  stroke((params.hue + d * 12) % 360, params.sat, params.bright, 80); strokeWeight(d * 0.55);
  line(0, 0, 0, -len); translate(0, -len);
  const sway = sin(frameCount * 0.015 * params.speed + d) * 0.08;
  push(); rotate(ang + sway); branch(len * 0.74, d - 1, ang); pop();
  push(); rotate(-ang + sway); branch(len * 0.74, d - 1, ang); pop();
}
function draw() {
  background(0, 0, 5); noFill();
  translate(width / 2, height * 0.95);
  branch(110 + params.scale * 12, 4 + floor(params.density / 22), 0.35 + sin(frameCount * 0.004) * 0.1);
}`,
mandala:H0+`function draw() {
  background(0, 0, 5, 100 - max(params.trail, 60));
  translate(width / 2, height / 2); noFill();
  const n = 6 + floor(params.scale * 2), t = frameCount * 0.01 * params.speed;
  for (let k = 0; k < n; k++) {
    push(); rotate(TAU / n * k);
    stroke((params.hue + k * 10) % 360, params.sat, params.bright, 60); strokeWeight(1.2);
    for (let r = 20; r < 300; r += 300 / (params.density / 6)) { const x = r + sin(r * 0.05 + t) * 20, y = sin(r * 0.04 - t * 1.3) * 60; circle(x, y, 6 + r * 0.05); }
    pop();
  }
}`,
spiro:H0+`function draw() {
  background(0, 0, 5, 100 - max(params.trail, 80));
  translate(width / 2, height / 2); noFill(); strokeWeight(1.1);
  const R = 220, r = 61 + sin(frameCount * 0.003 * params.speed) * 14, d = 80 + params.scale * 20;
  for (let j = 0; j < 3; j++) {
    stroke((params.hue + j * 40) % 360, params.sat, params.bright, 70);
    beginShape();
    for (let t = 0; t < TAU * 20; t += 0.04) vertex((R - r) * cos(t + j) + d * cos((R - r) / r * t), (R - r) * sin(t + j) - d * sin((R - r) / r * t));
    endShape();
  }
}`,
tunnel:H0+`function draw() {
  background(0, 0, 4);
  translate(width / 2, height / 2); noFill();
  const t = frameCount * 0.02 * params.speed;
  for (let i = 0; i < params.density / 2; i++) {
    const z = ((i * 0.07 - t) % 4 + 4) % 4, k = 1 / (z + 0.08), r = k * 28 * params.scale;
    stroke((params.hue + i * 5) % 360, params.sat, params.bright, constrain(100 - z * 22, 0, 100)); strokeWeight(1 + k * 0.6);
    push(); rotate(t * 0.3 + i * 0.08); rectMode(CENTER); rect(sin(i) * k * 10, cos(i * 1.3) * k * 10, r * 2, r * 2, r * 0.3); pop();
  }
}`,
matrix:H0+`let cols = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); for (let i = 0; i < 50; i++) cols.push({ y: random(-700, 0), s: random(2, 6) }); textFont('monospace'); textSize(14); }
function draw() {
  background(0, 0, 3, 18);
  for (let i = 0; i < min(50, floor(params.density / 3.5)); i++) {
    const c = cols[i]; c.y += c.s * params.speed;
    for (let k = 0; k < 12; k++) { fill(params.hue, params.sat, params.bright, 100 - k * 8); text(char(0x30A0 + floor(random(96))), i * 14, c.y - k * 15); }
    if (c.y > height + 200) c.y = random(-300, 0);
  }
}`,
rings:H0+`function draw() {
  background(0, 0, 5);
  noFill();
  for (let i = 0; i < params.density; i++) {
    const r = i * 4 + 10, a = noise(i * 0.1, frameCount * 0.005 * params.speed) * TAU * params.scale;
    stroke((params.hue + i * 2) % 360, params.sat, params.bright, 70); strokeWeight(1.4);
    arc(width / 2, height / 2, r * 2, r * 2, a, a + PI * (0.4 + noise(i, frameCount * 0.004) * 1.2));
  }
}`,
hexes:H0+`function draw() {
  background(0, 0, 5);
  const s = max(14, floor(54 - params.density * 0.2)), t = frameCount * 0.03 * params.speed;
  for (let y = 0, row = 0; y < height + s; y += s * 0.866, row++) for (let x = (row % 2) * s / 2; x < width + s; x += s) {
    const d = dist(x, y, width / 2, height / 2), v = 0.5 + 0.5 * sin(d * 0.03 * params.scale - t);
    fill((params.hue + d * 0.1) % 360, params.sat * v, params.bright * (0.3 + 0.7 * v));
    beginShape(); for (let a = 0; a < 6; a++) vertex(x + cos(a * PI / 3 + PI / 6) * s * 0.52 * v, y + sin(a * PI / 3 + PI / 6) * s * 0.52 * v); endShape(CLOSE);
  }
}`,
ribbons:H0+`let R = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); noFill(); for (let i = 0; i < 80; i++) R.push({ x: random(width), y: random(height), h: random(40) }); background(0, 0, 4); }
function draw() {
  background(0, 0, 4, 100 - max(params.trail, 92));
  for (let i = 0; i < min(80, floor(params.density / 2)); i++) {
    const r = R[i], a = noise(r.x * 0.003 * params.scale, r.y * 0.003 * params.scale, frameCount * 0.002) * TAU * 3;
    stroke((params.hue + r.h) % 360, params.sat, params.bright, 60); strokeWeight(1.6);
    const nx = r.x + cos(a) * 3 * params.speed, ny = r.y + sin(a) * 3 * params.speed; line(r.x, r.y, nx, ny); r.x = nx; r.y = ny;
    if (r.x < 0 || r.x > width || r.y < 0 || r.y > height) { r.x = random(width); r.y = random(height); }
  }
}`,
circlepack:H0+`let C = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); noFill(); }
function draw() {
  background(0, 0, 5);
  if (frameCount % 2 === 0 && C.length < params.density * 4) { for (let k = 0; k < 20; k++) { const x = random(width), y = random(height); let r = 80; for (const c of C) r = min(r, dist(x, y, c.x, c.y) - c.r - 2); if (r > 3) { C.push({ x, y, r: 1, max: r, h: random(60) }); break; } } }
  for (const c of C) { if (c.r < c.max) c.r += 0.4 * params.speed; stroke((params.hue + c.h) % 360, params.sat, params.bright, 85); strokeWeight(1.4); circle(c.x, c.y, c.r * 2); }
  if (C.length >= params.density * 4 && frameCount % 300 === 0) C = [];
}`,
shear:H0+`function draw() {
  background(0, 0, 4);
  const rows = 70, h = height / rows;
  for (let r = 0; r < rows; r++) {
    const o = (noise(r * 0.2, frameCount * 0.01 * params.speed) - 0.5) * 160 * params.scale / 2;
    for (let x = 0; x < width; x += 8) { const b = lum((x + o + width) % width / width, r / rows); fill((params.hue + b * 50) % 360, params.sat * 0.7, params.bright * (0.2 + b * 0.8)); rect(x, r * h, 8, h + 0.5); }
  }
}`,
mosaic:H0+`function draw() {
  background(0, 0, 4);
  const s = max(10, floor(70 - params.density * 0.3));
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    const u = (x + s / 2) / width, v = (y + s / 2) / height, c = px(u, v), b = lum(u, v), up = noise(x * 0.02, y * 0.02, frameCount * 0.01 * params.speed) > 0.5;
    if (c) fill(rgbc(c)); else fill((params.hue + b * 80) % 360, params.sat, params.bright * (0.3 + b * 0.7));
    if (up) triangle(x, y, x + s, y, x, y + s); else triangle(x + s, y, x + s, y + s, x, y + s);
    fill(0, 0, 0, 25); if (up) triangle(x + s, y, x + s, y + s, x, y + s); else triangle(x, y, x + s, y, x, y + s);
  }
}`,
bayer:H0+`const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function draw() {
  background(0, 0, 4);
  const s = max(3, floor(10 - params.density / 25));
  for (let y = 0; y < height; y += s) for (let x = 0; x < width; x += s) {
    const b = lum(x / width, y / height + sin(frameCount * 0.02 * params.speed) * 0.02), th = (M[(floor(y / s) % 4) * 4 + floor(x / s) % 4] + 0.5) / 16;
    if (b * (0.7 + params.scale * 0.15) > th) { fill(params.hue, params.sat * 0.5, params.bright); rect(x, y, s, s); }
  }
}`,
dotportrait:H0+`function draw() {
  background(0, 0, 4);
  const s = 18;
  for (let y = s / 2; y < height; y += s) for (let x = s / 2 + (floor(y / s) % 2) * s / 2; x < width; x += s) {
    const u = x / width, v = y / height, b = lum(u, v), c = px(u, v), d = s * (0.2 + b * 1.1) * (1 + sin(frameCount * 0.03 * params.speed + x * 0.02) * 0.08);
    if (c) fill(rgbc(c)); else fill((params.hue + b * 60) % 360, params.sat, params.bright);
    circle(x, y, d);
  }
}`,
glitchbars:H0+`function draw() {
  background(0, 0, 4);
  const rows = 90, h = height / rows;
  for (let r = 0; r < rows; r++) {
    const hit = noise(r * 0.3, floor(frameCount * 0.08 * params.speed)) > 0.62, o = hit ? (noise(r, frameCount * 0.05) - 0.5) * 220 : 0;
    for (let x = 0; x < width; x += 6) { const u = ((x + o) % width + width) % width / width, b = lum(u, r / rows), c = px(u, r / rows);
      if (c) fill(rgbc(c)); else fill((params.hue + b * 70 + (hit ? 40 : 0)) % 360, params.sat, params.bright * (0.2 + b * 0.8)); rect(x, r * h, 6, h + 0.5); }
  }
}`
});
Object.assign(LABELS,{boids:'Flocking',attractor:'Strange attractor',life:'Game of life',rules:'Rule automaton',voronoi:'Voronoi cells',metaballs:'Metaballs',plasma:'Plasma',interfere:'Wave interference',starfield:'Warp starfield',tree:'Swaying tree',mandala:'Mandala',spiro:'Spirograph',tunnel:'Tunnel',matrix:'Falling glyphs',rings:'Broken rings',hexes:'Hex pulse',ribbons:'Flow ribbons',circlepack:'Circle packing',shear:'Scanline shear · photo',mosaic:'Triangle mosaic · photo',bayer:'Dither · photo',dotportrait:'Dot portrait · photo',glitchbars:'Glitch bars · photo'});
PHOTO.push('shear','mosaic','bayer','dotportrait','glitchbars');

/* more studies: each reads the shared sliders (speed, density, scale, hue, sat, bright, trail) */
const MS=`const MSQ = (f, n, cs, t) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const a = f[j][i], b = f[j][i + 1], c = f[j + 1][i + 1], d = f[j + 1][i], x = i * cs, y = j * cs; let k = 0; const p = [0, 0, 0, 0, 0, 0, 0, 0];
  if ((a < t) !== (b < t)) { const m = (t - a) / (b - a); p[k++] = x + cs * m; p[k++] = y; }
  if ((b < t) !== (c < t)) { const m = (t - b) / (c - b); p[k++] = x + cs; p[k++] = y + cs * m; }
  if ((c < t) !== (d < t)) { const m = (t - c) / (d - c); p[k++] = x + cs - cs * m; p[k++] = y + cs; }
  if ((d < t) !== (a < t)) { const m = (t - d) / (a - d); p[k++] = x; p[k++] = y + cs - cs * m; }
  if (k >= 4) line(p[0], p[1], p[2], p[3]); if (k === 8) line(p[4], p[5], p[6], p[7]);
} };
`;
Object.assign(presets,{
topo:H0+MS+`function draw() {
  background(0, 0, 5);
  const n = floor(24 + params.density / 3), cs = width / n, z = frameCount * 0.004 * params.speed, f = [];
  for (let j = 0; j <= n; j++) { f[j] = []; for (let i = 0; i <= n; i++) f[j][i] = noise(i * params.scale * 0.05, j * params.scale * 0.05, z); }
  noFill(); strokeWeight(1.1);
  for (let k = 1; k < 16; k++) { const t = k / 16; stroke((params.hue + t * 80) % 360, params.sat * 0.7, params.bright, k % 4 ? 55 : 95); MSQ(f, n, cs, t); }
}`,
pendulum:`let P = [], N = 0;
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); background(0, 0, 4); }
function reset() { N = max(2, floor(params.density / 10)); P = []; for (let i = 0; i < N; i++) P.push({ a1: PI * 0.6, a2: PI * 0.6 + i * 0.0008, v1: 0, v2: 0, x: null, y: null }); background(0, 0, 4); }
function draw() {
  if (N !== max(2, floor(params.density / 10))) reset();
  noStroke(); fill(0, 0, 4, 3 + (95 - params.trail) * 0.05); rect(0, 0, width, height);
  const L = 70 + params.scale * 18, g = 1, dt = 0.12, steps = max(1, round(4 * params.speed));
  translate(width / 2, height / 2 - 40); strokeWeight(1.3);
  P.forEach((p, i) => {
    for (let s = 0; s < steps; s++) {
      const d = p.a1 - p.a2, den = 3 - cos(2 * d);
      const acc1 = (-3 * g * sin(p.a1) - g * sin(p.a1 - 2 * p.a2) - 2 * sin(d) * (p.v2 * p.v2 * L + p.v1 * p.v1 * L * cos(d))) / (L * den);
      const acc2 = (2 * sin(d) * (p.v1 * p.v1 * L * 2 + g * 2 * cos(p.a1) + p.v2 * p.v2 * L * cos(d))) / (L * den);
      p.v1 += acc1 * dt; p.v2 += acc2 * dt; p.a1 += p.v1 * dt; p.a2 += p.v2 * dt;
    }
    const x = L * sin(p.a1) + L * sin(p.a2), y = L * cos(p.a1) + L * cos(p.a2);
    if (p.x !== null) { stroke((params.hue + i * 360 / N * 0.35) % 360, params.sat, params.bright, 80); line(p.x, p.y, x, y); }
    p.x = x; p.y = y;
  });
}`,
stringart:H0+`function draw() {
  background(0, 0, 4);
  translate(width / 2, height / 2);
  const n = floor(80 + params.density * 2), r = 300, k = 2 + params.scale + frameCount * 0.002 * params.speed;
  noFill(); strokeWeight(0.8);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i * k) / n * TAU;
    stroke((params.hue + i / n * 90) % 360, params.sat, params.bright, 38);
    line(cos(a) * r, sin(a) * r, cos(b) * r, sin(b) * r);
  }
  stroke(0, 0, params.bright, 30); circle(0, 0, r * 2);
}`,
aurora:H0+`function draw() {
  background(230, 60, 6, 100 - params.trail);
  randomSeed(7); noStroke(); for (let i = 0; i < 140; i++) { fill(0, 0, 100, random(20, 70)); circle(random(width), random(height * 0.7), random(0.6, 2)); }
  const t = frameCount * 0.006 * params.speed, bands = 3 + floor(params.density / 40);
  blendMode(ADD); strokeWeight(3);
  for (let b = 0; b < bands; b++) for (let x = 0; x < width; x += 3) {
    const y = height * (0.32 + b * 0.07) + (noise(x * 0.004 * params.scale, b * 3.1, t) - 0.5) * 260, h = 90 + noise(x * 0.01, b, t * 2) * 220;
    for (let k = 0; k < 6; k++) { stroke((params.hue + b * 22 + k * 7) % 360, params.sat, params.bright, 14 - k * 2.2); line(x, y - k * h / 6, x, y - (k + 1) * h / 6); }
  }
  blendMode(BLEND);
}`,
gravity:`let Q = [];
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); background(0, 0, 4); }
function draw() {
  noStroke(); fill(0, 0, 4, 6 + (95 - params.trail) * 0.12); rect(0, 0, width, height);
  const n = floor(params.density * 3);
  while (Q.length < n) Q.push({ x: random(width), y: random(height), vx: random(-1, 1), vy: random(-1, 1) });
  Q.length = n;
  const t = frameCount * 0.01 * params.speed, A = [[width / 2 + cos(t) * 170, height / 2 + sin(t * 1.3) * 170], [width / 2 - cos(t) * 170, height / 2 - sin(t * 1.3) * 170], [width / 2, height / 2]];
  strokeWeight(1.4);
  for (const p of Q) {
    for (const [ax, ay] of A) { const dx = ax - p.x, dy = ay - p.y, d2 = dx * dx + dy * dy + 400, f = 60 * params.scale / (d2 * sqrt(d2)); p.vx += dx * f; p.vy += dy * f; }
    p.vx *= 0.995; p.vy *= 0.995;
    const ox = p.x, oy = p.y; p.x += p.vx; p.y += p.vy;
    if (p.x < -50 || p.x > width + 50 || p.y < -50 || p.y > height + 50) { p.x = random(width); p.y = random(height); p.vx = p.vy = 0; continue; }
    stroke((params.hue + min(Math.hypot(p.vx, p.vy) * 25, 120)) % 360, params.sat, params.bright, 70); line(ox, oy, p.x, p.y);
  }
}`,
isocity:H0+`function draw() {
  background(0, 0, 5);
  const n = 6 + floor(params.density / 15), s = 330 / n, t = frameCount * 0.01 * params.speed;
  translate(width / 2, height * 0.22); stroke(0, 0, 0, 25); strokeWeight(0.6);
  for (let d = 0; d < 2 * n - 1; d++) for (let i = max(0, d - n + 1); i <= min(d, n - 1); i++) {
    const j = d - i, h = (pow(noise(i * 0.15 * params.scale, j * 0.15 * params.scale, t), 2) * 9 + 0.3) * s * 0.6;
    const x = (i - j) * s, y = (i + j) * s * 0.5, c = (params.hue + h * 0.35) % 360;
    fill(c, params.sat * 0.55, params.bright); quad(x, y - h, x + s, y - h + s * 0.5, x, y - h + s, x - s, y - h + s * 0.5);
    fill(c, params.sat * 0.7, params.bright * 0.62); quad(x - s, y - h + s * 0.5, x, y - h + s, x, y + s, x - s, y + s * 0.5);
    fill(c, params.sat * 0.8, params.bright * 0.42); quad(x + s, y - h + s * 0.5, x, y - h + s, x, y + s, x + s, y + s * 0.5);
  }
}`,
dunes:H0+`function draw() {
  const t = frameCount * 0.003 * params.speed, layers = 6 + floor(params.density / 20);
  background((params.hue + 20) % 360, params.sat * 0.35, params.bright * 0.95);
  for (let k = 0; k < layers; k++) {
    const f = k / (layers - 1), base = height * (0.3 + f * 0.75);
    fill((params.hue + f * 18) % 360, params.sat * (0.4 + f * 0.4), params.bright * (0.95 - f * 0.55));
    beginShape(); vertex(0, height);
    for (let x = 0; x <= width; x += 6) vertex(x, base - noise(x * 0.003 * params.scale + k * 10, t + k) * 160 * (1 - f * 0.4));
    vertex(width, height); endShape(CLOSE);
  }
}`,
warp:`let g;
function setup() { createCanvas(700, 700); colorMode(HSB, 360, 100, 100, 100); g = createGraphics(120, 120); g.pixelDensity(1); }
function draw() {
  const t = frameCount * 0.004 * params.speed, s = 0.014 * params.scale, W = 4 + params.density / 30;
  g.loadPixels();
  for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) {
    const qx = noise(x * s, y * s, t), qy = noise(x * s + 5.2, y * s + 1.3, t), v = noise(x * s + W * qx, y * s + W * qy, t * 0.5);
    const c = color((params.hue + v * 140) % 360, params.sat * (0.4 + qx * 0.6), params.bright * (0.1 + v * 0.95)), i = 4 * (y * 120 + x);
    g.pixels[i] = red(c); g.pixels[i + 1] = green(c); g.pixels[i + 2] = blue(c); g.pixels[i + 3] = 255;
  }
  g.updatePixels(); image(g, 0, 0, width, height);
}`,
pointillism:H0+`function draw() {
  if (frameCount === 1) background(0, 0, 96);
  const n = floor(params.density * 3 * max(0.2, params.speed));
  for (let i = 0; i < n; i++) {
    const u = random(), v = random(), c = px(u, v), b = lum(u, v), r = (3 + params.scale * 2) * (1.25 - b * 0.6);
    if (c) fill(rgbc(c)); else fill((params.hue + b * 80) % 360, params.sat, params.bright * (0.2 + b * 0.8));
    circle(u * width, v * height, r);
  }
}`,
engrave:H0+`function draw() {
  background(0, 0, 96);
  const rows = floor(40 + params.density / 2), h = height / rows, t = frameCount * 0.02 * params.speed;
  noFill(); stroke(params.hue, params.sat * 0.4, 12); strokeWeight(1.1);
  for (let r = 0; r < rows; r++) {
    const y0 = (r + 0.5) * h; beginShape();
    for (let x = 0; x <= width; x += 3) { const a = (1 - lum(x / width, y0 / height)) * h * 0.24 * params.scale; vertex(x, y0 + sin(x * 0.35 + t + r) * a); }
    endShape();
  }
}`,
photocontour:H0+MS+`function draw() {
  background(0, 0, 4);
  const n = floor(50 + params.density / 2), cs = width / n, f = [], sh = sin(frameCount * 0.02 * params.speed) * 0.03;
  for (let j = 0; j <= n; j++) { f[j] = []; for (let i = 0; i <= n; i++) f[j][i] = lum(i / n, j / n); }
  noFill(); strokeWeight(1);
  const L = 6 + floor(params.scale * 2);
  for (let k = 1; k < L; k++) { const t = k / L + sh; stroke((params.hue + t * 90) % 360, params.sat, params.bright, 85); MSQ(f, n, cs, t); }
}`
});
Object.assign(LABELS,{topo:'Topographic map',pendulum:'Double pendulums',stringart:'String art',aurora:'Aurora',gravity:'Gravity wells',isocity:'Isometric city',dunes:'Dunes',warp:'Domain warp',pointillism:'Pointillism · photo',engrave:'Engraving · photo',photocontour:'Contour lines · photo'});
PHOTO.push('pointillism','engrave','photocontour');

let specs=[['speed',0,5,.05,1],['density',5,180,1,90],['scale',.1,8,.1,2],['hue',0,360,1,95],['sat',0,100,1,75],['bright',10,100,1,95],['trail',0,95,1,0]];const BASE=specs.length;let aspect=1,photoURL='',LC=null,cv={ratio:'code',w:700,h:700,flip:false};
const $=id=>document.getElementById(id);
let params=Object.fromEntries(specs.map(([k,,,,v])=>[k,v]));let paused=false;let current='flow';
function controls(){ $('controls').innerHTML='';for(const [key,min,max,step] of specs){const wrap=document.createElement('div');wrap.className='control';const label=document.createElement('label');label.textContent=({speed:'Speed',density:'Density',scale:'Scale',hue:'Hue',sat:'Saturation',bright:'Brightness',trail:'Trails'})[key]||key.charAt(0).toUpperCase()+key.slice(1);const output=document.createElement('output');output.textContent=params[key];label.append(output);const input=document.createElement('input');Object.assign(input,{type:'range',min,max,step,value:params[key],id:'ctl-'+key});label.htmlFor=input.id;input.setAttribute('aria-label',key);input.addEventListener('input',()=>{params[key]=Number(input.value);output.textContent=input.value;send({type:'params',params})});if(specs.indexOf(specs.find(q=>q[0]===key))>=BASE){const x=document.createElement('button');x.className='x';x.textContent='✕';x.setAttribute('aria-label','Remove slider '+key);x.onclick=()=>{specs=specs.filter(q=>q[0]!==key);delete params[key];controls();send({type:'params',params})};label.prepend(x)}wrap.append(label,input);$('controls').append(wrap)}}
function send(message){$('preview').contentWindow?.postMessage(message,'*')}
let seed=Math.floor(Math.random()*1e9);const rndSeed=()=>Math.floor(Math.random()*1e9);
let vectorLab;
function readSeed(){const v=parseInt($('seedv').value,10);seed=Number.isFinite(v)&&v>=0?v%1e9:seed;$('seedv').value=seed;try{if(!new URLSearchParams(location.search).has('vectorEdit'))history.replaceState(null,'','#seed='+seed)}catch(e){}}
let lineOff=0,ED=null,frameAR=1;
const setPauseUI=()=>{const b=$('pause');b.setAttribute('aria-pressed',String(paused));b.setAttribute('aria-label',paused?'Resume preview':'Pause preview');b.querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');};
const recLabel=t=>{$('rec').lastChild.textContent=t;};
let recRequest=0,recSerial=0,recTimeout=0;
function resetRecording(){clearTimeout(recTimeout);recRequest=0;recLabel('Record live 6s');$('rec').title='Record the live sketch for 6 seconds';}
function cancelRecording(){if(!recRequest)return;send({type:'reccancel',request:recRequest});resetRecording();$('status').textContent='Recording canceled. No video was saved.';}
async function handleRecording(d){
  if(!recRequest||d.request!==recRequest)return;
  if(d.type==='recprogress'){$('status').textContent=d.message;return}
  if(d.type==='reccanceled'){resetRecording();$('status').textContent='Recording canceled. No video was saved.';return}
  if(d.type==='recerror'){resetRecording();$('status').textContent=d.message;return}
  try{
    let blob=d.blob,description='Browser live recording downloaded; duration and frame rate may vary.';
    if(d.type==='recframes'){
      const {muxSpin}=await import('./turntable-video.js');
      if(!recRequest||d.request!==recRequest)return;
      const plan={width:d.width,height:d.height,seconds:6,fps:d.fps,frames:6*d.fps,writer:'n0ise Lab'};
      if(!Array.isArray(d.frames)||d.frames.length!==plan.frames||d.fps!==12||![d.width,d.height].every(n=>Number.isInteger(n)&&n>0)||d.width*d.height>4096*4096||!d.frames.every(f=>f instanceof Uint8Array&&f.byteLength>=10)||d.frames.reduce((n,f)=>n+f.byteLength,0)>64*1024*1024)throw Error('The recording did not finish.');
      blob=muxSpin(plan,d.frames.map(data=>({data,key:true})));
      description='Saved 6s · 12 fps · '+d.samples+' live samples'+(d.samples<plan.frames?' (some frames held).':'.');
    }
    if(!(blob instanceof Blob)||blob.size<64)throw Error('The recording was empty.');
    if(!recRequest||d.request!==recRequest)return;
    const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='n0ise-lab-'+Date.now()+(blob.type.includes('mp4')?'.mp4':'.webm');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);resetRecording();$('status').textContent=description;
  }catch(error){if(d.request===recRequest){resetRecording();$('status').textContent=error.message||'Recording failed.'}}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelRecording()});

/* the preview frame takes the shape of the canvas, so there is no empty band around it */
function fitStage(){
  const st=document.querySelector('.stage'),f=$('preview');if(!st||!f)return;
  const ar=frameAR>0?frameAR:1,aw=st.clientWidth,ah=st.clientHeight;let w=aw,h=w/ar;if(h>ah){h=ah;w=h*ar;}
  f.style.width=Math.max(60,Math.floor(w))+'px';f.style.height=Math.max(60,Math.floor(h))+'px';
}
addEventListener('resize',()=>fitStage());
{const st=document.querySelector('.stage');if(st&&typeof ResizeObserver!=='undefined')new ResizeObserver(()=>fitStage()).observe(st);}
function run(){cancelRecording();if(typeof exportTimer!=='undefined'){clearTimeout(exportTimer);pendingExport=0}const D=LC?LC.dimsFor(cv):null;if(D)frameAR=D.w/D.h;aspect=D?D.w/D.h:1;fitStage();readSeed();if(ED)ED.setError(null);paused=false;setPauseUI();$('error').textContent='';$('status').textContent='Loading p5.js…';let code=$('code').value;const shader=window.labShader&&labShader.is(code);if(shader){let more=false;for(const q of labShader.sliders(code)){const old=specs.findIndex(s=>s[0]===q[0]);if(old<0){specs.push(q);params[q[0]]=q[4];more=true}else if(old>=BASE&&(specs[old][1]!==q[1]||specs[old][2]!==q[2])){specs[old]=q;params[q[0]]=Math.min(q[2],Math.max(q[1],params[q[0]]));more=true}}if(more)controls();code=labShader.prepare(code)}if(/buildModel/.test(code)&&!window.__kitSrc){$('status').textContent='Loading the model kit…';fetch('assets/modelkit.js').then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(t=>{window.__kitSrc=t.replace(/<\/script/gi,'<\\/script');run()}).catch(()=>{window.__kitSrc='/*unavailable*/';run()});return}const kit=/buildModel/.test(code)&&window.__kitSrc?'<script>'+window.__kitSrc+'<\/script>':'';const boot=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#050505}canvas{display:block;position:absolute;left:0;top:0}</style></head><body><script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.11/p5.min.js" onerror="parent.postMessage({n0ise:true,type:'error',message:'p5.js did not load. Check your connection, then press Run code.'},'*')"><\/script>${kit}<script>let params=${JSON.stringify(params)};let sketchSeed=${seed};function mb(a){return function(){a|=0;a=a+1831565813|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}window.__seed=function(s){Math.random=mb(s);if(typeof randomSeed==='function'){randomSeed(s);noiseSeed(s)}};window.__fit=function(){const c=document.querySelector('canvas');if(!c)return;const lw=typeof width==='number'&&width>0?width:c.width,lh=typeof height==='number'&&height>0?height:c.height;if(!lw||!lh)return;if(window.__lw!==lw||window.__lh!==lh){window.__lw=lw;window.__lh=lh;parent.postMessage({n0ise:true,type:'size',w:lw,h:lh},'*')}const k=Math.min(innerWidth/lw,innerHeight/lh),same=Math.abs(innerWidth/innerHeight-lw/lh)<.012,w=same?innerWidth:Math.max(1,Math.floor(lw*k)),h=same?innerHeight:Math.max(1,Math.floor(lh*k)),l=same?0:Math.floor((innerWidth-w)/2),t=same?0:Math.floor((innerHeight-h)/2),s=c.style;if(s.width!==w+'px')s.width=w+'px';if(s.height!==h+'px')s.height=h+'px';if(s.left!==l+'px')s.left=l+'px';if(s.top!==t+'px')s.top=t+'px';if(s.position!=='absolute')s.position='absolute'};window.__fitInit=function(){window.__fit();addEventListener('resize',window.__fit);const c=document.querySelector('canvas');if(c)new MutationObserver(window.__fit).observe(c,{attributes:true,attributeFilter:['style','width','height']});if(window.ResizeObserver)new ResizeObserver(window.__fit).observe(document.documentElement)};window.srcImg=null;window.publishPath=function(pts,o){o=o||{};try{var a=[];for(var i=0;i<pts.length&&i<4000;i++){var q=pts[i],x,y,z;if(Array.isArray(q)){x=q[0];y=q[1];z=q[2]||0}else{x=q.x;y=q.y;z=q.z||0}if(!isFinite(x)||!isFinite(y)||!isFinite(z))continue;a.push(+x.toFixed(2),+y.toFixed(2),+z.toFixed(2))}var m={n0ise:true,type:'path',pts:a,w:(typeof width==='number'?width:700),h:(typeof height==='number'?height:700),name:String(o.name||'Path').slice(0,40),closed:!!o.closed},k=JSON.stringify(m);if(k===window.__ppk)return;window.__ppk=k;window.__ppm=m;if(window.__ppt)return;window.__ppt=setTimeout(function(){window.__ppt=0;parent.postMessage(window.__ppm,'*')},250)}catch(e){}};window.__gid=0;window.__pm={};window.__pmt=0;window.__pmk='';window.publishMesh=function(name,geom,o){if(typeof name!=='string'){o=geom;geom=name;name=(o&&o.name)||'sketch'}o=o||{};if(!geom||!geom.vertices||!geom.faces)throw new Error('publishMesh(name, geometry): give it a p5.Geometry, for example from buildGeometry(() => { ... }).');window.__pm[name]={g:geom,o:o};if(window.__pmt)return;window.__pmt=setTimeout(function(){window.__pmt=0;var ms=[],u=0.01,tot=0;for(var n in window.__pm){var e=window.__pm[n],g=e.g,uu=e.o.unit||u,V=g.vertices,F=g.faces,pos=[],idx=[];for(var i=0;i<V.length;i++){var q=V[i];var x=Array.isArray(q)?q[0]:q.x,y=Array.isArray(q)?q[1]:q.y,z=Array.isArray(q)?(q[2]||0):(q.z||0);pos.push(Math.round(x*uu*1e6)/1e6,Math.round(-y*uu*1e6)/1e6,Math.round(z*uu*1e6)/1e6)}for(i=0;i<F.length;i++){var f=F[i];for(var k=1;k+1<f.length;k++)idx.push(f[0],f[k+1],f[k])}tot+=idx.length;var m={name:n,positions:pos,indices:idx};var c=e.o.color||e.o.fill;if(typeof c==='string')m.color=c;ms.push(m)}if(!ms.length)return;var key=ms.map(function(m){var s=0;for(var i=0;i<m.positions.length;i+=7)s+=m.positions[i]*(i+1);return m.name+':'+m.positions.length+':'+m.indices.length+':'+s.toFixed(3)}).join('|');if(key===window.__pmk)return;window.__pmk=key;parent.postMessage({n0ise:true,type:'mesh',meshes:ms},'*')},400)};window.buildModelParts=function(script,o){o=o||{};var K=window.N0Kit;if(!K)throw new Error('buildModel is not available: the model kit did not load. Press Run code again.');var r=K.evaluate(String(script),{meshes:o.meshes});if(!r.ok){var e=r.errors[0];throw new Error('buildModel: line '+e.line+': '+e.message+(e.hint?' '+e.hint:''))}return K.fromResult(r,{unit:o.unit}).map(function(p){var g=new p5.Geometry();g.gid='n0m'+(++window.__gid);for(var i=0;i<p.positions.length;i+=3)g.vertices.push(createVector(p.positions[i],p.positions[i+1],p.positions[i+2]));for(i=0;i<p.indices.length;i+=3)g.faces.push([p.indices[i],p.indices[i+1],p.indices[i+2]]);g.computeNormals();return {name:p.name,color:p.color,geometry:g}})};window.buildModel=function(script,o){var parts=window.buildModelParts(script,o),g=new p5.Geometry();g.gid='n0m'+(++window.__gid);parts.forEach(function(p){var b=g.vertices.length;p.geometry.vertices.forEach(function(v){g.vertices.push(v.copy())});p.geometry.faces.forEach(function(f){g.faces.push([f[0]+b,f[1]+b,f[2]+b])})});g.computeNormals();return g};window.rgbc=function(c){return color('rgb('+c[0]+','+c[1]+','+c[2]+')')};window.lum=function(u,v){const c=window.px(u,v);if(c)return (0.3*c[0]+0.59*c[1]+0.11*c[2])/255;return 0.5+0.5*Math.sin(Math.hypot(u-0.5,v-0.5)*14-(typeof frameCount==='number'?frameCount:0)*0.03)};window.px=function(u,v){const im=window.srcImg;if(!im||!im.width)return null;if(!im._p){im.loadPixels();im._p=1}const x=Math.min(im.width-1,Math.max(0,Math.floor(u*im.width))),y=Math.min(im.height-1,Math.max(0,Math.floor(v*im.height))),i=(y*im.width+x)*4;return [im.pixels[i],im.pixels[i+1],im.pixels[i+2]]};window.onerror=(message,src,line)=>parent.postMessage({n0ise:true,type:'error',message:String(message),line:line||0},'*');window.addEventListener('unhandledrejection',ev=>{const r=ev.reason,t=String((r&&r.stack)||r),m=t.split('srcdoc:')[1];parent.postMessage({n0ise:true,type:'error',message:String((r&&r.message)||r),line:m?parseInt(m,10):0},'*')});window.addEventListener('message',e=>{if(e.data.type==='params')params=e.data.params;if(e.data.type==='pause'){if(typeof noLoop==='function'&&typeof loop==='function'){e.data.paused?noLoop():loop()}}if(e.data.type==='seed'){randomSeed(e.data.seed);noiseSeed(e.data.seed)}if(e.data.type==='camera'&&e.data.bitmap){const b=e.data.bitmap;let im=window.__cam;if(!im||im.width!==b.width||im.height!==b.height){if(typeof createImage!=='function'){b.close();return}im=window.__cam=createImage(b.width,b.height)}im.drawingContext.drawImage(b,0,0,im.width,im.height);b.close();im.loadPixels();im._p=1;window.srcImg=im;return}if(e.data.type==='grab'){const c=document.querySelector('canvas');requestAnimationFrame(()=>{if(c&&c.width)createImageBitmap(c).then(b=>parent.postMessage({n0ise:true,type:'frame',bitmap:b},'*',[b])).catch(()=>{})});return}if(e.data.type==='photo'){window.srcImg=null;if(e.data.url)loadImage(e.data.url,i=>{window.srcImg=i})}if(e.data.type==='export'){const c=document.querySelector('canvas');const bad=m=>parent.postMessage({n0ise:true,type:'exporterror',to:e.data.to,request:e.data.request,message:m},'*');if(!c||!c.width||!c.height){bad('This sketch has not drawn a canvas yet.');return}try{if(e.data.to==='thumb'){parent.postMessage({n0ise:true,type:'image',to:'thumb',data:c.toDataURL('image/png')},'*')}else{c.toBlob(blob=>{if(!blob){bad('The canvas could not be encoded as PNG. Try a smaller canvas.');return}parent.postMessage({n0ise:true,type:'image',to:e.data.to,blob,request:e.data.request},'*')},'image/png')}}catch(err){bad(/tainted|security/i.test(String(err))?'The picture comes from another site, so the browser will not let it be saved. Load the photo from your device instead.':'The canvas could not be read: '+(err.message||err))}}});<\/script><script>${window.labRecordSandbox?'('+window.labRecordSandbox.toString()+')();':''}/*N0*/${code}\n<\/script><script>try{const userSetup=window.setup;window.setup=function(){window.__seed(sketchSeed);if(${!!D}){(${D?LC.setupAtSize.toString():'function(){}'})(${D?D.w:0},${D?D.h:0},userSetup)}else if(typeof userSetup==='function')userSetup();window.__seed(sketchSeed);window.__fitInit();parent.postMessage({n0ise:true,type:'ready'},'*')};}catch(e){parent.postMessage({n0ise:true,type:'error',message:e.stack||String(e),line:(()=>{const m=String(e.stack).split('srcdoc:')[1];return m?parseInt(m,10):0})()},'*')}<\/script>`;lineOff=(boot.slice(0,boot.indexOf('/*N0*/')).match(/\n/g)||[]).length;$('preview').srcdoc=boot}
/* generated families (src/lab-sketches-more.js): each keeps its own group in the sketch menu */
const MORE=window.labMoreSketches||{presets:{},labels:{},groups:[]};Object.assign(presets,MORE.presets);const MOREKEYS=new Set(Object.keys(MORE.labels));PHOTO.push(...Object.keys(MORE.labels).filter(k=>/· photo/.test(MORE.labels[k])&&!PHOTO.includes(k)));
function fillPresets(){const sel=$('preset'),opt=k=>'<option value="'+k+'">'+(LABELS[k]||MORE.labels[k])+'</option>',keys=Object.keys(LABELS).filter(k=>!MOREKEYS.has(k)),ph=keys.filter(k=>/· photo/.test(LABELS[k])||PHOTO.includes(k)),pl=keys.filter(k=>!ph.includes(k)),first=['flow','orbit','grid'];sel.innerHTML='<optgroup label="Studies">'+first.map(opt).join('')+'</optgroup><optgroup label="Patterns and motion">'+pl.filter(k=>!first.includes(k)).map(opt).join('')+'</optgroup><optgroup label="Photo in">'+ph.map(opt).join('')+'</optgroup>'+MORE.groups.map(([g,ks])=>'<optgroup label="'+g+' · '+ks.length+'">'+ks.map(opt).join('')+'</optgroup>').join('');}
/* photo sketches always have a picture: a built-in sample until you load your own */
function samplePhotoURL(){const c=document.createElement('canvas');c.width=900;c.height=1100;const g=c.getContext('2d');let gr=g.createLinearGradient(0,0,0,1100);gr.addColorStop(0,'#1c2a5a');gr.addColorStop(.45,'#c8576b');gr.addColorStop(.7,'#f2a65a');gr.addColorStop(1,'#2a1b2e');g.fillStyle=gr;g.fillRect(0,0,900,1100);
  const sun=g.createRadialGradient(450,640,10,450,640,230);sun.addColorStop(0,'#fff4d6');sun.addColorStop(.5,'#ffd08a');sun.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=sun;g.beginPath();g.arc(450,640,230,0,7);g.fill();
  g.fillStyle='#120d1c';g.beginPath();g.moveTo(0,820);for(let x=0;x<=900;x+=30)g.lineTo(x,820-Math.abs(Math.sin(x*.011))*190-Math.sin(x*.05)*18);g.lineTo(900,1100);g.lineTo(0,1100);g.fill();
  g.fillStyle='#0b0814';g.beginPath();g.moveTo(0,960);for(let x=0;x<=900;x+=30)g.lineTo(x,960-Math.abs(Math.sin(x*.017+1))*120);g.lineTo(900,1100);g.lineTo(0,1100);g.fill();return c.toDataURL('image/jpeg',.9)}
let photoSample=false;
function load(name){if(name!==current&&window.labShader&&labShader.is(presets[name])){specs=specs.slice(0,BASE);for(const k of Object.keys(params))if(!specs.some(s=>s[0]===k))delete params[k];const c=labShader.palette(presets[name]);if(c)Object.assign(params,c);controls()}current=name;$('preset').value=name;$('code').value=presets[name];if(PHOTO.includes(name)&&!photoURL){photoURL=samplePhotoURL();photoSample=true}run();if(photoSample&&PHOTO.includes(name))setTimeout(()=>{$('status').textContent='Sample photo · open Params > Load photo to use yours'},1200)}
$('run').onclick=run;$('reset').onclick=()=>load(current);$('preset').onchange=e=>load(e.target.value);if($('newshader'))$('newshader').onclick=()=>{$('code').value='// Write GLSL. p is centred and 1 tall.\nuniform float zoom; // 1 to 12, 5\n\nvec3 paint(vec2 p) {\n  float d = length(p) * zoom - time * speed;\n  return hsb(hue + d * 40., sat, bright) * smoothstep(-.2, .2, sin(d * 3. + fbm(p * scale + time * .2) * 6.));\n}\n';current='shader';run();document.querySelector('[data-lm-set=code],#lmCode')?.click()};$('new').onclick=()=>{$('code').value='function setup() {\n  createCanvas(700, 700);\n}\n\nfunction draw() {\n  background(10);\n  // Your next experiment starts here.\n}\n';run()};$('pause').onclick=()=>{paused=!paused;send({type:'pause',paused});setPauseUI()};$('seed').onclick=()=>{$('seedv').value=rndSeed();run()};$('seedv').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run()}});$('random').onclick=()=>{for(const [k,min,max,step] of specs)params[k]=Number((Math.round((min+Math.random()*(max-min))/step)*step).toFixed(2));controls();send({type:'params',params})};$('save').onclick=()=>{localStorage.setItem('n0ise-lab-sketch',JSON.stringify({code:$('code').value,params,seed,canvas:{...cv}}));$('status').textContent='Saved in this browser'};$('duplicate').onclick=()=>{const stamp='// REMIX '+new Date().toLocaleString()+'\n';$('code').value=stamp+$('code').value;$('code').focus()};let exportSequence=0,pendingExport=0,exportTimer;
const sendExport=to=>{
  const request=pendingExport=++exportSequence;clearTimeout(exportTimer);
  $('status').textContent='Preparing PNG…';
  exportTimer=setTimeout(()=>{if(pendingExport===request)$('status').textContent='Still waiting for the sketch. You can wait, or press Run and export again.';},8000);
  send({type:'export',to,request});
};$('export').onclick=()=>sendExport();$('tofx').onclick=()=>sendExport('fx');$('totex3d').onclick=()=>sendExport('tex3d');$('tostudio').onclick=()=>sendExport('studio');document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){if(e.defaultPrevented)return;e.preventDefault();if(vectorLab?.active)vectorLab.applySource();else run()}});window.addEventListener('message',e=>{if(e.source!==$('preview').contentWindow||!e.data?.n0ise)return;if(['image','exporterror'].includes(e.data.type)&&e.data.to!=='thumb'){if(!pendingExport||e.data.request!==pendingExport)return;clearTimeout(exportTimer);pendingExport=0}if(e.data.type==='exporterror'&&e.data.to==='thumb')return;if(e.data.type==='exporterror'){$('status').textContent=e.data.message;return}if(e.data.type==='image'&&e.data.to==='thumb'){dispatchEvent(new CustomEvent('lab-thumb',{detail:e.data.data}));return}if(e.data.type==='ready')dispatchEvent(new CustomEvent('lab-ready'));if(e.data.type==='size'&&e.data.w>0&&e.data.h>0){frameAR=e.data.w/e.data.h;fitStage()}if(e.data.type==='ready'){$('status').textContent='● LIVE · seed '+seed+' / '+(LC?LC.labelFor(cv):'sketch size');if(photoURL)send({type:'photo',url:photoURL});if(vectorLab?.active&&!paused)send({type:'pause',paused:true})}if(['video','recframes','recprogress','recerror','reccanceled'].includes(e.data.type)){handleRecording(e.data);return}if(e.data.type==='error'){let msg=e.data.message;if(/n0-shader/.test(msg))return;const gl=/^GLSL line (\d+): /.exec(msg),k=gl?+gl[1]:e.data.line?e.data.line-lineOff:0;if(gl)msg=msg.slice(gl[0].length);if(ED&&k>=1&&k<=ED.lines()){ED.setError(k);msg='Line '+k+': '+String(msg).split('\n')[0]}$('error').textContent=msg;$('status').textContent='Sketch error'}if(e.data.type==='image'&&e.data.to==='tex3d'){Promise.all([import('./handoff.js'),e.data.blob]).then(async([h,b])=>{await h.put(b,{from:'lab',texture:true,name:'Lab frame'},'lab-texture');$('status').textContent='Sent to 3D. In Material > Lab picture, choose where it goes.';window.open('3d.html#from=labtex','n0ise-3d');}).catch(()=>{$('status').textContent='Could not send it. Download a PNG instead.'});return}if(e.data.type==='image'&&['fx','studio'].includes(e.data.to)){/* hand the frame to Effects through the shared one-shot store; nothing is uploaded */
const destination=e.data.to==='studio'?'studio':'effects';const page=destination==='studio'?'studio-app.html':'effects.html';$('status').textContent='Opening in '+(destination==='studio'?'Studio':'Effects')+'…';Promise.all([import('./handoff.js'),e.data.blob]).then(async([h,b])=>{await h.put(b,{from:'lab'});try{const hub=await import('./hub.js');await hub.record({tool:'lab',name:(document.querySelector('#preset')||{}).value||'Sketch',layers:[{name:'p5 sketch',kind:'p5'}],blob:b,to:destination});}catch(e){}}).then(()=>{location.href=page+'#from=lab'}).catch(()=>{$('status').textContent='Could not send it. Download a PNG and open it in the destination workspace.'});return}if(e.data.type==='image'){const a=document.createElement('a');const u=URL.createObjectURL(e.data.blob);a.href=u;a.download='n0ise-lab-'+Date.now()+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);$('status').textContent='PNG download started'}});
{const m=location.hash.match(/seed=(\d+)/);if(m)$('seedv').value=m[1]}
try{const saved=JSON.parse(localStorage.getItem('n0ise-lab-sketch'));if(saved?.code){$('code').value=saved.code;params={...params,...saved.params};if(saved.seed!=null&&!/seed=\d+/.test(location.hash))$('seedv').value=saved.seed}else $('code').value=presets.flow}catch{$('code').value=presets.flow}controls();run();

/* ---- more ways to edit ---- */
fillPresets();

/* ---- look gallery: every sketch in the registry, grouped, one tap to load ---- */
function buildLooks(){const sel=$('preset'),box=$('looks');box.innerHTML='';let n=0;
for(const g of sel.querySelectorAll('optgroup')){const h=document.createElement('div');h.className='looks-h';h.textContent=g.label;const row=document.createElement('div');row.className='looks-row';
for(const o of g.children){n++;const b=document.createElement('button');b.type='button';b.className='look';b.dataset.k=o.value;b.textContent=o.textContent.replace(/ · photo$/,'');b.onclick=()=>{load(o.value);markLook()};row.append(b)}box.append(h,row)}
$('look-count').textContent=n;markLook()}
function markLook(){document.querySelectorAll('#looks .look').forEach(b=>{const on=b.dataset.k===$('preset').value;b.setAttribute('aria-pressed',on);b.classList.toggle('on',on)})}
buildLooks();
{const want=new URLSearchParams(location.search).get('sketch');if(want&&presets[want])setTimeout(()=>{load(want);markLook()},0)}

/* ---- Paste code: replaces the source, keeps the old code recoverable, never runs it ---- */
{let prev=null;const rb=$('restorecode');
function replaceCode(t){if(!t||!t.trim()){$('status').textContent='Nothing to paste';return}prev=$('code').value;$('code').value=t;rb.hidden=false;$('status').textContent='Code replaced · press Run to try it';try{localStorage.setItem('n0ise-lab-dirty','1')}catch{}}
$('pastecode').onclick=async()=>{try{replaceCode(await navigator.clipboard.readText())}catch{const d=$('pastedlg');$('pastearea').value='';d.showModal();$('pastearea').focus()}};
$('pasteok').onclick=()=>{const t=$('pastearea').value;$('pastedlg').close();replaceCode(t)};$('pastecancel').onclick=()=>$('pastedlg').close();
rb.onclick=()=>{if(prev==null)return;const cur=$('code').value;$('code').value=prev;prev=cur;$('status').textContent='Previous code restored'}}
const MOODS={Ember:[18,85],Ocean:[205,70],Forest:[135,55],Violet:[270,55],Rose:[340,70],Gold:[45,80],Mono:[0,0]};
for(const [n,[h,sa]] of Object.entries(MOODS)){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{params.hue=h;params.sat=sa;controls();send({type:'params',params})};$('moods').append(b)}
import('./lab-canvas.js').then(m=>{LC=m;try{const sv=JSON.parse(localStorage.getItem('n0ise-lab-canvas')||'null');if(sv)cv=m.normalize(sv);else if(matchMedia('(max-width:700px) and (orientation:portrait)').matches)cv=m.normalize({ratio:'4:5',w:560,h:700})}catch(e){}const host=$('canvas-size-host');window.__labCanvas=m.mountCanvasControls(host,{get:()=>cv,set:v=>{cv=v;try{localStorage.setItem('n0ise-lab-canvas',JSON.stringify(cv))}catch(e){}},onChange:()=>run()});if(m.dimsFor(cv))run()});
$('photo').onclick=()=>$('photof').click();
$('photof').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,900/Math.max(im.width,im.height));c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);photoSample=false;photoURL=c.toDataURL('image/jpeg',.9);send({type:'photo',url:photoURL});if(!PHOTO.includes(current))$('status').textContent='Photo loaded. Pick a Photo sketch to use it.';else $('status').textContent='Photo loaded'};im.src=r.result};r.readAsDataURL(f);e.target.value=''};
$('unphoto').onclick=()=>{photoSample=false;photoURL='';send({type:'photo',url:''});$('status').textContent='Photo cleared'};
$('cadd').onclick=()=>{const n=($('cname').value||'').trim().replace(/[^a-zA-Z0-9_]/g,'');if(!n||specs.some(q=>q[0]===n)){$('status').textContent=n?'That slider already exists':'Give the slider a name first';return}specs.push([n,0,100,1,50]);params[n]=50;$('cname').value='';controls();send({type:'params',params});$('status').textContent='Use params.'+n+' in your code'};
$('rec').onclick=()=>{if(recRequest){cancelRecording();return}if(vectorLab?.active){$('status').textContent='Switch to the live sketch to record video.';return}if(!window.labRecordSandbox){$('status').textContent='Video recorder could not load. Reload Lab and try again.';return}
  recRequest=++recSerial;recLabel('Cancel recording');$('rec').title='Cancel recording without saving';$('status').textContent='Preparing live recording…';
  recTimeout=setTimeout(()=>{cancelRecording();$('status').textContent='Recording timed out. Try a smaller canvas.'},30000);send({type:'rec',request:recRequest})};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);$('status').textContent='Code copied'}catch{$('code').select();$('status').textContent='Press copy on your keyboard'}};
$('dl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('code').value],{type:'text/javascript'}));a.download='sketch-'+current+'.js';a.click()};
const SL='n0ise-lab-slots',slotsGet=()=>{try{return JSON.parse(localStorage.getItem(SL))||{}}catch{return{}}};
function fillSlots(){const o=slotsGet();$('slots').innerHTML='<option value="">MY SKETCHES</option>'+Object.keys(o).map(k=>'<option>'+k.replace(/</g,'&lt;')+'</option>').join('')}
$('saveas').onclick=()=>{const n=(prompt('Name this sketch')||'').trim().slice(0,30);if(!n)return;const o=slotsGet();o[n]={code:$('code').value,params,specs,aspect,canvas:{...cv},seed};localStorage.setItem(SL,JSON.stringify(o));fillSlots();$('slots').value=n;$('status').textContent='Saved as '+n};
$('slots').onchange=e=>{const v=slotsGet()[e.target.value];if(!v)return;specs=v.specs||specs;params={...params,...v.params};if(LC){cv=v.canvas?LC.normalize(v.canvas):LC.fromLegacyAspect(v.aspect);try{localStorage.setItem('n0ise-lab-canvas',JSON.stringify(cv))}catch(e){}window.__labCanvas&&window.__labCanvas.paint()}if(v.seed!=null)$('seedv').value=v.seed;$('code').value=v.code;controls();run()};
fillSlots();fitStage();
/* a proper code editor when it can load; the plain textarea stays as the fallback */
const editorReady=import('../assets/labeditor.js?v=1').then(m=>{
  const ta=$('code'),host=document.createElement('div');host.className='cmhost';ta.before(host);
  ED=m.createEditor(host,{doc:ta.value,onRun:()=>vectorLab?.active?vectorLab.applySource():run()});
  Object.defineProperty(ta,'value',{get:()=>ED.get(),set:v=>ED.set(v),configurable:true});ta.select=()=>ED.selectAll();ta.focus=()=>ED.focus();ta.hidden=true;window.__ED=ED;return ED;
}).catch(()=>{$('status').textContent='Using the plain editor (the code editor could not load)';return null;});
Promise.all([editorReady,import('./lab-vector.js')]).then(([editor,module])=>{
  vectorLab=module.mountVectorLab({editor,applyPause:on=>{
    if(on)cancelRecording();if(!paused)send({type:'pause',paused:on});
  }});
}).catch(e=>{$('status').textContent='Vector Lab could not load: '+e.message});
$('modeForm').addEventListener('click',async()=>{cancelRecording();const b=$('modeForm');b.disabled=true;try{const m=await import('../assets/labform.js?v=1');await m.openFormLab();}catch(e){$('status').textContent='3D object mode couldn’t load: '+(e.message||e);}b.disabled=false;});
try{if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});}catch{}

/* Phones: Play keeps the preview fixed with a tray that scrolls on its own; Code is a separate mode. Wide screens show everything, so the toggle is hidden there (ui/lab.css). */
(()=>{const lab=document.getElementById('lab'),box=document.getElementById('labPlay');if(!lab||!box)return;
  box.addEventListener('click',e=>{const b=e.target.closest('button[data-lm]');if(!b)return;lab.dataset.lm=b.dataset.lm;for(const x of box.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));});})();
