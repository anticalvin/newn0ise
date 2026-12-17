---
name: n0ise-design
description: Design posters, covers, cards, stories and any graphic in n0ise as real editable layers, build p5 sketches and 3D models, look at the returned picture, fix problems, and hand back an Open-in-n0ise link. Use when asked to make, design, mock up or revise a graphic, or to "use n0ise" / "@n0ise".
---

# n0ise

n0ise tools come from the MCP server `n0ise`. Text stays text, shapes stay shapes, so everything opens editable in n0ise Studio.

## Loop
1. `n0ise_list_tools` (add `names:["text.add"]` for full schemas, `group:"Adjust"` to filter). Never guess parameter names; the list grows.
2. `n0ise_studio_apply` with `canvas`, `background` and a list of `commands` (`{tool, args}`): `shape.add`, `text.add`, `image.add`, `style.set` (shadow, glow, outline), `adjust.*`, `layer.move`, `layer.reorder`, ... Commands run in order, all or nothing.
3. **Look at the picture.** Read `warnings` (`text_outside`, `text_tight`, `text_covered`) and fix each. Refine with `draft_id` (or pass `project` back if the server forgot the draft).
4. Reply with the final picture and `links.open_in_n0ise`. The link carries the whole project; nothing is uploaded.

Other domains: `n0ise_lab_sketch` (p5.js, global mode, no network) and `n0ise_model_3d` (script like `box(1,1,1) | bevel(0.1)`; `n0ise_list_tools` with `domain:"model"` lists the functions).

## Craft
- Positions are canvas pixels from the top-left; `x,y` is the layer centre. Layers: top first in the result; an `adjust.*` layer affects everything below it, so add it last (or `layer.reorder` it to the top).
- Bebas Neue and Anton are all-caps: "n0ise" shows as NOISE. For mixed case use Unbounded, Space Grotesk or Inter.
- Multi-line text is left-aligned in a box centred on x,y. To centre lines, use one text layer per line.
- One idea per canvas: one headline, one supporting line, one accent colour. Margins about 6%. Keep text above the subject in the stack.
- Photos come in as `assets:{id:{base64}}` and are placed with `image.add`. URLs are not fetched.
- Errors say how to fix them; read them and retry. Do not loop more than three times on one problem.
