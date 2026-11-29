# Glama.ai MCP Connector Configuration

This folder maintains configuration for the [Glama.ai](https://glama.ai) MCP Directory.

## Files
- `glama.json`: Domain verification claim (`glama_claim_...`) hosted publicly at `https://carpenterwala.com/.well-known/glama.json`.
- `server-card.json`: Full MCP server card hosted at `https://carpenterwala.com/.well-known/mcp/server-card.json`.

## Connector Status & TDQS Optimization
- **Connector URL:** `https://glama.ai/mcp/connectors/com.carpenterwala/carpenterwala`
- **Target Grade:** A (4.5+ / 5.0)
- **Official Registry:** Linked to `io.github.Sachidanand01/carpenterwala` on `registry.modelcontextprotocol.io`.
- **Tool Annotations:** Every tool includes `readOnlyHint`, `destructiveHint`, `idempotentHint`, and `openWorldHint` in `annotations`.
- **Tool Descriptions:** All 22 tools use the TDQS 5/5 format disclosing auth scope, return shapes, side effects, `WHEN TO USE`, `WHEN NOT TO USE`, and workflow chaining.

## Re-evaluation Steps
Whenever production is updated:
1. Deploy updates to Vercel/GitHub (`git push`).
2. Visit `glama.ai/mcp/connectors/com.carpenterwala/carpenterwala/admin/score`.
3. Click **"Re-evaluate"** to refresh the TDQS scores and integration checks.
