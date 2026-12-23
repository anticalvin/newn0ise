# Studio motion export

**Timeline → Export video** renders supported 2D compositions at the native artboard size, sampling the timeline at i / fps. A slow CPU takes longer: the frame count isn't determined by the browser's display refresh or performance. The downloaded VP8 WebM is silent. It uses the same bounded encoder and indexed WebM writer as 3D turntable export; native lossy WebP supplies individual intra-coded frames when VP8 WebCodecs isn't available.

The exact-frame path supports ordinary 2D layers, including editable title opacity keys and non-history-dependent procedural graphs. For file-backed video clips (which may contain sound), live sources, history-dependent graphs, scenes and effects not certified for this path, the same button starts a clearly labelled real-time recording. **Record live** also lets you choose that mode directly, including MP4 on browsers that support it. For file-backed clips, **Render silent** explicitly chooses exact frames without audio: dedicated paused decoders wait for the requested source time, including a split clip's trim offset. Both modes refuse missing source files. Exact silent file export is limited to eight clip decoders and does not support layer-reference masks or graph layer inputs when video clips are present; these can depend on cached or inactive file frames. Source sampling uses browser video seeks, so source-frame boundaries can differ by one frame from direct decoding; exact output frame count and duration do not certify arbitrary source boundary precision or VFR behavior. Standalone audio import/editing and audio sync are not certified. Live recording can skip frames; it is not an exact output clock.

Exact rendering is limited to 4,194,304 artboard pixels, 60 fps and 1,800 frames (e.g. 60 seconds at 30 fps). The encoder bounds the compressed data to 96 MiB. Failed or canceled takes do not download a partial movie. The exact path uses a snapshot and separate movie surface, without moving the edit playhead. Keep the tab visible while rendering.

Reproduce with real Chromium and FFmpeg/FFprobe:

    PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/motion-title-export.cjs
    node --test studio-app/test/frame-video.test.mjs
    PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/movie-import-export.cjs

The test saves and reopens the editable Signal title and Moving ink graph, cancels one exact export, checks 60 actual frames and two seconds in the downloaded container, and decodes the title and changing background independently. It checks the labelled imported-video fallback and a phone-sized touch browser using native WebP encoding with WebCodecs disabled. Physical Safari/iPhone and audio sync are not certified.
