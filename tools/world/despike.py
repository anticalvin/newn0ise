"""Takes corrupt points out of the elevation data. python3 tools/world/despike.py [--check]

The survey (AWS Terrain Tiles) has a few places by the coast where the numbers ring: a 3510 m needle on the beach at Macassar next to points at -30, a 143 m peak and a 121 m pit in the surf at
Bloubergstrand. A point is corrupt when it stands far off a ring of ground 300 to 900 m round it that is itself low and level; real cliffs and headlands have a high or uneven ring. SPOTS names the places
that were looked at one by one, so nothing else is touched (Cape Point, the Knysna Heads and the Wild Coast cliffs also trip the test, and are real). The hole is closed with the smoothest surface through
its rim. Run after relief.py / bake_roads.mjs; safe to run again. --check only reports what is left.
"""
import base64, gzip, hashlib, json, pathlib, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2] / 'data/world/za'
CELLS = ['-137_75', '-136_73', '-109_128']   # quarter-degree relief cells with corrupt points
TILES = {'capetown': [(1000, -9650, 1600, -9050), (1750, -8750, 2350, -8150)]}   # boxes in region metres, 10 m grid
NATIONAL = [(-34.0889, 18.8096)]


def flags(h, near=5, far=8, dev=24):
    P = far; H = np.pad(h, P, mode='edge').astype(np.float32); n, m = h.shape; q = int(far * .7)
    o = [(a * r, b * r) for r in (near, far) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))] + [(a * q, b * q) for a in (1, -1) for b in (1, -1)]
    A = np.sort(np.stack([H[P + a:P + a + n, P + b:P + b + m] for a, b in o]), 0); mid = (A[5] + A[6]) / 2; spread = A[9] - A[2]
    return (np.abs(h - mid) > np.maximum(dev, spread * 2.5)) & (mid < 60) & (spread < 22), mid


def grow(m, k=1):
    for _ in range(k):
        p = np.pad(m, 1); m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:] | p[:-2, :-2] | p[2:, 2:] | p[:-2, 2:] | p[2:, :-2]
    return m


def close(h, mask):
    """the smoothest surface through the rim of the hole"""
    v = h.astype(np.float64).copy(); v[mask] = np.median(v[grow(mask, 2) & ~mask])
    for _ in range(4000):
        p = np.pad(v, 1, mode='edge'); w = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4; d = np.abs(w - v)[mask].max(); v[mask] = w[mask]
        if d < 1e-3: break
    return v


def load(k, n):
    w = n + 1; N = w * w; a = np.frombuffer(gzip.decompress((ROOT / 'relief' / f'{k}.n0r').read_bytes()), np.uint8); z = a[:N].astype(np.int32) | a[N:2 * N].astype(np.int32) << 8
    return np.cumsum(np.cumsum(np.where(z & 1, -(z + 1) // 2, z // 2).reshape(w, w), 0), 1)


def pack(g):
    d = g.astype(np.int32); q = np.pad(d, ((1, 0), (1, 0))); r = d - (q[1:, :-1] + q[:-1, 1:] - q[:-1, :-1]); z = np.where(r < 0, -2 * r - 1, 2 * r).astype(np.uint32).ravel(); assert z.max() < 65536
    return gzip.compress((z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes(), 9, mtime=0)


def corrupt(h):
    """flagged points, and the smaller ringing round them"""
    F, mid = flags(h); F &= np.abs(h - mid) > 30
    if not F.any(): return F
    soft = flags(h, dev=9)[0] & grow(F, 5); return grow(F | soft)


def main():
    check = '--check' in sys.argv; left = 0; ip = ROOT / 'relief/index.json'; index = json.loads(ip.read_text()); mp = ROOT / 'manifest.json'; man = json.loads(mp.read_text())
    for k in CELLS:
        h = load(k, index['cells'][k][0]); m = corrupt(h)
        if not m.any(): continue
        left += int(m.sum()); print('relief', k, int(m.sum()), 'points', int(h[m].min()), 'to', int(h[m].max()))
        if check: continue
        v = np.round(close(h, m)).astype(np.int32); r, c = map(int, k.split('_')); n = index['cells'][k][0]
        for (dr, dc), mine, theirs in (((-1, 0), (-1, slice(None)), (0, slice(None))), ((1, 0), (0, slice(None)), (-1, slice(None))), ((0, -1), (slice(None), 0), (slice(None), -1)), ((0, 1), (slice(None), -1), (slice(None), 0))):
            o = f'{r + dr}_{c + dc}'
            if o in index['cells'] and m[mine].any():   # neighbours share their edge points
                N = index['cells'][o][0]; g = load(o, N); s = max(1, N // n); e = g[theirs]; E = np.interp(np.arange(N + 1), np.arange(n + 1) * N / n, v[mine]); W = np.interp(np.arange(N + 1), np.arange(n + 1) * N / n, m[mine]) > 0; e[W] = np.round(E[W]); write(index, o, g)
        write(index, k, v)
    d = man['national']['dem']; N = np.frombuffer((ROOT / d['file']).read_bytes(), '<i2').reshape(d['rows'], d['cols']).copy()
    for lat, lon in NATIONAL:
        j, i = round((d['north'] - lat) / d['step']), round((lon - d['west']) / d['step']); W = N[j - 1:j + 2, i - 1:i + 2]; ring = np.delete(W.ravel(), 4)
        if N[j, i] > np.median(ring) + 30: left += 1; print('national', lat, lon, int(N[j, i])); N[j, i] = int(np.median(ring))
    if not check: b = N.astype('<i2').tobytes(); (ROOT / d['file']).write_bytes(b); d['sha256'] = hashlib.sha256(b).hexdigest()
    for reg, boxes in TILES.items():
        R = man['regions'][reg]; hz = json.loads((ROOT / R['horizon']['file']).read_text())
        for x0, z0, x1, z1 in boxes:
            T = {}
            for tx in range(x0 // 1000 - 1, x1 // 1000 + 2):
                for tz in range(z0 // 1000 - 1, z1 // 1000 + 2):
                    e = R['tiles'].get(f'{tx}_{tz}')
                    if e: T[tx, tz] = (e, json.loads((ROOT / e['file']).read_text()))
            G = next(iter(T.values()))[1]['grid']; ax = min(t[0] for t in T); az = min(t[1] for t in T); A = np.zeros(((max(t[1] for t in T) - az + 1) * G + 1, (max(t[0] for t in T) - ax + 1) * G + 1))
            at = lambda t: (slice((t[1] - az) * G, (t[1] - az) * G + G + 1), slice((t[0] - ax) * G, (t[0] - ax) * G + G + 1))
            raw = lambda t, k: np.frombuffer(base64.b64decode(t[k]), '<i2').astype(float).reshape(G + 1, G + 1) if t.get(k) else np.zeros((G + 1, G + 1))
            for k, (e, t) in T.items(): A[at(k)] = raw(t, 'hm') / 10 + raw(t, 'hc') / 100
            m = np.zeros(A.shape, bool); s = 1000 / G; Z, X = np.mgrid[0:A.shape[0], 0:A.shape[1]]; X = X * s + ax * 1000; Z = Z * s + az * 1000; box = (X > x0) & (X < x1) & (Z > z0) & (Z < z1)
            hard = box & (np.abs(A) > 9)
            if not hard.any() or np.abs(A[hard]).max() < 40: continue
            m = grow(box & (np.abs(A - np.median(A[box])) > 4.5) & grow(hard, 4), 2) & box; left += int(m.sum()); print(reg, (x0, z0), int(m.sum()), 'points', int(A[m].min()), 'to', int(A[m].max()))
            if check: continue
            V = close(A, m)
            for k, (e, t) in T.items():
                M = m[at(k)]
                if not M.any(): continue
                v = V[at(k)]; hc = raw(t, 'hc'); hc[M] = np.round(v[M] * 100 - raw(t, 'hm')[M] * 10); big = np.abs(hc) > 32000; assert not big.any(); t['hc'] = base64.b64encode(hc.astype('<i2').tobytes()).decode()
                sea = np.frombuffer(base64.b64decode(t['seaDepth']), np.uint8).copy().reshape(G + 1, G + 1) if t.get('seaDepth') else np.zeros((G + 1, G + 1), np.uint8); sea[M] = np.where(v[M] < 0, np.clip(np.round(-v[M] * 10), 1, 255), 0); t['seaDepth'] = base64.b64encode(sea.tobytes()).decode()
                b = json.dumps(t, separators=(',', ':'), ensure_ascii=False).encode(); (ROOT / e['file']).write_bytes(b); e['bytes'] = len(b); e['sha256'] = hashlib.sha256(b).hexdigest()
                key = f'{k[0]}_{k[1]}'
                if key in hz['relief']:   # only the repaired points: the far land has its own sea floor, shared along the borders
                    q = G // 12; far = np.frombuffer(base64.b64decode(hz['relief'][key]), '<i2').copy().reshape(13, 13); b = M[::q, ::q]; far[b] = np.round(v[::q, ::q][b] * 10); hz['relief'][key] = base64.b64encode(far.astype('<i2').tobytes()).decode()
        if not check: b = json.dumps(hz, separators=(',', ':'), ensure_ascii=False).encode(); (ROOT / R['horizon']['file']).write_bytes(b); R['horizon'].update(bytes=len(b), sha256=hashlib.sha256(b).hexdigest())
    if check: print('clean' if not left else f'{left} corrupt points'); sys.exit(1 if left else 0)
    ip.write_text(json.dumps(index, separators=(',', ':'))); mp.write_text(json.dumps(man, indent=1, ensure_ascii=False)); print(left, 'points repaired')


def write(index, k, v):
    b = pack(v); (ROOT / 'relief' / f'{k}.n0r').write_bytes(b); e = index['cells'][k]; index['bytes'] += len(b) - e[2]; e[1] = int(v.max()); e[2] = len(b)


if __name__ == '__main__': main()
