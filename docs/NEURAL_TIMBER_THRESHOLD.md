# Ring House / timber threshold — original architectural kit

The user's reference emphasizes a generous shaped timber ring, dark geometric fretwork with real voids, and a warmly furnished adjoining dining room. This pass takes those architectural principles, not the pictured room layout.

Ring House is a separate named Signal Ridge annex, not an update to the existing Ridge property. Its listening nook leads through a 2.72 m diameter ring into a four-person dining room. Its dark joinery frame, crafted timber ring, open rectangular-key fretwork and layered pendant are native modeled geometry. The dining chairs have unusual tall, open timber backs and rust upholstered seats. The annex's Frontier view and central path to the terrace remain intact.

## Reusable authoring module

`projects/templates/neural-net/timber-threshold.js` exports:
- `timberThreshold({id,at,turn,width,height,outer,innerRadius,center,depth})`: solid annular opening with layered bevel cross-section, segmented curved joinery and clipped fretwork.
- `timberScreen({id,at,turn,width,height})`: standalone open timber screen using the same original geometric grammar.
- `thresholdDiningChair()`, `timberPendant()`: native Film mesh builders.
- `fretSegments(...)`: bounded planar segments of the actual fret geometry, useful for editable native asset authoring, collision and inspection.

Ring House has its own local furnishing and primary-address entry. Existing version-1 saves read into a version-2 view without any write; a later explicit save or primary selection writes the new format and initializes the annex independently. Existing Ridge and Tideglass geometry, materials, sky, seat positions and records are preserved, with exact SHA-256 compilation fingerprints tested against the prior release. No shared visitor or publication functionality is added.

The grid clips against the annulus; there is no backing plane, no opacity trick and no collision box over the opening. Ring inner radius 1.36 m, center 1.31 m above the finished floor, so the bottom rim is below rather than across the walking surface. The denser design uses 329 individual geometrical fret segments and only 6,456 triangles for the threshold itself. A Rapier capsule can pass the full central doorway and existing hallway; the 13 annex seat supports and stand destinations remain connected to the entrance. The existing thirteen Ridge and eleven Tideglass seats remain unchanged.

## Verification

Run `node --test tools/neural-net-timber-threshold-test.mjs tools/neural-net-residences-test.mjs tools/neural-net-test.mjs tools/neural-net-workshop-test.mjs`. The threshold test probes genuine open/blocked samples and the doorway capsule, the integrated habitat's reachable cells and seat supports, and does not rely on rendered appearance to infer collision.

`CHROME=... node tools/neural-net-timber-threshold-browser.mjs` uses actual Film, Rapier and Neural-Net Paint in a focused browser. It captures the entrance, fret detail, dining-side reverse and side perspective; checks ring/edge rays, private visit, real furnishings and safe return. It is not full production-browser or multi-user online verification.
