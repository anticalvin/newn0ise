"""Building heights for the city tiles from Google Open Buildings 2.5D Temporal (2023), only where nobody has mapped a real one.

Usage (from the repository root): python3 -B tools/world/heights.py plan|check|apply [region ...]
 plan   which GeoTIFFs cover the regions, from the public manifests; writes nothing
 check  compares the estimate with every building whose height or storeys are mapped, and prints the error; writes nothing
 apply  writes h and hs:'estimate' into data/world/za/<region>/t_*.json; then run node tools/world/cape-distance.mjs --skyline
The GeoTIFFs are never saved: only the 2 m overview of two bands (height, presence) is read by HTTP range and kept in memory.
Data: Google Research Open Buildings 2.5D Temporal v1, offered under CC BY 4.0 or ODbL 1.0 (used here under ODbL, like the tiles it goes into), made from Copernicus Sentinel-2. Estimates at about 4 m resolution, not a survey.
Needs numpy and tifffile.
"""
import collections, concurrent.futures, hashlib, io, json, pathlib, sys, urllib.parse, urllib.request, zlib
import numpy as np
import tifffile

ROOT = pathlib.Path('data/world/za'); HOST = 'https://storage.googleapis.com/'; BUCKET = 'open-buildings-temporal-data'; DAY = '2023_06_30'
CACHE = next((pathlib.Path(a[8:]) for a in sys.argv if a.startswith('--cache=')), None)   # keep the sampled heights (not the rasters) between check and apply
STEP = 2.0          # metres per pixel of the overview we read
SURE = 0.5          # presence a pixel needs before it counts as roof
LOW, HIGH = 2.4, 90


class Remote(io.RawIOBase):
    def __init__(s, url, block=1 << 17):
        s.url, s.block, s.pos, s.cache, s.got = url, block, 0, {}, 0
        s.size = int(urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=60).headers['content-length'])
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.pos
    def seek(s, o, w=0): s.pos = o if w == 0 else s.pos + o if w == 1 else s.size + o; return s.pos
    def span(s, a, b):
        for k in range(5):
            try:
                d = urllib.request.urlopen(urllib.request.Request(s.url, headers={'Range': f'bytes={a}-{b - 1}'}), timeout=90).read(); s.got += len(d); return d
            except Exception:
                if k == 4: raise
    def read(s, n=-1):
        n = s.size - s.pos if n < 0 else min(n, s.size - s.pos); o = bytearray()
        while n > 0:
            i = s.pos // s.block
            if i not in s.cache: s.cache[i] = s.span(i * s.block, min(s.size, (i + 1) * s.block))
            q = s.pos - i * s.block; d = s.cache[i][q:q + n]; o += d; s.pos += len(d); n -= len(d)
        return bytes(o)
    def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)


def listing(prefix):
    out = []; tok = None
    while True:
        q = {'prefix': prefix, 'maxResults': 1000, **({'pageToken': tok} if tok else {})}; r = json.load(urllib.request.urlopen(f'{HOST}storage/v1/b/{BUCKET}/o?' + urllib.parse.urlencode(q), timeout=60))
        out += [i['name'] for i in r.get('items', [])]; tok = r.get('nextPageToken')
        if not tok: return out


def sources(zones):
    out = collections.defaultdict(list)
    for n in listing('v1/manifests/'):
        z = next((z for z in zones if f'EPSG_327{z}_{DAY}' in n), None)
        if z is None: continue
        j = json.load(urllib.request.urlopen(HOST + BUCKET + '/' + n, timeout=120))
        for t in j['tilesets']:
            for q in t['sources']: a, d = q['affineTransform'], q['dimensions']; out[z].append((j['uriPrefix'].replace('gs://', HOST) + q['uris'][0], a['translateX'], a['translateY'], d['width'] * a['scaleX'], d['height'] * -a['scaleY']))
    return out


def unpack(z, w):
    """One deflated float32 tile with the TIFF floating-point predictor: running byte sums along a row, bytes stored plane by plane, highest first."""
    d = np.cumsum(np.frombuffer(zlib.decompress(z), np.uint8).reshape(-1, w * 4), axis=1, dtype=np.uint8).reshape(-1, 4, w)
    return np.ascontiguousarray(d.transpose(0, 2, 1)).view('>f4')[..., 0].astype(np.float32)


def raster(url, w, box, X, Y):
    """Height and presence of one GeoTIFF as two arrays at STEP metres; only the internal tiles that touch box = (e0, n0, e1, n1)."""
    f = Remote(url); T = tifffile.TiffFile(f); side = round(w / STEP); p = next(p for p in T.pages if p.shape[-1] == side); tw = p.tilewidth; across = -(-side // tw); per = across * across; out = np.full((2, side, side), np.nan, np.float32); jobs = []
    for b, band in ((0, 1), (1, 2)):
        for r in range(across):
            for c in range(across):
                x0, y1 = X + c * tw * STEP, Y - r * tw * STEP
                if x0 > box[2] or x0 + tw * STEP < box[0] or y1 < box[1] or y1 - tw * STEP > box[3]: continue
                k = band * per + r * across + c
                if p.databytecounts[k]: jobs.append((b, r, c, k))
    def get(j):
        b, r, c, k = j; return b, r, c, unpack(f.span(p.dataoffsets[k], p.dataoffsets[k] + p.databytecounts[k]), tw)
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        for b, r, c, d in ex.map(get, jobs):
            q = out[b, r * tw:(r + 1) * tw, c * tw:(c + 1) * tw]; q[:] = d[:q.shape[0], :q.shape[1]]
    out[out < -1] = np.nan; return out, f.got


def inside(px, py, xs, ys):
    r = np.zeros(xs.shape, bool)
    for i in range(len(px)):
        a, b = px[i - 1], px[i]; c, d = py[i - 1], py[i]
        if c != d: r ^= ((c > ys) != (d > ys)) & (xs < (b - a) * (ys - c) / (d - c) + a)
    return r


def roof(p, E, N, img, X, Y):
    """Median height of the sure pixels under a footprint, or None. p: decimetres, z south."""
    px = E + np.asarray(p[0::2]) / 10; py = N - np.asarray(p[1::2]) / 10; c0, c1 = int((px.min() - X) / STEP), int((px.max() - X) / STEP) + 1; r0, r1 = int((Y - py.max()) / STEP), int((Y - py.min()) / STEP) + 1; H = img.shape[1]
    if c0 < 0 or r0 < 0 or c1 >= H or r1 >= H: return None
    ys, xs = np.mgrid[r0:r1 + 1, c0:c1 + 1]; m = inside(px, py, X + (xs + .5) * STEP, Y - (ys + .5) * STEP); h = img[0, r0:r1 + 1, c0:c1 + 1][m]; q = img[1, r0:r1 + 1, c0:c1 + 1][m]
    ok = np.isfinite(h) & np.isfinite(q) & (q > SURE)
    if ok.sum() < 4 or ok.mean() < .5: return None
    # the edge of a roof is blurred into the street, so take the upper middle rather than the mean
    return float(np.percentile(h[ok], 60)), int(ok.sum())


def curve(est, true):
    """The estimate runs high on low houses and on towers: mean mapped height per band of estimate, never falling."""
    e = np.unique(np.quantile(est, np.r_[np.linspace(0, .96, 24), .98, .99, 1])); x, y = [], []
    for a, b in zip(e[:-1], e[1:]):
        m = (est >= a) & (est <= b); x.append(np.median(est[m])); y.append(true[m].mean())
    x, y = np.array(x), np.maximum.accumulate(y); return lambda v: np.where(v > x[-1], y[-1] + (v - x[-1]) * .8, np.interp(v, x, y))


def main():
    mode, want = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith('--')]; mp = ROOT / 'manifest.json'; man = json.loads(mp.read_text()); regs = {k: r for k, r in man['regions'].items() if not want or k in want}; have = lambda k: CACHE and (CACHE / f'{k}.json').exists()
    src = sources({r['zone'] for k, r in regs.items() if not have(k)}); tiles, est = {}, {}
    for name, r in regs.items():
        S = r['tile']; tiles[name] = T = {pathlib.Path(e['file']).name: json.loads((ROOT / e['file']).read_text()) for e in r['tiles'].values()}
        if have(name): est[name] = {(k, i): v for k, i, v, _ in json.loads((CACHE / f'{name}.json').read_text())}; continue
        xs = [t['tx'] for t in T.values()]; zs = [t['tz'] for t in T.values()]; box = (r['e0'] + min(xs) * S, r['n0'] - (max(zs) + 1) * S, r['e0'] + (max(xs) + 1) * S, r['n0'] - min(zs) * S)
        hit = [q for q in src[r['zone']] if q[1] < box[2] and q[1] + q[3] > box[0] and q[2] > box[1] and q[2] - q[4] < box[3]]; print(name, len(T), 'tiles', len(hit), 'rasters', flush=True)
        if mode == 'plan': continue
        out = {}
        for url, X, Y, w, h in hit:
            img, n = raster(url, w, box, X, Y)
            for f, t in T.items():
                E, N = r['e0'] + t['tx'] * S, r['n0'] - t['tz'] * S
                if E > X + w or E + S < X or N < Y - h or N - S > Y: continue
                for i, b in enumerate(t.get('buildings', [])):
                    if (f, i) not in out and (v := roof(b['p'], E, N, img, X, Y)): out[f, i] = v
            print('  ', url.rsplit('/', 1)[1], round(n / 1e6, 1), 'MB', len(out), flush=True)
        est[name] = {k: v[0] for k, v in out.items()}
        if CACHE: CACHE.mkdir(parents=True, exist_ok=True); (CACHE / f'{name}.json').write_text(json.dumps([[f, i, round(v[0], 2), v[1]] for (f, i), v in out.items()]))
    if mode == 'plan': return
    for name, l in est.items():   # each city has its own curve: the estimate runs far higher over Johannesburg's towers than over Cape Town's
        guess = collections.defaultdict(list); every = [(f, i, b) for f, t in tiles[name].items() for i, b in enumerate(t.get('buildings', []))]
        for _, _, b in every:
            if b.get('hs') == 'inferred': guess[b['k']].append(b['h'])
        mid = np.median([h for v in guess.values() for h in v] or [6.6]); guess = {k: np.median(v) for k, v in guess.items()}
        a = np.array([(l[f, i], b['h'], guess.get(b['k'], mid), b['id'] % 2) for f, i, b in every if (f, i) in l and b.get('hs') in ('tag', 'levels') and b['h'] < 300])
        if len(a) < 400: print(name, 'has too few mapped heights to calibrate on:', len(a)); continue
        odd = a[a[:, 3] == 1]; fit = curve(*a[a[:, 3] == 0][:, :2].T); print(name, 'fitted on', len(a) - len(odd), 'mapped buildings, scored on', len(odd), 'others:')
        for n, p in (('guess by kind', odd[:, 2]), ('raw estimate', odd[:, 0]), ('calibrated', fit(odd[:, 0]))): e = abs(p - odd[:, 1]); print(f'   {n}: mean error {e.mean():.2f} m, over 12 m tall {e[odd[:, 1] >= 12].mean():.1f} m, correlation {np.corrcoef(p, odd[:, 1])[0, 1]:.2f}')
        fit = curve(a[:, 0], a[:, 1]); n = 0
        for f, i, b in every:
            v = l.get((f, i))
            if v and b.get('hs') in ('inferred', 'estimate') and not b.get('parts') and LOW <= v <= HIGH: b['h'] = round(float(fit(v)), 1); b['hs'] = 'estimate'; n += 1
        print(name, 'estimated', n, 'of', len(every))
        if mode != 'apply' or not n: continue
        for e in regs[name]['tiles'].values(): b = json.dumps(tiles[name][pathlib.Path(e['file']).name], separators=(',', ':')).encode(); (ROOT / e['file']).write_bytes(b); e['bytes'] = len(b); e['sha256'] = hashlib.sha256(b).hexdigest()
    if mode == 'apply':
        man['source']['heights'] = 'Google Research Open Buildings 2.5D Temporal v1 (2023), ODbL 1.0, contains modified Copernicus Sentinel data'; mp.write_text(json.dumps(man, indent=1))


if __name__ == '__main__': main()
