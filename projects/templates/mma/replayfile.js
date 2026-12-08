// Replay files: a round is its seed, tuning and the input frames of both fighters (run-length coded). Replaying feeds them to the same simulation, so the
// result is bit-for-bit the recorded one. Used by the Watch replay button, the fixed benchmark replay (projects/mma/replay-round1.json) and the tests.
const q = v => Math.round(v * 100) / 100;
export function pack(frames, meta = {}) {
  const out = []; let last = null, n = 0; const push = () => { if (last) out.push([...last, n]); };
  for (const [a, b] of frames) { const k = [q(a.f), q(a.s), a.btn, q(b.f), q(b.s), b.btn]; if (last && k.every((v, i) => v === last[i])) n++; else { push(); last = k; n = 1; } }
  push(); return { format: 'n0ise.mma.replay', version: 1, ticks: frames.length, ...meta, rle: out };
}
export function unpack(doc) {
  if (!doc || doc.format !== 'n0ise.mma.replay') throw new Error('Not an MMA replay file.'); const out = [];
  for (const r of doc.rle) for (let i = 0; i < r[6]; i++) out.push([{ f: r[0], s: r[1], btn: r[2] }, { f: r[3], s: r[4], btn: r[5] }]); return out;
}
