// Periodic torus frame. The surface normal is perpendicular to the path
// tangent everywhere, so integer twists meet without a seam at the last ring.
import {gridMesh} from './shapes.js';
import {mergeMeshes, cross, norm} from './geom.js';
import {LibError} from './lib.js';

export function filament(limit, R, orbit, wire, p, q, strands, spread, turns, steps, sides, phase) {
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  if (!(R > orbit && orbit > 0 && wire > 0 && p >= 1 && q !== 0 &&
        gcd(p,Math.abs(q)) === 1 && strands >= 1 && strands <= 64 && spread >= 0 &&
        sides >= 3 && steps >= 4*Math.max(p,Math.abs(q),Math.abs(turns)) &&
        [R,orbit,wire,spread,phase].every(Number.isFinite) &&
        [p,q,strands,turns,steps,sides].every(Number.isSafeInteger)))
    throw new LibError('filament needs R > orbit > 0, positive wire, coprime windings (p positive, q nonzero), 1–64 strands, ≥3 sides and ≥4 steps per turn.');
  if (strands > 1 && spread*Math.sin(Math.PI/strands) <= wire)
    throw new LibError('Increase spread or reduce wire so adjacent strands have room.');
  if (2*steps*strands*sides > limit)
    throw new LibError('Filament exceeds the triangle budget. Reduce steps, strands or sides.');
  const tau = 2*Math.PI;
  const frames = Array.from({length:steps}, (_,i) => {
    const t = i*tau/steps, a = p*t, b = q*t;
    const x = Math.cos(a), z = Math.sin(a), c = Math.cos(b), s = Math.sin(b);
    const r = R + orbit*c, dr = -orbit*q*s;
    const N = [x*c,s,z*c], T = [dr*x-p*r*z,orbit*q*c,dr*z+p*r*x];
    return {center:[r*x,orbit*s,r*z], N, B:norm(cross(T,N)), angle:turns*t+phase*tau/360};
  });
  const meshes = Array.from({length:strands}, (_,k) => {
    const rings = frames.map(({center,N,B,angle}) => {
      const a = angle + tau*k/strands;
      return Array.from({length:sides}, (_,j) => {
        const b = tau*j/sides;
        const u = spread*Math.cos(a)+wire*Math.cos(b), v = spread*Math.sin(a)+wire*Math.sin(b);
        return center.map((x,d) => x+u*N[d]+v*B[d]);
      });
    });
    return gridMesh(rings,{closedI:true});
  });
  return mergeMeshes(meshes);
}
