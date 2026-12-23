"""Generate the world's ground and rock textures. Original and procedural: no photograph or downloaded texture is used, so there is nothing to license.
Every layer tiles in both directions. Writes assets/world/surfaces-color.webp and surfaces-relief.webp: layers stacked top to bottom,
  color  : rgb albedo (sRGB)
  relief : r, g = normal x, y; b = height
Layers: 0 sandstone cliff, 1 boulder scree, 2 fynbos from above, 3 dry veld and earth, 4 asphalt.
  python3 tools/world/surfaces.py [--preview out.png]
"""
import sys, os, numpy as np
from PIL import Image
N = 1024
Y, X = np.mgrid[0:N, 0:N] / N
def rng(s): return np.random.default_rng(s)
def norm(a): a = a - a.min(); return a / (a.max() + 1e-9)
def noise(seed, beta=2.0, lo=1, hi=None, ax=1.0, ay=1.0):
    """tileable noise: random phases under a power law, optionally stretched"""
    f = np.fft.fftfreq(N) * N; fx, fy = np.meshgrid(f * ax, f * ay); r = np.hypot(fx, fy); r[0, 0] = 1
    amp = r ** (-beta / 2); amp[r < lo] = 0
    if hi: amp *= np.exp(-(r / hi) ** 2)
    amp[0, 0] = 0
    a = np.fft.ifft2(np.fft.fft2(rng(seed).standard_normal((N, N))) * amp).real
    return a / (a.std() + 1e-9)
def cells(seed, n, sx=1.0, sy=1.0, warp=None):
    """tileable Worley noise on a jittered grid of about n cells (sy > 1 flattens them): nearest and second distance in cell units, cell id"""
    gx = max(1, int(round(np.sqrt(n / sy * sx)))); gy = max(1, int(round(n / gx))); g = rng(seed); px, py = g.random((gy, gx)), g.random((gy, gx)); x, y = X, Y
    if warp is not None: x, y = X + warp[0], Y + warp[1]
    u, v = x * gx, y * gy; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); f1 = np.full((N, N), 9.0); f2 = f1.copy(); k = np.zeros((N, N), int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cu, cv = iu + a, iv + b; mu, mv = cu % gx, cv % gy; d = np.hypot(cu + px[mv, mu] - u, cv + py[mv, mu] - v); near = d < f1; f2 = np.where(near, f1, np.minimum(f2, d)); k = np.where(near, mv * gx + mu, k); f1 = np.where(near, d, f1)
    return f1, f2, k % n
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): t = t[..., None] if np.ndim(t) == 2 else t; return a + (b - a) * t
def rgb(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.0
_F = np.fft.fftfreq(N)
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (_F[None] ** 2 + _F[:, None] ** 2))).real
def cavity(h, s=(3, 10, 30)): return sum(np.clip((blur(h, k) - h) / (blur(np.abs(h - blur(h, k)), k * 2) + 1e-4), -2, 2) for k in s) / len(s)
def relief(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n

def sandstone():
    """a cliff face 24 m on a side: beds of uneven thickness, each broken by its own joints, weathered back along the partings"""
    g = rng(7); warp = blur(noise(1, 2.6, 1, 12), 2) * .006 + noise(2, 2.2, 6, 60) * .0016; y = (Y + warp) % 1.0
    t = [];
    while sum(t) < 1: t.append(g.choice([.018, .03, .05, .085, .13], p=[.22, .28, .24, .17, .09]) * g.uniform(.8, 1.25))
    t = np.array(t) / sum(t); e = np.concatenate([[0], np.cumsum(t)]); i = np.clip(np.searchsorted(e, y, 'right') - 1, 0, len(t) - 1); f = (y - e[i]) / t[i]; th = t[i]
    out = g.random(len(t))[i]; hue = g.random(len(t))[i]; soft = (g.random(len(t)) < .3)[i]
    edge = np.minimum(f, 1 - f) * th * N                                              # pixels to the bed parting
    h = .5 + .3 * (out - .5) - .22 * soft
    joints = np.zeros((N, N)); block = np.zeros((N, N))
    for b in range(len(t)):
        m = i == b; n = max(2, int(round(.42 / (t[b] + .035)))); c = np.sort(g.random(n)); wob = noise(100 + b, 2.4, 2, 40) * .004 + (f - .5) * g.uniform(-.03, .03)
        xx = (X + wob)[m]; d = np.abs(xx[:, None] - np.concatenate([c - 1, c, c + 1])[None]); k = d.argmin(1); joints[m] = d.min(1) * N; block[m] = g.random(3 * n)[k]
    h += .1 * (block - .5)
    big = noise(3, 2.8, 2, 30); h += .035 * big + .02 * noise(4, 2.0, 8) + .012 * noise(5, 1.2, 40)
    h -= .3 * np.exp(-edge / 2.6) * (.5 + .5 * smooth(-1, 1, noise(6, 2, 3, 40))) + .1 * np.exp(-edge / 9)
    h -= .26 * np.exp(-joints / 2.2) * smooth(-.9, .8, noise(8, 2, 3, 40)) + .06 * np.exp(-joints / 10)
    F1, F2, _ = cells(9, 900, sx=1, sy=1.6); pits = smooth(.75, .2, F1) * smooth(.6, 1.6, noise(10, 2.4, 2, 24)); h -= .09 * pits     # honeycomb weathering
    F1, F2, id2 = cells(11, 2600, warp=(noise(12, 2, 4, 60) * .004, noise(13, 2, 4, 60) * .004)); h += .03 * (rng(14).random(2600)[id2] - .5) - .035 * np.exp(-(F2 - F1) * 9)
    cv = cavity(h)
    c = mix(rgb(0xa79a84), rgb(0x8f826e), norm(big) * .8); c = mix(c, rgb(0xb98f63), smooth(.62, .95, hue) * .75); c = mix(c, rgb(0x857b6c), smooth(.35, .1, hue) * .7)
    iron = smooth(.5, 1.7, noise(15, 2.4, 2, 50, ax=1, ay=.55)); c = mix(c, rgb(0xa8683a), iron * .55)
    c = mix(c, rgb(0xcdbfa6), smooth(.7, 1.9, noise(16, 2.0, 3, 90)) * .5)
    streak = smooth(.35, 1.5, noise(17, 2.2, 3, 200, ax=1, ay=.07) + .5 * noise(18, 2, 8, 300, ax=1, ay=.1)); c = mix(c, rgb(0x3f3c37), streak * .58)      # black water stains
    lich = smooth(.9, 1.6, noise(19, 1.5, 12, 260)); c = mix(c, rgb(0x8b8d70), lich * .45)
    c = c * (.86 + .28 * block[..., None] * .5 + .07 * noise(20, 1.0, 30)[..., None]) * np.clip(1 - .34 * cv, .25, 1.3)[..., None]
    return c, h, 34

def stones(seed, n, sy=1.0):
    F1, F2, k = cells(seed, n, sy=sy, warp=(noise(seed + 50, 2, 6, 80) * .003, noise(seed + 51, 2, 6, 80) * .003)); g = rng(seed + 1); size = g.uniform(.35, 1, n)[k]
    a, b = g.uniform(-1, 1, n)[k], g.uniform(-1, 1, n)[k]; gap = F2 - F1; body = smooth(.02, .42, gap) ** .7 * size; return body, k, gap, a, b
def scree():
    """broken rock 12 m on a side"""
    h = np.zeros((N, N)); c = np.ones((N, N, 3)) * rgb(0x5f5647); c = c * (1 + .1 * noise(30, 1.4, 6))[..., None]; g = rng(31)
    for n, amp, cover in ((9000, .1, 1), (2200, .22, .8), (420, .42, .62), (90, .75, .4)):
        body, k, gap, _, _ = stones(n, n); keep = (g.random(n) < cover)[k]; top = body * amp + .05 * amp * noise(n + 3, 2, 8); on = keep & (top > h * (.35 if n < 9000 else 0)) & (gap > .05)
        tone = mix(rgb(0x9b9080), rgb(0x6d6558), g.random(n)[k]); tone = mix(tone, rgb(0xa77c55), (g.random(n) < .22)[k] * .6); w = smooth(.03, .12, gap) * on; c = mix(c, tone * (.92 + .1 * noise(n + 4, 1.4, 10))[..., None], w); h = np.where(on, np.maximum(h, top), h)
    c = mix(c, rgb(0x6e7050), smooth(1.1, 1.9, noise(33, 2, 4, 80)) * .5); cv = cavity(h, (3, 9)); return c * np.clip(1 - .4 * cv, .2, 1.25)[..., None], h, 26
def fynbos():
    """low scrub from above, 16 m on a side: rounded bushes of many greens, restio tufts, bare sand between"""
    h = .04 * norm(noise(40, 1.8, 4)); c = mix(rgb(0x8b7c5e), rgb(0x6d6148), norm(noise(41, 2, 3))); g = rng(42); pal = np.array([rgb(v) for v in (0x5a6038, 0x6b6a3c, 0x47522f, 0x6a693f, 0x55603f, 0x74703f, 0x3f4a2c, 0x6f7650)])
    for n, amp, cover in ((5200, .16, .75), (1500, .36, .7), (380, .7, .62)):
        w = (noise(n, 2, 8, 120) * .005, noise(n + 1, 2, 8, 120) * .005); F1, F2, k = cells(n + 2, n, warp=w); r = g.uniform(.45, .85, n)[k]; dome = np.sqrt(np.clip(1 - (F1 / r) ** 2, 0, 1)); keep = (g.random(n) < cover)[k]
        leaf = noise(n + 5, .9, 30); top = dome * amp * (1 + .16 * leaf); on = keep & (top > h) & (dome > .12); tone = pal[g.integers(0, len(pal), n)[k]] * (.7 + .36 * dome + .09 * leaf)[..., None]; flower = (g.random(n) < .05)[k] & (leaf > 1.3); tone = np.where(flower[..., None], rgb(0xb9866a), tone)
        c = np.where(on[..., None], tone, c); h = np.where(on, top, h)
    cv = cavity(h, (4, 12)); return c * np.clip(1 - .34 * cv, .3, 1.12)[..., None], h, 22
def veld():
    """short dry grass over earth, 6 m on a side: soft clumps, fine stalks lying every way, small stones"""
    c = mix(rgb(0x8d7550), rgb(0xa08a62), norm(noise(60, 2.2, 2, 200))); h = .16 * norm(noise(61, 1.6, 4)); g = rng(62); f = np.fft.fftfreq(N) * N; fx, fy = np.meshgrid(f, f); stalk = np.zeros((N, N))
    for s in range(12):
        a = s / 12 * np.pi + .13; u, v = fx * np.cos(a) + fy * np.sin(a), -fx * np.sin(a) + fy * np.cos(a); amp = np.exp(-(u / 60) ** 2) * np.exp(-((np.abs(v) - 210) / 120) ** 2); q = np.fft.ifft2(np.fft.fft2(rng(63 + s).standard_normal((N, N))) * amp).real; stalk = np.maximum(stalk, q / q.std() * smooth(-.2, 1.4, noise(170 + s, 2, 5, 60)))
    tuft = norm(noise(80, 1.3, 6, 150)) * .6 + .4 * smooth(-1.6, 1.8, noise(82, 1.6, 4, 40)); b = smooth(1.2, 3.2, stalk) * (.25 + .75 * tuft); c = mix(c, mix(rgb(0x9a8a56), rgb(0x7c7a48), smooth(-1, 1, noise(81, 2, 2, 30))), tuft * .5); c = mix(c, rgb(0xb7a570), b * .4); h += .3 * tuft + .2 * b
    body, k, gap, _, _ = stones(82, 7200); w = smooth(.05, .16, gap) * (g.random(7200) < .1)[k] * (1 - tuft * .8); c = mix(c, mix(rgb(0x9c9180), rgb(0x7a6a55), g.random(7200)[k]), w); h = np.maximum(h, body * .35 * w); cv = cavity(h, (3, 9)); return c * np.clip(1 - .22 * cv, .4, 1.2)[..., None], h, 9
def asphalt():
    """tar 5 m on a side: chippings in bitumen, hairline and crocodile cracks, a sealed crack, oil"""
    body, k, gap, _, _ = stones(90, 42000); g = rng(91); v = g.random(42000)[k]; c = mix(rgb(0x3b3b3c), rgb(0x6f6d69), smooth(.02, .2, gap) * (.25 + .75 * v ** 2)); h = .35 * body + .05 * noise(92, 2, 3, 60); c = c * (1 + .06 * noise(93, 2.4, 2, 40))[..., None]
    F1, F2, _ = cells(94, 26, warp=(noise(95, 2.2, 3, 120) * .012, noise(96, 2.2, 3, 120) * .012)); crack = np.exp(-(F2 - F1) * 95) * smooth(.1, 1.0, noise(97, 2, 2, 12)); F1, F2, _ = cells(98, 420, warp=(noise(99, 2, 6, 120) * .004, noise(89, 2, 6, 120) * .004)); croc = np.exp(-(F2 - F1) * 26) * smooth(1.15, 1.8, noise(88, 2.4, 2, 9)); k2 = np.clip(crack + croc * .8, 0, 1); c = mix(c, rgb(0x1b1b1b), k2 * .85); h -= .6 * k2
    oil = smooth(1.2, 2.4, noise(87, 2.4, 2, 24)); c = mix(c, rgb(0x232323), oil * .5); dust = smooth(.6, 2, noise(86, 2.2, 2, 60)); c = mix(c, rgb(0x7d7463), dust * .2); return c, h, 7
layers = [sandstone(), scree(), fynbos(), veld(), asphalt()]
col, rel = [], []
LUM = (.2, .15, .08, .2, .07)                                                      # mean linear brightness of each layer; ground.js divides by the same numbers
for (c, h, k), want in zip(layers, LUM):
    c = np.clip(c, 0, None)
    for _ in range(6): c = c * (want / float((np.clip(c, 0, 1) ** 2.2 @ [.3, .55, .15]).mean())) ** (1 / 2.2)
    h = norm(np.clip(h, *np.percentile(h, [.2, 99.8]))); n = relief(h, k); col.append(np.clip(c, 0, 1)); rel.append(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, h], -1))
u8 = lambda a: (np.clip(np.concatenate(a, 0), 0, 1) * 255 + .5).astype(np.uint8)
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/world'); os.makedirs(root, exist_ok=True)
Image.fromarray(u8(col)).save(os.path.join(root, 'surfaces-color.webp'), quality=84, method=6); Image.fromarray(u8(rel)).save(os.path.join(root, 'surfaces-relief.webp'), quality=86, method=6)
if '--preview' in sys.argv:
    L = np.array([-.5, .55, .67]); L = L / np.linalg.norm(L); rows = []
    for c, r in zip(col, rel): n = np.dstack([r[..., :2] * 2 - 1, np.zeros((N, N))]); n[..., 2] = np.sqrt(np.clip(1 - n[..., 0] ** 2 - n[..., 1] ** 2, 0, 1)); s = np.clip(n @ L, 0, 1)[..., None]; rows.append(np.clip(c ** 2.2 * (s * 1.5 + .25), 0, 1) ** (1 / 2.2))
    p = np.concatenate(rows[:3], 1); q = np.concatenate(rows[3:] + [np.tile(rows[0][::2, ::2], (2, 2, 1))], 1); Image.fromarray((np.concatenate([p, q], 0) * 255).astype(np.uint8)).resize((1536, 1024)).save(sys.argv[sys.argv.index('--preview') + 1])
