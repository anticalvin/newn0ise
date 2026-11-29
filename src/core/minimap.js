// Minimap drawing, shared by the race HUD and the phone's map app: a heading-up top-down view of a route and dots, drawn on any 2D canvas.
// draw(ctx, size, {center:[x,z], heading, scale (px per metre), route:[[x,z]...], closed, dots:[{x,z,c,r}], roads:[[x0,z0,x1,z1,w]...]}); heading is the world yaw that points up.
export function drawMap(ctx, size, o) {
  const s = o.scale || 1.2, cx = size / 2, cy = size * 0.62, cos = Math.cos(o.heading || 0), sin = Math.sin(o.heading || 0);
  const P = (x, z) => { const dx = x - o.center[0], dz = z - o.center[1]; return [cx + (dx * cos - dz * sin) * s, cy + (dx * sin + dz * cos) * s]; };
  ctx.clearRect(0, 0, size, size); ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(14,16,20,.82)'; ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of o.roads || []) { const a = P(r[0], r[1]), b = P(r[2], r[3]); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = Math.max(2, (r[4] || 8) * s); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  if (o.route && o.route.length > 1) { ctx.strokeStyle = 'rgba(233,223,200,.9)'; ctx.lineWidth = 3; ctx.beginPath(); o.route.forEach((p, i) => { const q = P(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); if (o.closed) ctx.closePath(); ctx.stroke();
    const f = P(o.route[0][0], o.route[0][1]); ctx.fillStyle = '#fff'; ctx.fillRect(f[0] - 5, f[1] - 2, 10, 4); if (o.next != null && o.route[o.next]) { const n = P(o.route[o.next][0], o.route[o.next][1]); ctx.strokeStyle = '#f0b86a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(n[0], n[1], 6, 0, Math.PI * 2); ctx.stroke(); } }
  for (const d of o.dots || []) { const q = P(d.x, d.z); ctx.fillStyle = d.c || '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], d.r || 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx - 5, cy + 5); ctx.lineTo(cx + 5, cy + 5); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2); ctx.stroke();
}
