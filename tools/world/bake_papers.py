"""Posters, murals, stickers and litter from asset wave 23 (packs 128-130), drawn flat into one picture: assets/world/papers.webp + papers.json.
The packs hold the art as thin relief geometry; here each piece is seen straight on, painted back to front, then given tears and weather. Run: python3 -I tools/world/bake_papers.py
papers.json: { size: [w, h], cells: [[kind, u0, v0, u1, v1, width m, height m], ...] } with v measured from the bottom, kinds 0 poster, 1 mural, 2 sticker, 3 litter."""
import io, json, random, struct, sys, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
ROOT = Path(__file__).resolve().parents[2]; PACKS = ROOT / 'asset-library/south-africa/packs'; OUT = ROOT / 'assets/world'; W = 2048
LITTER = [2, 4, 5, 6, 8, 9, 10, 12, 16, 17, 18, 19, 20, 21, 23, 24, 25, 26, 28, 31, 32, 36, 37, 38, 39, 40, 41, 42, 43, 44, 46, 47]
SETS = [(0, ['128-paper-city-part01', '128-paper-city-part02'], 'WP', range(1, 33), 8, 256, 340), (1, ['129-woodstock-graffiti-wave23'], 'WG', range(27, 35), 4, 512, 320), (2, ['129-woodstock-graffiti-wave23'], 'WG', range(35, 43), 8, 256, 160), (3, ['130-woodstock-street-litter-wave23'], 'WL', LITTER, 16, 128, 128)]
srgb = lambda c: tuple(int(255 * (12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055) + .5) for v in c[:3])
def tris(b, top):
    n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); d = b[28 + n:]; out = []
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        return np.frombuffer(d, {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    for m in j['meshes']:
        for q in m['primitives']:
            P = acc(q['attributes']['POSITION']); N = acc(q['attributes']['NORMAL']); I = acc(q['indices']).reshape(-1, 3) if 'indices' in q else np.arange(len(P)).reshape(-1, 3); c = srgb(j['materials'][q['material']]['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1]))
            X, Y, Z = (P[:, 0], -P[:, 2], P[:, 1]) if top else (P[:, 0], P[:, 1], P[:, 2]); up = N[:, 1] if top else N[:, 2]
            for t in I:
                u = float(up[t].mean())
                if u > .12: k = .62 + .38 * u if top else 1; out.append((float(Z[t].mean()), np.stack([X[t], Y[t]], 1), tuple(int(v * k) for v in c)))
    return sorted(out, key=lambda t: t[0])
def draw(T, w, h, fill):
    A = np.concatenate([t[1] for t in T]); lo, hi = A.min(0), A.max(0); s = hi - lo; q = 3; k = (np.array([w, h]) - 6) * q / s if fill else np.full(2, min((w - 6) / s[0], (h - 6) / s[1]) * q); im = Image.new('RGBA', (w * q, h * q)); d = ImageDraw.Draw(im); o = (np.array([w, h]) * q - s * k) / 2
    for _, t, c in T: d.polygon([(o[0] + (x - lo[0]) * k[0], o[1] + (hi[1] - y) * k[1]) for x, y in t], fill=c + (255,))
    im = im.resize((w, h), Image.LANCZOS); return im, float(s[0] * w / ((w * q - 2 * o[0]) / q)), float(s[1] * h / ((h * q - 2 * o[1]) / q))
def noise(w, h, step, r): return Image.fromarray(r.integers(0, 256, (max(2, h // step), max(2, w // step)), dtype=np.uint8)).resize((w, h), Image.BICUBIC)
def weather(im, kind, n):
    r = np.random.default_rng(1000 + n * 17 + kind * 5000); w, h = im.size; a = im.getchannel('A'); rgb = im.convert('RGB')
    fine, big = np.asarray(noise(w, h, 5, r), float) / 255, np.asarray(noise(w, h, 46, r), float) / 255; c = np.asarray(rgb, float)
    if kind == 0:   # paper: creases, a yellowed top layer, glue bubbles
        c = c * (.9 + .16 * big[..., None]); c = c * .93 + np.array([226, 212, 180]) * .07
        for _ in range(3): x = r.integers(20, w - 20); s = r.uniform(-.25, .25); col = (np.arange(h) * s + x).astype(int).clip(1, w - 2); c[np.arange(h), col] *= 1.13; c[np.arange(h), col - 1] *= .84
    elif kind == 1: c = c * (.88 + .2 * big[..., None])
    A = np.asarray(a, float)
    if kind in (0, 1): A = A * np.clip((fine * .55 + big * .75 - (.2 if kind == 0 else .3)) * 7, 0, 1) if n % 3 else A * np.clip((fine * .5 + big * .8 - .12) * 9, 0, 1)
    if kind == 0 and n % 2:   # half of them have lost a corner or a strip
        m = Image.new('L', (w, h), 255); d = ImageDraw.Draw(m); side = int(r.integers(0, 3)); q = [(0, 0)]; e = int(r.uniform(.16, .42) * (w if side < 2 else h)); 
        pts = [(e + r.integers(-14, 15), 0)] + [(e * (1 - t) + r.integers(-12, 13), t * e * 1.5) for t in np.linspace(.12, .95, 9)] + [(0, e * 1.5)] if side < 2 else [(x, h - e * .7 + r.integers(-16, 17) + x * r.uniform(-.05, .05)) for x in np.linspace(w, 0, 15)] + [(0, h), (w, h)]
        if side < 2: pts = [(0, 0)] + pts
        if side == 1: pts = [(w - x, y) for x, y in pts]
        d.polygon([(float(x), float(y)) for x, y in pts], fill=0); edge = np.asarray(m.filter(ImageFilter.GaussianBlur(2.2)), float); c = np.where(((edge > 60) & (edge < 254))[..., None], c * .35 + np.array([232, 226, 210]) * .65, c); A = np.minimum(A, np.asarray(m.filter(ImageFilter.GaussianBlur(.7)), float))
    return Image.merge('RGBA', [*Image.fromarray(c.clip(0, 255).astype(np.uint8)).split(), Image.fromarray(A.clip(0, 255).astype(np.uint8))])
def main():
    H = sum(-(-len(ids) // per) * h for _, _, _, ids, per, _, h in SETS); sheet = Image.new('RGBA', (W, H)); cells = []; y = 0
    for kind, packs, pre, ids, per, w, h in SETS:
        src = {}
        for p in packs:
            z = zipfile.ZipFile(PACKS / (p + '.zip')); src |= {Path(n).name[:4]: (z, n) for n in z.namelist() if n.endswith('.glb')}
        for i, k in enumerate(ids):
            z, n = src[f'{pre}{k:02d}']; im, mw, mh = draw(tris(z.read(n), kind == 3), w, h, kind == 0); im = weather(im, kind, i); X, Y = i % per * w, y + i // per * h; sheet.paste(im, (X, Y))
            cells.append([kind] + [round(v, 5) for v in (X / W, 1 - (Y + h) / H, (X + w) / W, 1 - Y / H)] + [round(mw, 3), round(mh, 3)])
        y += -(-len(ids) // per) * h
    # colour runs out under the clear parts, so small versions of the picture get no dark rims
    a = sheet.getchannel('A'); under = Image.new('RGB', sheet.size, (150, 140, 124)); far = sheet
    solid = Image.composite(sheet.convert('RGB'), under, a.point(lambda v: 255 if v > 8 else 0)); blur = sheet.convert('RGBa').filter(ImageFilter.GaussianBlur(5)).convert('RGBA'); solid = Image.composite(solid, blur.convert('RGB'), a.point(lambda v: 255 if v > 8 else 0)); solid.putalpha(a)
    solid.save(OUT / 'papers.webp', quality=82, alpha_quality=88, method=6, exact=True); (OUT / 'papers.json').write_text(json.dumps({'size': [W, H], 'cells': cells}, separators=(',', ':')) + '\n'); print(W, H, len(cells), (OUT / 'papers.webp').stat().st_size // 1024, 'KB')
main()
