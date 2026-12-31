# Skating in the room

An 8 cm skater rides a table-top park, the bedroom floor and an orange toy track. One rider metre is 4.5 cm of room. Original work, not a port of any game.

## Where things are

| File | What it does |
|---|---|
| `src/room/ride/park.js` | The level: every curved surface, rail, gap and letter. The mesh you see is the mesh the wheels touch. `createHull` answers rays against it |
| `src/room/ride/sim.js` | The physics, in fixed 1/240 s steps. No three.js and no page, so tests run it directly |
| `src/room/ride/rider.js` | The board, the human body posed by inverse kinematics, falling, and pose capture for replays |
| `src/room/ride/view.js` | Chase camera and the replay with its own cameras |
| `src/room/ride/hud.js` | Words on screen |
| `src/room/ride/index.js` | Puts it together. `createRide(scene, …)` is what the room uses |

The body is `src/human.js`. If somebody has sent a character from the Character page (`localStorage["n0.core.character"]`), that one skates. Until the body has loaded, or if it cannot, N0BODY does. It loads the first time you open the park, as its own chunk.

## Controls

| Action | Keyboard | Controller | Touch |
|---|---|---|---|
| Push / brake | W / S | A or X / B | Push / stick down |
| Turn | A D | Left stick | Stick |
| Ollie | Hold Space, let go | Right stick down, flick up | Hold Ollie, let go |
| Flip | J or F with a direction (two keys give diagonals); again in the air for a double | Right stick down, flick diagonally or sideways | Swipe Ollie, or Flip |
| Grab | K with a direction | Triggers in the air | Grab |
| Spin | Q E, or turn in the air | LB RB | Stick |
| Manual | Shift or L; up for a nose manual | Y, or half stick | Manual |
| Pump | C on a curve | Triggers on the ground | Pump |
| Slide | S while turning | B while turning | Stick down and sideways |
| Replay | V | | Replay |
| Spots | 1 table, 2 floor, 3 drop | | |
| Restart / leave | R / Escape | Back / Start | Restart / Exit |

Grinds catch by themselves. The direction held when landing picks the grind. Balance with left and right.

## How the physics works

The board has a position, a velocity and an orientation in 3D. Four short rays find the ground under the trucks at any angle, so vert walls, the pool and the loop share one rule. The wheels roll one way: speed across the board is scrubbed off and mostly handed to the new direction. Leaving a lip at speed launches you along the wall. Air turns the board towards the surface you are about to meet. Falls come from landing across your direction, on the flip, upside down, or hitting something flat out.

## Checks

- `node --test tools/ride-test.mjs`: ollie, flip, vert, pool, loop, gap, grind, falls, and ten minutes of random input, at 20, 60 and 144 frames a second.
- `node tools/room-skate-input-test.mjs`: the right-stick reader driving the real physics.
- `npm run test:room` runs both with the other room tests.

Not verified here: real controllers, phones, and frame rates on a physical GPU.
After moving anything on the table, run the light bake again (see ROOM.md).
