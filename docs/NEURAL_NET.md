# Neural-Net

You arrive in the Terminal. It and the other whole buildings (the Stacks, the Picture House, the Museum, the Pool, the Observatory, Homepage Lane, the Quiz, the Listening Station) are described in [The Halls](neural-net/THE-HALLS.md).

A shared place inside the internet, on n0ise Core. You choose a body, walk into a strange town, and travel through doors, televisions and telephones that show you where they go. Page: `neural-net.html`. Route: `core.html?start=neural-net`. Keyboard and mouse, controller or touch.

![The Held Moon](neural-net/held-moon.jpg)

One gate leads to **the Open City**: a town where every building is a page people are reading on Wikipedia today, and every one can be walked into. See [the Open City](neural-net/OPEN-CITY.md). Sulphur Street and everything below is still there, through the doors on the sea wall.

![The Open City](neural-net/open-city.jpg)

![Inside a page](neural-net/open-city-page.jpg)

## Play

Alone: open `neural-net.html` anywhere. The page says you are alone, and you are: the residents are labelled as residents and nobody pretends to be a player.

Together: the database-backed network is an invitation-only alpha. Deploy the three Neural-Net migrations in timestamp order. An admitted visitor joins the shared street and can meet other admitted visitors; a visitor without an invitation can play alone. The People tab accepts a one-use device-bound invitation, shows reciprocal friends and requests, and supports consent-based party travel. Inviting someone does not open a locked residence to strangers. The corner reports real presence or solo status; no public population is fabricated. The dedicated socket implementation remains separate and requires its own trusted host.

The Atlas organizes working destinations into seven families, with real named addresses and a safe return. In Unsent Concourse, walk into the Interline or dial `the interline`: 256 deterministic bounded passage rooms form a reversible chain with varied architecture, seating and return routes. These are linked rooms, not seamless infinite streaming. The First Light Reservoir is another distinct contemplative place.

The private Workshop accepts validated static models and compatible Core scenes; edit, save, reopen and export on this device, without publishing or reporting private addresses to the shared line. Core publication now records conversion capability and transform limitations explicitly rather than silently promising gameplay portability. See [Workshop](NEURAL_WORKSHOP.md), [universal runtime](NEURAL_UNIVERSAL_RUNTIME.md) and the [production directive](neural-net/second-reality/LOVE_IS_NOT_A_DOWNLOAD_MASTER.md).

The network is polled about three times a second when somebody is near you, which is right for walking, talking, parties, visits and street fights. Boxing person against person in the ring needs the faster server below:

```bash
npm run neural-net -- --lan --data ~/neural-net.json
```

It prints the address to open. `--port`, `--origin https://site` (allow another site's page to connect) and `--no-files` (socket only) are the other flags. Without `--data`, people and the cabinet are remembered until the server stops. A page on another host connects with `?server=wss://host/neural-net/ws`; `?alone` never looks for a server.

| Key | |
| --- | --- |
| WASD, mouse, Shift, Space, C | move, look, run, jump or swim up, sink |
| E, Q | use, sip |
| F, held | the Navigator: the place shows its structure, and every way out says where it goes |
| /, or Look up | walk to any page on Wikipedia |
| Space in the air, held | glide (in the Open City) |
| G | leave your body and be a light; again to take it back |
| 1 to 4 | wave, dance, nod, point |
| Enter, Tab | talk to this place, open the dial |
| J K L I, Space, Shift | in the ring: jab, cross, hook, uppercut, guard, slip |
| B, T | what there is to do tonight; leave something where you stand |
| J, K | in a fight both people agreed to: hit, guard |
| Touch, controller | a stick, four buttons and drag to look; the same on a pad |

## What there is to do together

![A blackout in the Night Market](neural-net/blackout.jpg)

One timetable runs for everybody, worked out from the clock, so every page agrees on it (`sim.js`).

| | |
| --- | --- |
| Blackouts | every ten minutes one of twelve places loses its power, after a minute's warning. Five relays have to be held until they run. Two people on one relay are twice as fast, and the lights come back a fifth at a time. Everybody who helped is paid 15 to 40 coins |
| Parcels | three on offer, new every five minutes. A parcel cannot be dialled anywhere: it is carried through the doors, in your arms where others see it. The next door is always marked. Pays 10 to 22 |
| Gifts | a candle, a paper boat, flowers, a lantern or a paper star, bought with coins and left where you stand for three days, with your name on it. No words can be written on them |
| Standing | jobs done give a title, from Visitor to Keeper of the lights, that other people see in the dial |

Pay, purses, relays and gifts are decided by the database (or the server, or the room in the page when you are alone), which checks where you are and how long you have held on. As with everything here, where you are is your own claim: somebody with a changed page could deliver without walking. Coins buy only decorations.

## Where you can go

![The dial](neural-net/dial.jpg)

Four places are always loaded: Sulphur Street, Charlie's, The Held Moon and The Glass Jaw. The rest are built when somebody goes there, usually in one to three seconds, by Core's film kit: its procedural materials, sun and sky, with the triangles handed to Rapier so that what you see is what you stand on. Three are kept in memory at a time.

| Place | What is different there |
| --- | --- |
| Bay Line | a station in a glass tube on the sea floor. Its doors lead to most of the others |
| Second Moon | about a sixth of the weight. A living room and an oak under a dome |
| The Small World | you are the size of a pencil |
| Overhead | two cities face each other. A lever decides which one is down |
| The Still Hour | 17:17, one ink, rain that hangs. The clock can be let run for twelve seconds |
| The Archive | pictures of where you have been. Walk into one to go back |
| Below the Reading Room | everybody swims |
| Long Moon | an old console game, drawn 240 lines high |
| Unused Block | the structure underneath, with a room in three pieces to put back together |
| The Exchange | the wheel that sets gravity for everybody, and the switch for the Eastern District |
| Eastern District | sixteen blocks that are lifted, carried and set down in a new order every fifteen minutes |
| Elm Close | an ordinary street, except for two shadows |
| Night Market | a wet street of lit shops behind Sulphur Street: noodles, a fortune machine, doors to most of the town |
| Dead Pixel Arcade | seven cabinets that play themselves until you do: Street Trash, Wrong Number, Redline, Signal Break, Falling Up, Ghost Circuit, and a pool table |
| Afterimage Cinema, Spin Cycle, B Side Records, The Undertow | a cinema, a laundrette, a record shop and a club with a floor that is alive |
| The Endless Hotel | a lobby, and a corridor that keeps its promise |
| Television District | towers of sets, every one of them on |
| The Flooded City | the water carries you. Climb out onto the piers |
| Memory Garden, The Long Road, Rooftops | a garden in one ink, a road with one diner, and a race over the roofs that puts you back if you fall |
| The Mainframe | five nodes to mend. When all five run, everybody weighs less for three minutes |
| Home | a top floor over the city: living room, kitchen, bedroom through a round gate, bath and terrace. Furnish it from the library, invite people, choose where the other door goes, lock or open it |
| Any words | type anything in the dial. The words are read for forty-two symbols and moods, and the same words build the same place for everybody |

![A place made by dialling "the kitchen at night"](neural-net/kitchen-at-night.jpg)
![Blocks of the Eastern District being moved](neural-net/eastern-district.jpg)
![The Exchange](neural-net/exchange.jpg)

There are 60 bodies besides your own: people, animals, dinosaurs, fish, machines. A character saved in the Character Builder is in the list as well. Everybody boxes in the standard form, whatever they are wearing.

## Publish a world made in Core

No source changes. Save a `.n0world` file (or a film scene) and run:

```bash
node tools/neural-net/publish.mjs my-place.n0world --name "My place" --style painted
```

It checks the file, writes `worlds/neural/<id>.json` and adds it to the index. The place is then in the dial under Made in Core. `--list` and `--remove` do what they say. A world is read as data: no scripts, no outside files, and a limit on how much it can ask a visitor's machine to build. Vehicles, scripts and moving parts of a Core world are not carried over. On a shared server, only whoever runs the server can publish.

## How it is built

| File | Job |
| --- | --- |
| `projects/templates/neural-net/data.js` | places, links, things, residents and tuning as plain data |
| `room.js` | the authority: who is where, travel, parties, items, the cabinet, the ring. The same code runs on the server and in the page when you are alone |
| `boxing.js` | rounds, scoring, knockdowns and the house fighter, over the MMA simulation |
| `tools/neural-net/server.mjs` | HTTP and WebSocket server with no dependencies |
| `net.js` | finds a server, reconnects, or runs a room in the page |
| `paint.js` | ink, brush, film, and the melt between places |
| `worlds.js`, `symbols.js` | every other place as data: the authored ones, homes, dialled words and published worlds, all answered by `resolve(id)` |
| `realms.js` | builds a place with the film kit, its collision and its moving parts, and throws old ones away |
| `avatars.js`, `bodies.js` | bodies and things from `assets/neural`, and people from the Character Builder |
| `fromcore.js`, `tools/neural-net/publish.mjs` | turn a Core world into a place |
| `places.js`, `figures.js` | the four first places, the first four bodies and the boxers |
| `districts.js` | thirteen more places and the people who live in them |
| `arcade.js`, `screens.js` | the cabinet games, and every screen in the world: a game playing itself, a channel, or one of n0ise's living rules (`src/living`) worked out as you watch |
| `sim.js`, `night.js` | the timetable and its rules, shared with the server; and what it looks like: relays, the dark, parcels, gifts, the way to go |
| `light.js`, `surface.js` | the light: up to 28 lamps, contact shadow, colour thrown from one surface to the next, sun through the air, reflections on wet ground; and wear, damp, rooms behind windows and stock in shops |
| `line.js` | the shared network, merged into the room that runs in the page |
| `hands.js` | touch and controller |
| `game.js`, `hud.js`, `sound.js`, `module.js` | camera and hands, the dial, the band, the Core module |

Reused from Core as it was: the Module API and session, renderer, `Character` rig and clips (walks, sits, punches), storage adapter, build and page shell. Extended: `mma/sim.js` takes an optional `hurtR` on a fighter so a slip can make a punch miss; without it nothing changes. New: everything in the table.

A person's position is their own claim, checked by the room for speed, bounds and reach. Everything else is decided by the room. Moves carry an epoch so a late message cannot drag somebody back through a door. Snapshots go out 20 times a second (30 during a bout) and other people are drawn 110 ms in the past. Each browser has a secret visitor key that is never sent to anybody else.

## What is kept, and how to remove it

A server keeps your name, body, pockets, record, coins, parcel, what you have left lying about, the places you have called, your rooms and your recording, under a random key that only your browser has. Alone, all of it stays in your browser. Pictures for the Archive never leave your browser. Other people are told where you are, except when you are at home or in a place made of words; then only the people with you know. "Delete everything about me" in the dial removes all of it.

A recording is a still copy of your body that says one line you wrote. It is always labelled as a recording and there is no imitation of you behind it.

## Status

| | |
| --- | --- |
| **Tested in a real browser, two people** | everything the first release did (travel together, Charlie's, television, fish, telephone, boxing, reconnecting), and both seeing the Eastern District in the same order before and after it moves |
| **Tested in a real browser, alone** | every place in the table and about a dozen dialled ones, weight on the Moon, falling to the other city, swimming, the Navigator, furnishing a home and finding it again after a reload, a character actually made in the Character Builder, three published worlds, a place that fails to build, deleting everything, twelve journeys in a row without memory piling up. On the owner's Mac (M2) at 1440 x 860 a finished frame takes about 10 ms on Sulphur Street, 14 on the Bay Line, 17 in the Night Market and 27 in Overhead, which is therefore under 60 a second. The game lowers shadow rate, small detail and resolution by itself when a machine falls behind |
| **Tested by rules only** | locked and open homes, recordings, shared gravity, cleaning of character files, refusing bad worlds |
| **Approximated** | sound is synthesised and has not been judged by ear; a fighter's own punches wait for the server; people do not collide with each other; residents in the new places follow the floor but do not avoid furniture; suggestions in the dial are a plain rule over your own list of places |
| **Tested, shared network** | the database rules (`neural-net-network-test.mjs`) and two browsers against the same SQL running locally (`neural-net-together.mjs`): seeing each other, talking, travelling together, a fight by consent, a locked home and an invitation, the line dropping and coming back, a database that does not have the network, a blackout mended by two people at once, a gift one leaves and the other sees, and a parcel carried and paid |
| **Not tested** | the live database, two devices on different connections, a real phone or a real controller, the internet, more than two browsers at once, Safari and Firefox, slower machines, a full three-round match between two people |
| **Not built** | somebody who reads reports, a filled word list (`neural_private.words` is empty until the owner fills it), publishing from inside Core by a visitor, the Tracker and Compiler, trains that move, The Animal District |

Moderation on the shared network: anybody can block or report, a report keeps the last five things said, three separate reports in a day silence somebody for a day, links and phone numbers are removed from speech, and nobody can enter a locked home. Nobody reads the reports yet: `select * from neural_private.reports where not settled` in the SQL editor shows them. Settle who does that before the network is opened to strangers.

## Where the look comes from

The brief asked for the feeling of the *Spicy City* episode *Love Is a Download* without copying it. Stills were studied for method only: ink-lined flat figures, two-tone shadows, airbrushed interiors, sulphur sky, cream and crimson lettering. No footage, frame, logo, character, name or music from it is in the repository. The propped-up moon, soft clock, long-legged telephones and drawers are nods to Salvador Dalí's vocabulary in shapes made here. The first four places, all textures and all sound are generated by code. The later places use Core's film kit, and small things and most bodies are CC0 models by Quaternius and Kay Lousberg (see `assets/neural/LICENSE.md`).

## Tests

```bash
npm run test:neural-net
```

Twenty-three rule and socket tests, then a two-browser playthrough of about a minute (`node tools/neural-net-play.mjs --shots some-folder` keeps pictures). The places built on demand have their own browser checks, in groups that can be run alone:

```bash
node tools/neural-net-worlds.mjs laws,home,look,east,play,loop
```

The shared network is tested against its own migration. PGlite is not a dependency of the site, so it is installed somewhere else:

```bash
npm i --prefix ~/pglite @electric-sql/pglite
PGLITE=~/pglite node --test tools/neural-net-network-test.mjs
PGLITE=~/pglite node tools/neural-net-together.mjs some-folder people
PGLITE=~/pglite node tools/neural-net-together.mjs some-folder night
```

### Inhabited runtime (next production slice)

Ordinary Sulphur Street shops now use real same-world storefront openings and interior footprints; no dial, sector transfer, or hidden portal is required. Coil & Kettle, Afterprint, and Radio Repair are the first three, not the entire city. All non-portal building doors should eventually enter a proportionate usable physical interior. Intentionally surreal portals remain separate.

Aster Basin and Aster Ridge demonstrate deterministic frontier terrain, geology, planting, shelters and contextual survey notes with reciprocal links. They are two bounded connected regions, not a seamless planet.

The Sulphur Survey is a consent-based persistent two-visitor activity on the private database line, with ready/start, three physical checkpoints for each person, shared completion and reconnection. It does not capture photos or award currency. Deploy the additive activities migration only after the base gated alpha; it is unavailable on legacy/local servers.

Signal Ridge and Tideglass House demonstrate local-only geographic residence ownership with independently persisted furnishings and primary selection. They use the same private realm and game interactions as the Workshop and never disclose their private address to the shared line. The old shared apartment is preserved. Multi-user residence ownership and invites for these local prototypes are not implemented.
