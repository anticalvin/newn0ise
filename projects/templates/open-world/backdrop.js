// What stands behind the streamed ground. Pure (tools/backdrop-test.mjs).
/* try a fetch again before giving up on it */
export async function insist(get, tries = 3, wait = ms => new Promise(r => setTimeout(r, ms))) {
  for (let i = 1; ; i++) try { return await get(); } catch (e) { if (i >= tries) throw e; await wait(350 * 3 ** (i - 1)); }
}
/* Half the side of the largest square round (x, z) that finished ground fills, at most `most`. The coarse far hills may only be cut away where something else is drawn, or a mountain loses its foot and hangs in the sky. */
export function covered(tiles, x, z, T = 1000, most = 4400) {
  const solid = (i, j) => { const t = tiles.get(i + '_' + j); return !!t?.terrain && t.mTerrain.userData.u.uFade.value > .9; }, ci = Math.floor(x / T), cj = Math.floor(z / T);
  if (!solid(ci, cj)) return 0;
  for (let n = 1; ; n++) { const r = Math.min(x - (ci - n + 1) * T, (ci + n) * T - x, z - (cj - n + 1) * T, (cj + n) * T - z); if (r >= most) return most; for (let q = -n; q <= n; q++) if (!solid(ci + q, cj - n) || !solid(ci + q, cj + n) || !solid(ci - n, cj + q) || !solid(ci + n, cj + q)) return r; }
}
