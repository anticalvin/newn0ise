#!/usr/bin/env python3
"""Police station kit: public halls and holding room scenes, from wave 37 and the second holding room revision. Fictional rooms, not the plan of any real station.

  python3 -I tools/world/bake_station.py       reads asset-library/south-africa/packs/292-*.zip and revisions/holding-room-v2/*.zip, writes data/world/za/station.bin and station.json

Sizes are kept. Loaded only when somebody comes near a station door, or is arrested.
"""
import importlib.util, os, zipfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('bake_kit', os.path.join(HERE, 'bake_kit.py')); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
# name: (pack, model, most triangles)
P = {
  'hall-cape': ('292', '01-cape-public-lobby', 41000), 'hall-jozi': ('292', '01-jozi-public-lobby', 41000), 'hall-durban': ('292', '01-durban-public-lobby', 41000),
'room-sage': ('v2', '01-sage-room-doorless', 24000), 'room-warm': ('v2', '02-warm-room-doorless', 24000), 'room-blue': ('v2', '03-blue-room-doorless', 24000), 'door-sage': ('v2', '10-separate-decorative-door', 6000),
}
def main():
    out = {}
    V2 = os.path.join(K.PACKS, '..', 'revisions', 'holding-room-v2'); files = [(z.split('-')[0], os.path.join(K.PACKS, z)) for z in sorted(os.listdir(K.PACKS)) if z.startswith('292-')] + [('v2', os.path.join(V2, z)) for z in sorted(os.listdir(V2)) if z.endswith('.zip')]
    for pack, path in files:
        with zipfile.ZipFile(path) as Z:
            for n in Z.namelist():
                m = os.path.basename(n)[:-4]; k = next((k for k, q in P.items() if n.endswith('.glb') and q[1] == m and q[0] == pack), None)
                if not k or k in out: continue
                g = K.weld(*K.flat(*K.glb(Z.read(n)))); size = float((g[0].max(0) - g[0].min(0)).max()); full = g
                for d in (1500, 1300, 1150, 1000, 880, 780, 700, 620, 560, 460, 380, 310, 250, 200, 150, 110, 80, 60, 46):
                    if len(g[3]) <= 3 * P[k][2]: break
                    g = K.simple(*full, size / d) or g
                out[k] = g; print(k, len(full[3]) // 3, len(g[3]) // 3, g[0].min(0).round(2).tolist(), g[0].max(0).round(2).tolist())
    gone = set(P) - set(out)
    if gone: raise SystemExit('not in the packs: ' + ' '.join(sorted(gone)))
    for k, (p, n, c, i) in list(out.items()):   # halls: the middle of the room is the origin and the floor is at nought; waiting rooms: centred, as they are drawn
        if k == 'door-sage': out[k] = (p, n, c, i); continue   # its hinge is the origin
        lo, hi = p.min(0), p.max(0); out[k] = (p - np.array([0, .145, -4.0]) if k.startswith('hall') else p - np.array([(lo[0] + hi[0]) / 2, -.012, (lo[2] + hi[2]) / 2]), n, c, i)
    bars = lambda k: np.median(out[k][2][(np.abs(out[k][0][:, 2] - 1.555) < .03) & (np.abs(out[k][0][:, 0]) > .7) & (np.abs(out[k][0][:, 1] - 1.7) < .5)], 0) if k.startswith('room') else np.median(out[k][2], 0)
    p, n, c, i = out['door-sage']; own = bars('door-sage')   # one leaf, in the colour of each room's bars
    for t in ('sage', 'warm', 'blue'): out['door-' + t] = (p, n, np.clip(c * (bars('room-' + t) / own), 0, 1), i); print(t, bars('room-' + t).round(3).tolist(), own.round(3).tolist())
    for k, (p, n, c, i) in list(out.items()):   # one mesh holds 65 536 corners: a hall is drawn as two halves
        if len(p) < 60000: continue
        t = i.reshape(-1, 3); left = p[t][:, :, 0].mean(1) < 0; del out[k]
        for q, w in ((k, left), (k + '-b', ~left)):
            u, r = np.unique(t[w], return_inverse=True); out[q] = (p[u], n[u], c[u], r.reshape(-1).astype(i.dtype))
    K.pack(out, 'station', False)
main()
