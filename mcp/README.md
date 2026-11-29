# Carpenterwala Multi-Platform MCP Hub

This directory contains platform-specific configurations, manifests, and deployment bundles for **Carpenterwala's Model Context Protocol (MCP) Server**.

Runtime tool definitions and execution handlers remain centralized in:
- `lib/mcp/tool-definitions.js` (Master registry of 22 tools with official MCP annotations and TDQS 5/5 descriptions)
- `lib/mcp/tool-handlers.js` (Execution logic, database persistence, and OAuth 2.1 access-token verification)
- `lib/mcp/resources-and-prompts.js` (4 MCP resources and 3 MCP prompt workflows)
- `app/api/mcp/route.js` (Streamable HTTP / SSE JSON-RPC 2.0 protocol endpoint)

---

## Platform Subdirectories

| Directory | Target Platform | Format & Files |
|---|---|---|
| [`glama/`](./glama/) | [Glama.ai](https://glama.ai) MCP Directory | `glama.json`, `server-card.json` |
| [`openai/`](./openai/) | [ChatGPT & Codex](https://developers.openai.com/plugins) | `plugin.json` (Agent Plugins schema), `mcp.json`, `skills/`, `assets/` |
| [`claude/`](./claude/) | [Anthropic Claude](https://claude.ai) (Desktop & Connectors) | `claude_desktop_config.json`, connector manifests |
| [`registry/`](./registry/) | [Official MCP Registry](https://registry.modelcontextprotocol.io) | `server.json` (`io.github.Sachidanand01/carpenterwala`) |

---

## Build & Sync Script

To sync all web discovery endpoints (`public/`) and package the OpenAI plugin ZIP, run:
```bash
npm run mcp:build
```
This automatically updates `public/.well-known/`, `public/server.json`, `server.json`, and generates `deploy/carpenterwala-openai-plugin.zip`.
