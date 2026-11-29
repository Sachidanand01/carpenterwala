# Carpenterwala Remote MCP Server — Directory Submission Dossier
*(OpenAI ChatGPT App Directory & Anthropic Claude Connectors Submission Package)*

---

## 1. General Application & Directory Metadata

| Field | Value |
|---|---|
| **App / Connector Name** | `Carpenterwala` |
| **Tagline / Short Summary** | Pan-India 0% commission technician onboarding, Bangalore verified home improvement marketplace, and Customer/Pro OAuth 2.1 self-service portals with appliance warranty locker. |
| **Category** | Local Services / Home Improvement / Marketplace / Utilities |
| **Official Website** | `https://carpenterwala.com` |
| **Voice AI Onboarding Hub** | `https://carpenterwala.com/join` |
| **Privacy Policy URL** | `https://carpenterwala.com/privacy` *(redirects from `/privacy-policy`)* |
| **Terms of Service URL** | `https://carpenterwala.com/terms` |
| **Support Contact** | `contact@carpenterwala.com` · Phone: `+91-809-555-1001` |
| **Headquarters Location** | Thanisandra Main Road, Bangalore, Karnataka 560077, India |

---

## 2. Remote MCP Server Connection & OAuth 2.1 Specs

| Configuration Field | Specification Value |
|---|---|
| **Protocol Specification** | Model Context Protocol (Dual-Era `2024-11-05` through `2026-07-28` / Streamable HTTP & SSE) |
| **Server Version** | `v1.1.0` |
| **Server Capabilities** | Tools (22), Resources (4), Prompts (3), Logging, Session Affinity (`Mcp-Session-Id`) |
| **Remote MCP Endpoint (JSON-RPC / SSE)** | `https://carpenterwala.com/api/mcp` |
| **Supported Transports** | HTTP POST (Streamable HTTP / JSON-RPC 2.0) and Server-Sent Events (SSE) via `Accept: text/event-stream` |
| **OpenAPI 3.1 Specification URL** | `https://carpenterwala.com/api/mcp/openapi.json` |
| **Official Registry Manifest (`server.json`)** | `https://carpenterwala.com/server.json` (also at repository root `server.json`) |
| **Well-Known Discovery Card** | `https://carpenterwala.com/.well-known/mcp/server-card.json` |
| **Public GitHub Repository** | `https://github.com/Sachidanand01/carpenterwala` |
| **OAuth 2.1 Discovery (RFC 8414 & PRM)** | `https://carpenterwala.com/.well-known/oauth-authorization-server` |
| **OAuth Authorization Endpoint** | `https://carpenterwala.com/oauth/authorize` |
| **OAuth Token Endpoint** | `https://carpenterwala.com/api/oauth/token` |
| **OAuth Dynamic Client Registration (RFC 7591)** | `https://carpenterwala.com/api/oauth/register` |
| **OAuth Grant & Proof** | Authorization Code Grant with PKCE (`code_challenge_method: S256`) |
| **OAuth Scopes** | `customer` (Appliance warranties & repair bookings), `pro` (Technician jobs & availability) |
| **User Authentication Method** | 10-Digit Indian Mobile Number + Instant SMS OTP (Zero password friction) |
| **Context & LLM Documentation** | `https://carpenterwala.com/llms.txt` and `https://carpenterwala.com/llms-full.txt` |
| **CORS Policy** | Fully enabled (`Access-Control-Allow-Origin: *`, `Methods: GET, POST, DELETE, HEAD, OPTIONS`) |
| **Rate Limiting** | Max 60 requests/hr per IP; max 5 onboarding sessions/24h per mobile number |

---

## 3. Registered Remote MCP Tools (22 Tools)

### A. Public Marketplace & Onboarding Tools (7 Tools — No Auth Required)

#### Tool 1: `start_carpenterwala_onboarding`
- **Description:** Initiates the 0% commission onboarding flow for Indian home service technicians (carpenters, painters, plumbers, electricians). Stages a pending onboarding session in the database (valid for 60 minutes) and returns a dual mobile-link/QR-code verification URL (`/v/[token]`) for uploading KYC/trade documents without sending immediate SMS. Enforces sliding 24h limits (max 5 attempts per phone) and rejects email collisions. Use only for new technicians; do not use for repair bookings (`book_service_job`) or status checks (`check_onboarding_status`).
- **Inputs:** `phone_number` *(required)*, `email` *(required for website login and OTP verification)*, `full_name` *(required)*, `trade` *(required)*, `city` *(required)*, `locality` *(required)*, `pincode` *(optional)*, `experience_years` *(optional)*.

#### Tool 2: `check_onboarding_status`
- **Description:** Checks the verification status of an onboarding session (`PENDING_UPLOAD`, `VERIFIED`, `EXPIRED`), returning pre-filled details and public profile links.
- **Inputs:** `session_token` or `phone_number`.

#### Tool 3: `search_verified_pros`
- **Description:** Searches verified, background-checked home service professionals in Bangalore filtered by trade, locality, minimum rating, and radius.
- **Inputs:** `trade`, `location`, `min_rating`, `limit`.

#### Tool 4: `get_service_rate_card`
- **Description:** Retrieves transparent benchmark metro labor rate cards and standard pricing for home repairs in Bangalore (carpentry, painting, plumbing, electrical).
- **Inputs:** `serviceCategory`, `jobType`.

#### Tool 5: `calculate_service_estimate`
- **Description:** Calculates instant cost, labor, and material estimates for home projects.
- **Inputs:**
  - `calculatorType`: `paint_cost`, `water_wastage`, `electricity_bill`.
  - `params`: JSON object with inputs (e.g. `{ carpetAreaSqFt: 1200 }` or `{ drippingTaps: 2 }`).

#### Tool 6: `request_service_callback`
- **Description:** Requests a callback from a verified service professional for homeowners in Bangalore without paying middleman commissions.
- **Inputs:** `customerName`, `customerPhone`, `trade`, `locality`, `description`.

#### Tool 7: `get_payment_and_invoice_policy`
- **Description:** Explains Carpenterwala's 0% platform commission model, peer-to-peer settlement (direct Cash or UPI to the technician upon 100% satisfactory job completion), and clarifies that Carpenterwala does not process payments, escrow funds, or issue corporate labor tax invoices.
- **Inputs:** `bookingId` *(optional)*, `trade` *(optional)*.

---

### B. Authenticated Customer Tools (11 Tools — Scope: `customer`)

#### Tool 8: `get_my_warranties`
- **Description:** Retrieves the authenticated homeowner's registered appliance warranties, purchase dates, coverage durations, expiry dates, and digital invoice links.
- **Inputs:** None *(authenticated via Bearer OAuth access token)*.

#### Tool 9: `get_warranty_upload_ticket`
- **Description:** Generates a secure pre-signed direct upload ticket for attaching a receipt, bill, or warranty card scan to the customer's digital warranty locker without passing heavy Base64 data through LLM contexts.
- **Inputs:**
  - `documentType`: `receipt_copy`, `invoice_copy`, `warranty_card_copy` *(defaults to `receipt_copy`)*.
  - `fileType`: `image/jpeg`, `image/png`, `image/webp`, `application/pdf` *(required)*.

#### Tool 10: `register_warranty`
- **Description:** Registers a new appliance warranty in the customer's Carpenterwala digital vault with extracted bill details and storage path, automatically calculating expiration dates and days remaining.
- **Inputs:**
  - `category` *(required)*: Appliance or fixture category.
  - `applianceName` *(required)*: Brand and model name.
  - `purchaseDate` *(required)*: Purchase date in `YYYY-MM-DD` format.
  - `warrantyDurationMonths` *(required)*: Warranty duration in months.
  - `warrantyStartDate` *(optional)*: Defaults to purchaseDate.
  - `receiptStoragePath` *(optional)*: Storage path from `get_warranty_upload_ticket`.
  - `invoiceStoragePath` *(optional)*: Optional invoice storage path.
  - `warrantyCardStoragePath` *(optional)*: Optional warranty card scan path.
  - `notes` *(optional)*: Serial numbers, retailer name, or special terms.

#### Tool 11: `update_warranty`
- **Description:** Updates or corrects appliance warranty information (e.g. correcting OCR scan errors, updating appliance names, purchase dates, warranty duration, or notes) in the customer's digital warranty locker.
- **Inputs:** `warrantyId` *(required)*, `applianceName`, `category`, `purchaseDate`, `warrantyStartDate`, `warrantyDurationMonths`, `receiptStoragePath`, `invoiceStoragePath`, `warrantyCardStoragePath`, `notes`.

#### Tool 12: `delete_warranty`
- **Description:** Permanently removes an obsolete, duplicate, or expired appliance warranty record from the customer's digital warranty vault.
- **Inputs:** `warrantyId` *(required)*.

#### Tool 13: `get_my_bookings`
- **Description:** Retrieves the authenticated homeowner's active and historical repair service requests and bookings with assigned technician details.
- **Inputs:** `status` *(optional: `all`, `pending`, `assigned`, `completed`)*.

#### Tool 14: `book_service_job`
- **Description:** Directly books a verified technician for home repairs (carpentry, painting, plumbing, electrical) with zero platform commission.
- **Inputs:** `trade` *(required)*, `locality` *(required)*, `taskDescription` *(required)*, `preferredTime` *(optional)*.

#### Tool 15: `cancel_service_booking`
- **Description:** Cancels an active home repair booking in the system and returns the assigned service professional's direct contact number with instructions to call them directly so the on-site technician is informed immediately.
- **Inputs:** `bookingId` *(required)*, `reason` *(optional)*.

#### Tool 16: `reschedule_service_booking`
- **Description:** Requests a new preferred date/time for an active home service booking and provides the assigned professional's direct phone number so the homeowner can call to align schedules directly without disrupting on-site work.
- **Inputs:** `bookingId` *(required)*, `preferredTime` *(required)*, `notes` *(optional)*.

#### Tool 17: `get_professional_contact_channel`
- **Description:** Retrieves the direct phone number of the assigned professional for an active booking. Enforces Carpenterwala's Phone-First policy: in-app text messaging is disabled because technicians work on active job sites with power tools and cannot safely check screens or be distracted while on duty.
- **Inputs:** `bookingId` *(required)*.

#### Tool 18: `submit_pro_review`
- **Description:** Submits a verified customer star rating (1-5) and feedback for a service professional after a completed job, publishing it directly to their public profile with a "Verified Hiring" trust badge and recalculating their aggregate rating.
- **Inputs:** `rating` *(required)*, `reviewText` *(required)*, `bookingId` *(optional)*, `proId` *(optional)*, `proCode` *(optional)*, `authorName` *(optional)*.

---

### C. Authenticated Service Professional Tools (4 Tools — Scope: `pro`)

#### Tool 19: `get_my_assigned_jobs`
- **Description:** Retrieves assigned customer repair leads, active work orders, customer contact details, and scheduled tasks for the logged-in professional.
- **Inputs:** `status` *(optional: `all`, `pending`, `contacted`, `completed`)*.

#### Tool 20: `update_job_status`
- **Description:** Updates the lifecycle state of an assigned job (`contacted`, `in-progress`, `completed`, `cancelled`) with optional completion notes.
- **Inputs:** `jobId` *(required)*, `status` *(required)*, `notes` *(optional)*.

#### Tool 21: `get_my_pro_dashboard`
- **Description:** Retrieves the logged-in technician's performance dashboard, verified badge status, public profile URL, average customer rating, total leads received, and commission tier (0%).
- **Inputs:** None *(authenticated via Bearer OAuth access token)*.

#### Tool 22: `set_my_availability`
- **Description:** Toggles the technician's availability status to start or pause receiving new customer dispatch leads in their service cluster.
- **Inputs:** `accepting_leads` *(boolean, required)*.

---

## 3.1 Registered MCP Resources (4 Resources)

| Resource URI | MIME Type | Description & Purpose |
|---|---|---|
| `carpenterwala://docs/llms` | `text/markdown` | Comprehensive LLM context and platform documentation for Carpenterwala pan-India home improvement services and AI onboarding. |
| `carpenterwala://rates/bangalore-carpentry-rate-card` | `application/json` | Verified labor rate benchmarks for general carpentry, door lock fitting, hinge repair, wardrobe assembly, and modular kitchen work with 0% platform commission guarantees. |
| `carpenterwala://onboarding/pro-checklist` | `text/markdown` | Requirements, verification criteria, and step-by-step onboarding guide for Indian carpenters, painters, plumbers, and electricians. |
| `carpenterwala://warranties/policy` | `text/markdown` | Guidelines and features of the Carpenterwala Customer Appliance Warranty Locker including automated expiry alerts and verified technician dispatch. |

---

## 3.2 Registered MCP Prompts (3 Workflows)

| Prompt Name | Arguments | Description & Use Case |
|---|---|---|
| `diagnose_home_repair` | `issue_description` *(required)*, `room`, `city` | Guided diagnostic workflow to analyze furniture, door, or fixture damage, estimate labor rates, and recommend verified Bangalore professionals. |
| `onboard_technician_assistant` | `candidate_name`, `trade`, `language` | Interactive conversational prompt for AI assistants to onboard an Indian tradesperson (carpenter, painter, plumber, electrician) in Hindi or English with zero platform fee. |
| `organize_warranty_locker` | `appliance_name` *(required)*, `purchase_date` | Prompt assisting a homeowner in documenting a home appliance or furniture purchase invoice into the Carpenterwala digital warranty locker. |

---

## 4. Step-by-Step Submission Guide

### Pathway 1: Native OpenAI MCP Tool Integration (Responses API & Agents SDK)

Clients, developers, and ChatGPT tools can consume Carpenterwala directly via standard MCP JSON-RPC/SSE:

- **Server URL:** `https://carpenterwala.com/api/mcp`
- **Transport Type:** Streamable HTTP / Server-Sent Events (SSE)
- **Authentication:** OAuth 2.1 (RFC 8414 auto-discovery enabled)

#### Code Example (OpenAI Responses API / Agents SDK):
```json
{
  "model": "gpt-4o",
  "tools": [
    {
      "type": "mcp",
      "server_url": "https://carpenterwala.com/api/mcp"
    }
  ]
}
```

---

### Pathway 2: OpenAI ChatGPT Store Listing & Action Submission

#### Step 1: Complete Builder Profile & Domain Verification (Mandatory for Public Store)
Per OpenAI's updated troubleshooting & publishing policies (Help Article `11325361`):
1. In ChatGPT, navigate to **Settings** → **Builder Profile**.
2. Under **Domain**, click **Verify a new domain** and enter `carpenterwala.com`.
3. OpenAI will display a DNS `TXT` verification record (e.g. `openai-domain-verification=...`).
4. Add this `TXT` record in your **Cloudflare DNS Dashboard** for `carpenterwala.com`.
5. Return to ChatGPT and click **Verify**.

#### Step 2: Configure the Custom GPT Action with OAuth 2.1
1. Navigate to: [OpenAI Custom GPT Editor](https://chatgpt.com/gpts/editor).
2. **Name:** `Carpenterwala`
3. **Description:** `Pan-India 0% commission technician onboarding, verified Bangalore home services, appliance warranty tracking with photo receipt scans, and technician job dashboard.`
4. **Actions:**
   - Click **Create new action**.
   - Under **Schema**, select **Import from URL** and paste:
     `https://carpenterwala.com/api/mcp/openapi.json`
   - Under **Authentication**, select **OAuth**:
     - **Client ID:** `chatgpt` *(or any preferred identifier)*
     - **Client Secret:** *(leave blank or enter standard placeholder)*
     - **Authorization URL:** `https://carpenterwala.com/oauth/authorize`
     - **Token URL:** `https://carpenterwala.com/api/oauth/token`
     - **Scope:** `customer pro`
     - **Token Exchange Method:** `Default (POST)` with PKCE
   - Under **Privacy Policy**, paste: `https://carpenterwala.com/privacy`.
5. **Publish:** Select **Everyone** with the verified publisher badge `carpenterwala.com`.

---

### Pathway 3: Anthropic Claude Desktop & Connectors Directory Submission

#### Claude Desktop Configuration (`claude_desktop_config.json`)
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

---

### Pathway 4: Official Linux Foundation MCP Registry, Glama.ai & Smithery

This section provides the exact end-to-end blueprint, validation rules, and checklists to publish any remote MCP server to the **Official Linux Foundation Registry** and achieve 100% scores on directory aggregators like **Glama.ai**, **Smithery**, and **PulseMCP**.

---

#### 1. Official MCP Registry Publishing (`registry.modelcontextprotocol.io`)

The official registry is governed by the Model Context Protocol steering group under the **Linux Foundation (LF Projects, LLC)**. Publishing your server here enables native discovery in clients and unlocks the verified green badge on directory aggregators.

##### A. Authoritative `server.json` Schema Rules
Remote servers are declared via the `remotes` array under `$schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json"`.

> [!WARNING]
> **Strict Validation Rule: `description` Length Limit**  
> The official registry enforces a strict maximum length of **100 characters** for the root `description` field. If your description is 101 characters or more, the registry will reject your submission with `status 422: expected length <= 100`.

> [!IMPORTANT]
> **Namespace & Ownership Verification**  
> With GitHub-based authentication, your server `name` **must** match the namespace format:  
> `io.github.<your-github-username>/<your-server-or-repo-name>`  
> The account logging in via GitHub must be `<your-github-username>`.

##### Current Verified `server.json` (Carpenterwala Production):
Located at repository root `server.json` and mirrored publicly at `https://carpenterwala.com/server.json`:
```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  "name": "io.github.Sachidanand01/carpenterwala",
  "title": "Carpenterwala",
  "description": "Book verified carpenters and home-repair pros in India, get labor rates, and manage warranties.",
  "version": "1.1.0",
  "websiteUrl": "https://carpenterwala.com",
  "repository": {
    "url": "https://github.com/Sachidanand01/carpenterwala",
    "source": "github"
  },
  "remotes": [
    {
      "type": "streamable-http",
      "url": "https://carpenterwala.com/api/mcp"
    }
  ]
}
```

##### Allowed Root Properties in `server.json`
| Property | Type | Description | Requirement |
|---|---|---|---|
| `$schema` | `string` | `"https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json"` | Recommended |
| `name` | `string` | Namespace string (e.g. `io.github.username/repo`) | **Required** |
| `title` | `string` | Human-friendly display title | Recommended |
| `description` | `string` | Short overview (**must be ≤ 100 characters**) | **Required** |
| `version` | `string` | Semantic version string (e.g. `"1.1.0"`) | **Required** |
| `websiteUrl` | `string` | Canonical homepage URL | Recommended |
| `repository` | `object` | `{ "url": "https://github.com/...", "source": "github" }` | Recommended |
| `remotes` | `array` | Array of remote endpoints: `[{ "type": "streamable-http", "url": "..." }]` | **Required for Remote** |

---

##### B. Installing the Official `mcp-publisher` CLI Tool
The official CLI tool is maintained at [github.com/modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry). Because it is a compiled standalone binary, install it as follows:

###### On Windows (PowerShell):
```powershell
# 1. Download the official release binary
Invoke-WebRequest -Uri "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_windows_amd64.tar.gz" -OutFile "mcp-publisher.tar.gz"

# 2. Extract the executable
tar xf mcp-publisher.tar.gz mcp-publisher.exe
Remove-Item mcp-publisher.tar.gz

# 3. Verify installation
.\mcp-publisher.exe --help
```

###### On macOS / Linux:
```bash
# On macOS via Homebrew:
brew install mcp-publisher

# Or direct download (Linux x86_64):
curl -sSL "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_linux_amd64.tar.gz" | tar xz
chmod +x mcp-publisher
./mcp-publisher --help
```

---

##### C. Step-by-Step Registry Publishing Procedure

###### Step 1: Pre-Submission Validation
Always test your `server.json` against the live registry validator before authenticating:
```bash
mcp-publisher validate server.json
```
**Expected Output:**
```text
Validating against https://registry.modelcontextprotocol.io...
✅ server.json is valid
```

###### Step 2: GitHub Device Authentication
Run the interactive device login:
```bash
mcp-publisher login github
```
**Expected Terminal Output:**
```text
Logging in with github...

To authenticate, please:
1. Go to: https://github.com/login/device
2. Enter code: ABCD-1234
3. Authorize this application
Waiting for authorization...
```
1. Open [https://github.com/login/device](https://github.com/login/device) in your web browser.
2. Enter the 8-character code shown in your terminal.
3. Sign in with the GitHub account that matches your `io.github.<username>/...` namespace.
4. Authorize the application. The terminal will immediately confirm:
   ```text
   Successfully authenticated!
   ✓ Successfully logged in
   ```

###### Step 3: Publish to the Registry
Publish the validated manifest:
```bash
mcp-publisher publish server.json
```
**Expected Output:**
```text
Publishing io.github.Sachidanand01/carpenterwala@1.1.0 to https://registry.modelcontextprotocol.io...
✓ Successfully published
✓ Server io.github.Sachidanand01/carpenterwala version 1.1.0
```

###### Step 4: Verify Your Live Listing via Public API
Verify that the registry indexed your server:
```bash
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=carpenterwala"
```
**Response JSON:**
```json
{
  "servers": [
    {
      "server": {
        "name": "io.github.Sachidanand01/carpenterwala",
        "title": "Carpenterwala",
        "version": "1.1.0",
        "websiteUrl": "https://carpenterwala.com",
        "remotes": [{ "type": "streamable-http", "url": "https://carpenterwala.com/api/mcp" }]
      },
      "_meta": {
        "io.modelcontextprotocol.registry/official": {
          "status": "active",
          "isLatest": true
        }
      }
    }
  ],
  "metadata": { "count": 1 }
}
```

---

#### 2. Glama.ai Listing & Integration Readiness Audit

- **Portal URL:** [glama.ai/mcp/servers](https://glama.ai/mcp/servers)
- **Repository URL:** `https://github.com/Sachidanand01/carpenterwala`
- **Remote Endpoint:** `https://carpenterwala.com/api/mcp`
- **Connector Admin Page:** `glama.ai/mcp/connectors/com.carpenterwala/carpenterwala/admin/score`

##### Resolving Glama Audit Items to 100% Green Score:

| Glama Audit Check | Why It Fails | How to Fix It |
| :--- | :--- | :--- |
| **"Endpoint is not in official MCP Registry"** | Server has not been published via `mcp-publisher`. | Follow the `mcp-publisher login github` + `publish` steps above. Once listed on `registry.modelcontextprotocol.io`, click **Re-evaluate** on Glama. |
| **"Title or hint missing on tools"** | Tool definitions only have `name` and lack human-readable display titles or model hints. | Per MCP 2026-07-28 standard, add both `title` and `annotations: { title: "..." }` to every tool in `lib/mcp/tool-definitions.js`. |
| **"Has documentation and privacy policy URLs"** | Missing `privacy` or `terms` links in discovery card. | Ensure `public/.well-known/mcp/server-card.json` declares `privacyPolicy` and `termsOfService`. |
| **"OAuth registration not checked yet"** | OAuth discovery or dynamic registration not found. | Declare RFC 8414 metadata at `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource`. |

---

#### 3. Smithery, PulseMCP & mcp.so

- **Smithery CLI:** Run `npx -y @smithery/cli init` in your project root or submit via [smithery.ai](https://smithery.ai).
- **PulseMCP:** Submit `https://github.com/Sachidanand01/carpenterwala` on [pulsemcp.com](https://pulsemcp.com). Tools are discovered via `public/llms.txt`.
- **mcp.so:** Submit via [mcp.so](https://mcp.so) using the public GitHub repository URL.

---

### Complete MCP Server Submission Master Checklist

Use this checklist before sharing or submitting any remote MCP server to directories:

- [x] **1. Dual-Era Protocol Handshake (`initialize`)**
  - [x] Negotiates requested `protocolVersion` across `2024-11-05`, `2025-03-26`, `2025-06-18`, `2025-11-25`, `2026-07-28`.
  - [x] Returns capabilities: `tools`, `resources`, `prompts`, `logging`.
- [x] **2. Transport Compliance**
  - [x] Supports `Streamable HTTP` (POST JSON-RPC 2.0).
  - [x] Supports `SSE` stream fallback (`Accept: text/event-stream`).
  - [x] Issues and honors `Mcp-Session-Id` header for session persistence.
- [x] **3. Notifications & Lifecycle**
  - [x] Returns `204 No Content` for `notifications/initialized`, `initialized`, `cancelled`.
- [x] **4. Tool Quality (Glama / Registry Ready)**
  - [x] Every tool has `name`, `title`, `description`, and `inputSchema`.
  - [x] Every tool exports `annotations: { title: "..." }` for UI display.
  - [x] Tool execution errors return `{ isError: true, content: [{ type: "text", text: "..." }] }` instead of HTTP 500.
- [x] **5. Resources & Prompts**
  - [x] Implements `resources/list` and `resources/read`.
  - [x] Implements `prompts/list` and `prompts/get`.
- [x] **6. Directory Manifest (`server.json`)**
  - [x] `description` is strictly ≤ 100 characters.
  - [x] `name` matches `io.github.<username>/<repo>`.
  - [x] Validated using `mcp-publisher validate server.json`.
  - [x] Published using `mcp-publisher publish server.json`.
- [x] **7. Security & Sandboxing**
  - [x] Pre-seeded test accounts with fixed OTP (`999999`) for automated directory reviewers.
  - [x] Rate limiting active (e.g. 60 requests/hr per IP) with `X-RateLimit-*` headers.

---

## 5. Dedicated Directory Reviewer Credentials & Sandbox Test Accounts

For automated platform evaluators and human app directory reviewers (Glama.ai, OpenAI ChatGPT App Directory, Anthropic Claude, Smithery), the following pre-configured, sandboxed accounts are available. Both accounts bypass live SMS delivery using the universal fixed OTP `999999`.

### Account A: Verified Homeowner (Customer Scope)
- **Role / Scope:** `customer` (Appliance warranties, warranty upload tickets, service job bookings, pro reviews)
- **Email:** `test.customer@carpenterwala.com`
- **Indian Mobile Number:** `+91-9800000001` (or enter `9800000001`)
- **Name:** `Aditi Sharma`
- **Universal Bypass OTP:** `999999` *(always valid, bypasses SMS delivery)*
- **Pre-Seeded Baseline Data:**
  - 2 Active Appliance Warranties (Godrej Pentacool 260L Refrigerator, Havells 25L Geyser)
  - 1 Completed Booking (Godrej Rim Lock Installation & Wood Planing)
- **Anti-Abuse Sandbox Isolation:**
  - Bookings and callbacks created by this account are tagged `is_test: true` and automatically routed exclusively to Demo Pro `TEST001`.
  - Pro reviews are strictly constrained to `TEST001`, completely preventing accidental rating contamination of real Bangalore tradesmen.
  - No external SMS, WhatsApp, or telephone dispatches are made to real professionals.

### Account B: Master Carpenter (Service Pro Scope)
- **Role / Scope:** `pro` (Assigned lead tracking, job status updates, pro dashboard, availability toggle)
- **Email:** `test.pro@carpenterwala.com`
- **Indian Mobile Number:** `+91-9800000002` (or enter `9800000002`)
- **Name:** `Vikram Sharma`
- **Professional Code:** `TEST001`
- **Universal Bypass OTP:** `999999` *(always valid, bypasses SMS delivery)*
- **Pre-Seeded Baseline Data:**
  - 3 Assigned Leads (Modular kitchen hinge replacement, dining table scratch polish, completed rim lock fitting)
  - 4.9 Average Rating with 3 verified customer reviews
  - Profile URL: `https://carpenterwala.com/pro/carpentry/TEST001/vikram-sharma`
- **Directory Exclusion & Demo Banner:**
  - 100% excluded from the public "Find a Professional" directory, local cluster searches, and `search_verified_pros` tool.
  - Direct profile visits display a prominent amber sandbox disclaimer banner and carry `robots: noindex, nofollow`.

### Administrative Baseline Reset
If evaluator tests mutate leads, warranties, or reviews, the entire test baseline can be restored in 1 second via:
- **Endpoint:** `POST https://carpenterwala.com/api/admin/reset-test-accounts`
- **Header:** `Authorization: Bearer <ADMIN_PASSWORD>` or `x-admin-secret: <SUPABASE_SERVICE_ROLE_KEY>`

---

## 6. Reviewer Demo Script & Test Cases

### Test Case 1: Photo/Invoice Warranty Scan & Registration (Multimodal + MCP Tool Calling)
- **Prompt:**
  > *"Here is a photo of my new Godrej Door Lock invoice. Can you register this in my warranty locker?"*
- **Flow:**
  1. The vision model analyzes the invoice photo, extracting:
     - Product: `Godrej Nav-Tal Brass Lock`
     - Category: `Carpentry & Furniture`
     - Purchase Date: `2026-03-15`
     - Warranty Period: `36 Months`
  2. The assistant requests an upload authorization via `get_warranty_upload_ticket(documentType: "receipt_copy", fileType: "image/webp")`, obtaining a direct pre-signed upload URL to the dedicated `warranties` bucket.
  3. Once the document is uploaded to storage, the assistant invokes:
     ```json
     register_warranty({
       "category": "Carpentry & Furniture",
       "applianceName": "Godrej Nav-Tal Brass Lock",
       "purchaseDate": "2026-03-15",
       "warrantyDurationMonths": 36,
       "receiptStoragePath": "warranties/9876543210/receipt_copy_1732...webp"
     })
     ```
  4. The assistant confirms:
     > *"Your Godrej Nav-Tal Brass Lock warranty is successfully registered! Coverage is active until March 15, 2029 (1,088 days remaining). Reference ID: #WAR-1042."*

### Test Case 2: Customer Appliance Warranties & Expiry Check (OAuth Authenticated)
- **Prompt:**
  > *"Can you check my appliance warranties and show me if my AC or TV is still under warranty?"*
- **Flow:**
  1. The assistant invokes `get_my_warranties`. If not authenticated, the MCP server returns `AUTH_REQUIRED` with the branded consent URL: `https://carpenterwala.com/oauth/authorize`.
  2. The user enters their 10-digit mobile number, verifies with OTP, and approves access.
  3. The assistant automatically receives the token and displays the user's active warranties, expiration dates, days remaining, and invoice links.

### Test Case 3: Service Professional Job Management & Availability (OAuth Authenticated)
- **Prompt:**
  > *"I am a registered Carpenterwala carpenter. What active jobs are assigned to me today, and can you mark my availability to active?"*
- **Flow:**
  1. Assistant invokes `get_my_assigned_jobs` and `set_my_availability(accepting_leads: true)`.
  2. Upon technician authentication, displays pending leads and confirms availability is active for new customer dispatches.

### Test Case 4: Public Marketplace Inquiries (No Auth Required)
- **Prompt:**
  > *"Show me background-checked plumbers near Whitefield with a rating of 4.5 or higher."*
- **Flow:**
  The assistant directly invokes `search_verified_pros(trade: "plumbing", location: "Whitefield", min_rating: 4.5)` without prompting for authentication.

### Test Case 5: Verified Review Submission After Job Completion (OAuth Authenticated)
- **Prompt:**
  > *"Ramesh finished replacing our modular kitchen hydraulic hinges today. I'd like to leave him a 5-star review: 'Punctual, brought laser tools, and finished in 30 minutes. Clean workmanship!'"*
- **Flow:**
  1. Assistant invokes `submit_pro_review({ proCode: "CARP001", rating: 5, reviewText: "Punctual, brought laser tools, and finished in 30 minutes. Clean workmanship!" })`.
  2. The review is recorded in `public.reviews` under Ramesh's profile with verified hiring badge.
  3. Aggregate rating and reviews count on `public.profiles` are automatically recalculated.
  4. Assistant confirms to the homeowner:
     > *"Thank you! Your 5-star review for Ramesh Kumar (Carpenter) has been published! It is now live on his verified profile: https://carpenterwala.com/pro/carpentry/CARP001/ramesh-kumar"*

---

## 7. Security & Privacy Guarantees for Reviewers

- **Zero-Password OTP Security:** Homeowners and tradesmen log in via ephemeral 6-digit SMS OTPs; no sensitive passwords are stored or transmitted.
- **Cryptographic PKCE Protection:** Strict RFC 7636 PKCE validation prevents authorization code interception and token replay attacks.
- **Strict Storage Segregation & Privacy:**
  - **`kyc-documents` (Private):** Holds service professional verification documents (Aadhaar, PAN), governed by an automated 90-day compliance auto-purge routine.
  - **`warranties` (Private):** Segregated bucket for long-term customer receipts and warranty cards (1-5+ years retention), accessible only via expiring 15-minute signed URLs.
- **Zero Base64 in LLM Context:** Document transfers use direct pre-signed upload URLs to Supabase Storage, completely avoiding heavy Base64 payload bloat in LLM contexts.
- **Strict Rate Limits:** Rate-limited at the Cloudflare edge and application level (max 60 MCP tool calls/hr per IP; max 5 onboarding requests/24h per mobile number).
