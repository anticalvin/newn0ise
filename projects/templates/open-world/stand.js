// How something with four wheels stands on the ground: the height under its middle and the way it leans, from the ground under each wheel. Pure (tools/stand-test.mjs).
// A wheel past the edge of a wall or a high road hangs level, as it does for the car you drive (vehicle.js).
export const BASE = 1.35, TRACK = .78, STEEP = .6;
/* rise per metre ahead and to the left, facing yaw */
export function lie(H, x, z, yaw, l = BASE, w = TRACK) {
  const s = Math.sin(yaw), c = Math.cos(yaw), h0 = H(x, z), at = (f, r) => { const h = H(x + s * f + c * r, z + c * f - s * r), d = Math.hypot(f, r); return Number.isFinite(h) && Math.abs(h - h0) <= d * 1.15 ? h : h0; }, a = at(l, w), b = at(l, -w), d = at(-l, w), e = at(-l, -w), lim = v => Math.max(-STEEP, Math.min(STEEP, v));
  return { y: (a + b + d + e) / 4, f: lim((a + b - d - e) / (4 * l)), r: lim((a + d - b - e) / (4 * w)) };
}
/* the turn that goes with it, as [x, y, z, w]: yaw first, then over the axles */
export function turn(yaw, f, r) {
  const s = Math.sin(yaw), c = Math.cos(yaw); let zx = s, zy = f, zz = c, n = Math.hypot(zx, zy, zz); zx /= n; zy /= n; zz /= n; let xx = c, xy = r, xz = -s; const d = xx * zx + xy * zy + xz * zz; xx -= d * zx; xy -= d * zy; xz -= d * zz; n = Math.hypot(xx, xy, xz); xx /= n; xy /= n; xz /= n;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, t = xx + yy + zz; let q; if (t > 0) { const k = Math.sqrt(t + 1) * 2; q = [(yz - zy) / k, (zx - xz) / k, (xy - yx) / k, k / 4]; } else if (xx > yy && xx > zz) { const k = Math.sqrt(1 + xx - yy - zz) * 2; q = [k / 4, (yx + xy) / k, (zx + xz) / k, (yz - zy) / k]; } else if (yy > zz) { const k = Math.sqrt(1 + yy - xx - zz) * 2; q = [(yx + xy) / k, k / 4, (zy + yz) / k, (zx - xz) / k]; } else { const k = Math.sqrt(1 + zz - xx - yy) * 2; q = [(zx + xz) / k, (zy + yz) / k, k / 4, (xy - yx) / k]; } return q;
}
