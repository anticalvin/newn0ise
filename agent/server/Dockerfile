# n0ise agent server: MCP + REST. Build from the repo root:  docker build -f agent/server/Dockerfile -t n0ise-mcp .
FROM mcr.microsoft.com/playwright:v1.49.1-noble
WORKDIR /app
COPY . .
RUN npm install --no-save --prefix /opt/pw playwright@1.49.1 && ln -s /opt/pw/node_modules /node_modules
ENV PLAYWRIGHT_MODULE=/opt/pw/node_modules/playwright/index.mjs N0_NO_SANDBOX=1 N0_TRUST_PROXY=1 PORT=8080 HOST=0.0.0.0
ENV PUBLIC_BASE_URL=https://mcp.n0ise.art N0_SITE_URL=https://n0ise.art/studio
EXPOSE 8080
CMD ["node","tools/design/server.mjs"]
