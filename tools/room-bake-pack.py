# Cleans what bake_light measured and packs it as small WebP pictures (called by tools/room-bake.mjs).
import sys, json, os, hashlib
import numpy as np
from PIL import Image
raw = np.fromfile(sys.argv[1], '<f4'); out = sys.argv[2]; P = json.loads(sys.argv[3]); os.makedirs(out, exist_ok=True)
maps = [(m, P['at'][m['id']]) for m in P['MAPS']]; ns = sum(r['w'] * r['h'] for _, r in maps); nx, ny, nz = P['GRID']['n']; cols = P['GRID']['cols']; npr = nx * ny * nz
at = 0
def take(n):
    global at; at += n; return raw[at - n:at]
bs, bp = take(ns), take(npr)
def blur(a, k):  # separable, edges held
    r = len(k) // 2
    for ax in (0, 1):
        q = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(a.ndim)], 'edge'); a = sum(k[i] * np.take(q, range(i, i + a.shape[ax]), ax) for i in range(2 * r + 1))
    return a
def fill(a, good):  # spread good values into buried texels
    a, g = a * good[..., None], good.astype('f4'); done = good.copy()
    for _ in range(64):
        if done.all(): break
        s, w = np.zeros_like(a), np.zeros_like(g)
        for ax in range(good.ndim):
            for d in (-1, 1):
                s += np.roll(a * g[..., None], d, ax); w += np.roll(g, d, ax)
        new = (~done) & (w > 0); a[new] = s[new] / w[new][..., None]; g[new] = 1; done |= new
    return a
def clean(a):  # smooth noise, keep shadow edges: neighbours count when they are about as bright
    k = np.array([1, 4, 6, 4, 1], 'f4') / 16
    for step in (1, 1, 2):
        base = blur(a, k); l = np.log(base.mean(-1) + 1e-5); num, den = np.zeros_like(a), np.zeros(a.shape[:2], 'f4')
        for y in range(-2, 3):
            for x in range(-2, 3):
                s = (y * step, x * step); w = k[y + 2] * k[x + 2] * np.exp(-((np.roll(l, s, (0, 1)) - l) / .10) ** 2)
                num += np.roll(a, s, (0, 1)) * w[..., None]; den += w
        a = num / np.maximum(den, 1e-9)[..., None]
    return a
meta = {'layers': {}}; old = out + '/light.json'
if os.path.exists(old): meta = json.load(open(old))
h = hashlib.sha1()
for li, name in enumerate(P['LAYERS']):
    e = take(ns * 3).reshape(-1, 3); q = take(npr * 6).reshape(ny, nz, nx, 6)
    if name not in P['only']: continue
    page = np.zeros((1024, 1024, 3), 'f4'); o = 0
    for m, r in maps:
        n = r['w'] * r['h']; a = np.nan_to_num(e[o:o + n].reshape(r['h'], r['w'], 3)); good = (bs[o:o + n] < .4).reshape(r['h'], r['w']); o += n
        a = clean(fill(a, good)); y, x = r['y'], r['x']; page[y - 2:y + r['h'] + 2, x - 2:x + r['w'] + 2] = np.pad(a, [(2, 2), (2, 2), (0, 0)], 'edge')
    a = fill(np.nan_to_num(q), (bp < .3).reshape(ny, nz, nx))
    for ax in range(3): a = (np.take(a, np.r_[0, 0:a.shape[ax] - 1], ax) + 2 * a + np.take(a, np.r_[1:a.shape[ax], a.shape[ax] - 1], ax)) / 4 if name in ('sky',) else a
    air, mom = a[..., :3], a[..., 3:]; lum = np.maximum(air @ np.array([.2126, .7152, .0722]), 1e-7); rat = np.clip(mom / lum[..., None], -2, 2)
    rows = -(-ny // cols); A = np.zeros((rows * nz, cols * nx, 3), 'f4'); D = np.zeros_like(A) + .5
    for y in range(ny):
        c, r = y % cols, y // cols; A[r * nz:(r + 1) * nz, c * nx:(c + 1) * nx] = air[y]; D[r * nz:(r + 1) * nz, c * nx:(c + 1) * nx] = (rat[y] + 2.0078) / 4
    pm = float(np.percentile(page.max(-1)[page.max(-1) > 0], 99.93)) if page.max() > 0 else 1.0; pa = float(np.percentile(A.max(-1), 99.95)) or 1.0
    enc = lambda a, p: Image.fromarray((np.sqrt(np.clip(a / p, 0, 1)) * 255 + .5).astype('u1'))
    enc(page, pm).save(f'{out}/map-{name}.webp', quality=90, method=6); enc(A, pa).save(f'{out}/air-{name}.webp', quality=95, method=6); Image.fromarray((np.clip(D, 0, 1) * 255 + .5).astype('u1')).save(f'{out}/dir-{name}.webp', quality=90, method=6)
    gx, gy, gz = [int(round((v - P['GRID']['lo'][i]) / (P['GRID']['hi'][i] - P['GRID']['lo'][i]) * (P['GRID']['n'][i] - 1))) for i, v in enumerate((0, 1.35, -.4))]
    meta['layers'][name] = {'map': pm, 'air': pa, 'mid': [float(x) for x in air[gy, gz, gx]]}; h.update(page.tobytes()[::97])
meta['v'] = h.hexdigest()[:8]; json.dump(meta, open(old, 'w'), separators=(',', ':'))
print('packed', sum(os.path.getsize(out + '/' + f) for f in os.listdir(out)) // 1024, 'KB')
