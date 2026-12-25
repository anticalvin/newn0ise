# SOUTH AFRICA / Wave 17 — A place behind every home

**Asset design and integration notes, not gameplay changes.** The goal is distinct outdoor rooms and yards across the whole country, instead of one continuous paving material behind blocks of houses. Pair this wave with the Christmas playtest, property deep audit, and earlier residential parcels/courtyard homes/everyday backyards. Preserve actual elevation, building positions and current gameplay. These are original representative art types, not actual private property replicas.

## Parcel first, props last

Use one logical parcel layout, shared by its house, ground levels, threshold, front garden, rear garden, side passage, boundaries, outdoor furniture and persistent contents. Start from actual parcel geometry where available; infer a conservative footprint and mark uncertainty where it is not. Each side's adjacency matters: separate adjacent private yards, leave public routes unblocked, reuse an existing patio wall as the parcel boundary when compatible rather than introducing a second parallel wall. Shared boundaries need stable ownership of the visible geometry so adjacent parcels do not create duplicate walls. Preserve grade and independent neighboring street level rather than flattening a whole block.

Draw the actual door-to-yard circulation in the model preview; choose one of several adaptable recipes by lot shape, area, current terrain gradient, climate, daylight, building layout and plausible household activity. The values below are examples, not a map classifier.

| Representative site | Layout | Composition |
|---|---|---|
| Compact rear courtyard, ~3–5 m wide | A small outdoor room, clear central circulation, planting on the edge | Two chairs or bench, table, planters, ground texture transition, washing/drying details as appropriate |
| Narrow Woodstock terrace | House rear elevation and enclosed elongated yard; one connected ground level or stepped zones | Small garden, mature feature tree only where canopy/roots have room, stoep, shared wall, practical storage |
| Woodstock or hillside split-level | Upper street entrance, lower rear floor and garden; neighboring lower-street parcel independent | Retaining edge placed to actual grade, stair landing, lower paved terrace and planting zone; real connection to existing door, no floating platforms |
| Medium family yard | Defined lawn or mixed paving/grass, rear social area and practical service zone | Braai/seat cluster, laundry and storage; one mature tree, sports/play or garden care depending on household profile |
| Large Johannesburg suburban plot | Several outdoor-use zones separated by lawn, planting and paths | Broad-canopy trees, shaded outdoor room, seating, play/vegetable/ornamental areas; big open space should have purpose, not randomly covered in props |
| Durban coastal garden | Covered verandah, warm-climate foliage, shaded outdoor area and well-drained paving | Local vegetation silhouettes, bold broad-leaf foliage, weathered materials, porch seating, everyday utility |
| Dry coastal/Cape waterwise | Gravel/mulch/locally suitable plant beds rather than default green carpet | Spekboom-like foliage, drought-tolerant shrubs and trees; path to patio; coherent maturity and care |
| Mixed courtyard/yard on small-town or rural site | Outdoor working and social spaces scale to available plot | Ordinary chores, family life, plants and locally plausible construction materials, without generic deprivation or threat labels |

## Variation and continuity

Choose a composition from stable parcel ID and a maintained household activity profile. Use climate and parcel scale to choose plants, rather than randomly putting a massive tree into a narrow yard. Do not imply a real botanical identification from stylized meshes. Mature trees need a plausible visible trunk base, broad crown, terrain contact and room to grow; retain existing mapped trees where appropriate and avoid double-spawning. Add changing leaf/condition values only on a separate tested runtime pass. Ensure the props are physically related to each other: a table/chairs cluster at an outdoor room, gardening objects near plants, kid's toys near play, decorative objects supported by real surfaces, not a random list of assets. Yard identities reflect residents' activities, architecture, weather and care, not stereotypes or threat assumptions.

Reserve blank space for actual use: lawn/play area/circulation need emptiness; unused weird gaps between lots are a separate issue. Fit meshes to measured bounds, preserve outdoor/indoor passage, place ground finishes at the surface instead of block slabs, support all feet on grade. Do not route cars through fences, props or pedestrians. Avoid duplicate ground, walls and mapped assets; use stable instance IDs, bounded state deltas, and regenerate identical composition on return unless changed by legitimate gameplay. Large trees and small dense props need separate culling/LOD budgets and selective streaming.

## Local reference research (links only)

- [Cape Town Smart Living Handbook](https://resource.capetown.gov.za/documentcentre/Documents/Procedures%2C%20guidelines%20and%20regulations/CCT_Smart_Living_Handbook.pdf): climate/site-sensitive plant choice; yard size matters.
- [Cape Town food garden guidance](https://www.capetown.gov.za/local-and-communities/community-building-and-upliftment/start-a-food-revolution/learn-about-food-gardens/): ordinary household planting and indigenous plants.
- [eThekwini Green Landscaping Guideline](https://www.durban.gov.za/uploads/0000/6/2025/09/23/green-landscaping-guideline.pdf): locally grounded planting textures, habitat variation and waterwise practice.
- SANBI PlantZAfrica [pompon tree](https://pza.sanbi.org/dais-cotinifolia), [coastal camphor bush](https://pza.sanbi.org/tarchonanthus-littoralis), [soap dogwood](https://pza.sanbi.org/noltea-africana): reference for different canopy and garden-scale silhouettes, not a diagnosis or exact plant atlas.
- Individual pack source ledgers contain additional references from South African municipal, heritage, horticulture, artisan and outdoor-living contexts. Public links only; do not republish source photography.

## Acceptance for the implementation agent

1. Render and traverse representative compact, large, hillside, narrow and coastal example lots at eye level. Front door connects to backyard where applicable; there is no wall-on-wall duplicate, floating paving, or artificially flat block. Static model checks are not engine collision checks.
2. Select at least three neighboring parcels from an actual street, including the upper-street/lower-yard case. One logical edge, separate usable grounds, correct ground contact, no overlapping car or wall.
3. Each of six example families has coherent use zones, clear routes and visibly distinct composition; repeat generation on the same seed, not across every house. Respect pre-existing buildings and trees.
4. Compare repeated visits and reloads; stable household state and moved items remain valid. Stream unseen backyard props by visibility/proximity; don't load full catalog in a single district.
5. Benchmark 30/60/120Hz movement, real controller, indoor/outdoor transition, and low-memory profiles; no regression to existing game mechanics or terrain.
