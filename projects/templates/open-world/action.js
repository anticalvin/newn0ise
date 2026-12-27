// Visual variation only. Magazine and shell timing remain owned by Arsenal.
export function motion(index, t) {
  const arc = Math.sin(Math.PI * t), seat = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .55) / .16)));
  const v = index % 3;
  return {
    roll: arc * (v === 0 ? .24 : v === 1 ? -.12 : .08) - seat * .09,
    lift: arc * (v === 0 ? .055 : v === 1 ? -.025 : .02) + seat * .022,
    reach: arc * (v === 0 ? -.055 : v === 1 ? .035 : -.02),
    pitch: arc * (v === 2 ? .19 : .07) - seat * .08
  };
}

export function animateParts(parts, rs, kick) {
  if (!parts) return;
  if (parts.slide) parts.slide.position.z = .04 * kick + .045 * (rs?.rack || 0);
  if (parts.pump) parts.pump.position.z = .10 * (rs?.rack || 0);
  if (parts.mag) {
    parts.mag.position.y = rs ? rs.mag.y - .16 * rs.mag.carry : 0;
    parts.mag.visible = rs?.mag.show ?? true;
  }
  if (parts.cylinder) {
    parts.cylinder.position.x = -.045 * (rs?.cyl || 0);
    parts.cylinder.rotation.y = 1.1 * (rs?.cyl || 0);
  }
}

// View-relative pursuit cue. Quantise the range to avoid rebuilding the HUD on every step.
export function pursuit(w) {
  const p = w.police;
  if (!p?.stars) return '';
  if (!p.seen) return p.met ? 'Searching · Stay hidden' : 'Reported';
  if (w.home) return 'Spotted inside';
  const me = w.walker;
  let nearest = 55, dx = 0, dz = 0, label = 'Seen';
  function track(q, name) {
    const x = q.x - me.x, z = q.z - me.z, d = Math.hypot(x,z);
    if (d < nearest) { nearest = d; dx = x; dz = z; label = name; }
  }
  for (const o of p.officers) if (o.alive && !o.in) track(o.who, 'Officer');
  for (const u of p.units) if (!u.arrived) track(u, 'Patrol');
  if (!dx && !dz) return label;
  const angle = Math.atan2(dx,dz) - w.a.cam.yaw;
  const side = Math.cos(angle) > .65 ? 'behind' : Math.cos(angle) < -.65 ? 'ahead' : Math.sin(angle) > 0 ? 'right' : 'left';
  return label + ' ' + side + ' · ' + (nearest < 5 ? 'close' : Math.round(nearest/5)*5 + ' m');
}
