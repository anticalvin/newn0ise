#!/usr/bin/env python3
"""Street kit: the asset library's models packed into one file the world can draw in bulk.

  python3 -I tools/world/bake_kit.py        reads asset-library/south-africa/packs/*.zip, writes data/world/za/kit.bin and kit.json

Every model is flattened to one list of coloured vertices (no textures, no node tree) in metres, feet on y = 0, front facing +z, with a second, simpler version for the distance.
kit.json lists, per model: v and i (vertex and index ranges, full), V and I (the simple one), s (metres per unit of the 16-bit positions), b (bounding box).
"""
import io, json, math, os, struct, sys, zipfile
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACKS = os.path.join(ROOT, 'asset-library', 'south-africa', 'packs')
# Interiors, whole display scenes and the hand-made vehicles have their own homes; these packs furnish the street.
USE = {
  '01': None, '02': ['cape-fish-takeaway', 'fuel-shill-chill', 'kasi-container', 'tannie-bakery', 'warwick-market-pair', 'woodstock-spare', 'sa-hero-commuter-platform'],
  '04': ['bree-chaise', 'bree-parasol', 'bree-stool'], '05': ['bree-planter'], '07': ['durban-veranda-chair'], '09': ['koppie-sign'],
  '10': ['swallow-table-set'], '12': None, '13': None, '14': None, '15': None, '16': ['street-gate'], '17': None, '18': ['threshold'],
  '19': ['maize-meal-sack'], '21': ['SPAZA-CORNER-SHOP'], '22': None,
  '23': ['brick-step-stoep', 'cedar-sage-backyard-room', 'household-service-basin', 'molded-water-tank', 'sheltered-cook-nook', 'two-line-laundry-rack', 'zinc-terracotta-backyard-room', 'BACKYARD-02-COHESIVE-PARCEL'],
  '27': ['cape-pti-ribbed-shelter', 'cape-pti-queue-panel', 'cape-pti-robust-seating', 'cape-pti-bay-totem', 'cape-pti-route-notice', 'cape-pti-rain-service',
    'jeppe-linear-boarding-island', 'jozi-rank-dispatch-station', 'jeppe-hawker-storage-bank', 'bara-mosaic-terrace-divider', 'jozi-route-diagram-stand',
    'warwick-rank-truss-shelter', 'warwick-covered-deck-bay', 'warwick-transfer-wayfinding', 'warwick-public-washpoint', 'warwick-produce-lockup', 'warwick-mealie-display'],
  '30': None,
  '31': ['national-blue-distance-marker', 'national-road-edge-reflector', 'work-concrete-block', 'work-patching-wheelbarrow', 'work-portable-chevron', 'work-trench-barricade', 'work-warning-triangle', 'work-asphalt-repair-patch', 'work-sweep-trolley'],
  '32': None,
  '33': ['fresh_fade_open', 'reboot_open', 'second_stitch_open', 'sole_mate_open', 'pavement_fold_service_table', 'pavement_service_board', 'phone_case_pegboard', 'phone_service_counter', 'shoe_service_bench', 'tailor_garment_rail', 'tailor_sewing_station'],
  '39': ['01-mini-builder-skip', '03-heavy-gusset-skip', '04-rel-service-skip', '05-enclosed-skip', '23-domed-roll-bin-770', '24-bulk-roll-bin-1100', '28-glass-bank-triple', '29-paper-bank-slot', '30-can-pet-bank', '32-paper-drop-cage', '33-pet-mesh-depot', '34-recycler-handcart', '35-post-green-litter', '36-free-standing-litter', '37-dual-public-waste', '39-sorted-cardboard-bale', '40-pet-recycling-bale'],
  '40': ['01-cooldrink-can-upright', '13-discarded-chip-packet', '17-worn-shopping-carrier', '18-tied-refuse-sack', '20-paper-cup-on-side', '23-open-foam-takeaway-box', '29-newspaper-paper-stack', '37-brick-plaster-rubble', '41-flattened-corrugated-carton', '44-market-close-litter-cluster'],
  '41': ['mh01-jozi-post-hydrant', 'mh02-twin-outlet-street-hydrant', 'mh03-fire-service-marker', 'mh06-two-tap-community-apron', 'mh07-public-drinking-pedestal', 'mh09-gauteng-slim-kiosk', 'mh10-twin-meter-cabinet', 'mh14-signal-controller-shell'],
  '42': ['E07-enamel-basin', 'E09-tall-bucket-with-pouring-spout', 'E10-folding-clothes-airer', 'E12-woven-rectangle-hamper', 'E13-zinc-laundry-trough-stand', 'E16-galvanised-watering-can', 'E25-wringer-mop-bucket', 'E26-vented-produce-tote', 'E28-low-three-leg-stool', 'E29-folding-canvas-armchair', 'E30-painted-tyre-stool', 'E31-concrete-sleeper-bench', 'E36-enamel-kettle', 'E37-three-leg-potjie', 'E38-potjie-low-stand', 'E39-clay-kerky-pot', 'E40-bucket-red-aloe', 'E43-ten-litre-camping-jug'],
  '43': ['angled_fresh_produce_display_rack', 'bistro_folding_slatted_chair', 'bistro_round_cafe_table', 'bistro_square_slatted_table', 'civic_sandstone_cap_bench', 'delivery_platform_trolley', 'koffie_double_chalkboard', 'marshal_paid_parking_sign', 'offstreet_parking_pay_kiosk', 'pedestrian_wayfinding_directory', 'portable_cafe_terrace_screen', 'precast_concrete_tapered_bollard', 'promenade_seawall_seat_module', 'public_plaza_ledge_seat', 'round_resin_coastal_planter', 'welded_terrace_armchair'],
  '44': ['02-minibus-duty-wheel', '06-worn-casing-lying', '07-used-tyre-stack', '08-loaded-tyre-stock-rack', '12-mag-display-pedestal', '13-mechanic-open-tool-trolley', '14-rolling-drawer-cabinet', '16-wall-backed-repair-bench', '18-rolling-workshop-stool', '19-low-mechanic-creeper', '20-enclosed-tyre-station', '22-closed-compressor-shell', '25-gooseneck-inspection-light', '26-drip-tray-and-funnel-prop', '31-steel-offcuts-heap', '32-folded-sheet-metal-stack', '33-sorted-aluminium-stillage', '34-empty-service-stillage', '35-wrapped-spare-cable-reel', '36-empty-timber-cable-reel', '37-corrugated-offcut-panel', '38-weathered-wooden-trestle', '39-returnable-pallet-stack', '40-tied-reuse-sack-pile', '41-sealed-steel-drum', '42-bundled-flat-cardboard', '43-material-collection-handcart', '44-reuse-sorting-table', '45-floor-platform-scale-visual'],
  '34': None, '35': None, '36': None, '37': None, '38': None,
  # waves 09 to 12: what fills back yards, promenades, courts, farms and the streets after dark
  '48': ['01-orchard-vented-pallet-bin', '02-timber-apple-bulk-bin', '03-loaded-citrus-orchard-bin', '06-orchard-two-bin-field-trailer', '13-packhouse-roller-transfer-section', '15-export-fruit-carton-pallet-load', '28-raised-grain-hopper-visual', '29-compact-corrugated-farm-silo', '35-round-dry-hay-bale', '37-wrapped-silage-round-bale', '38-v-hay-rack-with-dry-feed', '39-precast-concrete-field-trough', '40-plastic-sheep-water-trough', '41-round-livestock-hay-feeder'],
  '49': ['V01-king-protea', 'V02-pincushion-protea', 'V03-erica-tubular-heath', 'V05-horsetail-restio', 'V07-common-conebush', 'V08-pink-confetti-bush', 'V12-coastal-dune-grass', 'V16-red-oat-grass', 'V17-weeping-lovegrass', 'V18-thatching-grass', 'V19-savanna-sweet-thorn', 'V20-fever-tree', 'V21-karee', 'V23-wild-olive', 'V25-jacaranda-bloom', 'V27-natal-wild-banana', 'V28-natal-cycad', 'V29-wild-date-palm', 'V30-cabbage-tree', 'V31-coral-tree-bloom', 'V33-bird-of-paradise', 'V34-blue-agapanthus', 'V38-red-hot-poker', 'V40-pencil-euphorbia', 'V41-quiver-tree', 'V43-pink-vygie', 'V44-namaqualand-gazania'],
  '50': ['L01-red-yellow-patrol-flag', 'L02-beach-rescue-ring-post', 'L04-surf-rescue-board', 'L05-amphibious-beach-chair', 'L07-panelled-beach-umbrella', 'L08-folded-beach-windbreak', 'L09-half-dome-beach-shelter', 'L10-low-folding-beach-chair', 'L11-fabric-beach-recliner', 'L14-rounded-bodyboard', 'L15-surf-ski-shell', 'L16-stand-up-paddleboard', 'L20-river-touring-kayak', 'L25-woven-picnic-hamper', 'L26-patterned-picnic-blanket', 'L37-fixed-scenic-binocular-viewer', 'L38-dome-campsite-tent', 'L39-canvas-ridge-tent', 'L43-camp-folding-side-table'],
  '56': ['RL05-recovered-pallet-platform', 'RL06-pallet-service-table', 'RL07-patched-pallet-bench', 'RL16-patched-vinyl-armchair', 'RL22-warped-book-crate-shelf', 'RL24-patched-stoep-settee'],
  '57': ['AL42-worn-florist-return-rack', 'AL45-linen-return-cage', 'AL47-folded-placard-return-cart', 'AL49-flat-carton-recycle-bale', 'AL50-cleaning-bucket-station', 'AL51-sorting-bay-crate-pair'],
  '58': ['CITY01-jeans-half-forms', 'CITY02-radial-shoe-carousel', 'CITY03-spectacle-tower', 'CITY04-cap-tier-rack', 'CITY05-scarf-display-wall', 'CITY06-handbag-ladder-display', 'CITY07-salvaged-window-sales-rack', 'CITY09-secondhand-cookware-display', 'CITY11-tile-flip-sample-cart', 'CITY29-carwash-a-frame-info', 'CITY30-carwash-floor-mat-drying-rack', 'CITY33-street-newspaper-display', 'CITY34-postcard-spinner', 'CITY36-cardboard-reuse-cart', 'CITY37-bead-strand-counter-rack', 'CITY38-nested-basket-display', 'CITY42-woven-hat-head-form', 'CITY45-seedling-retail-stand', 'CITY46-flower-tube-rack', 'CITY48-luggage-sales-display'],
  '59': ['ST41-outreach-folding-bench', 'ST42-outreach-donation-box-stack', 'ST45-folding-supply-cart', 'ST51-community-water-container-trolley'],
  '60': ['RS05-cobbler-last-display', 'RS07-shoe-dropoff-rack', 'RS17-foot-pedal-tailor-base', 'RS18-alteration-order-shelf', 'RS24-bicycle-saddle-rack', 'RS29-scrap-scale-silhouette', 'RS42-spindle-stool-woven-rest', 'RS45-recovered-cable-reel-stand'],
  '61': ['IH25-porch-sun-shade-ribbed', 'IH27-covered-cement-wash-porch', 'IH31-one-room-silver-timber', 'IH32-pink-cream-room-cottage', 'IH33-blue-grey-long-backyard-room', 'IH34-mixed-material-workaday-room', 'IH40-shared-yard-water-courtyard'],
  '62': ['BY01-rotary-drying-loaded', 'BY03-clipped-blanket-fence', 'BY05-ironing-board-folding', 'BY09-laundry-step-station', 'BY13-brick-kale-bed', 'BY14-timber-beetroot-bed', 'BY15-low-spinach-container', 'BY16-cabbage-row-planter', 'BY18-tomato-cage-courtyard', 'BY20-herb-crate-trio', 'BY22-terrace-grapevine-trellis', 'BY23-jasmine-lattice-pot', 'BY25-three-pot-stoep-rack', 'BY26-garden-wheelbarrow-leaves', 'BY27-small-weathered-compost-bin', 'BY34-reclaimed-yard-sink-counter', 'BY37-mosaic-courtyard-bistro', 'BY38-slatted-wood-corner-bench', 'BY41-folding-lawn-lounger', 'BY44-weathered-picnic-crate-seat', 'BY45-child-yard-sandpit', 'BY46-small-folding-swing-seat', 'BY47-yard-chalk-hopscotch', 'BY48-courtyard-ball-and-bucket', 'BY49-dog-kennel-yard', 'BY52-freestanding-folded-parasol'],
  '63': ['NIGHT07-covered-host-leaf-desk', 'NIGHT08-guest-list-checkpoint', 'NIGHT13-rooftop-vertical-plant-lattice', 'NIGHT15-rooftop-long-box-banquette', 'NIGHT16-standing-round-copper-ledge', 'NIGHT17-low-pallet-corner-sofa', 'NIGHT19-caged-floor-lantern-large', 'NIGHT20-long-succulent-parapet-box', 'NIGHT22-angled-rooftop-wind-screen', 'NIGHT25-order-only-night-counter', 'NIGHT29-market-drinking-service', 'NIGHT30-pastry-counter-night-display', 'NIGHT41-decorative-venue-glow-tree', 'NIGHT42-short-overhead-bulb-portal', 'NIGHT43-low-venue-courtyard-separator', 'NIGHT47-artist-merch-record-bin'],
  '64': ['SF01-fiveaside-rebound-panel', 'SF02-volleyball-post-pair-net', 'SF04-tennis-court-net', 'SF05-cricket-wicket-end', 'SF06-cricket-sight-screen', 'SF07-cricket-scoreboard-shutter', 'SF08-cricket-roller-visual', 'SF15-three-row-bleacher', 'SF16-team-dugout-doorless', 'SF24-outdoor-table-tennis', 'SF25-outdoor-chess-picnic', 'SF26-community-domino-table', 'SF27-tournament-trophy-table', 'SF28-community-event-shade-rib'],
  '66': ['DUR01-promenade-rickshaw-cart', 'DUR02-golden-mile-photo-frame', 'DUR04-curved-deck-seat-arc', 'DUR05-beach-rental-tariff', 'DUR06-promenade-pedal-buggy', 'DUR10-promenade-changing-cubicle', 'DUR14-seaside-open-snack-hatch', 'DUR15-beach-icebox-cart', 'DUR16-promenade-event-ticket-booth', 'DUR19-promenade-ribbon-planter', 'DUR22-beach-rental-drying-rack', 'DUR25-spice-pyramids-counter', 'DUR26-bulk-spice-bin-row', 'DUR28-dried-chilli-hanging-display', 'DUR29-sweetmeat-display-case', 'DUR34-flatbread-stack-baskets', 'DUR36-turned-brass-kettle-display', 'DUR43-standing-bordered-fabric-bolts', 'DUR45-collared-tunic-retail-form'],
  '68': ['RW01-steel-flower-windpump', 'RW02-heritage-timber-windwheel', 'RW03-round-corrugated-reservoir', 'RW11-painted-thatch-rondavel', 'RW12-modern-ribbed-rondavel', 'RW16-portable-solar-home-service-visual', 'RW19-lodge-curved-low-seat', 'RW21-dry-stone-kraal-return', 'RW22-round-timber-kraal-panel', 'RW23-sandstone-farm-entry-piers', 'RW26-livestock-auction-shade-platform', 'RW35-clay-potter-worktable-wares', 'RW38-cane-market-basket-squared', 'RW39-vertical-reed-mat-display', 'RW41-cane-stool-3-leg', 'RW44-mountain-hamlet-slat-map-shelter', 'RW45-book-town-outdoor-book-box', 'RW46-hamlet-antique-crate-suitcase-stack', 'RW47-country-stone-communal-postbox-bank', 'RW48-lowveld-roadside-water-cooler-stall'],
  '29': ['cape-pay-and-display', 'cape-stainless-service-hoop', 'durban-commuter-perch', 'durban-covered-pavement-bay', 'durban-delivery-cage', 'jozi-gabion-seat', 'jozi-loading-dolly', 'jozi-recessed-loading-stop', 'jozi-tree-grate'],
  # wave 13: freight, the reef, studios, halls, places to stay
  '69': ['MH01-reef-headgear-monument', 'MH03-mining-museum-wheel-plinth', 'MH05-rock-sample-courtyard', 'MH06-heritage-silhouette-relief', 'MH09-archive-courtyard-map-table', 'MH10-retired-ore-wagon-exhibit', 'MH11-reef-brick-admin-corner', 'MH12-industrial-canteen-serving-window', 'MH13-reef-sawtooth-clerestory', 'MH18-canteen-sandwich-counter', 'MH20-industrial-shift-notice-kiosk', 'MH21-communal-clothes-line-court', 'MH22-worker-changing-bench', 'MH23-worker-locker-row-courtyard', 'MH26-industrial-laundry-trough', 'MH27-industrial-braai-meal-bench', 'MH29-payday-street-vendor-crates', 'MH30-industrial-alley-handcart-stall', 'MH31-main-reef-wayfinding-obelisk', 'MH32-reef-brick-pedestrian-bollard', 'MH34-industrial-brick-planter-seat', 'MH38-public-brick-mosaic-seat', 'MH42-yard-painted-drum-planter', 'MH48-reclaimed-yard-spool-table', 'MH49-retired-brick-yard-cistern-shell'],
  '70': ['FR01-quayside-portal-crane', 'FR02-rubber-tyred-yard-portal', 'FR03-straddle-carrier-silhouette', 'FR04-heavy-yard-handler-silhouette', 'FR05-terminal-yard-tractor', 'FR06-skeletal-trailer-parked', 'FR07-empty-open-top-container', 'FR08-refrigerated-cargo-container', 'FR09-tank-frame-container', 'FR10-flat-rack-stack', 'FR13-rolled-paper-reel-rack', 'FR14-bulk-sacks-on-skid', 'FR15-steel-coil-skid', 'FR16-industrial-cable-reel', 'FR17-pipe-bundle-cradle', 'FR18-industrial-pump-crate-shape', 'FR19-returnable-metal-stillage', 'FR20-mesh-pallet-cage', 'FR21-wrapped-carton-stack', 'FR22-drum-tray-pair', 'FR23-empty-bin-hopper-skid', 'FR24-timber-shipping-skid', 'FR25-dock-bay-sealed-door', 'FR27-dock-shelter-awning', 'FR29-warehouse-louvre-vent-panel', 'FR32-freight-shed-corrugated-end', 'FR33-depot-staff-break-cover', 'FR35-dock-door-framed-pedestrian', 'FR36-curtain-side-trailer', 'FR37-insulated-box-trailer', 'FR38-bulk-tip-trailer', 'FR39-covered-flatdeck-trailer', 'FR40-slatted-livestock-trailer', 'FR44-trailer-storage-stand', 'FR45-yard-towable-cargo-dolly', 'FR46-freight-canteen-window', 'FR47-freight-scale-office-exterior', 'FR48-shift-change-timeboard', 'FR49-freight-forecourt-trolley-return', 'FR50-cargo-yard-shade-rack'],
  '71': ['FOOD07-flat-grill-counter', 'FOOD08-twin-chips-fryer', 'FOOD10-hot-display-pass', 'FOOD32-pap-chakalaka-plate', 'FOOD36-roosterkoek-board', 'FOOD38-fish-chips-paper-plate', 'FOOD39-canteen-pedestal-table', 'FOOD41-stackable-canteen-chair', 'FOOD46-three-stream-tray-sort', 'FOOD47-pickup-sign-low'],
  '72': ['ART02-cratewood-clad-panel', 'ART03-open-creative-container-front', 'ART06-diamond-air-screen', 'ART08-curved-mosaic-seat', 'ART10-unfired-tile-worktable', 'ART11-tile-drying-rack', 'ART13-artist-floor-easel', 'ART14-angled-drafting-table', 'ART15-silk-screen-frame-table', 'ART17-pigment-palette-cart', 'ART22-print-drying-trolley', 'ART25-sculpture-rising-colour', 'ART26-sculpture-orbit-discs', 'ART27-gallery-display-wall', 'ART35-portable-fold-exhibition', 'ART36-print-portfolio-browse', 'ART37-dance-mirror-bank', 'ART38-double-rehearsal-barre', 'ART40-rehearsal-shoe-cubbies', 'ART41-theatre-painted-flat', 'ART49-zine-worktable'],
  '73': ['HALL29-brick-hall-planter', 'HALL31-modular-raised-stage-front', 'HALL33-stage-curtain-wing', 'HALL34-hall-recessed-speaking-podium', 'HALL35-trestle-event-folding-table', 'HALL36-folding-padded-hall-chair', 'HALL38-timber-communal-pew', 'HALL44-community-catering-trolley', 'HALL45-hall-catering-serving-well', 'HALL47-event-registration-desk', 'HALL49-portable-hall-activity-sign'],
  '74': ['LG02-resort-chalet-veranda', 'LG03-surf-kit-draining-rack', 'LG04-chalet-sand-rinse', 'LG05-coastal-booking-kiosk', 'LG06-caravan-site-marker', 'LG07-pitch-service-pedestal', 'LG09-camp-scullery-trough', 'LG10-camp-family-picnic-table', 'LG11-karoo-windbreak-nook', 'LG12-karoo-shower-screen', 'LG13-karoo-star-deck', 'LG14-karoo-cottage-doorway', 'LG15-karoo-veranda-reed-ceiling', 'LG16-berg-boot-drying-rack', 'LG17-berg-round-timber-hut', 'LG18-berg-trail-storage-locker', 'LG20-berg-covered-trail-shelter', 'LG21-lowveld-raised-safari-veranda', 'LG23-lowveld-viewing-hide', 'LG24-lowveld-trip-display-board', 'LG29-lowveld-bottle-refill-shelf', 'LG30-canvas-lodge-open-entry', 'LG36-wildcoast-roundhouse-veranda', 'LG37-wildcoast-rainwater-pot-stand', 'LG38-coastal-veranda-hammock', 'LG39-coastal-lodge-sand-shoe-rack', 'LG45-camp-site-map-lectern', 'LG46-coastal-chalet-window-seat', 'LG47-karoo-cottage-braai-alcove', 'LG49-lowveld-deck-coolbox', 'LG50-visitor-reception-welcome-bench'],
  # wave 14: bikes and scooters, car washes and tyre shops, whole house plots, blocks of flats
  '77': ['TW01-workhorse', 'TW03-road', 'TW04-mtb', 'TW05-bmx', 'TW06-cruiser', 'TW08-cargo', 'TW09-scooter', 'TW10-delivery', 'TW11-roadster', 'TW12-adventure', 'TW13-retro', 'TW28-staple-loop', 'TW29-three-wave', 'TW30-leaning-rail', 'TW34-bike-bay-sign', 'TW35-courier-bay-sign', 'TW36-bike-cover', 'TW37-work-stand', 'TW39-display-wheel', 'TW41-spare-helmet-shelf', 'TW42-parcel-locker', 'TW48-delivery-wait-bench', 'TW50-charging-cabinet', 'TW51-stacked-bins', 'TW52-storefront-display'],
  '78': ['AUTO01-handwash-canopy-double', 'AUTO02-tyre-fitment-shop', 'AUTO03-detail-studio', 'AUTO04-compact-valet-bay', 'AUTO05-panel-paint-front', 'AUTO06-wash-menu', 'AUTO07-service-quote-board', 'AUTO08-pay-counter', 'AUTO09-waiting-bench', 'AUTO10-waiting-armchair', 'AUTO11-bay-trench-grate', 'AUTO15-pylon-wash', 'AUTO16-exit-marker', 'AUTO17-wash-bucket', 'AUTO23-three-tier-cart', 'AUTO24-vac-cart', 'AUTO25-vac-pedestal', 'AUTO27-display-wheel-rack', 'AUTO28-showroom-mag', 'AUTO29-tyre-pallet', 'AUTO30-cased-stockrack', 'AUTO32-service-drawer', 'AUTO33-fitment-reception-desk', 'AUTO34-tyre-price-board', 'AUTO42-valet-roof-sign', 'AUTO44-cleaning-waste', 'AUTO46-towel-rail'],
  '79': ['parcel-%s' % n for n in ('01-soweto-four-room', '02-soweto-expanded', '03-delft-gable', '04-mitchells-plain-duplex', '05-langa-row', '06-woodstock-paired-villas', '07-woodstock-workers-cottage', '08-jozi-clinker', '09-jozi-art-deco', '10-cape-flats-infill')],
  '80': None,
  # wave 22: places to go, whole buildings only
  '122': ['CC01-parade-civic-hall', 'CC02-drill-library', 'CC03-city-bowl-art-gallery', 'CC04-campus-arts-college', 'CC05-culture-deco', 'CC07-contemporary-gallery', 'CC08-archive-house'],
  '123': ['GC01-heritage-reading-hall', 'GC02-deco-merchant-house', 'GC03-newtown-culture-hall', 'GC05-arcade-entrance-block', 'GC07-public-gallery-pavilion', 'GC08-street-book-arcade', 'GC09-civic-information-hall'],
  '124': ['SC01-reading-library', 'SC02-market-gallery', 'SC03-street-cafe', 'SC04-community-arts', 'SC05-youth-club', 'SC06-heritage-gallery'],
  '125': ['DB01-deco-picture-house', 'DB04-bathers-pavilion', 'DB05-family-play', 'DB06-reading-room', 'DB07-quayside-food', 'DB10-surf-club'],
  '126': ['DD01-village-heritage-centre', 'DD02-karoo-library', 'DD03-winelands-museum', 'DD04-dorp-little-theatre', 'DD05-clock-civic-office', 'DD06-artisan-gallery', 'DD08-old-market-office'],
  '127': ['PD02-lowveld-visitor', 'PD04-stone-interpretive', 'PD05-craft-court'],
  # wave 25: what a working street leaves behind, and the people who clear it up
  '149': ['TW09-open-quarter-pizza-box-lid', 'TW47-taxi-queue-snack-remnants', 'TW48-beachfront-takeaway-end-of-day-cluster'],
  '150': ['GD01-plane-canopy-dry-fall', 'GD04-storm-leaf-ribbon', 'GD07-autumn-stem-and-leaf-line', 'GD08-coastal-dry-seedpod-fringe', 'GD10-stormwater-silt-streak', 'GD13-windblown-mineral-fringe', 'GD20-small-receipt-drifts', 'GD24-brown-paper-tape-curls', 'GD33-dry-rain-runoff-stain', 'GD35-pavement-sand-fan', 'GD36-service-alley-shallow-wet-edge', 'GD39-dried-dirty-splash-apron', 'GD40-reflective-rain-track-recess', 'GD43-tree-pit-upstream-apron', 'GD46-industrial-side-channel-fringe'],
  '151': ['WC01-green-post-mouth', 'WC02-slatted-promenade-hood', 'WC03-roofed-square-pavement', 'WC04-wire-post-lined', 'WC06-weathered-overfilled-box', 'WC07-trade-split-flap', 'WC08-trade-paper-cart', 'WC09-trade-dented-fel', 'WC10-trade-skewed-lids', 'WC11-trade-bag-lip', 'WC12-trade-slatted-hopper', 'WC19-collection-sack-1', 'WC20-collection-sack-2', 'WC25-torn-mattress', 'WC26-broken-chair', 'WC30-broken-cupboard', 'WC31-demolition-bricks', 'WC34-wood-offcuts', 'WC36-broken-paver-heap', 'WC38-old-newspaper', 'WC45-retail-refuse-bay', 'WC47-cleaning-cart'],
  '152': ['BD01-single-stitched-mattress-with-torn-cover', 'BD02-double-mattress-propped-on-side', 'BD06-discarded-carpet-roll-with-exposed-end', 'BD07-broken-dining-chair-with-missing-slat', 'BD11-two-seat-couch-stripped-arm-and-exposed-frame', 'BD12-empty-bedside-cabinet-missing-drawer', 'BD13-open-laminate-bookshelf-missing-shelf-edge', 'BD16-flat-panel-room-door-discarded', 'BD17-retired-washing-machine-cabinet', 'BD18-old-compact-fridge-blank-sealed-front', 'BD20-old-television-cabinet-with-dull-screen-insert', 'BD21-retired-freestanding-cooker-blank-assembly', 'BD22-ceramic-sanitaryware-remnant', 'BD26-salvage-half-bricks-scattered-stack', 'BD27-knocked-off-plaster-and-concrete-rubble-pile', 'BD28-water-marked-timber-offcuts', 'BD30-vacant-wooden-window-frame-without-glass', 'BD33-split-half-pallet-and-loose-boards', 'BD35-flattened-bundled-corrugated-sheets', 'BD39-old-woven-garden-refuse-sack', 'BD40-garden-cuttings-heap-with-woody-ends', 'BD48-rear-shop-discarded-packing-corner', 'BD49-renovation-waste-staging-bay'],
  '153': ['SC03-last-departure', 'SC05-rain-shelter', 'SC08-late-departure-remnant', 'SC10-delivery-corner', 'SC12-bagged-shop-sweep', 'SC14-crate-breakdown', 'SC16-freshly-tidied', 'SC17-fruit-sorting-remnants', 'SC18-greens-trim-corner', 'SC19-mixed-fresh-produce-roll-off', 'SC20-broken-produce-carrier', 'SC22-end-of-day-sweep', 'SC25-ticket-drop', 'SC27-recycling-point-overflow', 'SC29-after-the-crowds', 'SC32-swept-into-collect-point', 'SC34-loose-packing-straps', 'SC36-pallet-sorting-ends', 'SC41-walkway-blown-litter', 'SC42-wind-shadow-after-gust', 'SC43-picnic-verge-residue', 'SC45-sand-edge-packaging', 'SC46-recovered-fishing-debris', 'SC47-promenade-bins-serviced'],
  '154': ['CR01-full-black-refuse', 'CR03-tall-blue-garden', 'CR05-yellow-recovery-sack', 'CR09-newsprint-bundle', 'CR11-long-shipping-cardboard', 'CR12-wide-store-carton-bale', 'CR16-tall-tied-corrugated-bale', 'CR17-street-push-broom', 'CR25-open-recovery-dolly', 'CR27-wire-side-paper-cart', 'CR28-street-event-cleanup-cart', 'CR32-market-close-collection-dolly', 'CR34-green-recovery-crate', 'CR42-residential-cardboard-recovery', 'CR43-event-bag-trio', 'CR44-coastal-blue-garden-bags', 'CR46-shop-backdoor-recovery'],
  # waves 30 and 31: a skate plaza, a lake shore, a camp by the sea, sports days, and the small squares of five neighbourhoods
  '228': ['BP01-broad-concrete-bank-with-coping', 'BP02-low-concrete-practice-bank', 'BP03-curved-concrete-quarter-pipe-1m', 'BP04-curved-concrete-shallow-quarter-pipe', 'BP05-symmetric-street-skate-pyramid', 'BP06-concrete-riding-manual-platform', 'BP07-low-grind-ledge-with-rounded-metal-lips', 'BP08-tall-broad-grind-ledge', 'BP09-flat-circular-practice-rail', 'BP10-round-rail-with-return-tip', 'BP11-four-step-skate-street-staircase', 'BP14-canal-promenade-stone-and-hardwood-bench', 'BP19-long-stone-planter-with-salt-tolerant-shrubs', 'BP20-square-urban-tree-planter-with-real-branching-canopy', 'BP21-three-stainless-inverted-u-cycle-stands', 'BP23-public-drinking-fountain-sculpt'],
  '229': ['SW01-low-salt-worn-timber-windbreak-slat-panel', 'SW02-l-return-wind-sheltered-tent-pitch-panel', 'SW06-low-two-person-canvas-windward-tent-visual', 'SW07-larger-broad-low-canvas-tent-with-rust-orange-roof', 'SW08-foldable-camp-bed-with-woven-fabric-and-frame', 'SW10-compact-rigid-coastal-lunch-cooler', 'SW11-low-fabric-reclining-camp-chair', 'SW12-cross-legged-camp-drinks-side-table', 'SW15-coastal-public-picnic-table-slat-and-frame-variant', 'SW17-double-wash-trough-with-paired-visual-taps', 'SW24-salt-tolerant-low-wind-pruned-coastal-shrub-sculpt', 'SW25-naturalistic-strand-shelf-weathered-stone-cluster', 'SW26-fictional-coastal-learning-panel-wave-and-pebble-pictograms'],
  '230': ['GL01-lake-view-backed-wooden-slat-bench', 'GL03-picnic-communal-slatted-table-and-attached-seats', 'GL04-green-roof-four-post-picnic-shelter', 'GL05-small-green-roof-shaded-table-shelter', 'GL06-cold-masonry-picnic-braai-visual', 'GL11-trail-waypoint-abstract-arrow-plaque', 'GL13-highveld-dual-post-pull-up-visual-station', 'GL14-parallel-rail-stretch-and-dip-station', 'GL15-twin-fixed-shoulder-circle-display', 'GL16-paired-air-walker-static-leisure-silhouette', 'GL17-twist-disc-public-fitness-station-static', 'GL18-padded-horizontal-stretch-rest-beam', 'GL19-public-fitness-rubber-standing-mat', 'GL20-low-childrens-look-deck-colour-panels', 'GL22-round-lakeside-refuse-bin-rib-cage', 'GL24-entrance-decorative-fountain-basin-static-water', 'GL26-low-trimmed-park-shrub-cluster', 'GL28-picnic-blanket-cup-and-flask-vignette'],
  '232': ['DS04-tiered-informal-spectator-seating-plinth', 'DS05-long-curved-profile-promenade-spectator-bench', 'DS06-wave-loop-bicycle-parking-hoops', 'DS09-park-caf-family-picnic-table-and-benches', 'DS10-square-powder-coated-open-coastal-caf-canopy', 'DS11-fictional-weekend-coffee-pop-up-counter-and-cups', 'DS15-community-sports-day-abstract-results-noticeboard', 'DS18-original-coastal-arch-photo-frame-for-play-area', 'DS19-three-low-colourful-play-stepping-pods', 'DS20-low-play-area-colourful-circle-sculpture', 'DS22-public-practice-ball-display-rack', 'DS23-promenade-miniature-table-tennis-visual-furniture', 'DS25-coastal-low-tree-planted-seating-island', 'DS26-raised-coastal-planting-bed-wind-hardy-leaf-clumps', 'DS28-public-sports-day-refreshments-kiosk-scenic-shell'],
  '234': ['PN12-brick-service-pier-and-pale-cap', 'PN13-planted-hedge-plinth-with-original-broad-leaves', 'PN15-mature-pine-visual-canopy-with-pruned-lower-trunk', 'PN16-compact-pinetree-street-sapling', 'PN17-garden-verge-curved-flower-pocket', 'PN18-garden-square-timber-and-painted-bench', 'PN19-neighbourhood-announcement-board-original-art', 'PN23-neighbourhood-bakery-bread-crate-display', 'PN28-street-amenity-planter-seat-edge'],
  '235': ['SA11-independent-textile-sample-rack', 'SA12-fabric-roll-bundle-on-low-receiving-tray', 'SA13-textile-cutting-sample-counter-with-inset-drawers', 'SA15-public-studio-directory-board-original-abstract-graphics', 'SA16-material-offcut-and-finish-sample-easel', 'SA19-open-studio-storage-with-coloured-material-bins', 'SA27-textile-showroom-display-forms-with-raised-plinths', 'SA28-two-bay-low-stoep-bicycle-loop-fixture'],
  '237': ['MV07-converted-container-frontage-open-clear-entry-and-side-ribs', 'MV09-freestanding-timber-shelves-full-of-original-neutral-books', 'MV10-low-collectible-paperbacks-shelving-with-original-category-strip', 'MV11-independent-book-browsing-island-display-and-paperback-row', 'MV12-used-books-and-zine-low-table-with-stacked-editions', 'MV13-independent-record-and-illustrated-sleeve-browse-crates', 'MV15-sidewalk-charity-books-bargain-box', 'MV18-round-street-cafe-table-with-espresso-and-paperback', 'MV19-cafe-chair-timber-back-and-powder-coated-metal-legs', 'MV22-corten-planter-with-dense-broad-leaf-sidewalk-foliage', 'MV23-cafe-octagonal-ivory-sunshade-with-dark-foot', 'MV24-independent-cafe-pavement-menu-panel', 'MV28-timber-slatted-street-tree-tub-and-planting'],
  # wave 33: six more cities, each with its own shops and street things
  # places a crew can hold, or nobody: made up, and set down on open works land only
  '246': ['WH21-fictional-brick-industrial-loft-complete-exterior', 'WH12-four-tier-industrial-shelf-empty', 'WH14-large-ordinary-timber-transit-crate', 'WH18-reclaimed-charcoal-lounge-seat', 'WH19-workshop-notice-and-paperwork-display-prop'],
  '251': ['SD10-wide-scarred-timber-trunk', 'SD12-closed-olive-storage-chest', 'SD18-low-patched-coffee-table', 'SD21-scuffed-patched-two-seat-couch'],
  '252': ['15_terrace_cutaway_hero', '07_rubble_patch', '05_scratched_table'], '253': ['jozi-office-hero-cutaway', 'jozi-neutral-rubble', 'jozi-worn-couch', 'jozi-office-desk'],
  '254': ['salt_and_silt_hero', 'masonry_rubble', 'retired_utility_drum', 'worn_brown_sofa', 'worn_green_sofa'],
  '255': ['old_couch_claret', 'discarded_cartons', 'floorboards_lifted', 'rubble_brick_and_plaster', 'old_door_panel', 'brick_nib_low'],
  '256': ['14_full_derelict_motel', '10_parched_courtyard_planter', '06_lodging_bed', '08_rubble_and_paper'],
  '257': ['13-hero-faded-cinema-streetfront', '06-worn-auditorium-row', '08-chipped-masonry-pile', '11-layered-poster-board', '09-weathered-lobby-sofa'],
  '263': ['16_coastal_two_storey_terrace', '17_ivory_two_storey_terrace', '18_street_bakery_bay', '19_florist_corner_bay', '20_street_cafe_pair', '23_market_produce_table', '24_sidewalk_chalkboard', '25_coastal_lantern_post', '26_heritage_seat', '11_art_walk_mosaic'],
  '264': ['01-recycled-boardwalk', '02-coastal-rail-section', '03-sea-view-bench', '04-slat-recycling-bin', '05-route-wayfinding', '06-surfboard-art', '07-surf-hire-display-rack', '12-shade-canopy', '13-snack-kiosk', '14-civic-window-frontage', '15-deco-commercial-frontage', '17-cycle-stand', '18-public-rinse-shower', '19-public-picnic-table', '23-bus-shelter', '25-community-noticeboard'],
  '265': ['01_brick_stoep_grocer', '02_brick_stoep_tailor', '03_brick_stoep_cafe', '04_brick_stoep_books', '05_shade_teal', '06_shade_ochre', '07_shade_iron', '08_bench_wood', '09_bench_teal', '10_produce_oranges', '11_produce_apples', '13_vendor_table', '20_slatted_refuse_bin', '21_sidewalk_notice_board', '23_sunshade_waiting_shelter'],
  '266': ['06_cream_timber_shop', '07_russet_book_shop', '08_navy_memento_shop', '09_iron_public_bench', '10_shaded_visitor_stand', '11_glazed_display_case', '14_public_story_board', '16_street_lantern', '20_cafe_table_group'],
  '267': ['01-shade-cloth-shelter', '02-shade-rib-market-bay', '03-shade-timber-pergola', '04-market-stock-table', '07-orange-produce-crate', '08-tomato-produce-crate', '09-green-produce-crate', '10-onion-produce-crate', '11-public-cooking-display', '12-streetwear-display-rack', '13-pavement-sign-stand', '16-concrete-stoop-bench', '21-public-refuse-bin', '24-formal-trade-kiosk', '25-commercial-glazed-frontage', '26-bricky-service-frontage'],
  '268': ['01_thatched_visitor_pavilion', '02_booking_counter', '03_interpretation_panel', '04_public_timber_bench', '13_terracotta_cycad_planter', '15_open_visitor_service_kiosk', '16_shaded_service_awning', '17_tea_garden_table_set', '18_public_slatted_bin', '22_trail_wayfinding_post', '24_raised_fern_bed', '25_clivia_border_planter', '29_garden_path_lantern'],
  # street trade, taxi ranks, signs and six regions of their own (waves 35 and 36)
  '275': ['28-produce-trestle-table', '29-stacked-market-sacks', '27-butcher-chilled-display', '20-red-two-wheel-hand-trolley', '30-painted-fresh-produce-a-frame', '10-stacked-produce-cartons', '23-black-plastic-stool', '24-green-plastic-stool', '33-market-lane-corner-halal-produce-shop', '34-bayway-packed-snack-kiosk'],
  '276': ['02-draped-vendor-table', '06-blue-treat-tub', '07-biscuit-display-tray', '12-blue-vendor-stool', '14-vented-produce-crate', '15-violet-teal-parasol', '16-hand-lettered-menu-stand', '17-open-a-board', '19-insulated-vendor-cooler', '28-stocked-small-counter', '29-compact-roadside-container-shop', '32-hero-quick-stop-container', '33-hero-blue-cash-store'],
  '278': ['01-taxi-bay-gabled-roof', '03-taxi-bay-terminal-roof', '05-numbered-bay-city', '06-numbered-bay-north', '07-numbered-bay-east', '13-city-centre-direction-sign', '14-clinic-direction-sign', '21-closed-luggage-trailer', '22-weathered-utility-trailer', '23-rank-queue-bench', '24-yellow-banded-bollard', '26-public-litter-bin', '28-queue-here-post', '30-departures-information-board'],
  '304': ['06-public-hydration-table', '09-wellbeing-event-rollup', '10-ask-here-welcome-board', '11-quiet-conversation-screen', '12-neighbour-care-welcome-counter', '13-community-day-shade-marquee', '14-community-rest-bench-and-folded-blankets', '08-community-distribution-carton-display'],
  '305': ['EV01-event-entry-portal', 'EV02-blockday-outdoor-street-stage', 'EV03-colour-market-pavilion', 'EV04-makers-paint-worktable', 'EV05-open-air-artwork-gallery-rack', 'EV06-three-way-event-signpost', 'EV07-branded-event-feather-banner', 'EV08-color-swag-bunting-span', 'EV09-playful-target-game-booth', 'EV10-community-photo-frame', 'EV11-event-water-table', 'EV12-local-sports-podium', 'EV13-street-cup-scoreboard', 'EV14-day-goods-merchandise-table', 'EV15-flat-colour-movement-mats'],
  '307': ['01-verse-platform', '02-poetry-lectern', '03-inert-stage-microphone', '05-woven-cafe-chair', '06-social-timber-table', '08-domino-tray', '11-chapbook-cart', '13-pleated-floor-lamp', '14-sidewalk-verse-sign'],
  '280': ['17-cardboard-open-box', '18-collapsed-carton', '22-tied-black-refuse-sack', '23-tied-grey-refuse-sack', '29-litter-pair-sack-and-box', '30-small-street-litter-cluster', '31-mixed-roadside-refuse-pile', '38-worn-broken-wood-crate'],
  '281': ['06-folding-repair-shop-a-frame', '08-heavy-footed-photo-copy-board', '09-pavement-lunch-sign'],
  '282': ['01-forest-slat-bench', '02-open-picnic-table', '04-slat-planter-with-leaf-sculpture', '06-pitched-forest-pavilion', '07-craft-market-kiosk', '08-nursery-hatch-kiosk', '13-market-canopy-display', '15-botanical-interpretation-board', '16-timber-slatted-litter-bin', '18-stocked-craft-shelf', '23-nursery-seedling-trio', '24-nature-wayfinding-post', '26-folding-market-chalkboard'],
  '283': ['07_feather_studio_shop', '08_eggshell_gift_shop', '09_local_deli_shop', '10_festival_craft_stall', '12_egg_display_rack', '18_sandstone_timber_bench', '19_terracotta_aloe', '21_art_event_a_frame', '24_craft_table_merchandise'],
  '284': ['15_mohair_market_table', '16_wool_basket', '17_street_bench', '18_agave_pot', '20_heritage_lantern'],
  '285': ['06-cafe-kiosk', '07-key-service-kiosk', '08-flowers-kiosk', '09-brick-and-timber-bench', '12-outdoor-chess-table', '13-game-seat', '16-community-book-rack', '20-local-produce-table', '23-split-refuse-station', '24-lantern-post', '26-shrub-planter'],
  '286': ['01-student-print-copy-shop', '02-secondhand-book-stoop', '03-campus-coffee-counter', '04-town-mending-service', '08-rolling-book-stall', '10-campus-event-noticeboard', '12-highveld-timber-stone-bench', '14-public-three-loop-cycle-rack', '19-study-cafe-patio-set', '22-timber-study-pergola'],
  '287': ['03_slatted_sun_shelter', '05_masonry_bench', '06_family_picnic_table', '08_river_walk_sign', '09_fresh_grape_crate', '10_stocked_produce_counter', '12_river_pantry_shop', '14_recreational_canoe', '15_canoe_display_rack', '18_artisan_pottery_stall', '19_vine_overhead_pergola', '23_street_slat_bin', '24_cooled_walkway_lamp', '26_ceramic_display_pair'],
}
# fronts that came as a flat face: [front, name of the shop, half width, height, back of the face, depth, walls]
FRONTS = [('01_brick_stoep_grocer', 'stoep.grocer', 2.12, 3.42, -.18, 4.6, (.3, .1, .06)), ('02_brick_stoep_tailor', 'stoep.tailor', 2.12, 3.42, -.18, 4.6, (.3, .1, .06)), ('03_brick_stoep_cafe', 'stoep.cafe', 2.12, 3.42, -.18, 4.6, (.3, .1, .06)), ('04_brick_stoep_books', 'stoep.books', 2.12, 3.42, -.18, 4.6, (.3, .1, .06)),
  ('25-commercial-glazed-frontage', 'shade.clothes', 2.3, 3.2, -.5, 5, (.52, .24, .16)), ('26-bricky-service-frontage', 'shade.cell', 2.3, 3.2, -.5, 5, (.62, .57, .44)), ('14-civic-window-frontage', 'bay.civic', 2.1, 4.6, -.25, 6, (.6, .52, .38)), ('15-deco-commercial-frontage', 'bay.deco', 2.1, 5, -.25, 6, (.62, .46, .3))]
# waves 17 and 18, the back yards: whatever yardpacks.js names, under the short number it has there
YARDS = set(str(n) for n in range(93, 105)); YARD = set(__import__('re').findall(r"\['([A-Z]+\d+)'", open(os.path.join(ROOT, 'projects', 'templates', 'open-world', 'yardpacks.js')).read())); GROWN = {'95', '102'}
SKIP = {'salt-river-display', 'SA-MARKET-01-three-bay', 'platform-tactile-edge', 'interior.fridge', 'interior.water-dispenser', 'product.energy-can', 'parking-bay', 'curb-patch', 'repair-patch', 'street-lamp', 'promenade-light', 'traffic-robot',
  'scene-cape-feeder-street', 'scene-durban-bike-bus', 'scene-jozi-brt-interchange', 'FX02-gauteng-driveway-assembly', 'civic-counter-desk', 'karoo-panel-door-set', 'karoo-sash-shutters', '05-slipway-section', 'cape-boarding-pocket', 'cape-boardwalk-ramp', 'durban-rec-bay-surface', 'GP01-facebrick-boundary', 'GP02-open-driveway', 'KZN01-veranda-balustrade', 'KZN03-breeze-block-panel', 'CT01-low-wall-iron-rail',
  'braai-tongs', 'enamel-serving-plate', 'washing-pegs-set', 'removable-braai-grid'}
OPEN = {'AUTO01-handwash-canopy-double', 'AUTO02-tyre-fitment-shop', 'AUTO03-detail-studio', 'AUTO04-compact-valet-bay', 'AUTO05-panel-paint-front', 'AE13-highveld-garden-pergola-entry', 'AE14-resident-shade-net-double-carport', 'AE15-apartment-visitor-intercom-porch', 'AE18-durban-apartment-round-entrance-awning', 'AE19-shared-courtyard-drying-terrace', 'AE20-apartment-perimeter-refuse-bay'}   # you walk in under these
CIVIC = {'122', '123', '124', '125', '126', '127'}
WHOLE = {'16_coastal_two_storey_terrace', '17_ivory_two_storey_terrace', '18_street_bakery_bay', '19_florist_corner_bay', '06_cream_timber_shop', '07_russet_book_shop', '08_navy_memento_shop'}
OPEN |= WHOLE
SETS = {'WH21-fictional-brick-industrial-loft-complete-exterior', '15_terrace_cutaway_hero', 'jozi-office-hero-cutaway', 'salt_and_silt_hero', '14_full_derelict_motel', '13-hero-faded-cinema-streetfront'}   # broken places you walk about in
OPEN |= SETS
HOUSE = set()   # whole buildings: walls worked out from their shape, and a finer look from far off
SHOPS = {'33-market-lane-corner-halal-produce-shop', '34-bayway-packed-snack-kiosk', '29-compact-roadside-container-shop', '31-hero-sidewalk-sweets', '32-hero-quick-stop-container', '33-hero-blue-cash-store', '07_feather_studio_shop', '08_eggshell_gift_shop', '09_local_deli_shop', '12_river_pantry_shop', '01-student-print-copy-shop', '02-secondhand-book-stoop', '03-campus-coffee-counter', '04-town-mending-service', 'EV01-event-entry-portal', 'EV02-blockday-outdoor-street-stage', 'EV03-colour-market-pavilion', '13-community-day-shade-marquee', '12-neighbour-care-welcome-counter'}   # small stocked shops: kept finer than a bench
LEAN = {'304', '305', '307', '275', '276', '278', '280', '281', '282', '283', '284', '285', '286', '287', '246', '251', '252', '253', '254', '255', '256', '257', '263', '264', '265', '266', '267', '268', '228', '229', '230', '232', '234', '235', '237', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '48', '49', '50', '56', '57', '58', '59', '60', '61', '62', '63', '64', '66', '68', '69', '70', '71', '72', '73', '74', '78'}
KIND = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def glb(b):
    if b[:4] != b'glTF': raise ValueError('not a glb')
    n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; return j, b[o + 8:o + 8 + m]

def read(j, B, k):
    a = j['accessors'][k]; v = j['bufferViews'][a['bufferView']]; w = WIDE[a['type']]; c, s = KIND[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or s * w
    if st == s * w: q = np.frombuffer(B, dtype='<' + ('i1' if c == 'b' else 'u1' if c == 'B' else {'h': 'i2', 'H': 'u2', 'I': 'u4', 'f': 'f4'}[c]), count=a['count'] * w, offset=o).reshape(-1, w)
    else: q = np.array([struct.unpack_from('<' + c * w, B, o + i * st) for i in range(a['count'])])
    q = q.astype('f8') if c == 'f' or a.get('normalized') else q
    return q / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']] if a.get('normalized') else q

def matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], 'f8').reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); M = np.eye(4)
    M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * s
    M[:3, 3] = n.get('translation', [0, 0, 0]); return M

ROOMS = {'05': None, '06': None, '07': None}   # lobby, Johannesburg flat, Durban flat: kept in the places their maker drew them

def flat(j, B, glass=None):
    """glass: None takes everything, False only what you cannot see through, True only what you can"""
    P, N, C, I = [], [], [], []; base = 0
    def go(k, M):
        nonlocal base; n = j['nodes'][k]; M = M @ matrix(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                A = p['attributes']; pos = read(j, B, A['POSITION']).astype('f8'); ix = read(j, B, p['indices']).reshape(-1).astype('i8') if 'indices' in p else np.arange(len(pos)); R = M[:3, :3]
                if np.linalg.det(R) < 0: ix = ix.reshape(-1, 3)[:, ::-1].reshape(-1)
                q = pos @ R.T + M[:3, 3]
                if 'NORMAL' in A: nn = read(j, B, A['NORMAL']).astype('f8') @ np.linalg.inv(R)
                else: q = q[ix]; ix = np.arange(len(q)); t = q.reshape(-1, 3, 3); f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); nn = np.repeat(f, 3, 0)
                nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); mat = j['materials'][p['material']] if 'material' in p else {}
                if glass is not None and glass != (mat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [0, 0, 0, 1])[3] < .9): continue
                c = np.array(mat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [.8, .8, .8, 1])[:3], 'f8'); e = np.array(mat.get('emissiveFactor', [0, 0, 0]), 'f8'); c = np.maximum(c, e * .8)
                P.append(q); N.append(nn); C.append(np.tile(c, (len(q), 1))); I.append(ix + base); base += len(q)
        for c in n.get('children', []): go(c, M)
    for k in j['scenes'][j.get('scene', 0)]['nodes']: go(k, np.eye(4))
    if not P: return None
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(I)

def weld(P, N, C, I):
    used, I = np.unique(I, return_inverse=True); I = I.reshape(-1); P, N, C = P[used], N[used], C[used]
    key = np.concatenate([np.round(P * 2000), np.round(N * 60), np.round(C * 400)], 1).astype('i8'); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1)[I]; return P[first], N[first], C[first], I

def simple(P, N, C, I, cell):
    """Points in the same small cube become one, except where the colour changes; triangles that collapse go. Flat faces."""
    k = np.concatenate([np.round(P / cell), np.round(C * 12)], 1).astype('i8'); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); n = inv.max() + 1; w = np.bincount(inv, minlength=n)
    Q = np.stack([np.bincount(inv, P[:, a], n) / w for a in range(3)], 1); D = np.stack([np.bincount(inv, C[:, a], n) / w for a in range(3)], 1); T = inv[I].reshape(-1, 3)
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    if not len(T): return None
    s = np.sort(T, 1); _, f = np.unique(s, axis=0, return_index=True); T = T[np.sort(f)]; t = Q[T]; g = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); L = np.linalg.norm(g, axis=1); ok = L > 1e-5; T, g, L = T[ok], g[ok], L[ok]
    return weld(Q[T].reshape(-1, 3), np.repeat(g / L[:, None], 3, 0), D[T].reshape(-1, 3), np.arange(len(T) * 3))

def thin(P, N, C, I, most):
    """A shrub is hundreds of loose leaves. Keep every so many of them, a little bigger, and all of the wood."""
    _, at = np.unique(np.round(P, 4), axis=0, return_inverse=True); at = at.reshape(-1); T = I.reshape(-1, 3); V = at[T]; lab = np.arange(at.max() + 1)
    while True:   # every corner takes the lowest number among its neighbours until nothing changes
        low = lab[V].min(1); new = lab.copy()
        for q in range(3): np.minimum.at(new, V[:, q], low)
        new = new[new]
        if (new == lab).all(): break
        lab = new
    _, lab = np.unique(lab, return_inverse=True); lab = lab.reshape(-1); k = lab.max() + 1; of = lab[V[:, 0]]; size = np.bincount(of, minlength=k); leaf = size <= 60
    loose = int(size[leaf].sum()); room = most - (len(T) - loose)
    if room <= 0 or loose <= room: return P, N, C, I
    ids = np.nonzero(leaf & (size > 0))[0]; rng = np.random.default_rng(7); ids = ids[rng.permutation(len(ids))]; keep = np.zeros(k, bool); keep[~leaf] = True; keep[ids[:max(1, int(np.searchsorted(np.cumsum(size[ids]), room)))]] = True; grow = min(1.7, (loose / room) ** .5)
    vl = lab[at]; w = np.maximum(1, np.bincount(vl, minlength=k)); mid = np.stack([np.bincount(vl, P[:, q], k) / w for q in range(3)], 1); Q = np.where(leaf[vl][:, None], mid[vl] + (P - mid[vl]) * grow, P); lo, hi = P.min(0), P.max(0); Q = np.clip(Q, lo, hi); J = T[keep[of]].ravel(); u, inv = np.unique(J, return_inverse=True)
    return Q[u], N[u], C[u], inv.reshape(-1)

def box(x, y, z, w, h, d, c):
    """a plain box, middle at x y z"""
    P, N, I = [], [], []
    for a in range(3):
        for s in (-1, 1):
            u, v = (a + 1) % 3, (a + 2) % 3; n = [0, 0, 0]; n[a] = s; b = len(P)
            for i, k in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = [0, 0, 0]; q[a] = s; q[u] = i; q[v] = k; P.append([x + q[0] * w / 2, y + q[1] * h / 2, z + q[2] * d / 2]); N.append(n)
            I += [b, b + 1, b + 2, b, b + 2, b + 3] if s > 0 else [b, b + 2, b + 1, b, b + 3, b + 2]
    return np.array(P, 'f8'), np.array(N, 'f8'), np.tile(np.array(c, 'f8'), (24, 1)), np.array(I, 'i8')

def join(L):
    P, N, C, I = [], [], [], []; b = 0
    for p, n, c, i in L: P.append(p); N.append(n); C.append(c); I.append(i + b); b += len(p)
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(I)

def spaza(Z):
    """The Short Left spaza as its maker furnished it (SHOP-N0-FILM.json): shell, shelves, fridges and counter in one model. Goods are thinned, the two painted posters become plain boards."""
    names = {os.path.basename(n): n for n in Z.namelist() if n.endswith('.glb')}; got = {}; out = []; film = json.loads(Z.read('SHOP-N0-FILM.json'))
    for t in film['things']:
        if 'glb' not in t or t['id'].startswith('strip_'): continue
        f = os.path.basename(t['glb'])
        if f not in got:
            g = weld(*flat(*glb(Z.read(names[f])))); size = float((g[0].max(0) - g[0].min(0)).max()); most = 9e9 if 'spaza-hero' in f else 2400
            for d in (70, 52, 38, 28, 20):
                if len(g[3]) <= most: break
                g = simple(*g, size / d) or g
            got[f] = g
        p, n, c, i = got[f]; a = math.radians(t.get('turn', 0)); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); out.append((p @ R.T + np.array(t['at']), n @ R.T, c, i))
    cream, red, green = (.82, .78, .6), (.55, .03, .025), (.03, .2, .09)
    out += [box(1.1, 2.33, 2.85, .88, .54, .02, cream), box(1.1, 2.12, 2.864, .88, .12, .01, green), box(1.1, 2.52, 2.864, .6, .05, .01, green)] + [box(1.1, 2.42 - k * .07, 2.864, .5 - k * .06, .022, .01, green) for k in range(3)]
    out += [box(-2.62, .785, 2.88, .82, .97, .02, green), box(-2.62, 1.1, 2.894, .6, .14, .01, cream), box(-2.62, .7, 2.894, .2, .44, .01, red), box(-2.62, .95, 2.894, .1, .07, .01, cream)]
    return weld(*join(out))

def main():
    models = {}
    for z in sorted(os.listdir(PACKS)):
        want = USE.get(z.split('-')[0], False)   # the whole number: pack 120 is not pack 12
        no = z.split('-')[0]; yard = no in YARDS
        if not z.endswith('.zip') or want is False and not yard: continue
        with zipfile.ZipFile(os.path.join(PACKS, z)) as Z:
            for n in sorted(Z.namelist()):
                m = os.path.basename(n)[:-4]; m = m.split('-')[0] if yard else m
                if yard and m not in YARD: continue
                if not n.endswith('.glb') or m in SKIP or m in models or (want and m not in want): continue
                g = weld(*flat(*glb(Z.read(n)))); size = float((g[0].max(0) - g[0].min(0)).max())
                for d in (520, 430, 360, 300, 260, 220) if m in SHOPS else (260, 180, 130, 90):   # a shop front with thousands of small goods on its shelves: keep the look, lose the hidden parts
                    if len(g[3]) <= (36000 if m in SHOPS else 21000) or yard and no in GROWN: break
                    g = simple(*g, size / d) or g
                if no in LEAN and m not in OPEN and m not in SHOPS:   # small street furniture drawn hundreds of times: a rope coil does not need seven thousand triangles
                    most = 2600 if size > 4 else 1300 if size > 1.6 else 800; full = g
                    for d in (110, 80, 60, 46, 34, 26):
                        if len(g[3]) <= most * 3: break
                        g = simple(*full, size / d) or g
                if yard:
                    most = 3000 if no in GROWN else 3600 if size > 3 else 2000 if size > 1.4 else 1100; full = g
                    for d in (130, 100, 80, 64, 50, 40, 32, 26):
                        if len(g[3]) <= most * 3: break
                        g = simple(*full, size / d) or g
                    if len(g[3]) > most * 3 and no in GROWN: g = thin(*full, most)
                if no == '77' and size > 1.3:   # a bike is all thin tubes: enough triangles left to keep them
                    full = g
                    for d in (150, 120, 96, 78):
                        if len(g[3]) <= 7200: break
                        g = simple(*full, size / d) or g
                if no in CIVIC:
                    full = g
                    for d in (320, 260, 210, 170, 140):   # brick courses and shelves of books nobody sees from the street
                        if len(g[3]) <= 21000: break
                        g = simple(*full, size / d) or g
                if no in ('79', '80') and size > 7 or m in OPEN or m in SHOPS or no in CIVIC: HOUSE.add(m)
                models[m] = g
    gone = YARD - set(models)
    if gone: raise SystemExit('not in the packs: ' + ' '.join(sorted(gone)))
    with zipfile.ZipFile(os.path.join(PACKS, '28-short-left-spaza.zip')) as Z:
        models['short-left-spaza'] = spaza(Z)
        for m in ('hero-spaza-return-crate',): models[m] = weld(*flat(*glb(Z.read(next(n for n in Z.namelist() if n.endswith('/' + m + '.glb'))))))
    for face, name, w, h, back, deep, walls in FRONTS:   # four walls, a parapet and a low roof behind it
        roof = tuple(v * .5 for v in (.4, .38, .36)); models[name] = weld(*join([models[face], box(0, h / 2, back - deep / 2 + .04, w * 2, h, deep, walls), box(0, h + .06, back - deep / 2 - .1, w * 2 - .3, .1, deep - .3, roof)] + [box(x, h + .14, back - deep / 2, .16, .28, deep, walls) for x in (-w + .08, w - .08)] + [box(0, h + .14, back - deep + .1, w * 2, .28, .16, walls)])); HOUSE.add(name); del models[face]
    wood, white, steel = (.23, .13, .07), (.72, .7, .66), (.32, .34, .36)   # plain things for inside a small house
    models['home.bed'] = weld(*join([box(0, .2, 0, 1.44, .16, 1.96, wood), box(0, .36, 0, 1.4, .18, 1.9, white), box(0, .47, .28, 1.44, .07, 1.36, (.12, .2, .32)), box(-.34, .5, -.72, .56, .12, .36, white), box(.34, .5, -.72, .56, .12, .36, white), box(0, .5, -.99, 1.5, .84, .05, wood)]))
    models['home.kitchen'] = weld(*join([box(-.45, .43, 0, 1.5, .86, .56, (.5, .46, .38)), box(-.45, .88, 0, 1.56, .05, .6, steel), box(-.8, .92, 0, .5, .03, .4, (.03, .03, .03)), box(-.1, .905, 0, .44, .02, .34, (.55, .57, .6)), box(-.1, 1.06, -.2, .03, .3, .03, (.55, .57, .6))] + [box(-.82 + k * .5, .44, .285, .46, .74, .02, (.6, .56, .47)) for k in range(3)] + [box(.68, .82, 0, .6, 1.64, .58, white), box(.68, 1.18, .3, .57, .02, .02, steel), box(.45, 1.3, .31, .03, .3, .03, steel)]))
    models['home.tv'] = weld(*join([box(0, .24, 0, 1.3, .44, .4, wood), box(0, .8, 0, .98, .58, .05, (.02, .02, .025)), box(0, .8, .028, .92, .52, .01, (.05, .08, .11)), box(0, .48, 0, .3, .08, .16, (.02, .02, .025))]))
    pack(models, 'kit')
    rooms = {}
    for z in sorted(os.listdir(PACKS)):
        if not z.endswith('.zip') or z.split('-')[0] not in ROOMS: continue
        with zipfile.ZipFile(os.path.join(PACKS, z)) as Z:
            for n in sorted(Z.namelist()):
                m = os.path.basename(n)[:-4]
                if not n.endswith('.glb') or 'integrated' in m: continue
                for tag, glass in (('', False), ('#glass', True)):
                    g = flat(*glb(Z.read(n)), glass)
                    if g: rooms[m + tag] = weld(*g)
    pack(rooms, 'rooms', False)

def walls(P, I, G=.125):
    """Where a body cannot go, as boxes [x, z, half width, half depth, height]: everything that stands between knee and head, seen from above. What is closed all round is solid; an open gate or bay stays open."""
    T = P[I].reshape(-1, 3, 3); lo = P.min(0); nx, nz = int((P[:, 0].max() - lo[0]) / G) + 3, int((P[:, 2].max() - lo[2]) / G) + 3; on = np.zeros((nx, nz), bool); top = np.zeros((nx, nz))
    for t in T[(T[:, :, 1].max(1) > .55) & (T[:, :, 1].min(1) < 1.7)]:
        q = [v for v in t]   # the part of the triangle between knee and head
        for lim, sg in ((.55, 1), (1.7, -1)):
            r = []
            for a, b in zip(q, q[1:] + q[:1]):
                A, B = (a[1] - lim) * sg >= 0, (b[1] - lim) * sg >= 0
                if A: r.append(a)
                if A != B: r.append(a + (b - a) * (lim - a[1]) / (b[1] - a[1]))
            q = r
            if not q: break
        if len(q) < 2: continue
        q = np.array(q); e = max(np.linalg.norm(q[i] - q[i - 1]) for i in range(len(q))); k = max(2, int(e / (G * .5)) + 1); h = t[:, 1].max()
        for i in range(1, len(q)):
            for u in np.linspace(0, 1, k):
                p = q[0] + (q[i] - q[0]) * u; w = q[0] + (q[(i + 1) % len(q)] - q[0]) * u
                for v in np.linspace(0, 1, k): c = p + (w - p) * v; X, Z = int((c[0] - lo[0]) / G) + 1, int((c[2] - lo[2]) / G) + 1; on[X, Z] = True; top[X, Z] = max(top[X, Z], h)
    out = np.zeros_like(on); todo = [(0, 0)]; out[0, 0] = True
    while todo:
        x, z = todo.pop()
        for a, b in ((x + 1, z), (x - 1, z), (x, z + 1), (x, z - 1)):
            if 0 <= a < nx and 0 <= b < nz and not out[a, b] and not on[a, b]: out[a, b] = True; todo.append((a, b))
    full = ~out; tall = float(P[:, 1].max()); high = np.where(on, top, tall); kind = np.where(full, np.where(high > 1.9, 2, 1), 0); L = []
    w = kind == 2; seen = lambda a: np.maximum.accumulate(a, 0); room = ~w & seen(w) & seen(w[::-1])[::-1] & seen(w.T).T & seen(w.T[::-1])[::-1].T; at = np.argwhere(room); R = None   # a wall on every side: indoors
    if len(at) * G * G > 6: (x, z), (x1, z1) = np.percentile(at, 2, 0), np.percentile(at, 98, 0); R = [round(float(v), 2) for v in (lo[0] + ((x + x1) / 2 - .5) * G, lo[2] + ((z + z1) / 2 - .5) * G, (x1 - x + 1) * G / 2, (z1 - z + 1) * G / 2)]
    while kind.any():   # the biggest rectangle first
        x, z = np.argwhere(kind)[0]; k = kind[x, z]; best = None; zz = nz
        for x1 in range(x, nx):
            if kind[x1, z] != k: break
            e = z
            while e < zz and kind[x1, e] == k: e += 1
            zz = e; a = (x1 - x + 1) * (zz - z)
            if best is None or a > best[0]: best = (a, x1 + 1, zz)
        _, x1, z1 = best; hh = tall if k == 2 else float(high[x:x1, z:z1].max()); kind[x:x1, z:z1] = 0
        if k == 1 and hh < 1.15 and (x1 - x) * (z1 - z) * G * G < .4: continue   # a window sill, a tap: nothing you would bump into
        L.append([round(float(v), 2) for v in (lo[0] + ((x + x1) / 2 - 1) * G, lo[2] + ((z + z1) / 2 - 1) * G, max(.05, (x1 - x) * G / 2 - .03), max(.05, (z1 - z) * G / 2 - .03), hh)])
    return L, R

def floors(P, I, G=.25):
    """What you stand on inside: [x, z, half width, half depth, height] for the paths, stoeps and rooms, no higher than a few steps"""
    T = P[I].reshape(-1, 3, 3); c = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); T = T[(c[:, 1] > .9 * np.linalg.norm(c, axis=1)) & (T[:, :, 1].max(1) < .62) & (T[:, :, 1].max(1) > .02)]; lo, hi = P.min(0), P.max(0); nx, nz = int((hi[0] - lo[0]) / G) + 1, int((hi[2] - lo[2]) / G) + 1; H = np.zeros((nx, nz))
    X, Z = np.meshgrid(lo[0] + (np.arange(nx) + .5) * G, lo[2] + (np.arange(nz) + .5) * G, indexing='ij')
    for a, b, d in T:
        D = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2])
        if abs(D) < 1e-9: continue
        u = ((b[2] - d[2]) * (X - d[0]) + (d[0] - b[0]) * (Z - d[2])) / D; v = ((d[2] - a[2]) * (X - d[0]) + (a[0] - d[0]) * (Z - d[2])) / D; q = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1.000001); H = np.where(q, np.maximum(H, u * a[1] + v * b[1] + (1 - u - v) * d[1]), H)
    K = np.round(H * 50).astype(int); L = []
    while K.any():
        x, z = np.argwhere(K)[0]; k = K[x, z]; best = None; zz = nz
        for x1 in range(x, nx):
            if K[x1, z] != k: break
            e = z
            while e < zz and K[x1, e] == k: e += 1
            zz = e; a = (x1 - x + 1) * (zz - z)
            if best is None or a > best[0]: best = (a, x1 + 1, zz)
        _, x1, z1 = best; K[x:x1, z:z1] = 0
        if best[0] * G * G > .15: L.append([round(float(v), 2) for v in (lo[0] + (x + x1) / 2 * G, lo[2] + (z + z1) / 2 * G, (x1 - x) * G / 2, (z1 - z) * G / 2, k / 50)])
    return L

def pack(models, name, centre=True):
    pos, nor, col, idx, out = [], [], [], [], {}; nv = ni = 0; total = [0, 0]
    for m in sorted(models):
        P, N, C, I = models[m]; lo, hi = P.min(0), P.max(0); mid = np.array([(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2]) * centre; P = P - mid; lo, hi = P.min(0), P.max(0); s = float(np.abs(P).max() / 32000); rec = {'s': round(s, 9), 'b': [round(float(v), 3) for v in (*lo, *hi)]}
        far = None
        if m in HOUSE and centre:
            rec['k'], room = walls(P, I); rec.update(r=room) if room and not m.startswith('AUTO') else None; rec['f'] = floors(P, I); size = float((hi - lo).max())
            for d in (64, 52, 42, 34, 26):
                far = simple(P, N, C, I, size / d)
                if far is None or len(far[3]) <= 5400: break
        elif len(I) > 360 and centre:
            size = float((hi - lo).max())
            for d in (26, 18, 12, 8):
                far = simple(P, N, C, I, size / d)
                if far is None or len(far[3]) <= 900: break
        for tag, L in (('vi', (P, N, C, I)), ('VI', far)):
            if L is None: continue
            p, n, c, i = L; s16 = np.round(p / s).astype('<i2'); pos.append(s16); nor.append(np.round(n * 127).clip(-127, 127).astype('i1')); col.append(np.round(np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype('u1')); idx.append(i.astype('<u2')); assert len(p) < 65536, m
            rec[tag[0]] = [nv, len(p)]; rec[tag[1]] = [ni, len(i)]; nv += len(p); ni += len(i); total[tag == 'VI'] += len(i) // 3
        out[m] = rec
    p, n, c, i = (np.concatenate(a) for a in (pos, nor, col, idx)); blob = p.tobytes() + i.tobytes() + n.tobytes() + c.tobytes()
    d = os.path.join(ROOT, 'data', 'world', 'za'); open(os.path.join(d, name + '.bin'), 'wb').write(blob); json.dump({'v': 1, 'n': nv, 'i': ni, 'models': out}, open(os.path.join(d, name + '.json'), 'w'), separators=(',', ':'))
    print({m: (len(r['k']), len(r['f']), r.get('r')) for m, r in out.items() if 'k' in r}); print(len(out), 'models', nv, 'vertices', total, 'triangles near/far', len(blob) // 1024, 'kB'); print(' '.join(f"{k}:{r['i'][1] // 3}/{r.get('I', [0, 0])[1] // 3}" for k, r in out.items() if r['i'][1] > 2400))
if __name__ == '__main__': main()
