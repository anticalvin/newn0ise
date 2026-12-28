# 28 December playtest polish — collision, lighting, navigation and foliage

This pass keeps the current shared Core and Character baseline. It is deliberately not a replacement for the existing world generation, economy, or missions.

| Report | Repair / test |
| --- | --- |
| Walking through rocks | Generated granite and rock components contribute solid pedestrian bounds to the existing movement path. Spatial lookups are tile-local, including cross-tile contacts, disabled instances and removal. This does not change vehicle collision or all decorative rock families. |
| Raised motorway pavement | Outdoor walking uses the visible shallow kerb/paver support triangles; road/deck/roof and indoor height rules stay separate. The native test reproduces a 0.168m paver support. The actual highway barrier vault remains a separate task: visible barrier ~0.85m, older collision profile ~0.62m. Do not globally raise jump height; verify both approach directions, full-body clearance and landing support on a real streamed highway. |
| Excessively bright lights | Reduce and bound additive streetlamp, headlight, brake and lamp-mesh emissions. Existing light pool, day/night, beam shape, weather and car paint controls remain. Shader/geometry probes are not a viewed nighttime playtest. Follow-up: use explicit lamp material masks rather than depending on vehicle paint-like RGB detection. |
| Waypoint markers crossing the world | Road-following paths only; don't fabricate a straight connector. Check marker footprint and solid obstruction, respect raised roadway, preserve a distinct destination pin and honest walking/no-route state. Source checks covered real Cape Town road data. Controller map focus and keyboard map-centre confirmation are preserved. |
| Doors entered by running | Only intentional interaction may enter; validate the current door target and floor. Public open doors, shop/home/hospital interactions, closed-door game prompts, separate rear slope anchors, and keyboard/controller input retain their existing meaning. Rental/ownership icons and bounded lease lifecycle are follow-ups, not new payment functionality. |
| Foliage blobs | The explicitly audited packed far variants PN28 and SC03 now gain bounded leafy silhouettes. Other packed IDs are byte-identical in geometry attributes. Near/far tree impostors and other placeholder trees are separate paths. Don't apply a blanket leaf overlay to every model. |

Local focused checks: 86/86 (lighting, explicit entry, real packed foliage, pedestrian rock/support, waypoint, HUD, controller, guide, walkway, decks, and home fixtures). Build twice and compare generated files; run the full repository workflows on the actual data tree. The sparse local checkout includes exact home fixtures rather than a full city data checkout. Public deployment and a physical controller/night playtest must be verified separately.

## Next art / UI work

- Treat rental and purchase as separate eligibility and status, not a second overlapping prompt; hold existing saves and property ownership stable.
- Audit ordinary leg penetration against visible blockers with full-body sweeps and actual animation poses, not a global collision shrink.
- Regional vegetation: preserve actual native species distinctions, local habitat and seasonal variation, original bark and leaf assets. Use verified SANBI species descriptions and test distinct near/mid/far silhouettes, terrain support and instanced budgets. Do not infer that an art-library GLB is already placed in gameplay.
- Maintain the dated Daily Scout archive under `docs/research/daily-scout/`. Keep new experimental art and CLI work in separate tested releases.
