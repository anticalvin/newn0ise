# Motivated interiors: Core and the Room

Interior light should follow apertures and practical sources, not a universal darkness overlay. Core now has three authoring choices in the existing Lighting panel: Exterior (unchanged), Interior daylight, and Interior practicals. These control the scene's environmental fill and sun, persist in `.n0scene` and `.n0level`, and participate in undo. Older scenes retain Exterior. No streamed MZANZI environment is altered. For now these are explicit *scene-wide* settings, not automatically detected rooms.

The `light.spot` entity adds an aimable physical practical with color, intensity, mount height, cone, tilt, attenuation range, penumbra and optional shadows. Its visible fixture is primitive editable gameplay geometry rather than a decorative light illusion. Runtime selection limits direct spots to six (three in lean mode) and shadows to two (one adaptive, zero lean); this is an authoring/runtime budget, not automatic global illumination. Existing point lights remain available.

Room has a separate renderer. Its proposed shared diffuse/aperture profile is source-tested, but runtime wiring awaits native Room visual proof. In this candidate the existing Room renderer remains unchanged. No new GI, bounce solver, ray-tracing, or measured real lux claim.

## Verification

- `node --test tools/core-interior-lighting-test.mjs`: exterior identity, bounded aperture and diffuse behavior, practical response, actual Three spot/shadow allocation and lean cap.
- `node tools/core-motivated-interior-browser.mjs`: real Core Environment, authored plywood and shelf geometry, real shadow spots, held camera, finite output; exterior restore exactly returns sampled image values. Before/after expected to differ in light rather than material or geometry.
- `tools/core-smoke-kits.mjs`: generated Core application command and level serialization: authoring, undo/redo, saved spotlight controls, older-level reset.
- `node tools/room-motivated-interior-browser.mjs`: native Room bundle comparison with physical ceiling and blinds controls; requires software WebGL and may be slow. This is distinct from the unit-candidate proof above.

Existing Film, Neural-Net Archive/Reservoir, local-light and skyline art are intentionally untouched.
