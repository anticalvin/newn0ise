// Worked p5 sketches for the model bridge. Run one with: node tools/model.mjs --p5 <file>, or paste it into Lab. The same text lives in docs/model-gallery/sketches/.
export const P5_EXAMPLES = [
  { id: 'shell', title: 'Seashell on a plinth', about: 'A parametric spiral surface drawn with triangle strips in p5, published together with a plinth made by the model language.', sketch:
`// A seashell: a parametric surface (a spiral tube that grows each turn) drawn as triangle strips, plus a plinth built with the model language.
// p5 units are pixels (1 px = 1 cm in the 3D page), Y is down. The bridge flips it upright for you.
function setup() { createCanvas(400, 400, WEBGL); noLoop(); }

function shellGeometry() {
  return buildGeometry(() => {
    const Y0 = -11.58, turns = 4.2, U = 120, V = 28;
    fill('#e8c9a8');
    for (let i = 0; i < U; i++) {
      beginShape(TRIANGLE_STRIP);
      for (let j = 0; j <= V; j++) for (let k = 0; k < 2; k++) {
        const u = (i + k) / U, a = u * turns * TWO_PI, v = j / V * TWO_PI;
        const grow = Math.exp((1 - u) * 1.35), r = 2.2 * grow * (1 + 0.08 * Math.sin(v * 3 + u * 40));   // tube radius, with small ribs
        const R = 6.2 * grow, cx = R * Math.cos(a), cz = R * Math.sin(a);
        const x = cx + r * Math.cos(v) * Math.cos(a), z = cz + r * Math.cos(v) * Math.sin(a), y = Y0 - u * 36 + r * Math.sin(v) * 1.1;
        vertex(x, y, z);
      }
      endShape();
    }
  });
}

function draw() {
  background(20);
  const shell = shellGeometry();
  model(shell);
  publishMesh('shell', shell, { color: '#e8c9a8' });   // Y0 in the geometry lifts the shell onto the plinth; publishMesh sends the geometry as built, it ignores translate()
  // a small round plinth from the model language: buildModel runs the same evaluator the CLI uses
  const plinth = buildModel('cyl(0.45, 0.06, 48) | bevel(0.02, top_rim)');
  publishMesh('plinth', plinth, { color: '#3a3a3e' });
}
` },
];
