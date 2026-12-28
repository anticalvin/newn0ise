"""Generate the surfaces of the built city: plaster, brick, concrete and sheet metal. Original and procedural, like surfaces.py: nothing downloaded, nothing to license.
The colour of a wall is its own paint; these say what the paint sits on. Four tiling layers stacked top to bottom in assets/world/city.webp:
  r, g = normal x, y; b = how light or dark the spot is against its surroundings (128 = as painted)
Layers: 0 plaster, 1 brick, 2 concrete, 3 sheet metal.
  python3 tools/world/city.py [--preview out.png]
"""
import sys, os, numpy as np
from PIL import Image
N = 1024
Y, X = np.mgrid[0:N, 0:N] / N
F = np.fft.fftfreq(N) * N; FX, FY = np.meshgrid(F, F)
def noise(seed, beta=2.0, lo=1, hi=None, ax=1.0, ay=1.0):
    r = np.hypot(FX * ax, FY * ay); r[0, 0] = 1; amp = r ** (-beta / 2); amp[r < lo] = 0
    if hi: amp = amp * np.exp(-(r / hi) ** 2)
    amp[0, 0] = 0; a = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N))) * amp).real; return a / (a.std() + 1e-9)
def cells(seed, n, warp=0.0):
    """tileable Worley noise: distance to the nearest point and the next, and which point it was"""
    k = max(1, int(round(np.sqrt(n)))); g = np.random.default_rng(seed); px, py = g.random((k, k)), g.random((k, k)); u, v = (X + warp * noise(seed + 1, 2, 4, 90)) * k, (Y + warp * noise(seed + 2, 2, 4, 90)) * k
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); f1 = np.full((N, N), 9.0); f2 = f1.copy(); at = np.zeros((N, N), int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cu, cv = iu + a, iv + b; mu, mv = cu % k, cv % k; d = np.hypot(cu + px[mv, mu] - u, cv + py[mv, mu] - v); near = d < f1; f2 = np.where(near, f1, np.minimum(f2, d)); at = np.where(near, mv * k + mu, at); f1 = np.where(near, d, f1)
    return f1, f2, at
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pits(seed, n, share, r=.38):
    f1, _, k = cells(seed, n, .001); g = np.random.default_rng(seed + 9); on = (g.random(k.max() + 1) < share)[k]; size = (r * g.uniform(.35, 1, k.max() + 1))[k]; return on * smooth(1, .35, f1 / size)
def cracks(seed, n, width, where):
    f1, f2, _ = cells(seed, n, .013); return np.exp(-(f2 - f1) * width) * smooth(where, where + .8, noise(seed + 5, 2.2, 2, 10))
def plaster():
    """3 m of painted plaster: the float's long arcs, sand in the mix, hairline cracks, and places where paint has let go"""
    arc = noise(1, 2.0, 5, 70, ax=1, ay=.45) * .55 + noise(2, 2.0, 5, 70, ax=.45, ay=1) * .45; sand = noise(3, .5, 60, 330); h = .010 * arc + .0042 * sand + .02 * noise(4, 3, 2, 10)
    ck = cracks(5, 14, 150, .3) + .6 * cracks(6, 90, 60, 1.2); h -= .03 * ck; lost = smooth(1.45, 1.62, noise(7, 2.3, 3, 160)); h -= .028 * lost
    t = 1 + .045 * arc + .03 * sand + .07 * noise(8, 2.4, 1, 14) - .34 * np.clip(ck, 0, 1); return h, t * (1 - .26 * lost), 60
def brick():
    """1.4 m of brick face: wire-cut drag marks, grit torn out, chipped spots, salt"""
    drag = noise(20, 1.2, 14, 300, ax=1, ay=.22); h = .011 * drag + .012 * noise(21, .8, 40, 330) + .012 * noise(22, 2.2, 6, 60); p = np.clip(pits(23, 2600, .28) + pits(26, 420, .16, .42), 0, 1); h -= .045 * p
    salt = smooth(.8, 2.0, noise(24, 2, 3, 90)); return h, 1 + .09 * drag + .06 * noise(25, 1, 30) - .38 * p + .2 * salt, 44
def concrete():
    """2.5 m of cast concrete: cream worn off the stones, air holes, stains, a crack or two, old gum"""
    f1, f2, k = cells(40, 9000, .001); g = np.random.default_rng(41); stone = smooth(.08, .4, f2 - f1) * (.3 + .7 * g.random(k.max() + 1)[k]); worn = smooth(-.3, 1.2, noise(42, 2.2, 2, 40)); hole = pits(43, 1500, .3, .3); ck = cracks(44, 9, 170, .1) + .5 * cracks(45, 60, 70, 1.3); gum = pits(46, 380, .07, .24)
    h = .02 * stone * worn + .008 * noise(47, .7, 50, 330) + .015 * noise(48, 2.6, 2, 30) - .04 * hole - .055 * ck + .008 * gum; stain = smooth(.5, 1.9, noise(49, 2.5, 1, 40))
    return h, 1 + .14 * (stone - .45) * worn + .06 * noise(50, 1, 40) + .07 * noise(51, 2.6, 1, 12) - .22 * stain - .42 * hole - .5 * np.clip(ck, 0, 1) - .4 * gum, 40
def metal():
    """2.4 m of old painted sheet: runs, scratches, blistered paint and rust eating outward from the edges of it"""
    rust = smooth(.75, 1.7, noise(60, 2.1, 3, 200) + .35 * noise(61, 2, 3, 200, ax=1, ay=.12)); blist = pits(62, 5000, .3, .4) * smooth(.1, 1.1, noise(63, 2, 3, 40)); scratch = smooth(2.5, 3.6, np.abs(noise(64, .6, 30, 330, ax=1, ay=.05))) + smooth(2.7, 3.8, np.abs(noise(65, .6, 30, 330, ax=.06, ay=1)))
    h = .004 * noise(66, 2.4, 2, 40) + .012 * blist - .02 * rust + .012 * rust * noise(67, .8, 30, 330) - .008 * scratch; run = noise(68, 2, 3, 200, ax=1, ay=.05); return h, 1 + .06 * run + .05 * noise(69, 2, 2, 60) - .42 * rust * (1 + .25 * noise(70, 1.2, 20)) - .1 * blist + .2 * np.clip(scratch, 0, 1), 60
out = []
for h, t, k in (plaster(), brick(), concrete(), metal()):
    n = np.stack([-(np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); t = t / t.mean(); out.append(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(t * .5, 0, 1)], -1))
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/world/city.webp'); Image.fromarray((np.concatenate(out, 0) * 255 + .5).clip(0, 255).astype(np.uint8)).save(root, quality=84, method=6)
if '--preview' in sys.argv:
    L = np.array([-.55, .5, .67]); L /= np.linalg.norm(L); paint = [(.72, .60, .44), (.36, .15, .10), (.36, .35, .32), (.22, .36, .38)]; rows = []
    for a, c in zip(out, paint): n = a[..., :2] * 2 - 1; z = np.sqrt(np.clip(1 - (n ** 2).sum(-1), 0, 1)); s = np.clip(n[..., 0] * L[0] + n[..., 1] * L[1] + z * L[2], 0, 1); rows.append(np.clip(np.array(c) * (a[..., 2:] * 2) * (s[..., None] * 1.4 + .15), 0, 1) ** (1 / 2.2))
    Image.fromarray((np.concatenate([np.concatenate(rows[:2], 1), np.concatenate(rows[2:], 1)], 0) * 255).astype(np.uint8)).resize((1400, 1400)).save(sys.argv[sys.argv.index('--preview') + 1])
