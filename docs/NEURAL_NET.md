# Neural-Net

A shared place inside the internet, on n0ise Core. You choose a body, walk into a strange town, and travel through doors, televisions and telephones that show you where they go. Page: `neural-net.html`. Route: `core.html?start=neural-net`. Desktop only, like Core.

![The Held Moon](neural-net/held-moon.jpg)

## Play

Alone: open `neural-net.html` anywhere. The page says you are alone, and you are: the residents are labelled as residents and nobody pretends to be a player.

Together, on one network:

```bash
npm run neural-net -- --lan --data ~/neural-net.json
```

It prints the address to open. `--port`, `--origin https://site` (allow another site's page to connect) and `--no-files` (socket only) are the other flags. Without `--data`, people and the cabinet are remembered until the server stops. A page on another host connects with `?server=wss://host/neural-net/ws`; `?alone` never looks for a server.

| Key | |
| --- | --- |
| WASD, mouse, Shift, Space, C | move, look, run, jump or swim up, sink |
| E, Q | use, sip |
| F, held | the Navigator: the place shows its structure, and every way out says where it goes |
| G | leave your body and be a light; again to take it back |
| 1 to 4 | wave, dance, nod, point |
| Enter, Tab | talk to this place, open the dial |
| J K L I, Space, Shift | in the ring: jab, cross, hook, uppercut, guard, slip |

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
| Home | your own rooms: furnish them from the library, choose where the other door goes, lock or open them |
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
| `game.js`, `hud.js`, `sound.js`, `module.js` | camera and hands, the dial, the band, the Core module |

Reused from Core as it was: the Module API and session, renderer, `Character` rig and clips (walks, sits, punches), storage adapter, build and page shell. Extended: `mma/sim.js` takes an optional `hurtR` on a fighter so a slip can make a punch miss; without it nothing changes. New: everything in the table.

A person's position is their own claim, checked by the room for speed, bounds and reach. Everything else is decided by the room. Moves carry an epoch so a late message cannot drag somebody back through a door. Snapshots go out 20 times a second (30 during a bout) and other people are drawn 110 ms in the past. Each browser has a secret visitor key that is never sent to anybody else.

## What is kept, and how to remove it

A server keeps your name, body, pockets, record, the places you have called, your rooms and your recording, under a random key that only your browser has. Alone, all of it stays in your browser. Pictures for the Archive never leave your browser. Other people are told where you are, except when you are at home or in a place made of words; then only the people with you know. "Delete everything about me" in the dial removes all of it.

A recording is a still copy of your body that says one line you wrote. It is always labelled as a recording and there is no imitation of you behind it.

## Status

| | |
| --- | --- |
| **Tested in a real browser, two people** | everything the first release did (travel together, Charlie's, television, fish, telephone, boxing, reconnecting), and both seeing the Eastern District in the same order before and after it moves |
| **Tested in a real browser, alone** | every place in the table and about a dozen dialled ones, weight on the Moon, falling to the other city, swimming, the Navigator, furnishing a home and finding it again after a reload, a character actually made in the Character Builder, three published worlds, a place that fails to build, deleting everything, twelve journeys in a row without memory piling up. 60 frames a second at 1200 x 750 on the owner's Mac |
| **Tested by rules only** | locked and open homes, recordings, shared gravity, cleaning of character files, refusing bad worlds |
| **Approximated** | sound is synthesised and has not been judged by ear; a fighter's own punches wait for the server; people do not collide with each other; residents in the new places follow the floor but do not avoid furniture; suggestions in the dial are a plain rule over your own list of places |
| **Not tested** | the internet, more than two browsers at once, Safari and Firefox, slower machines, a full three-round match between two people |
| **Not built** | public hosting, moderation beyond mute and a report written to the server's file, a filter on what people type, publishing from inside Core by a visitor, the Tracker and Compiler, trains that move, a phone version |

Settle moderation before the server is opened to strangers.

## Where the look comes from

The brief asked for the feeling of the *Spicy City* episode *Love Is a Download* without copying it. Stills were studied for method only: ink-lined flat figures, two-tone shadows, airbrushed interiors, sulphur sky, cream and crimson lettering. No footage, frame, logo, character, name or music from it is in the repository. The propped-up moon, soft clock, long-legged telephones and drawers are nods to Salvador Dalí's vocabulary in shapes made here. The first four places, all textures and all sound are generated by code. The later places use Core's film kit, and small things and most bodies are CC0 models by Quaternius and Kay Lousberg (see `assets/neural/LICENSE.md`).

## Tests

```bash
npm run test:neural-net
```

Twenty-one rule and socket tests, then a two-browser playthrough of about a minute (`node tools/neural-net-play.mjs --shots some-folder` keeps pictures). The places built on demand have their own browser checks, in groups that can be run alone:

```bash
node tools/neural-net-worlds.mjs laws,home,look,east,loop
```
