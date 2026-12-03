# n0ise design API: prompt to editable Studio project

Any assistant that speaks **MCP**, or can make an HTTP call, can ask n0ise for a poster and get back a real, editable Studio project: background, shapes, native text, a transparent subject image and an adjustment layer, not a flattened picture. Two narrow operations: **create** and **revise by layer id**.

| Door | How |
|---|---|
| MCP over HTTP (ChatGPT, Claude, Cursor, any client) | `POST {base}/mcp`, bearer key if `N0_DESIGN_KEY` is set |
| MCP over stdio (local clients that launch a process) | `node tools/design/stdio.mjs` |
| Plain REST, OpenAPI | `POST {base}/api/designs`, `POST {base}/api/designs/revise`, `GET {base}/openapi.json` |

Run it: `npm run design:server` (env: `PORT` 8800, `PUBLIC_BASE_URL`, `N0_DESIGN_KEY`, `N0_DESIGN_DIR`, `OPENAI_API_KEY`, `N0_IMAGE_LIMIT_PER_HOUR` 6, `N0_LINK_TTL_MS` 30 min, `PLAYWRIGHT_MODULE`). The server also serves a read-only copy of Studio at `/studio-app.html`, so the Open link works on your own machine. To use it from a hosted chat, expose it over https (a tunnel or a host) and set `PUBLIC_BASE_URL` and `N0_DESIGN_KEY`.

## Tools
`create_studio_design({spec, assets, idempotency_key})` returns `{draft_id, revision, canvas, layers[{id,type,name,text?}], assets, links:{open_in_n0ise, project_download, preview}, link_expires_at, images_generated, images_reused}` and the preview as an inline PNG.
`revise_studio_design({draft, expectedRevision, operations, idempotency_key})` returns the same shape with a new revision and fresh links.

**DesignSpec v1** (layers bottom to top, `x`,`y` = the layer's centre in canvas pixels from the top-left): `background {fill}`, `shape {shape: rectangle|ellipse|triangle, width, height, fill, stroke?, strokeWidth?}`, `text {text, font, fontSize, fontWeight?, fill}` (any font in Studio's list), `image {asset, width, scale?, subject?}`, `adjustment {kind: levels|brightcontrast|exposure|vibrance|huesat|photofilter|desaturate|posterize, params?}`. Ids are stable (`a-z 0-9 _ -`). Colours are `#rrggbb`. An example is `studio-app/starter/design-poster.spec.json`.

**Assets:** `{generate:{prompt}}` (one transparent image from the image API, see below), `{fixture:"subject"}` (an owned test image) or `{base64}` (PNG, WebP or JPEG, 8 MB). Bytes are inspected for type, size and transparency; a layer marked `subject:true` must have an alpha channel.

**Operations:** `edit_text {id,text}`, `set_fill {id,fill}`, `set_opacity {id,opacity}`, `move {id, x,y | dx,dy}`, `resize {id, scale (image, %) | fontSize (text) | width,height (shape)}`. Unknown ids, stale revisions and out-of-range values are rejected and **nothing changes**. Revising never calls the image API.

## How it stays safe
- The model never writes the Studio document. The spec is checked, then built with `StudioDocument`'s own constructors and run through its `normalize` (the same validation as File > Open). Extra keys are dropped; nothing in a spec or an image is executed.
- Drafts live on the server under unguessable ids, private by default. Links are random 192-bit tokens that expire (30 min), resolve to one **immutable revision**, and answer 404 for anything unknown. `410` means expired. The token lives in the URL fragment, which Studio removes from the address bar after reading it.
- The downloaded `.n0studio.json` embeds the image bytes, needs no account and no server, and reopens after the link expires.
- "Open in n0ise" imports as a **new project**. If the open document has unsaved changes, Studio asks first. Revising a draft never touches a copy a person has already opened.
- One image call per distinct brief: the result is stored as a reusable asset (memory and disk), `idempotency_key` replays a create or revise without repeating work, and there is an hourly limit. Only the subject brief is sent (wrapped to ask for a transparent subject with no text), never the document.

## The preview is the real renderer
A headless Chromium opens the real `studio-app.html`, imports the compiled project through `n0iseStudio.open()` (normalize, prepare, `useDocument`), and exports with Studio's own exporter. `studio-app/test/design-e2e.mjs` shows the server preview, Studio's export of the opened project, and the export after save and reopen in a fresh profile differ by 0 of 2,073,600 pixels at 1080 × 1920. Fonts load from Google Fonts like in Studio, so the preview machine needs network.

## Status
| | |
|---|---|
| Working, tested | Compiler and validation (`design.test.mjs`), MCP over HTTP (initialize, tools/list, tools/call, auth), REST, stdio handshake, create and revise with stale/unknown/atomic rejection, idempotent retries, link expiry and traversal tests, open as new project, parity of preview and export, save and reopen in a fresh profile, image generation against a **stub** of the API (brief only, transparent, cached, limited) |
| Not verified | A real ChatGPT Work chat, MCP Inspector, and a live image-API call with a real key: none of these could be run here. Connect with ChatGPT's developer mode "Connect from ChatGPT" testing flow (https URL + bearer key) and run the two tools; the inline image is returned as an MCP image content block, and a richer preview card is a later step |
| Out of scope (v1) | Arbitrary edits across devices, several generated variants, live Graph controls in chat, accounts, public plugin submission, reference-image uploads |
| Next | Native assets on request: a Lab pattern, an orbitable 3D object, a reusable effect recipe |

## Run for real (what was done)
The server was started locally and driven by the **MCP Inspector CLI** (`@modelcontextprotocol/inspector --cli ... --transport http`, bearer key): `tools/list`, then `create_studio_design` and `revise_studio_design` as a client would call them. Result: `studio-app/starter/n0ise-poster.n0studio.json` (12 real layers, opens in Studio), `docs/ui/after-studio/design-n0ise-poster.png` (the export) and `design-opened-in-studio.png`. The subject was supplied as `{base64}`; no image API key was available, so live generation is still untested.

Lessons from making it: tools return an inline preview, and an assistant should **look at it** after each call and revise (the first layout put the tagline behind the subject; one revise fixed it with no image call). Bebas Neue is an all-caps face, so "n0ise" shows as NOISE: pick a mixed-case font such as Unbounded or Space Grotesk when the exact casing matters.
