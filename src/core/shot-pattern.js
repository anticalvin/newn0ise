// Uniform disk for singles. A centred pellet and staggered rings keep buckshot
// predictable at close range without locking the pattern to screen axes.
export function shotOffset(i, count, phase, random) {
  if (count === 1) {
    const r = Math.sqrt(random());
    return [Math.cos(phase) * r, Math.sin(phase) * r];
  }
  if (!i) return [0, 0];
  const a = phase + i * 2.39996323;
  const r = Math.sqrt((i - .35 + random() * .35) / (count - 1));
  return [Math.cos(a) * r, Math.sin(a) * r];
}

export function cone(base, bloom, ads, grounded, speed, crouch) {
  const movement = grounded ? (crouch ? .72 : 1) + .55 * Math.min(1, Math.abs(speed || 0) / 6) : 1.95;
  return (base + bloom) * (1 - .65 * ads) * movement;
}
