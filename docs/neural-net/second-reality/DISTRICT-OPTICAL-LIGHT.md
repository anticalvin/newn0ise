# Local daylight hierarchy: Elm Close / Eastern District

The tenth shared scene-referred photographic curve is a useful first step, but authored weather still needs a location-specific solution. Elm and Eastern District previously had `air=.01`, producing additive sun scatter across up to 46m (1-exp(-.46) ≈ 37% in that pass), and Eastern's haze-weather road used `wet=.6`, suppressing floor roughness far too broadly. The existing thin geometry-dependent fog and city identity remain.

The only runtime-source edits are `worlds.js` look data for Elm and Eastern. Elm remains afternoon/photo; Eastern remains morning haze/painted. Air .0012/.0018, lamp haze .00065/.0008, environment .72/.68, exposure multiplier .83/.75, bounce .55/.58. East wetness .18 and brush scale 1.25 preserve local highlight response while removing the near-mirror pavement. Independent albedo/roughness, shadow and atmosphere now read more clearly. No new shader, asset, geometry, traversal, collision or address change. Sulphur, Reservoir, and Market look data not touched. These are authored aesthetic calibrations, not calibrated sensor/lux measurements.

## Exact game-render evidence

Ninth source `0e855ff`, tenth photographic source `8bb4d34`, material repair included `f17d688`. The ninth→tenth general improvement includes a different renderer revision. The **tenth baseline→local tuned** columns use identical immutable FilmKit SHA-256 `31a4797b159479b2676dc6d1bb8ecfa1341d1062dbd120876ccabe39c4688d9a` and tracing WASM SHA-256 `f07ac5a3b93cbc8cfe1a9b25b226c026c4286c366b7cf46f6af0cf08e29ca2f7`. Actual Realms→Paint WebGL, same 720×480 held 65° camera, software Chromium, PCF/detail practical shadows enabled, stable epoch0 rearrangement for 16 Eastern blocks. Repeated independent candidate PNGs precisely matched pinned rerenders. No console errors. Not a physical mobile/desktop GPU certification or full multiplayer launch.

| View | Ninth Y50 | Tenth Y50 | Local tuned Y50 | Tenth→tuned Y10 | Tenth→tuned Y90 | tuned Y≤15 |
|---|---:|---:|---:|---:|---:|---:|
| Elm arrival | 167.45 | 134.49 | 95.84 | 94.14→72.71 | 183.04→151.24 | 0% |
| Eastern arrival | 149.34 | 116.57 | 78.06 | 76.99→47.64 | 162.39→126.55 | 0.157% |

Display-space luma Y=.2126R+.7152G+.0722B; near-highlight Y≥220 is **not** exact clipping. Elm near-highlights .190%→0%. East near-highlights .056%→.092%, still a tiny amount of intentional useful local highlight contrast; local improvement is tonal hierarchy and appropriate damp pavement, not abolishing bright light. Ninth had 3.450% Elm /1.874% East near-highlights. Same Elm compiled total 2,369,258 triangles and Eastern base 32,744 plus unchanged mobile block meshes, not new prop count. The frame comparison demonstrates materially more legible shadows and lighting, but resolving primitive architecture, repetitive texture, physically complex materials and vegetation remains distinct art work.

`node --test tools/neural-net-city-identity-test.mjs`: 2/2 passing with existing precise doorway/anchor, real garden step elevations (.17/.34/.41 m), three shuffled East epochs, all N/S and E/W route clearances and actual concourse stairs (.35/.52/.52 m). Neither look change alters any authoring geometry or physics.
