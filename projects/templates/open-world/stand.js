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

// Stock drivable car contact uses centre, axle and lateral samples rather
// than the diagonal proxy approximation above. Parking and the first frame
// of boarding use this exact static version of the current suspension math
// (the dynamic controller keeps its own spring, movement and handling).
export const CAR_BASE=1.35,CAR_SIDE=.95;
export function parkPose(H,x,z,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw),h0=H(x,z),base=Number.isFinite(h0)?h0:0;
  const at=(f,r,d)=>{const y=H(x+s*f+c*r,z+c*f-s*r);return Number.isFinite(y)&&Math.abs(y-base)<=d*1.15?y:base;};
  const hf=at(CAR_BASE,0,CAR_BASE),hb=at(-CAR_BASE,0,CAR_BASE),hl=at(0,-CAR_SIDE,CAR_SIDE),hr=at(0,CAR_SIDE,CAR_SIDE);
  const f=(hf-hb)/(2*CAR_BASE),r=(hr-hl)/(2*CAR_SIDE),pitch=-Math.atan2(hf-hb,2*CAR_BASE),roll=Math.atan2(hl-hr,2*CAR_SIDE);
  return {y:Math.max(base,(hf+hb)/2,(hl+hr)/2),pitch,roll,f,r,q:parkTurn(yaw,pitch,roll)};
}
// Exactly Car.apply(): root yaw, then local Euler(pitch,0,-roll,'ZXY').
// Unlike a general normal-fitting quaternion this matches the live model at
// handover, including compound slope and camber.
export function parkTurn(yaw,pitch,roll){
  const sy=Math.sin(yaw/2),cy=Math.cos(yaw/2),sx=Math.sin(pitch/2),cx=Math.cos(pitch/2),sz=Math.sin(-roll/2),cz=Math.cos(-roll/2);
  const x=cz*sx,y=sz*sx,z=sz*cx,w=cz*cx;
  return [cy*x+sy*z,cy*y+sy*w,cy*z-sy*x,cy*w-sy*y];
}
