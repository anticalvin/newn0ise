# Neural-Net: from places to reasons to exist

Source baseline **ee2046c**. This audit follows actual authored destinations,
their world manifests and their Game/room interaction handlers. It does not
infer playable features from scenery, thumbnails or a name. Social presence
and private party/friends on the admitted database line are real existing
mechanisms; most room-local interactions (records, arcade, props, board,
gravity experiments) are **not** automatically synchronized across that line.
A WebSocket room can share its own state, which is not the database line.
This update introduces no fake players or network progress.

## Implemented: the Archive / Memory Garden loop

Archive CH 40 previously had twelve physically positioned frames populated
only by automatically captured browser-local recent screenshots. A first-time
visitor could find a mostly blank gallery, and a populated frame offered only
a travel shortcut. The catalogue now gives the destination a purpose:
**notice, collect, revisit, tend**. Actual prior project captures occupy
unfilled frames as explicitly labeled reference exhibits; own camera
photographs remain personal. Walk to a frame to inspect it, read its context,
keep it in up to six collection slots or explicitly revisit its world through
the existing dial. The actual desk/book on the left of the entry runner opens
the complete field catalogue. Both the recent album and retained collection
use bounded local data, never a public shared feed.

The Memory Garden CH 40B already had a working grow interaction which poked
its Screen shader transiently. This now opens a tender for retained memories.
Each distinct kept memory can grow once, adding a small physical flower
marker to the existing garden and triggering the existing visual/sound
response. Re-entering restores the personalized markers from the local book;
removing a retained memory also removes its tender record. No coins, awards,
public posting or fabricated shared garden. A genuinely accepted existing
travel party can still follow travel links; personal photographs and collection
are not sent to peers.

A guest keeps their existing pics recent-album key; explicit account mode
has separate local keys for photos and collection, so switching identity does
not silently import or publish the guest's pictures. Account gallery state is
device-local, not cloud-synced. Pinning retains the exact snapshot even if
a later arrival changes the recent photograph. Save failures leave the prior
collection intact and do not claim success. Private Workshop previews never
capture these pictures. Legacy shared-home pictures remain private to the
user; any revisit must satisfy existing home access. Reference images are
already-existing compressed Atlas captures, not new outside content.

## Destination-by-destination inventory

| Existing destination | Concrete interaction in source | Limitation / next purposeful pass |
|---|---|---|
| Sulphur Street | Valve collectible, seating, Coil order, real co-op Survey/blackout/parcel layer | Keep civic hub; shop purposes and connected neighborhood routines (separate work). |
| Charlie's | Counter drinks, jukebox, cabinet, seating | Social gathering works; venue programming and real shared attendance separately, no fake audience. |
| The Held Moon | Fish, soft hour, drawer key, seating, portals | Collection can inform personal Archive; extend quiet exploration rather than combat. |
| The Glass Jaw | Ring bell/boxing, seats; consent-based online duels separate | Keep competitive mode explicit; do not conflate room boxing with online synced fights. |
| Bay Line | Read departure board, seats, actual portal routes | Transfer station is useful; add meaningful timetable/journey records, not dead train scenery. |
| Second Moon | Warm stone, sofa, Libration Pier survey and low-gravity traversal | Oak has a plain “Listen to the tree” prompt but no corresponding action handler in this baseline. Make listening deliberate. |
| The Small World | Die pickup, giant-scale movement and existing book/train links | A playful scale-based challenge, not just a larger room. |
| Overhead | Flip-gravity interactions, feather pickup | Establish traversal milestones demonstrating both orientations. |
| The Still Hour | Clock tick action, drop pickup | Keep local time ritual purposeful, with meaningful time/observation feedback. |
| Below the Reading Room | Pearl collectible, underwater exploration and exit links | A measured underwater route toward the pearl with safe re-entry. |
| Long Moon | Cartridge collectible; fire target is plain | Make the cartridge unlock an actual archival activity; give fire a real sit/warm interaction. |
| The Archive | **Updated:** inspect real exhibit, keep six memories, catalogue and revisit | Local collection only; a shared exhibition would require explicit publishing/moderation. |
| Unused Block | Three-piece reconstruction puzzle, photograph reward | Already a strong environmental task; make feedback and return path legible. |
| The Exchange | Local gravity wheel and defrag interaction | Explain what changed, preserve access and separate local effect from public authority. |
| Elm Close | Ball pickup, bench | Give the ball a simple actual play/use loop. |
| Eastern District | Defrag notice; changing district schedule | Purposeful timed observation and route, not arbitrary moving geometry. |
| Night Market | Noodle/tea orders, fortune, seats, blackout locations | Richer real vendor interaction and bounded purchase/craft loop, not volume of stalls. |
| Dead Pixel Arcade | Eight actual cabinet actions, personal high scores, drink and seats | Existing play is useful; retrospective score gallery or consensual co-op later. |
| The Endless Hotel | Fortune desk, home-address link, seating | Not a hotel booking/room system yet; add real visit/reservation semantics before claiming one. |
| Afterimage Cinema | Seats and media/display environment | No actual film-selection interaction in things; add curated program/selection and clear media rights. |
| Spin Cycle | Soap order, seats | Make a real local laundry cycle with visible completion and return-state. |
| B Side Records | Jukebox, sofa | Give listening/collection a purpose using original or authorized music; no fake album library. |
| The Undertow | Bar order, jukebox, seating | Social scene; personal DJ selection now, genuine shared playback only if explicitly implemented. |
| Television District | Sofa, fortune target | Add explicit channel exploration/known content without invented live broadcasts. |
| The Flooded City | Seat, fortune target | Sparse gameplay: use a defined underwater salvage/observation route. |
| The Memory Garden | **Updated:** choose a kept memory, tend once, persistent personalized flower marker | Local ritual, not a global server garden. |
| The Mainframe | Five actual room-local repair nodes; distinct server blackout simulation | Make true shared repair objectives authoritative only if staged. |
| The Long Road | Fortune phone, seating, plain fire target | Other workstream; avoid changing road routes. |
| Rooftops | Start/finish timed race, persisted personal best | Already a clear purpose; consensual comparison/ghost replay could follow. |
| Unsent Concourse | Seating and authored transfer geometry | Meaningful departure board/route discovery; no fake passengers or scheduled trains. |
| First Light Reservoir | Seating and reflective sculptural water space | Personal quiet observation ritual and return marker. |
| Aster // Salt Basin | Vista seating, drink and actual survey text | Expand the existing survey concept into a physically traversed observation notebook. |
| Aster // Split Ridge | Vista seating, drink and actual survey text | Complement Salt Basin with distinct geological observations, not another identical task. |
| Green Distance | Actual forest drive/park/dream-door flow (separate work) | Preserve this strong purpose and exact parked return. |
| Channel 90 | Receiver collectible, real local channel tuning and seats | Actual station discovery/cache; no claim of a synchronized or external live broadcast. |
| Interline | Deterministic connected passage family, seats and navigation | A transition can be a place to pause; add coherent waypoint/travel records, not 256 arbitrary minigames. Separate Interline work left untouched. |

Design priority: strengthen locations with a visible **reason to arrive**, a
real interaction with state/feedback, a meaningful exit and an optional
voluntary social affordance. Not every meditative destination needs a
mission, but every action prompt should either do something or be removed.
