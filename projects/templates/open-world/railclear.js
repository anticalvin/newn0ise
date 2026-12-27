// Where a car may stand when there is a railway about. Pure: tileAt(x, z) gives a square with its rails (decimetres in the square), ok(x, z) says whether the road goes on there.
/* how far a point is from the nearest track, up to `most` */
export function toRails(tileAt, x, z, most = 9) {
  const t = tileAt(x, z); let b = most; for (const r of t?.data?.rails || []) { const p = r.p, X = (x - t.ox) * 10, Z = (z - t.oz) * 10; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], u = Math.max(0, Math.min(1, ((X - p[i]) * dx + (Z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(X - p[i] - dx * u, Z - p[i + 1] - dz * u) / 10; if (d < b) b = d; } } return b;
}
/* the nearest spot along the road that is clear of the tracks, or null when it is fine where it is (or there is none) */
export function clearOfRails(tileAt, x, z, yaw, ok = () => true, clear = 5.5) {
  if (toRails(tileAt, x, z) >= clear) return null; for (let d = 4; d <= 60; d += 2) for (const s of [1, -1]) { const X = x + Math.sin(yaw) * d * s, Z = z + Math.cos(yaw) * d * s; if (ok(X, Z) && toRails(tileAt, X, Z) >= clear) return { x: X, z: Z }; } return null;
}
