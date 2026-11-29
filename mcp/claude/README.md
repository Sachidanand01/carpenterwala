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
3. Restart Claude Desktop. The hammer icon will display all 22 Carpenterwala tools, resources, and prompt workflows.

## 2. Claude Connectors Directory (Web / Enterprise)
For submission to Claude's directory:
- **Server Name:** Carpenterwala
- **Server Endpoint:** `https://carpenterwala.com/api/mcp`
- **Transport:** Streamable HTTP / Server-Sent Events (SSE)
- **Authentication:** OAuth 2.1 (`/.well-known/oauth-authorization-server`)
- **Documentation:** `https://carpenterwala.com/llms.txt`
