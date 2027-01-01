// Where you are about to be, and how much work a frame can carry on the way there. Pure sums, so node can test them.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SECONDS = [3.5, 7, 11, 15], REACH = 720;
/* the speed streets are made ready for: up at once, down slowly, so braking for a corner does not undress the street beyond it */
export const leadSpeed = (was, now, dt) => { const a = Math.abs(was), b = Math.abs(now), s = now < 0 || now === 0 && was < 0 ? -1 : 1; return s * (b >= a || was * now < 0 ? b : Math.max(b, a - 4 * dt)); };
/* the spot you are on and the ones you reach in the next seconds */
export function leadPoints(x, z, yaw, speed) { const out = [{ x, z }]; if (Math.abs(speed) < 5) return out; let last = 0; for (const s of SECONDS) { const d = clamp(speed * s, -REACH, REACH); if (Math.abs(d - last) < 30) continue; last = d; out.push({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d }); } return out; }
/* ms of building a frame may carry. cpu: what a frame costs all told, took: the building in it. What is left of a sixtieth of a second is for building; a machine that is over that already still has to get the road there */
export const jobBudget = (cpu, took, speed) => { const rest = Math.max(0, cpu - took), room = 14 - rest; return room < 3.5 ? (speed > 15 ? 5 : 3.5) : clamp(room, 3.5, speed > 15 ? 9 : 6); };

/* Essential road construction is always first for an equally imminent tile.
   Previously the speed-scaled late-job penalty exceeded the whole near ring,
   starving trees and street objects even in tiles the car was entering. */
export function dressingPriority(distance, speed) {
  const speedPenalty=260+Math.abs(speed)*25;
  return distance+(distance<340?Math.min(speedPenalty,320):speedPenalty);
}

/* The standards are visible before the near-prop ring, but still bounded:
   no full-detail posts across the whole far skyline. */
export const lampPostVisible=(was,distance)=>distance<(was?780:680);
