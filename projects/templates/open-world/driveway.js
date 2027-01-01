// Private-yard surfacing and parked traffic share the same inferred driveway
// geometry. Keep the surface strip separate from its access reservation: the
// strip stops at the pavement, the access remains clear through the parking bay.
export const DRIVE_HALF = 1.4;

// Return the innermost boundary of the first street obstacle (signed station
// from the gate, positive into the yard). Check the complete width, not just
// the centre of a skew driveway. Work from the yard outward so a corner or
// a second road cannot produce a detached piece beyond an obstruction.
export function driveStart({x,z,e,r,out}, blocked) {
  const end = Math.min(r, 9), nx = -e[1], nz = e[0];
  const clear = d => {
    for (let i = -4; i <= 4; i++) {
      const s = i * DRIVE_HALF / 4;
      if (blocked(x + e[0] * d + nx * s, z + e[1] * d + nz * s)) return false;
    }
    return true;
  };
  if (!clear(end)) return null;
  let last = end;
  for (let d = end - .15; d > -out; d -= .15) {
    if (!clear(d)) {
      let lo = d, hi = last;
      for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; if (clear(mid)) hi = mid; else lo = mid; }
      return Math.min(end, hi + .07);
    }
    last = d;
  }
  return clear(-out) ? -out : last;
}

// An oriented driveway access rectangle extends from private gate to the
// carriageway. This is deliberately larger than the driveway's painted strip,
// but limited to the opening + parking bay, not the far side of the street.
function access({x,z,e,out}) {
  const front = Math.max(.8, out + 1.6), back = .6, half = (front + back) / 2, shift = (back - front) / 2;
  return { x:x+e[0]*shift, z:z+e[1]*shift, e, half, side:1.6 };
}
function overlaps(box, x,z,yaw,halfW,halfL) {
  const [ax,az] = box.e, bx = -az, bz = ax;
  const cx = Math.sin(yaw), cz = Math.cos(yaw), dx = -cz, dz = cx;
  const X = x-box.x, Z = z-box.z;
  for (const [ux,uz] of [[ax,az],[bx,bz],[cx,cz],[dx,dz]]) {
    const a = Math.abs(ux*ax+uz*az)*box.half + Math.abs(ux*bx+uz*bz)*box.side;
    const b = Math.abs(ux*cx+uz*cz)*halfL + Math.abs(ux*dx+uz*dz)*halfW;
    if (Math.abs(X*ux+Z*uz) > a+b) return false;
  }
  return true;
}
// Spatially index the actual inferred entrances, at tile generation time.
// A street parked car is tested before rendering and collision creation.
// Intentional resident cars in the yard are not part of this filter.
export function drivewayParking(lots) {
  const C = 16, cells = new Map(), key = (i,j) => i+','+j;
  for (const l of lots || []) {
    if (!l.way) continue;
    const box = access(l.way), R = box.half+box.side;
    for (let i=Math.floor((box.x-R)/C); i<=Math.floor((box.x+R)/C); i++) for (let j=Math.floor((box.z-R)/C); j<=Math.floor((box.z+R)/C); j++) {
      const k=key(i,j); (cells.get(k)||cells.set(k,[]).get(k)).push(box);
    }
  }
  return (x,z,yaw,halfW=.98,halfL=2.35) => {
    const R = Math.hypot(halfW,halfL);
    for (let i=Math.floor((x-R)/C); i<=Math.floor((x+R)/C); i++) for (let j=Math.floor((z-R)/C); j<=Math.floor((z+R)/C); j++) {
      if (cells.get(key(i,j))?.some(b=>overlaps(b,x,z,yaw,halfW,halfL))) return true;
    }
    return false;
  };
}
export function clearStreetParking(cars, lots, bodies) {
  const blocked = drivewayParking(lots);
  return cars.filter(c => {
    const b = bodies[c[4]];
    return !blocked(c[0],c[2],c[3],Math.max(.98,(b?.[1]||1.8)/2),Math.max(2.35,(b?.[3]||4.7)/2));
  });
}
