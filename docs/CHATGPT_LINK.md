# n0ise / LINK for ChatGPT

Two deliberately separate MCP services, both reusing this repo. Neither creates another engine.

| Mode | Entry | What works |
|---|---|---|
| Private live CORE | tools/mcp/link-server.mjs | Inspect live CORE, find/read/propose/preview/discard Direct drafts. Human applies in CORE. |
| Hosted world authoring | tools/mcp/link-online.mjs | Discover actual .n0world vocabulary and validate/repair editable world JSON without a local browser. |

## Install and test

From the repo root (Node 22 recommended):

```sh
npm --prefix tools/mcp install
node --test tools/mcp/link-policy.test.mjs
node --check tools/mcp/link-server.mjs
node --check tools/mcp/link-online.mjs
node tools/mcp/link-online-check.mjs
```

The hosted check uses the actual SDK HTTP client. Also run the existing npm run test:direct before changing the live bridge. LINK uses the already pinned SDK, ws and zod dependencies; no additional dependencies or engine bundles.

## Hosted mode (online, no CORE computer required)

Deploy the repository as a Node service, not a static GitHub Pages site. Build command: npm --prefix tools/mcp install. Start command: node tools/mcp/link-online.mjs. Set LINK_HOST=0.0.0.0 only in an isolated container behind a trusted ingress; PORT is supplied by the host (default 8790). The health endpoint is GET /health and the stateless Streamable HTTP MCP endpoint is POST /mcp. For private development use the default loopback binding and Secure MCP Tunnel to reach the service from ChatGPT. For a public deployment, configure stable HTTPS, authentication/ingress controls, OpenAI-managed mTLS where required, rate limits, monitoring and review the pinned SDK for security updates and protocol compatibility before exposure. No OAuth or public submission is implemented here. Never expose a live CORE bridge publicly.

In ChatGPT on the web, open https://chatgpt.com/plugins, choose + / Add custom MCP server and select the private tunnel or approved HTTPS endpoint at /mcp, then install it as n0ise World Authoring. Account/workspace permissions apply. See https://developers.openai.com/plugins/deploy/connect-chatgpt and https://developers.openai.com/api/docs/guides/secure-mcp-tunnels.

Try: "Make an editable gallery with a door and a player spawn. Discover the n0world format, validate the JSON and return the repaired file." Import the result into the n0ise 3D World tab or CORE using the existing import workflow. Validation is not proof of successful rendering or gameplay. No server-side persistence, external URLs, model imports, runtime simulation or live geographic reconstruction. The service accepts only bounded JSON and returns the same validator's report; it does not execute a world.

## Private live mode

Run the local static site with python3 -m http.server 8000 --bind 127.0.0.1. Stop any competing process using port 8787. Configure the official Secure MCP Tunnel with an absolute path to the adapter:

```sh
tunnel-client init --sample sample_mcp_stdio_local --profile n0ise-link --tunnel-id YOUR_TUNNEL_ID --mcp-command "node /absolute/path/to/newn0ise/tools/mcp/link-server.mjs"
tunnel-client doctor --profile n0ise-link --explain
tunnel-client run --profile n0ise-link
```

Follow the official tunnel guide to provision credentials and associate the workspace; never commit credentials. Open http://127.0.0.1:8000/core.html?start=blank&mcp=1 (or first-light / world) on the same desktop, keep it running, then add a custom MCP server using Tunnel in ChatGPT. Call n0_status and n0_capabilities first. Use F9 Direct to review and manually apply a draft. Local WebSocket is inherited, loopback-only and unauthenticated; use a trusted local browser environment, never expose port 8787. The private adapter is not a multi-user service. Only nine tools are exposed; no arbitrary command, apply, filesystem export or world import. Streamed Cape Town's sequence runtime is unsupported.

## Release gates

- Run policy, hosted smoke, and existing Direct integration tests on the branch.
- Verify MCP protocol negotiation against the current ChatGPT client and test a real world import.
- Deploy the authoring service privately first; harden SDK, ingress, authentication and resource limits before public exposure.
- Confirm account eligibility and connect the plugin in ChatGPT. A GitHub PR alone does not deploy or register it.
- Later: editable world artifacts, per-user sessions, live connection pairing, visual review widget and playable CORE launch. Do not present these as implemented.
