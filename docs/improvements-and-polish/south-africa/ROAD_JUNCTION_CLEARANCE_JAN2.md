# Shared road-end and raised-junction clearance
An inferred turnaround is not a real roundabout. Validate its terminal, heading, same-level adjacent carriageway envelope and pavement before rendering or rasterizing the synthetic circle. Existing mapped roads, true roundabouts, isolated cul-de-sacs and separate bridge decks remain. Packed neighbour road fragments participate where available.

Raised local road connections now share the same rendered junction height instead of treating crossing ribbons as competing floors. Their physical triangles are synchronized with the small bounded local geometry adjustment. Actual separately elevated roads retain independent contact levels. No changes to map source, genuine rail/bridge profiles, or graphics settings.

## Evidence
- Nine focused tests, no skips: exact SHA256-verified Cape Town, Johannesburg and Durban tiles; 11 inferred conflicting circles excluded across seven samples including Hillwood Road at Edinburgh Drive. Synthetic isolated cap, real roundabout and separate elevated road checks.
- Six actual Cape Hans Strijdom/Buitengracht/Dock Road junction grid samples, 7,737 connected face comparisons: physical way-specific support equals the rendered canonical junction within 0.00001m. Remaining upper ribbon residual is at most 0.095m in these samples; not a claim that all nearby sidewalk or wall defects are eliminated.
- Existing 16 junction/highway/native-car tests passed with no skips. Actual N1 161m overpass and 308m seam route at 30/60/120Hz: zero air, collisions or impacts. Maximum sampled support drop 0.03069m.
- Native Chromium WebGL rendered three actual Cape raised junction views and the Edinburgh cap view (two draw calls per view, no GL errors); representative source, browser and native physics tests, not exhaustive nationwide driving.
