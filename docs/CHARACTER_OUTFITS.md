# Character: outfits, eyes, hair speed, world start

## Working
- **Outfit slots** (each its own piece, own colour, fabric and fit): full outfit (library suit), top (9 cuts), bottom (8 cuts), **outerwear** (vest, crop jacket, bomber, jacket, hoodie), shoes (6), headwear, glasses. Cuts are cut from the body mesh by smooth fields, so they follow every body morph and pose. Sleeve, hem, neckline, leg length and waist are sliders.
- Outerwear layers over a top or a full outfit (it sits 2 to 4 cm off the skin by the Fit slider).
- **Presets** (Street, Smart, Summer, Winter, Gym, Festival, Evening, Layered), **Shuffle outfit**, **Share outfit** (a text code `n0fit1.…`, paste it on any look) and **Copy share link** (the whole look in the URL hash).
- **Eyes**: the eyeball and its cornea shell follow the opening of the socket, so Eye size, height, spacing, corners and bags keep the iris proportioned. Regression: `studio-app/test/eye-morph.cjs`.
- **Hair speed**: hair and brow assets are prefetched and cached once the page is idle, so a hairstyle tile shows its cards in about one frame instead of a download; strand rebuild starts after 160 ms (was 500). Strands still grow in slices behind the cards.
- **World start**: *Play as character* shows a marker, tap the ground (or a surface) to move it, **Play here** confirms, Cancel returns. Default spot: the saved start, else the player, else where the camera looks. Test: `studio-app/test/world-place.cjs`.

## Approximated
- Cuts are skin-hugging shells (no seams, pockets, folds or collars); hotpants and bike shorts look alike at this resolution. The cloth tee is still the only simulated garment.
- No skirts, dresses or coats longer than the hip: the cut field keeps the two legs separate, so those need real garment meshes.
- Eyeball fit is measured from the socket ring on the base mesh (gain 1.6, clamped 0.8 to 1.9); extreme combined morphs can still poke the sclera through a lid.

## Planned
- Accessories as separate slots (necklace, watch, bracelet, earrings, bag, gloves, socks).
- Library garments for skirts, dresses, coats and trousers with real seams (CC0 MakeHuman clothes or authored GLB).
- Pattern and print per piece (stripes, checks, camo), two-tone colours.
- Hair: Web Worker for the strand build, hair-card generator from a groom, more styles. Options researched: Three-Hair (MIT, hair-card demo), WebHairSim (strand ribbons), MakeHuman hair (CC0, in use). None is a drop-in for this rig; none integrated.
- Cloud share (short links) instead of the long URL.
