# Studio motion and export

**Motion** (phone bar, desktop document bar, or Studio menu) animates any drawn layer. *In* and *Out* choose how it arrives and leaves, including letter, word and line animation on live text. *Loop* keeps it moving in time with the project tempo. *Keys* puts keyframes on position, size, turn, opacity and the number controls of live effects; once a property has a key, changing it at another time adds one. *Sound* adds one soundtrack, finds its tempo and first beat, or takes a tapped tempo. The maths lives in `studio-app/anim.js` (no DOM), stored per layer as `anim`, with `bpm`, `beat0` and `sound` on the project.

| | |
| --- | --- |
| Working | Entrances, exits, loops, keyframes with nine curves, live-effect keyframes, stagger, timeline marks, trims and splits that keep motion in place, exact MP4 with soundtrack and clip sound |
| Approximated | Tempo detection (steady music, 70 to 180 BPM); letter windows clip very tight kerning while a letter moves |
| Planned | Several sound tracks, motion along a path, motion blur, animating a group as one object |

## Export

**Export video** renders supported 2D compositions at the native artboard size, sampling the timeline at i / fps. A slow device takes longer; the frame count does not depend on display refresh. Where the browser has an H.264 encoder the result is an MP4 (written by `studio-app/mp4.mjs`, index first), with AAC sound when there is a soundtrack or an audible clip and the browser can encode it. Otherwise it is a silent VP8 WebM from the encoder shared with 3D turntables. A project with sound that cannot be mixed is recorded live instead of losing its sound.

The exact path supports ordinary 2D layers, motion, live effect chains and non-history-dependent procedural graphs. Live cameras, adjustment layers, layer looks, history-dependent graphs and scenes start a clearly labelled real-time recording. **Record live** chooses that mode directly. Exact file-video export is limited to eight clip decoders and does not support layer-reference masks or graph layer inputs when video clips are present. Source sampling uses browser video seeks, so source-frame boundaries can differ by one frame. Live recording can skip frames; it is not an exact output clock.

Exact rendering is limited to 4,194,304 artboard pixels, 60 fps and 1,800 frames (e.g. 60 seconds at 30 fps). The encoder bounds the compressed data to 256 MiB for MP4 and 96 MiB for WebM. Failed or canceled takes do not download a partial movie. The exact path uses a snapshot and separate movie surface, without moving the edit playhead. Keep the tab visible while rendering.

Reproduce with real Chromium and FFmpeg/FFprobe:

    PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/motion-title-export.cjs
    node --test studio-app/test/frame-video.test.mjs studio-app/test/anim.test.cjs studio-app/test/sound.test.mjs studio-app/test/mp4.test.mjs
    PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/movie-import-export.cjs

The test saves and reopens the editable Signal title and Moving ink graph, cancels one exact export, checks 60 actual frames and two seconds in the downloaded container, and decodes the title and changing background independently. It checks the labelled imported-video fallback and a phone-sized touch browser using native WebP encoding with WebCodecs disabled. Physical Safari/iPhone is not certified. Sound position was measured in desktop Chrome: a kick at 0 s decodes within 1 ms of the start.
