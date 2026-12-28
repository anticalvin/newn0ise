# From model script to live composition

## Render a hero still

With the [repo CLI access](../AGENTS.md#private-cli-access) configured, run the following from the checkout.

```sh
node tools/n0.mjs model trace orrery_weave --light Jewelry --el 44 --size 1200 --height 960 --samples 64 --out weave.png
node tools/n0.mjs model new weave.pipe --from orrery_weave
node tools/n0.mjs model trace weave.pipe --transparent --light Soft --size 800 --samples 24 --out overlay.png
```

Open the PNG in Studio, or paste the script into 3D's model editor to keep editing. The example uses a closed trefoil and six helically wound strands. In [filament](MODELING.md), p and q are coprime torus windings. Set a negative q to reverse handedness. The triangle count is twice steps × sides × strands. Extreme wire sizes and tight bends can self-intersect. Inspect before printing.

The Node command uses the bundled Rust/Wasm tracer on CPU in a single process. Use a small draft before increasing samples. It accepts one model script, example or stdin. It writes a single PNG and refuses existing outputs unless you supply --force. The existing view command still handles quick technical plates.

- Set width with --size and optionally set --height. Both axes accept 64 to 4096 pixels, up to 9 megapixels. The square default is 768.
- Choose Studio, Jewelry, Soft, Sky, Sunset or Night with --light. Jewelry adds warm key and fill lights and a cool rim relative to the camera. The subject is centred and scaled for the tracer.
- Adjust --az, --el and --fov in degrees. For shallow focus try --aperture 0.012 --focus 0.96. Aperture and focus are fractions of the camera distance to centre. In 3D open Render → Light → Focus blur and use percentages instead.
- Use --samples 1 to 2048, --bounces 1 to 16, --exposure in stops and --raw to skip denoising. In 3D toggle Denoise under Finish after rendering.
- Use --no-floor to remove the ground or --transparent for a depth-based cutout without the ground. Glass and antialiased edges can need cleanup. Some procedural material channels differ from the real-time view.

## Live mixer

In Studio, add graphics or a title, then tap **Live**. Add a camera or share a screen on a supported secure browser. Choose another window to avoid capturing the mixer itself. Feeds are ordinary video layers. Tap **Done** to arrange them, add masks or effects, and return to Live. Done stops and saves a recording but leaves the source layers connected. Use **Stop feeds** to end capture.

Tap a layer to toggle visibility. Save A, B or C to remember visible layers and cut back at any time. A cut hides layers added after that mix was saved. Clear resets the slots. These visibility sets are local to the current session and artboard. They do not store transforms. Screen sharing requires a new permission prompt on each connection.

**Record locally** captures the composition at up to 1920 pixels on the long side and a target of 30 fps. Enable Mic before recording to include microphone audio. System and timeline audio are excluded. Keep the tab visible. Short takes are best because the browser holds the recording in memory until stop. The browser chooses WebM or MP4. There is no network broadcast. Program colour and still capture use Canvas filters where available.

For persistent grading, add **Selective HSL** or **Three-way tint** from the Colour adjustments menu or the Graph's Modify nodes. Selective HSL isolates a hue with a feathered boundary. Three-way tint varies shadow, midtone and highlight colours around a movable midpoint. Both preserve alpha.
