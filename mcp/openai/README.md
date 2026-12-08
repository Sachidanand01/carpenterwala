# OpenAI ChatGPT Plugin & MCP Configuration

This folder maintains configuration for the [OpenAI Developer Plugins & MCP Directory](https://developers.openai.com/plugins).

## Specifications
- **Format:** Agent Plugins portable package (`https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`)
- **Remote MCP URL:** `https://carpenterwala.com/api/mcp` (Streamable HTTP / SSE)
- **Authentication:** OAuth 2.1 (Discovered via `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`)

## Files
- `plugin.json`: Root manifest with `displayName` (<= 30 chars), `shortDescription` (<= 30 chars), and `com.openai` extension.
- `mcp.json`: Declares the remote Streamable HTTP (`streamable-http`) MCP server mapping per Agent Plugins 1.0.0 schema.
- `skills/`:
  - `home-repair-diagnosis/SKILL.md` (Home repair diagnosis and labor rate cards)
  - `pro-onboarding/SKILL.md` (0% commission pro onboarding workflow)
  - `warranty-locker/SKILL.md` (Appliance warranty tracking and photo receipt uploads)
- `assets/icon.png`: 512x512 PNG plugin icon preserving the original Carpenterwala artwork.

## Packaging
To build the `.zip` archive required for upload to OpenAI:
```bash
npm run mcp:build
```
This generates `deploy/carpenterwala-openai-plugin.zip` with all files at the archive root.

## Uploading to OpenAI Developer Dashboard
1. Go to [developers.openai.com/plugins](https://developers.openai.com/plugins).
2. Click **Create plugin** / **Upload new or existing plugin**.
3. Select your verified developer identity.
4. Upload `deploy/carpenterwala-openai-plugin.zip`.
5. Run automated validation, test in playground, and click **Submit for Review**.
