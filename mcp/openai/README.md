# OpenAI ChatGPT Plugin & MCP Configuration

This folder maintains configuration for the [OpenAI Developer Plugins & MCP Directory](https://developers.openai.com/plugins).

## Specifications
- **Format:** Agent Plugins portable package (`https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`)
- **Remote MCP URL:** `https://carpenterwala.com/api/mcp` (Streamable HTTP / SSE)
- **Authentication:** Mixed anonymous and OAuth 2.1 access with dynamic client registration. Discovery metadata is available at `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`.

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
1. Open the existing Carpenterwala draft in [OpenAI Platform Plugins](https://platform.openai.com/plugins). If the draft shows **No authentication**, upload `deploy/carpenterwala-openai-submission-v1.1.1-india.zip` to that draft. It includes the mixed OAuth configuration, India listing, walkthrough, and review cases.
2. In **MCPs**, compare the current challenge token with `public/.well-known/openai-apps-challenge`. Deploy the file so `https://carpenterwala.com/.well-known/openai-apps-challenge` serves the exact token as plain text, then click **Verify Domain**.
3. Connect or reconnect with `test.reviewer@carpenterwala.com`. The directory reviewer can grant both `customer` and `pro` on one connection and uses the existing sandbox warranty and job data. Use the same login for both review cases, and enter the reviewer sign-in instructions in **Review details**.
4. Wait for the tool scan, resolve required findings, and verify the review cases in ChatGPT. Submit the draft for review once the required checks pass.
