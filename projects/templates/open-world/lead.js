// Where you are about to be, and how much work a frame can carry on the way there. Pure sums, so node can test them.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SECONDS = [3.5, 7, 11, 15], REACH = 720;
/* the speed streets are made ready for: up at once, down slowly, so braking for a corner does not undress the street beyond it */
export const leadSpeed = (was, now, dt) => { const a = Math.abs(was), b = Math.abs(now), s = now < -1 ? -1 : 1; return s * (b >= a || was * now < 0 ? b : Math.max(b, a - 4 * dt)); };
/* the spot you are on and the ones you reach in the next seconds */
export function leadPoints(x, z, yaw, speed) { const out = [{ x, z }]; if (Math.abs(speed) < 5) return out; let last = 0; for (const s of SECONDS) { const d = clamp(speed * s, -REACH, REACH); if (Math.abs(d - last) < 30) continue; last = d; out.push({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d }); } return out; }
/* ms of building a frame may carry. cpu: what a frame costs all told, took: the building in it. What is left of a sixtieth of a second is for building; a machine that is over that already still has to get the road there */
export const jobBudget = (cpu, took, speed) => { const rest = Math.max(0, cpu - took), room = 14 - rest; return room < 3.5 ? (speed > 15 ? 5 : 3.5) : clamp(room, 3.5, speed > 15 ? 9 : 6); };
