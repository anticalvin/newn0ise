# Signals

One document that several tools are views of. Code: `src/signal/`. Page: `signals.html`. It is pure data and maths: no page, no three.js, runs in Node.

| File | What it does |
|---|---|
| `types.js` | The kinds of thing a wire can carry |
| `clock.js` | One clock: a whole tick, 60 a second. Seconds, beats and frames are readings of it |
| `doc.js` | The document (`n0ise.signal`), wires, history. Unknown nodes and fields are kept |
| `convert.js` | Converters, and the shortest chain between two kinds. Joining different kinds puts them in as real nodes |
| `run.js` | What every node gives at a tick. Live values are read from the log, so a take plays again exactly |
| `surface.js`, `hear.js`, `carve.js` | Volume to solid, sound to shape and back, one object from two shadows |
| `plug.js` | What a tool needs to become a view. `studio-plug.js`, `lab-plug.js`; Effects and 3D call it themselves |

## Rules
- **It is not a second node editor.** Studio's graph (`studio-app/procgraph.js`) stays the one people draw in; its **Signal** node listens to the same live values.
- **A driven value is never written into a project.** Remove the wire and the tool shows its own settings again. 3D gives the untouched shape back.
- **Values are 0 to 1 of the target's own range.** The tool turns them into its own numbers.
- **One undo.** A tool says when it changed; the page keeps the order and sends undo to the right place.
- Messages use `BroadcastChannel` with a private room name for each page. Nothing leaves the browser and no sound is recorded.

## State
| Working | Approximated | Planned |
|---|---|---|
| Mic, track, finger, tilt, hour, wave to any Studio layer, Effects slider, Lab slider or 3D modifier | Notes of a solid come from a net of 44 points, not a full physical model | Lab undo |
| A tool's live picture worn by a 3D object | Heavy 3D shapes follow a few times a second | Wires drawn on the art |
| `.n0signal`: every open tool, the wires, one file | | Reading old timelines as editable tracks |

Not tested: a real phone, Safari, tilt on a device.
