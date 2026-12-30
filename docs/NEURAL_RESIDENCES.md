# Neural-Net: Local residences, first geographic slice

The original shared Sulphur Street apartment, room ownership, furnishings, and invitation logic are not replaced. Home now includes a local primary address and two independently persisted, fully built private residences.

- **Signal Ridge — Frontier / The Long Road:** timber and stone dwelling, pitched standing-seam roof, reading and meal areas, terrace with a seated valley view, living vegetation, the Long Road and distant signal lights.
- **Tideglass House — Civilization / Bay Line headland:** pale-stone modern pavilion, flat laminated roof, separate bed and reading area, a water-facing terrace and a rendered sea, breakwater and lighthouse.

Each uses the existing Film/Rapier pipeline, physical doorway and floors, in-world Arrange and Sit interactions, and a visible return control. Existing furniture tools use per-property placement bounds. A new local persistence ledger stores each home's furnishings and the primary selector separately from shared game saves. It rejects stale revisions, malformed furniture, bad coordinates, entrance blockage and failed writes without replacing the last saved property.

## Boundary and behavior

Home → choose any residence or **Visit primary residence**. New properties are explicitly private and offline; choosing one leaves the shared line, not the user's profile/possessions/shared home. They do not have shared invitations, public addresses, cloud persistence, or claim to sit physically inside a seamless shared map. They are locally authored neighborhood views. Return to Sulphur Street reconnects via the existing line; choosing the original apartment reconnects and dials existing Home. Primary selection is local to this Home UI and does not redirect existing public portals or replace the original home.

Private property addresses use the reserved `private:` prefix, blocked by the normal room and not exposed through public dial resolution. Furnishings use the existing prop library, no new arbitrary content or execution. Browser local storage is device-local; someone sharing the same browser profile has access. A later shared-residence system needs authenticated owner/property records, per-property ACL, ownership migration, and authoritative furnishing with revision checks. Production database schema is deliberately untouched.

## Verification

`node --test tools/neural-net-residences-test.mjs tools/neural-net-test.mjs tools/neural-net-workshop-test.mjs` checks scene compilation, geographic differences, legacy Home, property isolation, stale edits, failed writes and private room boundaries.

`CHROME=... node tools/neural-net-residences-browser.mjs` exercises the actual Game residence transition and render/physics path in a focused browser shell rather than warming unrelated Core scenes. Full shared Core browser regression and physical phone/controller are separate release gates.

## Lived-in room art and social zoning

The second pass gives Signal Ridge a distinct analogue listening desk, enamel cups, journals, cabinet details, warm shaded field lamps, woven textiles and a four-chair dining table. Tideglass uses an asymmetric reading lounge, a book wall, ceramic gallery, opening coastal chart table, sleeping screen and original linework art. These are native Film meshes or existing modeled props, not flat mockups.

The 13 Ridge and 11 Tideglass seats map to actual chair, cushion or bench geometry. Their standing destinations sit in an accessible aisle. The existing room authority refuses a second occupant at an occupied seat. The new local homes still do not permit online guests; multiple-player occupancy tests exercise the shared room rules with isolated fixture players, not the production network. A Rapier capsule flood fill verifies all 24 standing points are connected and the actual seat support is 0.512–0.540 m above scene zero. The browser test also captures close views with the real Neural-Net painter and verifies the entrance, floor, furnishings, return and reopen.

Ring House is an additional independent private home rather than a replacement for Signal Ridge. See `NEURAL_TIMBER_THRESHOLD.md` for the authored ring/fret threshold, version-1 to version-2 read-only-until-save migration and exact earlier-scene preservation checks.
