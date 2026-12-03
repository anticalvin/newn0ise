---
name: n0ise-design
description: Design posters, covers, cards and stories as real, editable n0ise Studio layers (native text, shapes, a transparent subject, an adjustment), look at the rendered preview, fix layout problems, and hand back an Open-in-Studio link or project file. Use when asked to make, design, mock up or revise a poster, album cover, quote card, story, flyer or any graphic in n0ise.
---

# n0ise design

You build a **DesignSpec** (layers listed bottom to top). The tool renders it in the real Studio and returns a preview plus layout warnings. Fix what you see, revise by layer id, then give the person the link. Text stays text and shapes stay shapes, so everything is editable in Studio.

## Pick how to call it (first that works)

1. **MCP tools** `create_studio_design` / `revise_studio_design` if connected (project `.mcp.json` starts them over stdio; or `claude mcp add --transport http n0ise <base>/mcp`).
2. **CLI**, no server needed, from the repo root:
   - `node tools/design/cli.mjs templates` lists starters (event-poster, album-cover, quote-card, story)
   - `node tools/design/cli.mjs make <spec.json|template> [--asset subject=fixture|./file.png|"prompt"] [--text headline="..."] [--out dir]`
   - `node tools/design/cli.mjs revise <draftId> <revision> '[{"op":"move","id":"headline","dy":-40}]'`
   - It prints layers, the layout warnings, and writes `preview.png` + `project.n0studio.json`. **Read preview.png** (view the image) after every call.
3. **REST** `POST /api/designs` and `/api/designs/revise` (`GET /openapi.json` on the server).

Needs Playwright (resolved from `node_modules`, `../node_modules`, or `PLAYWRIGHT_MODULE`).

## Workflow

1. Start from a template when one fits (`make <template> --text id="..."`); otherwise write a spec.
2. **Look at the preview image.** Do not trust the numbers alone.
3. Read `warnings`. Fix every one: `text_outside` (shrink fontSize or move in), `text_tight` (leave margin, ~3% of the short side), `text_covered` (text is under another layer: move it or reorder in the spec).
4. Revise with typed operations by layer id. Never recreate the whole design for a small change.
5. Finish by giving the person the **Open in n0ise** link (expires in 30 min) and the project file path. Links expire; the file does not.

## Spec reference

`{version:1, name, canvas:{width,height}, layers:[...]}`, canvas 64–4096 px. Layer ids: `a-z0-9_-`, 2–40 chars, stable. Max 40 layers. `x,y` = layer **centre** in canvas pixels from the top-left. Optional `opacity` 0–100, `rotation` degrees, `name`.

- `background {fill}`
- `shape {shape: rectangle|ellipse|triangle, width, height, fill, stroke?, strokeWidth?}`
- `text {text, font, fontSize 8–600, fontWeight?, fill}`
- `image {asset, width, scale?, subject?:true}`: `subject:true` requires a transparent PNG
- `adjustment {kind: levels|brightcontrast|exposure|vibrance|huesat|photofilter|desaturate|posterize, params?}` affects everything below it, so put it last
- Colours `#rrggbb`. Fonts: Anton, Bebas Neue, Unbounded, Inter, Space Grotesk, Playfair Display, DM Serif Display, sans-serif.
- Assets: `{fixture:"subject"}` (test image), `{generate:{prompt}}` (one transparent image, needs `OPENAI_API_KEY` on the server, cached, rate limited), `{base64}`.

Revise ops: `edit_text{id,text}` `set_fill{id,fill}` `set_opacity{id,opacity}` `move{id,x,y | dx,dy}` `resize{id, scale | fontSize | width,height}`. Pass `expectedRevision` = the revision you last got; a stale one is rejected and nothing changes. Revisions never overwrite a project the person already opened.

## Craft notes (learned the hard way)

- **Font casing is real.** Bebas Neue and Anton are all-caps: "n0ise" shows as NOISE. For a lowercase wordmark use Unbounded, Space Grotesk or Inter.
- **Multi-line text is left-aligned inside its box** (the box is centred on x,y). To centre lines, use one text layer per line.
- Layers draw in list order. Keep the subject below headline text, or move text so it does not sit on the subject; the audit reports `text_covered`.
- One idea per canvas: one big headline, one supporting line, one accent colour. Leave margins of ~6% on posters.
- Estimate width: a caps display font at size S is roughly 0.5·S per character; a long line at 190 px will leave a 1080 canvas. Trust the audit, then shrink.
- A generated subject must have real transparency; if the server says it does not, re-prompt for "isolated on transparent background" rather than adding a mask.

## What is not here

No filters beyond the allowlisted adjustments, no procedural or 3D layers, no editing of a project already open in the browser (each revision opens as a new project).
