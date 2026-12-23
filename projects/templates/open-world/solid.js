const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* circle (x,z,r) against an oriented box {c,h,q} from the entity registry; null if clear or at another height */
export function boxPush(x, z, r, b, y) {
  if (y > b.c[1] + b.h[1] - 0.35 || y + 1.7 < b.c[1] - b.h[1]) return null;   // a floor slab under the feet is ground, not a wall
  const [qx, qy, qz, qw] = b.q, yaw = Math.atan2(2 * (qw * qy + qx * qz), 1 - 2 * (qy * qy + qx * qx)), c = Math.cos(yaw), s = Math.sin(yaw), dx = x - b.c[0], dz = z - b.c[2];
  const lx = dx * c - dz * s, lz = dx * s + dz * c, px = clamp(lx, -b.h[0], b.h[0]), pz = clamp(lz, -b.h[2], b.h[2]); let ox = lx - px, oz = lz - pz, d = Math.hypot(ox, oz);
  if (d >= r) return null;
  if (d < 1e-6) { const ex = b.h[0] - Math.abs(lx), ez = b.h[2] - Math.abs(lz); if (ex < ez) { ox = Math.sign(lx || 1); oz = 0; d = -ex; } else { ox = 0; oz = Math.sign(lz || 1); d = -ez; } } else { ox /= d; oz /= d; }
  const push = r - d, nlx = lx + ox * push, nlz = lz + oz * push; return { x: b.c[0] + nlx * c + nlz * s, z: b.c[2] - nlx * s + nlz * c };
}
