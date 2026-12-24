# n0ise from Claude and ChatGPT (`@n0ise`)

Ask an AI chat to make something; it calls n0ise, looks at the result, fixes it and shows you the picture plus a link that opens the **editable** project in the live site.

| Tool | Does |
|---|---|
| `n0ise_list_tools` | Lists the Studio tool registry (`studio-app/registry.js`, 48 tools today: canvas, shapes, text, images, layer styles, every adjustment), the 3D script functions, the Lab runner. Generated, so new tools appear with no plugin change. |
| `n0ise_studio_apply` | Runs `{tool,args}` commands on a new or given project (all or nothing). Returns PNG, layers with stable ids, layout warnings, `links.open_in_n0ise`, project JSON, `preview_url`. |
| `n0ise_make` | One recipe chains Lab sketches, lit 3D models, Effects looks, pictures and a Studio layout. Returns a PNG, an MP4 (`seconds`) or an editable design. Format: `node tools/n0.mjs guide`. |
| `n0ise_lab_sketch` | p5.js sketch to PNG, run in `<iframe sandbox="allow-scripts">` (no `allow-same-origin`) with a CSP that blocks all network. |
| `n0ise_model_3d` | 3D model script to four-view PNG, report, GLB (base64), model bundle. |
| `create_studio_design`, `revise_studio_design` | The earlier spec-based design API ([design-api.md](design-api.md)), kept. |

## From a terminal: one command
```bash
node tools/n0.mjs find glass                                   # search effects, sketches and 3D parts
node tools/n0.mjs guide                                        # the recipe format, for an agent
node tools/n0.mjs make recipe.json --out art.png               # everything chained; .mp4 when the recipe has seconds
node tools/n0.mjs 3d "torus(1,0.3)" --look chrome --out ring.png
node tools/n0.mjs fx photo.jpg newsprint --out print.png
node tools/n0.mjs sketch flow --seconds 4 --out flow.mp4
```
Needs `npm ci` and an installed Chrome (or `CHROME=/path`). Playwright is optional: without it the MCP server draws with the same Chrome. Effects that keep history between frames, need a face mask, or come from the CRT Lab are not available in recipes. Movies have no sound, and `layout` works on stills only.

## Architecture: what was chosen and why
The site is static (GitHub Pages), so a chatbot cannot reach a live browser tab on its own.

| Option | Verdict |
|---|---|
| (a) Remote stateless MCP server that renders headlessly | **Chosen** for the chat path. It is the only way to hand a picture back *in chat*, and works on phones. Costs a small container with Chromium. |
| (b) Deep link `n0ise.art/studio#project=<deflate>` | **Chosen** for the hand-off. The whole project is in the link; nothing is stored or uploaded; Studio runs it through the same `normalize` as File > Open. Too large (over about 150 KB) falls back to the project JSON in the result. |
| (c) Browser bridge to a connected tab (`?mcp=` WebSocket) | Kept for 3D/Lab on your own machine ([MODELING_AGENT.md](MODELING_AGENT.md)). Not used for chat plugins: needs a local process and an open tab, so it cannot work from a phone or a hosted chat. |

The server is **stateless**: results carry the project, so any instance can continue it. A draft id kept in memory for an hour is only a convenience. Safe by default: nothing from a tool call is executed except through the registry (validated, ranged), the p5 sandbox, and the model language interpreter; per-IP rate limit; image assets must be base64 (no URL fetching, so no server-side request forgery); sketches cannot reach the network.

## Install (what you click)
Nothing below works until the server is hosted (next section) and `agent/config.json` points at it. The address `https://mcp.n0ise.art/mcp` is a **planned** address, not a live one.

**Claude Code:** `/plugin marketplace add anticalvin/newn0ise` then `/plugin install n0ise@n0ise`. Gives the connector, the `n0ise-design` skill and `/n0ise:n0ise <what to make>`. Locally, try it with `claude --plugin-dir agent/claude-plugin/n0ise`.
**Claude app / claude.ai:** Settings > Connectors > Add custom connector > URL `https://mcp.n0ise.art/mcp` (no sign-in). Then ask "use n0ise to…". Upload `agent/claude-plugin/n0ise/skills/n0ise-design` as a skill (zip the folder) under Settings > Capabilities for the design craft notes.
**ChatGPT, app route:** Settings > Apps (Connectors) > create an app > the same URL, authentication none. Availability of custom MCP apps and write actions depends on plan; check your workspace. ([OpenAI developer mode](https://developers.openai.com/api/docs/guides/developer-mode))
**ChatGPT, GPT route:** Create a GPT > Configure > Actions > import `https://n0ise.art/openapi.json`; paste `agent/chatgpt-gpt-instructions.md` as instructions; privacy policy URL `https://n0ise.art/agents`. Name it `n0ise`: in ChatGPT you then summon it with `@n0ise`.

**About `@n0ise`:** the name is `n0ise` everywhere. ChatGPT supports `@`-mentioning a GPT you have used. Claude Code lets you `@`-mention MCP servers and invokes skills by name; claude.ai picks connectors from your wording. Whether a host shows a literal `@n0ise` picker is the host's choice; the plugin name is set so it appears as `n0ise` where it does.

## Host it
`agent/server/Dockerfile` builds the server with Chromium. One-command route on Fly.io: `fly launch --copy-config --config agent/server/fly.toml --dockerfile agent/server/Dockerfile --no-deploy && fly deploy`, then point `mcp.n0ise.art` (CNAME) at it. Needs a Fly account and card; roughly a few dollars a month for one 1 GB machine that stops when idle (check current pricing). Any container host works (Cloud Run, Render). Env: `PUBLIC_BASE_URL`, `N0_SITE_URL` (default Studio link target), `N0_RATE_PER_MIN` (40), `N0_DESIGN_KEY` (optional bearer; leave unset for a public connector). Locally: `node tools/design/server.mjs`. Nothing was deployed by this work.

## Discovery from the site root
`/llms.txt`, `/openapi.json`, `/mcp.json`, `/.well-known/mcp.json` and `/.well-known/mcp/server-card.json`, `/.well-known/n0ise-tools.json` (the registry), `/agents` (people and privacy). Generated by `node tools/build.mjs` from `agent/config.json` and the registry; `.nojekyll` makes GitHub Pages serve `.well-known`. The server-card shape is an emerging convention, not a settled standard.

## Verified, and not
Verified here: the MCP tools through the official MCP SDK client over Streamable HTTP (`npm run test:agent`: list, create, revise, stateless edit, link opens in Studio at 390 px, live registry in the page, Lab sketch, 3D model, REST preview URL), the registry tests, `claude plugin validate` on the plugin and marketplace, evidence in `docs/agent-plugin/evidence/`.
**Not verified:** a real Claude or ChatGPT client connecting (needs the hosted URL), the ChatGPT Actions file-response rendering, the container image build, WebKit/iPhone, the server-card consumers.
