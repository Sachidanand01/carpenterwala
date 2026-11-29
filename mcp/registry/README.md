# Official Model Context Protocol Registry (Linux Foundation)

This folder maintains configuration for the official [MCP Registry](https://registry.modelcontextprotocol.io).

## Registration Identity
- **Namespace / Name:** `io.github.Sachidanand01/carpenterwala`
- **Current Version:** `1.1.0`
- **Registry Record:** Verified live at `https://registry.modelcontextprotocol.io/v0.1/servers?search=carpenterwala`
- **Remote Endpoint:** `https://carpenterwala.com/api/mcp`
- **Transport:** Streamable HTTP (`sse`)

## Publishing a New Version
When releasing an updated version (e.g. `1.2.0`):
1. Update `"version": "1.2.0"` in `mcp/registry/server.json`.
2. Run `npm run mcp:build` (syncs `server.json` and `public/server.json`).
3. Validate:
   ```bash
   mcp-publisher validate
   ```
4. Publish:
   ```bash
   mcp-publisher publish
   ```
*(Authentication is via GitHub Device Login under account `Sachidanand01`)*.
