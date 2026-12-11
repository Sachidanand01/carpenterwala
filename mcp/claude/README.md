# Anthropic Claude Integration (Desktop & Connectors Directory)

This folder maintains configuration for connecting Carpenterwala with [Anthropic Claude](https://claude.ai).

## 1. Claude Desktop Configuration
For local testing or Claude Desktop power users:
1. Open your Claude Desktop configuration file:
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
2. Add the Carpenterwala remote bridge:
```json
{
  "mcpServers": {
    "carpenterwala": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://carpenterwala.com/api/mcp"
      ]
    }
  }
}
```
3. Restart Claude Desktop. The hammer icon will display all 23 Carpenterwala tools, resources, and prompt workflows.

## 2. Claude Connectors Directory (Web / Enterprise)
The directory listing is a small plugin kept in [`plugin/`](./plugin):
- `plugin/.claude-plugin/plugin.json` — manifest: name/slug `carpenterwala`, one-line description, author, links.
- `plugin/README.md` — full description, including every tool that sends, publishes, deletes, or changes access.
- `plugin/.mcp.json` — server address `https://carpenterwala.com/api/mcp`.

Run `npm run mcp:build` to produce `deploy/carpenterwala-claude-plugin.zip`. Keep the tool table in `plugin/README.md` in sync whenever a tool is added or changed in `lib/mcp/tool-definitions.js`.

Listing details:
- **Server Name:** Carpenterwala
- **Server Endpoint:** `https://carpenterwala.com/api/mcp`
- **Transport:** Streamable HTTP / Server-Sent Events (SSE)
- **Authentication:** OAuth 2.1 (`/.well-known/oauth-authorization-server`)
- **Documentation:** `https://carpenterwala.com/llms.txt`
