# Graphics stack reconciliation

Integrates the seven stacked pull requests #570, #571, #572, #573, #574,
#580 and #597 (tip `a83525a0`) with the newer main at `fde3984b`. The
original source features and illustrations are preserved; generated bundles are
rebuilt against the current application, not copied from the older stack.
The illustrations in [FLEX-GRAPHICS](FLEX-GRAPHICS.md) are the original
branch's reference captures, not new integration screenshots.

## Preservation and safeguards

- Core's authenticated private Online launch, actual loaded-release validation,
  ephemeral saves and live peer drawing are retained. The 27 existing account,
  MZANZI launcher, presence and world integration tests pass.
- BuilderChars retains the current character generation, native appearance,
  wardrobe and cloning hooks, with City-only lighting on those material copies.
  Figure and Studio bundles build to exactly the pre-integration blob hashes.
- Volumetric clouds, Cape tablecloth, light cones, room shafts and lens/film
  passes are present. Low/coarse and adaptive fallback retain the painted sky,
  lamps and cheap vehicle light dots/pools. The earlier 46 fps adaptive cutoff
  and recovery hysteresis stay in place; no unmeasured reduction to 30 fps.
- Flat rooftop features reserve existing building-plant footprints before
  placing new props. Roof gear tests prove that a formerly overlapping
  footprint is now clear, without eliminating the new detailing.
- Room shaft proxies depth-test against opaque scene geometry and reset
  visibility when unparented. This is deliberately conservative: a foreground
  occluder can suppress a whole proxy instead of exact depth-clipped ray
  integration. No claims of fully depth-aware volumetric compositing.
- Original graphics tests plus the five new safety regressions (24 total) are
  connected to the normal release-focused suite. The original character,
  gameplay and online route remain in the main release gates.

Actual GPU driver, physical phone, in-world visual comparison and frame-time
benchmarks are separate from the source tests. Do not use the original branch
captures as evidence from the newly merged build. Browser CI must pass before
merging; do not bypass a failing gate.
