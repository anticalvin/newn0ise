# MZANZI shared fixture material response

Existing roof plant and added fittings were all `aFacade.w=1` (plain) with
zero facade coordinates, so rooftop housings/louvers sampled identical grain
and inherited building-wide roughness .92/metalness .02. A cel-like flat
appearance persisted even after adding real louver and fan geometry. Packed
stage weld also intentionally discards native material groups; do not pretend
that original GLB UV/ORM can be recovered from its colour-and-normal binary.

This pass explicitly tags authored mechanical casings, vent/louver/fan metal,
dark recesses and architectural trim, then reuses the real existing 4-layer
city material array (albedo luminance and relief slopes) in metres. Painted
steel stays mainly dielectric; bare metal responds separately, not as window
glazing or blanket gloss. Existing pigments are multiplied by restrained
texture variation, roughness is differentiated, and normal slopes are faded
with pixel footprint and range. Far building fallback remains the original
plain grain; no local shader work on untagged parts.

The same finish function now accepts a one-byte per vertex semantic tag on
near street scene welds: existing authored masonry normal tags, exact native
rubber tyres, patio masonry, painted clear fences, and explicitly authored
zinc face metadata (not wood frames or signage). Unknown packed mixed models
remain original, label groups unchanged. Far welded tags all zero. No extra
draws, texture allocations, geometry, collision or new packs; existing
regional colours and exact near/far layout are retained. Texture-load fallback
remains neutral. No claim of universal GLB PBR recovery.

Tests: `node --test tools/architecture-detail-test.mjs tools/mz-fixture-surface-test.mjs`.
Actual GPU witness: `CHROME=<browser> node tools/mz-fixture-material-browser.mjs`
uses the source renderer, authentic Long Street packed tile and existing city
atlases, unchanged camera/geometry and switched semantic tags only. Fixture
requires existing local world assets and tile (see previous architecture
browser harness). Also compares actual native stage batches.
