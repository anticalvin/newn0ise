// Physical surface detail for both Model and the headless CLI. These return real
// indexed meshes, not normal maps, so the results survive STL/GLB and close-up views.
import { triCount, triNormal, dot } from './geom.js';
import { LibError } from './lib.js';
import { buildBVH, closestDist, rayFirst } from './bvh.js';
import { makeCloth, stepCloth, maxStretch, FIXED } from '../cloth-sim.js';

const sq = x => x * x;
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const vector = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
const reject = (op, why, hint = '') => { throw new LibError(op + '(): ' + why, hint); };
const noop = () => {};
const edgeKey = (a, b) => a < b ? a * 4294967296 + b : b * 4294967296 + a;

function capsules(points, radius) {
  if (!Array.isArray(points) || !points.length || points.length > 128 || points.some(p => !vector(p, 3)))
    reject('sculpt_stroke', 'supply 1 to 128 actual [x, y, z] points.');
  const seg = [];
  for (let i = 0; i < Math.max(1, points.length - 1); ++i) {
    const a = points[i], b = points[Math.min(i + 1, points.length - 1)], delta = b.map((v, k) => v - a[k]);
    seg.push({ a, delta, len2: delta.reduce((s, x) => s + x * x, 0),
      lo: a.map((v, k) => Math.min(v, b[k]) - radius), hi: a.map((v, k) => Math.max(v, b[k]) + radius) });
  }
  return seg;
}
function intersects(lo, hi, s) {
  return lo[0] <= s.hi[0] && hi[0] >= s.lo[0] && lo[1] <= s.hi[1] && hi[1] >= s.lo[1] && lo[2] <= s.hi[2] && hi[2] >= s.lo[2];
}
function dist2(x, y, z, s) {
  const [a, b, c] = s.a, [u, v, w] = s.delta, dx = x - a, dy = y - b, dz = z - c;
  const t = s.len2 ? clamp((u * dx + v * dy + w * dz) / s.len2) : 0;
  return sq(dx - t * u) + sq(dy - t * v) + sq(dz - t * w);
}

// Refine only the neighborhood of the brush. Shared edge splits are announced to
// all incident triangles, including those just outside the brush. No T-junctions.
// AABB overlap is conservative so a sparse triangle crossing the stroke is not missed.
function refineLocal(m, stamps, spacing, maxTris, check) {
  const P = Array.from(m.pos);
  let I = m.idx, M = m.mat;
  const target = sq(spacing);
  const d2 = (a, b) => sq(P[3 * a] - P[3 * b]) + sq(P[3 * a + 1] - P[3 * b + 1]) + sq(P[3 * a + 2] - P[3 * b + 2]);
  for (let pass = 0; pass <= 16; pass++) {
    check();
    const edges = new Map();
    for (let t = 0; t < I.length; t += 3) {
      if ((t & 8191) === 0) check();
      const a = I[t], b = I[t + 1], c = I[t + 2];
      if (d2(a, b) <= target && d2(b, c) <= target && d2(c, a) <= target) continue;
      const lo = [0, 1, 2].map(k => Math.min(P[a * 3 + k], P[b * 3 + k], P[c * 3 + k]));
      const hi = [0, 1, 2].map(k => Math.max(P[a * 3 + k], P[b * 3 + k], P[c * 3 + k]));
      if (!stamps.some(s => intersects(lo, hi, s))) continue;
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        if (d2(u, v) > target) edges.set(edgeKey(u, v), [u, v]);
      }
    }
    if (!edges.size) return { pos: Float64Array.from(P), idx: Uint32Array.from(I), mat: Uint16Array.from(M) };
    if (pass === 16) reject('sculpt_stroke', 'requested spacing was not reached after 16 local refinement passes.', 'Increase spacing or brush radius.');
    // Calculate exact output triangle cost before allocating the new arrays.
    let total = 0;
    for (let i = 0; i < I.length; i += 3) {
      total += 1 + Number(edges.has(edgeKey(I[i], I[i + 1]))) + Number(edges.has(edgeKey(I[i + 1], I[i + 2]))) + Number(edges.has(edgeKey(I[i + 2], I[i])));
      if (total > maxTris) reject('sculpt_stroke', 'local refinement would exceed the triangle budget.', 'Use a larger radius/spacing, shorter strokes or smaller independent model parts.');
    }
    for (const [k, [a, b]] of edges) {
      const n = P.length / 3;
      P.push((P[3 * a] + P[3 * b]) / 2, (P[3 * a + 1] + P[3 * b + 1]) / 2, (P[3 * a + 2] + P[3 * b + 2]) / 2);
      edges.set(k, n);
    }
    const T = new Uint32Array(total * 3), MT = new Uint16Array(total);
    let j = 0;
    for (let i = 0; i < I.length; i += 3) {
      const v = [I[i], I[i + 1], I[i + 2]], mids = v.map((a, k) => edges.get(edgeKey(a, v[(k + 1) % 3])));
      const count = mids.filter(x => x !== undefined).length;
      const put = (a, b, c) => { T.set([a, b, c], j * 3); MT[j++] = M[i / 3]; };
      if (count === 0) put(...v);
      else if (count === 3) {
        const [a, b, c] = mids;
        put(v[0], a, c); put(a, v[1], b); put(c, b, v[2]); put(a, b, c);
      } else if (count === 1) {
        const k = mids.findIndex(x => x !== undefined), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], h = mids[k];
        put(a, h, c); put(h, b, c);
      } else {
        const k = mids.findIndex(x => x === undefined), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], p = mids[(k + 1) % 3], q = mids[(k + 2) % 3];
        if (d2(a, p) <= d2(b, q)) { put(a, b, p); put(a, p, q); } else { put(a, b, q); put(b, p, q); }
        put(q, p, c);
      }
    }
    I = T; M = MT;
  }
}
function normals(mesh) {
  const N = new Float64Array(mesh.pos.length);
  for (let t = 0; t < triCount(mesh); ++t) {
    const n = triNormal(mesh, t, false);
    for (let i = 0; i < 3; ++i) {
      const v = mesh.idx[t * 3 + i] * 3;
      N[v] += n[0]; N[v + 1] += n[1]; N[v + 2] += n[2];
    }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l; N[i + 1] /= l; N[i + 2] /= l;
  }
  return N;
}
// The points are the actual 3-D stroke on the current mesh coordinates, not UVs.
// Radius is the support (half-width), amount is signed normal travel. A positive
// amount raises a bead/dimple; negative presses in. Crease adds rolled shoulders.
export function sculptStroke(mesh, points, radius, amount, { profile = 'smooth', facing = null, spacing = 0, maxTris = 400000, check = noop } = {}) {
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isFinite(amount) || Math.abs(amount) > radius / 2)
    reject('sculpt_stroke', 'radius must be positive and |amount| at most half the radius.', 'Make several shallow details, not one deep cut; use a boolean for actual holes.');
  if (!['smooth', 'crease'].includes(profile)) reject('sculpt_stroke', 'profile is "smooth" or "crease".');
  if (facing !== null && (!vector(facing, 3) || Math.hypot(...facing) < 1e-10)) reject('sculpt_stroke', 'facing must be a nonzero [x,y,z] direction.');
  const stamps = capsules(points, radius);
  if (!Number.isFinite(spacing) || spacing < 0 || spacing > radius / 2) reject('sculpt_stroke', 'spacing must be 0 (auto) or no more than half the radius.');
  if (!mesh.pos.length || !triCount(mesh)) reject('sculpt_stroke', 'the surface is empty.');
  if (!amount) return mesh;
  const m = refineLocal(mesh, stamps, spacing || radius / 4, maxTris, check), N = normals(m), pos = new Float64Array(m.pos);
  const direction = facing && facing.map(x => x / Math.hypot(...facing)), r2 = radius * radius;
  let changed = 0, collisionTree = null;
  for (let i = 0; i < pos.length; i += 3) {
    if (i % 12288 === 0) check();
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    let best = r2;
    for (const s of stamps) {
      if (x < s.lo[0] || x > s.hi[0] || y < s.lo[1] || y > s.hi[1] || z < s.lo[2] || z > s.hi[2]) continue;
      best = Math.min(best, dist2(x, y, z, s));
    }
    if (best >= r2) continue;
    const n = [N[i], N[i + 1], N[i + 2]];
    const gate = direction ? smooth((dot(n, direction) - .15) / .45) : 1;
    const q = best / r2, strength = amount * sq(1 - q) * (profile === 'crease' ? 1 - 4 * q : 1) * gate;
    if (Math.abs(strength) <= radius * 1e-8) continue;
    if (strength < 0) {
      // A depth probe keeps an inward stroke from directly drilling through the
      // original opposing surface. It is conservative, not a global CSG test.
      const eps = Math.max(1e-8, radius * 1e-6);
      const dir = n.map(v => -v), origin = [x+eps*dir[0], y+eps*dir[1], z+eps*dir[2]];
      collisionTree ??= buildBVH(m);
      if (rayFirst(collisionTree, origin, dir, Math.abs(strength)))
        reject('sculpt_stroke', 'the requested depth reaches the opposite surface.', 'Reduce depth or increase real wall thickness.');
    }
    pos[i] += n[0] * strength; pos[i + 1] += n[1] * strength; pos[i + 2] += n[2] * strength; changed++;
  }
  if (!changed) reject('sculpt_stroke', 'no surface was hit by this brush.', 'Put points on the actual mesh and check facing/radius in a clay or section view.');
  // Reject locally folded/reversed triangles instead of silently producing a
  // broken mesh. This is not a global self-intersection or thickness test.
  const out = { ...m, pos };
  for (let t = 0; t < triCount(out); ++t) {
    if (t % 4096 === 0) check();
    const a = triNormal(m, t, false), b = triNormal(out, t, false);
    if (!b.every(Number.isFinite) || !(Math.hypot(...b) > 0) || dot(a, b) <= Math.hypot(...a)**2 * 1e-8)
      reject('sculpt_stroke', 'deformation would collapse or turn a triangle inside out.', 'Lower |amount|, especially on a thin wall or a sharp edge.');
  }
  return out;
}

// Reuse the character secondary-motion cloth constraint solver for an EDITABLE
// static model bake. Simulation starts from a horizontal grid, not a hardcoded
// wrinkled surface. Fixed timestep and no clock-based cutoff: deterministic on
// the same runtime. This is a prop drape (not a general cloth/self-collision solver).
export function drapeSheet(w, d, height, { nx = 28, nz = 28, steps = 180, floor = 0, pin = 'none', spheres = [], bend = .0002, gravity = -9.81, margin = .002, maxTris = 400000, check = noop } = {}) {
  if (![w, d, height, floor, bend, gravity, margin].every(Number.isFinite) || w <= 0 || d <= 0 || height < floor + margin || margin < 0 || bend < 0 || bend > .02 || gravity > 0)
    reject('drape_sheet', 'positive width/depth, initial height above floor, nonnegative margin and bend (0..0.02), and nonpositive gravity required.');
  if (![nx, nz, steps].every(Number.isInteger) || nx < 2 || nz < 2 || (nx+1)*(nz+1) > 4225 || steps < 1 || steps > 360)
    reject('drape_sheet', 'use at least 2 squares per side, at most 4,225 nodes and 1..360 fixed steps.');
  if (!['none', 'north', 'south', 'east', 'west', 'corners'].includes(pin))
    reject('drape_sheet', 'pin is "none", "north", "south", "east", "west" or "corners".');
  if (!Array.isArray(spheres) || spheres.length > 12 || spheres.some(s => !vector(s, 4) || s[3] <= 0 || s[1] - s[3] < floor || s[1] + s[3] + margin > height))
    reject('drape_sheet', 'each sphere is [x,y,z,radius], initially below the sheet and not crossing the floor; at most 12.');
  if (nx * nz * 2 > maxTris) reject('drape_sheet', 'the mesh would exceed the triangle budget.');
  // Collider constraints are solved separately; overlapping spheres could pull the
  // same node into the other's interior. Reject instead of pretending that works.
  for (let i = 0; i < spheres.length; ++i) for (let j = i + 1; j < spheres.length; ++j)
    if (Math.hypot(spheres[i][0]-spheres[j][0], spheres[i][1]-spheres[j][1], spheres[i][2]-spheres[j][2]) < spheres[i][3]+spheres[j][3]+2*margin)
      reject('drape_sheet', 'sphere supports (including margins) may not overlap.');
  const n = (nx+1)*(nz+1), pos = new Float32Array(n*3), pins = new Float32Array(n), idx = [];
  for (let j = 0; j <= nz; ++j) for (let i = 0; i <= nx; ++i) {
    const v = j*(nx+1)+i;
    pos[3*v] = w * (i/nx-.5); pos[3*v+1] = height; pos[3*v+2] = d * (j/nz-.5);
    pins[v] = Number(pin === 'north' && j === 0 || pin === 'south' && j === nz || pin === 'west' && i === 0 || pin === 'east' && i === nx || pin === 'corners' && (i === 0 || i === nx) && (j === 0 || j === nz));
    if (i === nx || j === nz) continue;
    const e = v + 1, s = v + nx + 1;
    idx.push(v, s, e, e, s, s + 1); // up is +Y
  }
  const triangles = Uint32Array.from(idx), sim = makeCloth({ positions: pos, triangles, pin:pins }, { bend, gravity, margin, iters: 6, damping:.085 });
  for (let step = 0; step < steps; ++step) {
    check();
    stepCloth(sim, pos, { spheres }, FIXED);
    if (sim.nan) reject('drape_sheet', 'cloth became non-finite; reduce resolution or adjust the supports.');
    for (let k = 0; k < n; ++k) {
      const y = 3*k+1;
      if (sim.P[y] < floor+margin) {
        sim.P[y] = floor+margin; sim.Q[y] = Math.max(sim.Q[y], floor+margin);
      }
    }
  }
  // Don't accept a grossly stretched or node-penetrating result as a successful bake.
  const strain = maxStretch(sim);
  if (!Number.isFinite(strain) || strain > .45)
    reject('drape_sheet', 'cloth did not settle without excessive stretch.', 'Try a finer grid, fewer/larger supports, or more fixed steps.');
  const tolerance = Math.max(1e-6, Math.max(w,d)*1e-6);
  for (let i = 0; i < n; ++i) {
    const [x,y,z] = sim.P.subarray(3*i,3*i+3);
    if (!Number.isFinite(x+y+z) || y < floor+margin-tolerance || spheres.some(s => Math.hypot(x-s[0], y-s[1], z-s[2]) < s[3]+margin-tolerance))
      reject('drape_sheet', 'a cloth node penetrates a support after settling.', 'Try a finer grid (higher nx/nz) and supports farther apart.');
  }
  const result = { pos: Float64Array.from(sim.P), idx: triangles, mat: new Uint16Array(triangles.length/3) };
  for (let t = 0; t < triCount(result); t++) {
    if (!(Math.hypot(...triNormal(result,t,false)) > 0)) reject('drape_sheet', 'the sheet has a collapsed triangle.');
  }
  // Node collision alone is not sufficient: a triangle chord may cross the
  // sphere between its vertices. Query the entire resulting surface as well.
  if (spheres.length) {
    const bvh = buildBVH(result);
    for (const s of spheres) {
      check();
      if (closestDist(bvh, s.slice(0,3), s[3]) < s[3] - tolerance)
        reject('drape_sheet', 'a triangle passes through a sphere between cloth nodes.', 'Increase grid resolution or margin for this support; a thin sheet still has real geometry.');
    }
  }
  return result;
}
