"""Puts the streets between tall buildings back on the land. python3 tools/world/town_ground.py [--dry]

The survey (SRTM, about 30 m) looked down on roofs, so where tall buildings stand close together the ground was recorded several metres too high, and streets that are nearly level in life ran up and down between the
towers at 10 to 20 %. level_bumps.py takes single bumps out; this takes out the broad swell a whole block of towers leaves. Only where big buildings cover much of the ground: the lowest land within about 60 m, smoothed over
about 90 m, so the real slope of the town stays. Nothing is touched near a bridge or ramp (their decks have heights of their own), at the harbour or by the water, or on a hillside. Shared edges are solved on one
grid, so squares still meet. Run after level_bumps.py. A square that was done carries `tg` and is not done again; bake_roads.mjs starts from the survey and removes the need for care: delete `tg` and rerun.
"""
import base64, concurrent.futures, hashlib, json, math, sys
import pathlib
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from despike import ROOT, write  # noqa: F401
from level_bumps import slide

TALL, REACH, SOFT = 11.0, 6, 9.0       # metres of building that fool the survey; cells to look for low land; cells of smoothing


def gauss(a, s):
    r = int(s * 3); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode='reflect', reflect_type='odd'), k, 'valid'), ax, a)
    return a


def flat(a, s):
    r = int(s * 3); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r), k, 'valid'), ax, a)
    return a


def fill(mask, poly, ox, oz, step):
    """cells of the grid inside a footprint (decimetres in its square)"""
    P = np.array(poly, float).reshape(-1, 2) / 10; x, z = P[:, 0] / step + ox, P[:, 1] / step + oz
    for j in range(max(0, math.ceil(z.min())), min(mask.shape[0] - 1, math.floor(z.max())) + 1):
        z1, z2, x1, x2 = z, np.roll(z, -1), x, np.roll(x, -1); c = (z1 <= j) != (z2 <= j)
        xs = np.sort(x1[c] + (j - z1[c]) / (z2[c] - z1[c]) * (x2[c] - x1[c]))
        for a, b in zip(xs[::2], xs[1::2]): mask[j, max(0, math.ceil(a)):max(0, math.floor(b) + 1)] = 1


def slopes(h, m, q): g = np.hypot(*np.gradient(h, q))[m]; return [round(float(np.quantile(g, k)) * 100, 1) for k in (.5, .9, .99)] if g.size else []


def city(man, reg, dry):
    R = man['regions'][reg]; T = {tuple(map(int, k.split('_'))): (e, json.loads((ROOT / e['file']).read_text())) for k, e in R['tiles'].items()}
    G = next(iter(T.values()))[1]['grid']; q = 1000 / G; ax, az = min(t[0] for t in T), min(t[1] for t in T); shape = ((max(t[1] for t in T) - az + 1) * G + 1, (max(t[0] for t in T) - ax + 1) * G + 1)
    arr = lambda t, k: np.frombuffer(base64.b64decode(t[k]), '<i2').astype(float).reshape(G + 1, G + 1) if t.get(k) else np.zeros((G + 1, G + 1))
    now, known, tall, keep = np.zeros(shape), np.zeros(shape, bool), np.zeros(shape), np.zeros(shape)
    if any(t.get('tg') for _, t in T.values()): print(reg, 'done before'); return R
    for k, (e, t) in T.items():
        oz, ox = (k[1] - az) * G, (k[0] - ax) * G; s = (slice(oz, oz + G + 1), slice(ox, ox + G + 1)); now[s] = arr(t, 'hm') / 10 + arr(t, 'hc') / 100; known[s] = True
        for b in t['buildings']:
            if b['h'] >= TALL: fill(tall, b['p'], ox, oz, q)
        for r in t['roads']:
            if 'deck' in r or (r.get('bridge') or 'no') != 'no' or (r.get('tunnel') or 'no') != 'no':
                P = np.array(r['p'], float).reshape(-1, 2) / 10
                for a, b in zip(P, P[1:]):
                    for f in np.linspace(0, 1, max(2, int(np.hypot(*(b - a)) / q) + 2)):
                        c = a + (b - a) * f; i, j = round(ox + c[0] / q), round(oz + c[1] / q)
                        if 0 <= i < shape[1] and 0 <= j < shape[0]: keep[j, i] = 1
        if t.get('quay') is not None:
            Q = np.array(t['quay'], float).ravel()
            if Q.size >= 6: fill(keep, Q, ox, oz, q)
    keep = np.maximum(keep, (now < 1.2) | ~known)
    near = flat(tall, 7.0); w = np.clip((near - .10) / .14, 0, 1)            # how much of the ground within about 150 m tall buildings stand on
    far = slide(keep, 4, np.maximum); away = np.clip(1 - flat(far, 3.0) * 2.2, 0, 1) * (1 - far)
    low = gauss(slide(slide(now, REACH, np.minimum), REACH, np.maximum), SOFT)
    steep = np.hypot(*np.gradient(gauss(now, 16.0), q)); hill = np.clip((.11 - steep) / .04, 0, 1)
    w = flat(w * away * hill, 2.0) * (1 - far) * known; d = np.clip(low - now, -26, 3) * w; v = now + d
    m = w > .5; print(reg, 'land put right:', round(m.sum() * q * q / 1e6, 2), 'km2; ground slope median, 90th, 99th % before', slopes(now, m, q), 'after', slopes(v, m, q), '; most taken off', round(float(-d.min()), 1), 'm, added', round(float(d.max()), 1), 'm', flush=True)
    if dry: return R
    hz = json.loads((ROOT / R['horizon']['file']).read_text()) if R.get('horizon') else None; moved = {}
    for k, (e, t) in T.items():
        oz, ox = (k[1] - az) * G, (k[0] - ax) * G; s = (slice(oz, oz + G + 1), slice(ox, ox + G + 1)); ch = np.abs(d[s]) > .02
        if not ch.any(): continue
        hc = arr(t, 'hc'); hc[ch] = np.round(v[s][ch] * 100 - arr(t, 'hm')[ch] * 10); t['hc'] = base64.b64encode(hc.astype('<i2').tobytes()).decode(); t['tg'] = 1
        b = json.dumps(t, separators=(',', ':'), ensure_ascii=False).encode(); (ROOT / e['file']).write_bytes(b); e['bytes'] = len(b); e['sha256'] = hashlib.sha256(b).hexdigest(); n = G // 12
        for y, x in np.argwhere(ch[::n, ::n]): moved[k[0] * 12 + int(x), k[1] * 12 + int(y)] = round(float(v[s][y * n, x * n]) * 10)
    for key in (hz['relief'] if hz else ()):
        tx, tz = map(int, key.split('_')); hit = [(x, y, moved[tx * 12 + x, tz * 12 + y]) for y in range(13) for x in range(13) if (tx * 12 + x, tz * 12 + y) in moved]
        if hit:
            f = np.frombuffer(base64.b64decode(hz['relief'][key]), '<i2').copy().reshape(13, 13)
            for x, y, z in hit: f[y, x] = z
            hz['relief'][key] = base64.b64encode(f.astype('<i2').tobytes()).decode()
    if hz: b = json.dumps(hz, separators=(',', ':'), ensure_ascii=False).encode(); (ROOT / R['horizon']['file']).write_bytes(b); R['horizon'].update(bytes=len(b), sha256=hashlib.sha256(b).hexdigest())
    return R


if __name__ == '__main__':
    mp = ROOT / 'manifest.json'; man = json.loads(mp.read_text()); dry = '--dry' in sys.argv
    with concurrent.futures.ProcessPoolExecutor(2) as pool:
        jobs = {r: pool.submit(city, man, r, dry) for r in ('capetown', 'durban', 'johannesburg')}
        for r, j in jobs.items(): man['regions'][r] = j.result()
    if not dry: mp.write_text(json.dumps(man, indent=1, ensure_ascii=False))
