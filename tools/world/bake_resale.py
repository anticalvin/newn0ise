#!/usr/bin/env python3
"""Cash Confusers, the second-hand chain of this game (invented): three shopfronts, one room, two ways of filling it.

  python3 -I tools/world/bake_resale.py     reads packs 117-120 of the asset library, writes data/world/za/resale.bin and resale.json

The library's shops are low-walled studies, so only their fronts are used. The walls, floor and roof behind them are built here, 6 x 6 m, front facing +z.
front~n is the building, glass~n its windows, fit~n what stands inside. Where things stand and what is solid is in resale.js (SHOP); keep the two the same.
"""
import importlib.util, math, os, random, zipfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('bake_kit', os.path.join(HERE, 'bake_kit.py')); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
W, D, H, FACE = 2.9, 2.9, 3.0, 2.75
rgb = lambda h: tuple((int(h[q:q + 2], 16) / 255) ** 2.2 for q in (0, 2, 4))
NAVY, AMBER, CREAM = rgb('22314a'), rgb('d9a033'), rgb('efe6d0')
# front, wall outside, its height, floor tiles
FRONT = [('CF07', 'd9cdb2', 3.42, ('d8d0bd', 'c4b89c', 'e6e0d0')), ('CF08', 'e3d9c0', 3.3, ('d8d0bd', 'aab1b4', 'bfb397')), ('CF06', '9c5a43', 3.14, ('cfc6b2', 'b9ad92', 'ddd6c5'))]
# fixture, x, z, degrees (0 faces the door)
FIT = [
  [('RF01', -1.35, -1.3, 0), ('RF09', -2.62, .35, 90), ('RF08', -2.61, 1.9, 90), ('RF13', 2.66, -1.5, -90), ('RF09', 2.62, .3, -90), ('RF08', 2.61, 1.85, -90), ('RF14', .95, .15, 90), ('RF10', -1.62, 2.42, 180), ('RF17', 1.75, 2.45, 180), ('RF19', .9, -2.55, 0), ('RF38', 2, -2.6, 0), ('CC11', .95, 1.35, 0), ('RF43', 0, 2.2, 0)],
  [('RF04', -1.35, -1.3, 0), ('RF08', -2.61, .1, 90), ('RF13', -2.66, 1.7, 90), ('RF09', 2.62, -1.5, -90), ('RF13', 2.66, .3, -90), ('RF20', 2.3, 1.75, -90), ('RF14', .95, .15, 90), ('RF17', -1.62, 2.45, 180), ('RF10', 1.75, 2.42, 180), ('RF11', .9, -2.5, 0), ('RF44', 2.45, -2.5, 0), ('CC11', .95, 1.35, 0), ('RF43', 0, 2.2, 0)]]
GOODS = ['PG01', 'PG02', 'PG04', 'PG05', 'PG06', 'PG07', 'PG08', 'PG09', 'PG10', 'PG11', 'PG12', 'PG15', 'PG21', 'PG26', 'PG29', 'PG31', 'PG33', 'PG34', 'PG35', 'PG36', 'PG37', 'PG38', 'PG39', 'PG41', 'PG42', 'PG43', 'PG44', 'PG45', 'PG46', 'PG13']
TONES = ['7a2f2a', '2f4a5c', 'd8c39a', '4f6b57', '2b2b30', 'b5742a', '6b3a4a', 'c9c2b2']

def move(g, x, y, z, deg=0, s=1):
    p, n, c, i = g; r = math.radians(deg); R = np.array([[math.cos(r), 0, math.sin(r)], [0, 1, 0], [-math.sin(r), 0, math.cos(r)]]); return p * s @ R.T + np.array([x, y, z]), n @ R.T, c, i
def boards(g):
    """the level places of a fixture where something could stand: height, width, depth and middle, and the air above it"""
    p, n, c, i = g; T = p[i.reshape(-1, 3)]; f = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); L = np.linalg.norm(f, axis=1); up = f[:, 1] > .98 * np.maximum(L, 1e-9); out = []
    for y in sorted({round(float(v) / .02) for v in T[up][:, 0, 1]}):
        t = T[up & (np.abs(T[:, 0, 1] / .02 - y) < .75)]; a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; t = t[a > .02]
        if a.sum() < .08 or not len(t): continue
        q = t.reshape(-1, 3); lo, hi = q.min(0), q.max(0)
        if hi[0] - lo[0] < .3 or hi[2] - lo[2] < .15 or out and hi[1] - out[-1][0] < .06: continue
        out.append([float(hi[1]), float(lo[0]), float(hi[0]), float(lo[2]), float(hi[2])])
    return [(*b, min([o[0] - b[0] for o in out if o[0] > b[0] + .1], default=.5)) for b in out]
def main():
    want = {q[0] for q in FRONT} | {q[0] for f in FIT for q in f} | set(GOODS) | {'CC03', 'CC06', 'CC07', 'CC10', 'CC05', 'RF33', 'RF42', 'CF13'}; src, glass = {}, {}
    for z in sorted(os.listdir(K.PACKS)):
        if not z.endswith('.zip') or z.split('-')[0] not in ('117', '118', '119', '120'): continue
        with zipfile.ZipFile(os.path.join(K.PACKS, z)) as Z:
            for name in Z.namelist():
                k = os.path.basename(name).split('-')[0]
                if not name.endswith('.glb') or k not in want: continue
                j, B = K.glb(Z.read(name)); g = K.weld(*K.flat(j, B, False if k.startswith('CF0') else None)); full = g; size = float((g[0].max(0) - g[0].min(0)).max())
                if k[:2] == 'PG':
                    for d in (60, 40, 26, 18, 13, 10, 8, 6):
                        if len(g[3]) <= 3 * 110: break
                        g = K.simple(*full, size / d) or g
                src[k] = g
                if k.startswith('CF0'): glass[k] = K.weld(*K.flat(j, B, True))
    if want - set(src): raise SystemExit('not in the packs: ' + ' '.join(sorted(want - set(src))))
    out = {}
    for v, (front, wall, top, tiles) in enumerate(FRONT):
        wall = rgb(wall); L = [move(src[front], 0, 0, FACE)]; half = float(src[front][0][:, 0].max()); b = lambda *a: L.append(K.box(*a)); R = random.Random(v)
        b(0, -.47, 0, 6.3, .98, 6.1, rgb('8e8a82')); n = 9; t = 2 * W / n
        for a in range(n):
            for c in range(n): b(-W + (a + .5) * t, .03, -D + (c + .5) * t, t - .008, .02, t - .008, rgb(R.choice(tiles)))
        for s in (-1, 1):
            b(s * (W + .06), top / 2, 0, .12, top, 2 * D + .1, wall); b(s * (W - .015), H / 2 + .02, 0, .03, H, 2 * D, CREAM); b(s * (W - .035), .09, 0, .02, .14, 2 * D, NAVY); b(s * (W - .035), 2.62, 0, .02, .1, 2 * D, AMBER)
            if W + .12 - half > .02: b(s * (half + W + .12) / 2, top / 2, FACE + .2, W + .12 - half + .02, top, .24, wall)
        b(0, top / 2, -D - .06, 2 * W + .24, top, .12, wall); b(0, H / 2 + .02, -D + .015, 2 * W, H, .03, CREAM); b(0, .09, -D + .035, 2 * W, .14, .02, NAVY); b(0, 2.62, -D + .035, 2 * W, .1, .02, AMBER)
        b(0, H + .06, 0, 2 * W + .1, .08, 2 * D + .3, rgb('f1ede2')); b(0, H + .13, 0, 2 * W + .1, .06, 2 * D + .1, rgb('6d6f70'))   # the ceiling, and the roof behind its parapet
        for s in (-1, 1): b(s * (W + .06), top + .03, 0, .2, .06, 2 * D + .2, rgb('8e8a82'))
        b(0, top + .03, -D - .06, 2 * W + .3, .06, .2, rgb('8e8a82')); b(1.6, H + .42, -1.4, .9, .5, .7, rgb('c9ccca')); b(1.6, H + .42, -1.04, .6, .36, .02, rgb('4a4f52'))
        b(0, 2.94, .1, .12, .05, 3.8, rgb('fff6dc')); b(-1.8, 2.94, .1, .12, .05, 3.8, rgb('fff6dc')); b(1.8, 2.94, .1, .12, .05, 3.8, rgb('fff6dc'))
        L += [move(src['CF13'], -1.35, 1.5, -D + .06, 0, .95), move(src['CC06'], -2.05, 0, 3.95, 8), move(src['CC03'], W + .28, 2.1, FACE + .1, 90)]
        out[f'front~{v}'] = K.weld(*K.join(L)); out[f'glass~{v}'] = move(glass[front], 0, 0, FACE)
    for v, fit in enumerate(FIT):
        L, R = [], random.Random(40 + v); bag = []
        for k, x, z, deg in fit:
            g = src[k]; L.append(move(g, x, 0 if k != 'RF43' else .035, z, deg))
            if k in ('RF01', 'RF04', 'RF43', 'RF38', 'RF44', 'RF20', 'RF19', 'CC11'): continue
            for y, x0, x1, z0, z1, air in boards(g):
                u = x0 + .04; deep = z1 - z0
                while u < x1 - .1:
                    if not bag: bag = GOODS[:]; R.shuffle(bag)
                    o = src[bag.pop()]; lo, hi = o[0].min(0), o[0].max(0); s = min(1, (air - .05) / (hi[1] - lo[1]), (deep + .04) / (hi[2] - lo[2]), (x1 - u) / (hi[0] - lo[0])); w = (hi[0] - lo[0]) * s
                    if s < .45: u += .12; continue
                    q = move((o[0] - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]), *o[1:]), u + w / 2, y + .002, (z0 + z1) / 2, 180 if k == 'RF14' and R.random() < .5 else R.uniform(-6, 6), s); L.append(move(q, x, 0, z, deg)); u += w + R.uniform(.08, .26)
        for i in range(9 if v else 0): L.append(K.box(2.3, 1.12, 1.25 + i * .12, .4, .72 + .1 * R.random(), .045, rgb(R.choice(TONES))))   # clothes on the rail
        L += [move(src['CC07'], -.75, .95, -1.2), move(src['RF33'], -1.2, .95, -1.35, 180, 1.9), move(src['CC10'], -2.84, 2.2, .35, 90, 1.2), move(src['CC10'], 2.84, 2.2, .3, -90, 1.2), move(src['RF42'], -1.35, 2.7, -1.2)]
        out[f'fit~{v}'] = K.weld(*K.join(L)); print(v, len(L), 'things', len(out[f'fit~{v}'][0]), 'points', len(out[f'fit~{v}'][3]) // 3, 'triangles')
    K.pack(out, 'resale', False)
    print({k: (g[0].min(0).round(2).tolist(), g[0].max(0).round(2).tolist(), len(g[3]) // 3) for k, g in out.items()})
main()
