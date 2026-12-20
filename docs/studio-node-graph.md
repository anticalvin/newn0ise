# Studio node graph

A node graph layer composes a picture from operators, like TouchDesigner's TOPs (images) and CHOPs (numbers). Add one from **Layer > New node graph…** or **＋ Node graph** in the Graph view.

## Working in the graph
- Every image node shows a live picture of its own result; number nodes show their current value. Nodes that feed nothing yet are evaluated while the editor is open, so you can watch a branch before wiring it in.
- **Add:** Tab or double-click (at the pointer), or drag a wire from an output and drop it on empty space to get only the nodes that accept it, already connected.
- **Drive a slider:** drop a number wire (Oscillator, Random, Math…) on any node and pick the slider.
- **Select:** click; Shift-click or Cmd/Ctrl-click adds; Shift-drag draws a box. Drag moves the whole selection.
- **Keys:** Cmd/Ctrl C, X, V, D (copy, cut, paste, duplicate with their wiring), Cmd/Ctrl A, B (bypass), F (frame selection), Delete, Escape. Double-click a node to frame it.
- **Expand** shows the graph full screen. Drop a node onto a wire to insert it.

## GPU
Graphs run on the GPU (WebGL2) when the device has it, and on the CPU otherwise. The toolbar's **GPU / CPU** switch picks per graph; the status line shows which one ran and the frame time.
- 20 operators have shaders: Noise, Pattern, Shape, Ramp, Constant colour, Transform, Colour, Blur, Threshold, Blend, Composite, Feedback, Edge detect, Displace, Mirror / tile, Invert, Switch, and Curves, Levels and Posterize (through a 256-entry table measured from their CPU code). Results stay on the GPU between them.
- Every other node (inputs, Colour lookup, the remaining adjustments, plugins) runs on the CPU as before; its pixels go to the GPU only when a GPU node reads them.
- GPU and CPU agree to within 1/255 on every shader node (`StudioProcGPU.parity()`, also run by the Studio browser smoke test). The kaleidoscope can differ on a few pixels at segment edges.
- Measured at 1920×1080 on an M2: blur radius 20 went from 475 ms to 20 ms, kaleidoscope from 434 to 4, displace from 321 to 4, overlay blend from 338 to 6. Preview resolution now goes to 1080, 1440 and 2160 px on the GPU; the CPU stays capped at 720.
- Graph layers that are deleted give their GPU memory back. If the GPU context is lost, the graph falls back to the CPU.

## Operators
- Generate: Noise, Pattern, Shape, Ramp, Constant colour. Input: Image, Video, Layer output.
- Modify: Transform, Colour, Blur, Threshold, Curves, Levels, Posterize, Colour lookup, Edge detect, Displace, Mirror / tile (incl. kaleidoscope), Invert.
- Combine: Blend, Composite (with mask), Feedback (one-frame delay, may loop), Switch (crossfade between up to four inputs).
- Mask: Layer to mask. Modulation (numbers): Time, Oscillator, Keyframes, Remap, Math, Smooth (lag), Random.

## Open source we looked at
| Project | Licence | What we took |
| --- | --- | --- |
| [cables.gl](https://cables.gl) | MIT | operator previews on the node, dropping a wire on empty space to add a connected op |
| [litegraph.js](https://github.com/jagenjo/litegraph.js) | MIT | searchable add box at the pointer, multi-select with copy and paste |
| [Penumbra](https://alternativeto.net/software/penumbra-live-visuals/about/), [Nodysseus](https://discourse.threejs.org/t/nodysseus-a-node-based-editor-for-the-web-with-three-js-bindings/53483), TiXL | various | references for live-visual operator sets |

No code was copied. Studio keeps its own editor because it is wired into undo, save, touch and the layer system; a library editor would have replaced all of that. If a later version moves the runtime to the GPU, cables.gl's op model is the closest reference.
