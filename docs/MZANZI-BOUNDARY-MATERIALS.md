# Building boundaries and roadside safety surfaces

Audit, 2dde6da. The plain ledge marker had no relief/roughness response on roof
parapets, solid balcony balustrades, terrace slabs and veranda metalwork.
Masonry panel faces were previously mapped, while the actual coping, concrete
piers, metal spikes, timber/slats, wire frames and portable barriers were not.
The road shader additionally assigned up normals to all road mesh vertices,
including real safety barriers. The latter consequently received road/tar
colour and lighting even on their sloped or vertical faces.

The same bounded fixture function and existing city atlas are now used on
explicit concrete, plaster, painted steel and galvanized layers, with separate
directional upright/crosswise timber grain. Native fence assembly annotates
each part: wood post is not metal wire, a zinc frame is not signage, portable
barrier feet are not lacquer. Unknown models and foliage retain their original
appearance. Existing painted regional tones are retained. Pedestrian kerb
rail instancing uses existing shared brushed surface response with its own
metal/roughness factors, not the general prop material.

Generated Jersey concrete and steel guardrail spans carry two new road
surface category tags. Only those fragments derive the actual facet normal
from screen derivatives of world positions; ordinary tar, kerbs, crossings,
pavements and lane normals are unchanged. Safety fittings do not acquire tar
puddles or wet street-mirror response. Texture detail fades by distance and
screen footprint; existing neutral texture fallback is valid.

No geometry, placement, new mesh, road route, collision, footprint, material
atlas allocation or new draw call. Direct comparison against 2dde6da on
actual 220-building map sample found all 171,434 triangles, position,
normal, pigment/index/shop data exact; 262,896 vertices changed only their
material marker. Native eight-fence welded batch retained 15,874 near and
924 far vertices exactly. Synthetic 6,138 road triangles retain exact
indices, positions, normals and pigments; only safety surface tags differ.

Tests: architecture-detail, mz-fixture-surface, mz-boundary-material and
road-finish (focus suites); full roads-test requires map directory beyond the
sparse isolated fixture. Browser fixtures use actual world texture atlas and
packed Long Street / Johannesburg records: mz-boundary-material-browser.mjs,
mz-road-barrier-browser.mjs. No claim of recovering missing GLB material
maps from the old packed mesh data, no real-world path placement changes.
