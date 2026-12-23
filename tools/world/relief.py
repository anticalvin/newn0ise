"""Finer relief for the mountains and the rocky coasts, on top of the national grid. Cells are the quarter-degree squares of tools/world/country.py.

Usage (repository root): python3 -B tools/world/relief.py CACHE_FOLDER [OUTPUT_FOLDER]
A cell gets a grid of its own when the national relief climbs more than STEEP metres between two neighbouring samples in it: 256 steps a side (about 110 m), or 512 for the places in FAMOUS.
File: gzip of the low bytes then the high bytes of the zigzagged residuals v - (left + up - upleft), row-major from the north-west, whole metres, sea floor held at -30.
Neighbouring cells sample the same points on their shared edge, so there is no seam. Also refreshes national_dem.bin at NATIONAL degrees.
Source: AWS Terrain Tiles (Terrarium; SRTM here), the same as import.py. Attribution: https://github.com/tilezen/joerd/blob/master/docs/attribution.md
"""
import concurrent.futures, gzip, hashlib, json, math, pathlib, sys, threading, time, urllib.request
import numpy as np
from PIL import Image

ROOT = pathlib.Path('data/world/za'); STEEP = 250; NATIONAL = .0125
FAMOUS = {"Chapman's Peak and Hout Bay": (-34.09, 18.36), 'Cape Point': (-34.35, 18.49), 'Amphitheatre': (-28.75, 28.89), 'Cathedral Peak': (-28.93, 29.13), "Giant's Castle": (-29.34, 29.48), 'Sani Pass': (-29.59, 29.29), 'Three Rondavels': (-24.57, 30.80), "God's Window": (-24.88, 30.89),
    'Golden Gate': (-28.51, 28.61), 'Franschhoek Pass': (-33.91, 19.16), 'Bainskloof': (-33.62, 19.10), 'Swartberg Pass': (-33.33, 22.05), 'Meiringspoort': (-33.41, 22.55), 'Storms River': (-34.02, 23.90), 'Knysna Heads': (-34.08, 23.06), 'Wilderness': (-33.99, 22.58), 'Hermanus': (-34.40, 19.25), "Sir Lowry's Pass": (-34.15, 18.93), 'Clarence Drive': (-34.28, 18.84),
    'Wolfberg Arch': (-32.45, 19.28), 'Valley of Desolation': (-32.27, 24.49), 'Hole in the Wall': (-32.04, 29.11), 'Augrabies': (-28.59, 20.34), 'Magaliesberg': (-25.85, 27.55), "Van Reenen's Pass": (-28.37, 29.39)}


class Tiles:
    def __init__(s, cache): s.cache = pathlib.Path(cache); s.cache.mkdir(parents=True, exist_ok=True); s.mem = {}
    def get(s, z, x, y):
        k = (z, x, y)
        if k in s.mem: return s.mem[k]
        p = s.cache / f'{z}_{x}_{y}.png'
        if not p.exists():
            for a in range(4):
                try:
                    with urllib.request.urlopen(urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', headers={'User-Agent': 'n0ise-world-import/1'}), timeout=60) as r: b = r.read()
                    t = p.with_suffix(f'.{threading.get_ident()}'); t.write_bytes(b); t.replace(p)
                    break
                except Exception:
                    if a == 3: raise
                    time.sleep(2)
        a = np.asarray(Image.open(p).convert('RGB'), dtype=np.float32); h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768; h = np.where(h < -11000, -1.5, h)
        if len(s.mem) > 160: s.mem.clear()
        s.mem[k] = h; return h
    def sample(s, z, lat, lon):
        n = 2 ** z * 256; X = (lon + 180) / 360 * n - .5; Y = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n - .5; x0, x1, y0, y1 = int(X.min()) // 256, (int(X.max()) + 1) // 256, int(Y.min()) // 256, (int(Y.max()) + 1) // 256
        a = np.block([[s.get(z, x, y) for x in range(x0, x1 + 1)] for y in range(y0, y1 + 1)]); X = X - x0 * 256; Y = Y - y0 * 256; i, j = np.floor(X).astype(int), np.floor(Y).astype(int); u, v = X - i, Y - j
        i = np.clip(i, 0, a.shape[1] - 2); j = np.clip(j, 0, a.shape[0] - 2); return (a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v


def pack(g):
    d = g.astype(np.int32); q = np.pad(d, ((1, 0), (1, 0))); r = d - (q[1:, :-1] + q[:-1, 1:] - q[:-1, :-1]); z = np.where(r < 0, -2 * r - 1, 2 * r).astype(np.uint32).ravel(); assert z.max() < 65536
    return gzip.compress((z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes(), 9, mtime=0)


def cell(args):
    k, n, cache = args; row, col = map(int, k.split('_')); t = Tiles(cache); z = 12 if n > 256 else 11
    lat = (row + 1) / 4 - np.arange(n + 1) / n / 4; lon = col / 4 + np.arange(n + 1) / n / 4; LON, LAT = np.meshgrid(lon, lat); return k, n, np.clip(np.round(t.sample(z, LAT, LON)), -30, 4000).astype(np.int16)


def main():
    cache = sys.argv[1]; out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT; (out / 'relief').mkdir(parents=True, exist_ok=True); man = json.loads((ROOT / 'manifest.json').read_text()); T = Tiles(cache)
    s, w, n, e = -35.2, 16.2, -21.9, 33.1; lats = np.arange(n, s, -NATIONAL); lons = np.arange(w, e, NATIONAL); nat = np.empty((len(lats), len(lons)), np.float32); LO = lons[None, :]
    def part(j): L, M = np.meshgrid(lons, lats[j:j + 40]); return j, Tiles(cache).sample(8, M, L)
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        for j, v in ex.map(part, range(0, len(lats), 40)): nat[j:j + 40] = v
    q = np.clip(np.round(nat), -6000, 6000).astype('<i2'); b = q.tobytes(); (out / 'national_dem.bin').write_bytes(b); d = dict(file='national_dem.bin', west=w, north=n, step=NATIONAL, cols=len(lons), rows=len(lats), unit='m', encoding='int16le row-major from the north-west', bytes=len(b), sha256=hashlib.sha256(b).hexdigest()); print('national', q.shape, len(b), flush=True)
    keys = json.loads((ROOT / 'country/index.json').read_text())['cells']; want = {f'{math.floor(a * 4)}_{math.floor(o * 4)}': 512 for a, o in FAMOUS.values()}; m = round(.25 / NATIONAL)
    for k in keys:
        r, c = map(int, k.split('_')); y, x = round((n - (r + 1) / 4) / NATIONAL), round((c / 4 - w) / NATIONAL)
        g = np.maximum(nat[max(0, y):y + m + 1:2, max(0, x):x + m + 1:2], 0)
        if g.size > 9 and max(abs(np.diff(g, axis=0)).max(), abs(np.diff(g, axis=1)).max()) > STEEP: want.setdefault(k, 256)
    cells = {}; total = 0; t0 = time.time()
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        for i, (k, n_, g) in enumerate(ex.map(cell, [(k, v, cache) for k, v in sorted(want.items())])):
            b = pack(g); (out / 'relief' / f'{k}.n0r').write_bytes(b); cells[k] = [n_, int(g.min()), int(g.max())]; total += len(b)
            if i % 50 == 0: print(i, 'of', len(want), round(total / 1e6, 1), 'MB', round(time.time() - t0), 's', flush=True)
    (out / 'relief/index.json').write_text(json.dumps({'format': 'n0ise.world.relief', 'version': 1, 'source': 'AWS Terrain Tiles (Terrarium)', 'attribution': 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'generated': time.strftime('%Y-%m-%d'), 'bytes': total, 'cells': cells}, separators=(',', ':')))
    print('cells', len(cells), 'bytes', total); man['national']['dem'] = d; man['source']['relief'] = 'AWS Terrain Tiles (Terrarium), quarter-degree cells at about 55 or 110 m: tools/world/relief.py'; (out / 'manifest.json').write_text(json.dumps(man, indent=1))


main()
