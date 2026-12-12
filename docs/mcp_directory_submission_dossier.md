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
| **Server Capabilities** | Tools (23), Resources (4), Prompts (3), Logging, Session Affinity (`Mcp-Session-Id`) |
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
| **User Authentication Method** | Passwordless 6-Digit Email OTP (or 10-Digit Indian Mobile identifier) via OAuth 2.1 + PKCE (S256) |
| **Privacy Policy URL** | `https://carpenterwala.com/privacy` (Explicitly covers MCP/AI connectors, OAuth 2.1, Gemini Vision OCR & sub-processors) |
| **Terms of Service URL** | `https://carpenterwala.com/terms` (0% commission direct-pay, AI/MCP connector & Warranty Locker terms) |
| **Context & LLM Documentation** | `https://carpenterwala.com/llms.txt` and `https://carpenterwala.com/llms-full.txt` |
| **CORS Policy** | Fully enabled (`Access-Control-Allow-Origin: *`, `Methods: GET, POST, DELETE, HEAD, OPTIONS`) |
| **Rate Limiting** | Max 60 requests/hr per IP; max 5 onboarding sessions/24h per mobile number |

---

## 2.1 Multi-Platform MCP Hub Architecture (`mcp/`)

To keep platform configurations cleanly decoupled while maintaining a single shared source of truth for runtime tools, Carpenterwala uses a dedicated platform hub:

```text
carpenterwala/
├── lib/mcp/                           # 🧠 Single Source of Truth (Runtime Code)
│   ├── tool-definitions.js            # Master registry of 23 tools with annotations & TDQS descriptions
│   ├── tool-handlers.js               # Tool execution handlers & OAuth token authorization
│   └── resources-and-prompts.js       # 4 MCP resources & 3 prompt workflows
│
├── mcp/                               # 🌐 Platform-Specific Configurations Hub
│   ├── glama/                         # Glama.ai Connector configuration
│   │   ├── glama.json                 # Domain claim verification
│   │   ├── server-card.json           # Full server-card discovery schema
│   │   └── README.md                  # TDQS grading & audit checklist
│   │
│   ├── openai/                        # OpenAI ChatGPT & Codex Plugin
│   │   ├── plugin.json                # Agent Plugins schema (displayName & shortDescription <= 30 chars)
│   │   ├── mcp.json                   # Remote HTTP endpoint mapping
│   │   ├── skills/                    # 3 bundled ChatGPT skills
│   │   ├── assets/icon.svg            # Vector plugin icon
│   │   └── README.md                  # Upload & verification guide
│   │
│   ├── claude/                        # Anthropic Claude Integration
│   │   ├── claude_desktop_config.json # Local Claude Desktop mcp-remote bridge
│   │   └── README.md                  # Claude Connectors submission guide
│   │
│   └── registry/                      # Official Linux Foundation MCP Registry
│       ├── server.json                # Canonical schema for io.github.Sachidanand01/carpenterwala
│       └── README.md                  # mcp-publisher deployment & release instructions
│
└── scripts/
    └── build-mcp-packages.mjs         # Synchronization script (npm run mcp:build)
```

### Automated Build & Synchronization (`npm run mcp:build`)
Running `npm run mcp:build` automatically:
1. Syncs `mcp/glama/` files to `public/.well-known/glama.json` and `public/.well-known/mcp/server-card.json`.
2. Syncs `mcp/registry/server.json` to root `server.json` and `public/server.json`.
3. Packages `mcp/openai/` into a ready-to-upload ZIP at `deploy/carpenterwala-openai-plugin.zip`.

---

## 3. Registered Remote MCP Tools (23 Tools)

Every tool in Carpenterwala's MCP implementation is configured with:
1. **Official MCP Tool Annotations** (`annotations.title`, `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`).
2. **TDQS 5/5 Golden Format** disclosing Auth Scope, Behavioral side effects & return shapes, explicit `WHEN TO USE:` triggers, explicit `WHEN NOT TO USE:` negative routing (naming sibling tools), and `PREREQUISITES / NEXT STEPS:` workflow chaining.

---

### A. Public Marketplace & Onboarding Tools (7 Tools — No Auth Required)

#### Tool 1: `start_carpenterwala_onboarding`
- **Annotations:** `{ title: "Start Carpenterwala Pro Onboarding (Pan-India 0% Commission)", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }`
- **Description:** `[Public - No Auth Required] Initiates the zero-commission onboarding flow for Indian home service technicians (carpenters, painters, plumbers, electricians). Stages a pending onboarding session in the database (valid for 60 minutes) and returns a dual mobile-link/QR-code verification URL (/v/[token]) for uploading KYC/trade documents. Does NOT immediately create a live public profile or send outbound SMS. Enforces a sliding rate limit of max 5 onboarding attempts per 24 hours per phone number and rejects duplicate email collisions. WHEN TO USE: Use only when a new, unverified technician wants to register on Carpenterwala. WHEN NOT TO USE: Do not use for customer repair bookings (use book_service_job), customer callbacks (use request_service_callback), or for existing pros checking status (use check_onboarding_status) or viewing jobs (use get_my_assigned_jobs). NEXT STEPS: Present the returned verify_url or QR code to the technician, then invoke check_onboarding_status to monitor verification progress.`
- **Inputs:** `phone_number` *(required)*, `email` *(required for website login and OTP verification)*, `full_name` *(required)*, `trade` *(required)*, `city` *(required)*, `locality` *(required)*, `pincode` *(optional)*, `experience_years` *(optional)*.

#### Tool 2: `check_onboarding_status`
- **Annotations:** `{ title: "Check Carpenterwala Pro Onboarding Status", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Public - No Auth Required] Read-only query that checks the real-time verification status of a pending technician onboarding session by session_token or 10-digit Indian phone_number. Returns session state (PENDING_UPLOAD, VERIFIED, or EXPIRED), technician details, trade verification badge, and next instructions. Does not mutate database records or send outbound messages. Returns SESSION_NOT_FOUND if the token or phone number does not match an active session. WHEN TO USE: Use to poll or check verification progress after calling start_carpenterwala_onboarding. WHEN NOT TO USE: Do not use to register a new technician (use start_carpenterwala_onboarding), browse active verified pros (use search_verified_pros), or manage live pro jobs (use get_my_assigned_jobs). PREREQUISITES: Requires a session_token returned by start_carpenterwala_onboarding or the technician's registered phone_number.`
- **Inputs:** `session_token` *(optional)*, `phone_number` *(optional)*.

#### Tool 3: `search_verified_pros`
- **Annotations:** `{ title: "Search Verified Professionals in Bangalore", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Public - No Auth Required] Read-only query that searches Carpenterwala's verified, background-checked home service professionals (carpenters, painters, plumbers, electricians) across Bangalore neighborhoods. Returns a list of matching professionals with proCode, full name, trade, rating (1-5 stars), review count, service locality, experience years, and zero-commission verification badge. Does not modify database records or contact professionals. When locality has no exact match, falls back to city-wide verified pros. WHEN TO USE: Use when a homeowner or AI agent wants to browse, discover, or recommend local verified tradespeople in Bangalore. WHEN NOT TO USE: Do not use to get standardized labor rates (use get_service_rate_card), calculate material/wastage estimates (use calculate_service_estimate), or dispatch a service booking directly (use book_service_job or request_service_callback). NEXT STEPS: Present matching pros to the homeowner, then invoke calculate_service_estimate to estimate labor or book_service_job / request_service_callback to connect.`
- **Inputs:** `trade` *(required)*, `locality` *(optional)*, `limit` *(optional, default: 5)*.

#### Tool 4: `get_service_rate_card`
- **Annotations:** `{ title: "Get Standard Labor Rate Card", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Public - No Auth Required] Read-only query that retrieves Carpenterwala's official, commission-free standard Bangalore labor rate cards for carpentry, painting, plumbing, and electrical services. Returns categorized benchmark pricing containing service items, unit of measurement (per piece, per sq ft, per visit), estimated labor cost range (in INR ₹), and scope notes (e.g., hardware/materials excluded). Does not create bookings or book appointments. WHEN TO USE: Use when a customer wants to know standard market labor rates, upfront pricing benchmarks, or service catalog costs in Bangalore before deciding to book. WHEN NOT TO USE: Do not use for dynamic mathematical calculations like total room painting cost or water loss calculation (use calculate_service_estimate instead), or to place a live service booking (use book_service_job or request_service_callback). NEXT STEPS: If the user needs an estimate based on square footage or appliance counts, call calculate_service_estimate; to proceed with booking, call book_service_job or request_service_callback.`
- **Inputs:** `serviceCategory` *(required)*, `jobType` *(optional)*.

#### Tool 5: `calculate_service_estimate`
- **Annotations:** `{ title: "Calculate Service Cost & Wastage Estimate", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Public - No Auth Required] Pure computational engine that calculates instant estimates for home repairs and utility costs in Bangalore: (1) paint_cost: computes total wall square footage, primer & paint liters required, and labor cost across 1BHK, 2BHK, 3BHK, or custom dimensions for economy/premium/luxury finishes; (2) water_wastage: calculates daily/monthly water loss in liters and financial cost in INR from dripping taps based on drip speed; (3) electricity_bill: calculates monthly kWh consumption and cost for appliances (AC, geysers, fans, refrigerators) under Bangalore BESCOM slab tariffs. Has zero side effects and does not store data or book services. WHEN TO USE: Use when the user asks for painting cost estimates, room paint quantity, dripping tap water loss impact, or appliance electricity expense breakdowns. WHEN NOT TO USE: Do not use to look up static standard labor rate cards (use get_service_rate_card), book a service (use book_service_job), or request a callback (use request_service_callback). NEXT STEPS: Share the calculated breakdown and suggest calling get_service_rate_card for itemized labor rates or request_service_callback / book_service_job to schedule repair work.`
- **Inputs:**
  - `calculatorType`: `paint_cost`, `water_wastage`, `electricity_bill`.
  - `params`: JSON object with inputs (e.g. `{ flatType: "2bhk", carpetAreaSqFt: 1200, paintQuality: "premium" }`).

#### Tool 6: `request_service_callback`
- **Annotations:** `{ title: "Request Verified Service Callback / Lead", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }`
- **Description:** `[Public - No Auth Required] Creates an unauthenticated service callback request (lead) for a Bangalore homeowner needing home repairs. Statically records customer name, phone number, trade, locality, and issue description, assigning a unique leadId and dispatching an inquiry to local verified professionals with a target callback response within 60-90 minutes. Enforces phone number format validation (10-digit Indian mobile) and rate-limits rapid submissions. Does not require OAuth login. WHEN TO USE: Use when an unauthenticated guest user or homeowner wants a professional to call them back about a repair job without creating or logging into an account. WHEN NOT TO USE: Do not use if the user is already logged in with customer OAuth (use book_service_job for instant one-click booking and booking tracking), to check labor rates (use get_service_rate_card), or for pro onboarding (use start_carpenterwala_onboarding). NEXT STEPS: Return the lead confirmation and leadId to the customer; inform them that a verified technician will call their phone within 60-90 minutes.`
- **Inputs:** `customerName` *(required)*, `customerPhone` *(required)*, `trade` *(required)*, `locality` *(required)*, `description` *(required)*.

#### Tool 7: `get_payment_and_invoice_policy`
- **Annotations:** `{ title: "Get Payment, Billing & Invoice Guidelines (0% Commission)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Public - No Auth Required] Read-only informational query that details Carpenterwala's zero-commission payment architecture, direct peer-to-peer settlement policy, and customer protection guidelines. Explains that customers pay professionals directly via cash, UPI (Google Pay, PhonePe, Paytm), or bank transfer (NEFT/IMPS) upon job inspection and satisfaction, that Carpenterwala never holds customer escrow or deducts technician commissions, and clarifies why platform corporate labor tax invoices are not issued for peer-to-peer trade labor. Accepts optional bookingId or trade to contextualize pricing benchmarks. Has no side effects. WHEN TO USE: Use when a homeowner asks how to pay, whether online prepayments or credit cards are accepted, how technician fees are settled, or why a GST invoice is not provided by the platform. WHEN NOT TO USE: Do not use to check standard labor rates (use get_service_rate_card) or to view booking records (use get_my_bookings).`
- **Inputs:** `bookingId` *(optional)*, `trade` *(optional)*.

---

### B. Authenticated Customer Tools (12 Tools — Scope: `customer`)

#### Tool 8: `get_my_warranties`
- **Annotations:** `{ title: "Get My Appliance Warranties & Repair Bills (Customer)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Read-only query that retrieves all registered appliance warranties, purchase dates, warranty durations, days remaining, and signed document URLs for the authenticated homeowner. Has no state mutations or side effects. WHEN TO USE: Use when the user asks to view, check, list, or inspect their stored appliances or check which warranties are active or expiring. WHEN NOT TO USE: Do not use to register a new warranty (use register_warranty), edit a warranty (use update_warranty), or delete a warranty (use delete_warranty).`
- **Inputs:** None *(authenticated via Bearer OAuth access token)*.

#### Tool 9: `get_warranty_upload_ticket`
- **Annotations:** `{ title: "Get Warranty Receipt Upload URL (Customer)", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }`
- **Description:** `[Requires Customer OAuth Authentication] Generates an ephemeral pre-signed direct upload ticket and storage path for uploading a receipt, invoice, or warranty card scan directly to private cloud storage without passing heavy binary/Base64 through LLM context. Does not create or mutate database records. WHEN TO USE: Use before calling register_warranty or update_warranty whenever the user provides a document scan or invoice photo to attach. WHEN NOT TO USE: Do not use if updating text metadata without a new document. NEXT STEPS: Upload the binary document to uploadUrl, then pass receiptStoragePath to register_warranty or update_warranty.`
- **Inputs:** `fileType` *(required: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`)*, `documentType` *(optional: `receipt_copy`, `invoice_copy`, `warranty_card_copy`)*.

#### Tool 10: `ocr_warranty_document`
- **Annotations:** `{ title: "OCR Scan Warranty Document or Invoice (Customer)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Parses an uploaded invoice, receipt, or warranty card image (or base64 document) using AI vision OCR and extracts structured appliance metadata including appliance_name, brand, model_number, category, purchase_date, warranty_duration_months, serial_number, retailer_name, and invoice_number. Does not mutate database records. WHEN TO USE: Use when a homeowner uploads, provides, or takes a photo of an invoice or warranty card and wants to auto-fill warranty registration details without manual typing. WHEN NOT TO USE: Do not use to save the warranty record directly (use register_warranty after user review) or to retrieve stored warranties (use get_my_warranties). PREREQUISITES: Requires an imageBase64 string or an image data URI. NEXT STEPS: Present extracted fields to the customer for verification, then call register_warranty with confirmed parameters.`
- **Inputs:** `imageBase64` *(required)*, `mimeType` *(optional: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`)*.

#### Tool 11: `register_warranty`
- **Annotations:** `{ title: "Register Appliance Warranty (Customer)", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Creates a new appliance warranty record in the authenticated homeowner's digital locker. Stores category, brand/model, purchase date, duration, and optional receipt storage path, automatically computing expiration date and days remaining. Does not overwrite existing records. WHEN TO USE: Use only when adding a newly purchased appliance, fixture, or furniture to the warranty vault. WHEN NOT TO USE: Do not use to edit an existing warranty (use update_warranty), delete a record (use delete_warranty), or upload raw binary files (use get_warranty_upload_ticket first). NEXT STEPS: Call get_my_warranties to view the registered record alongside existing coverage.`
- **Inputs:** `category` *(required)*, `applianceName` *(required)*, `purchaseDate` *(required)*, `warrantyDurationMonths` *(required)*, `warrantyStartDate` *(optional)*, `receiptStoragePath` *(optional)*, `invoiceStoragePath` *(optional)*, `warrantyCardStoragePath` *(optional)*, `notes` *(optional)*.

#### Tool 12: `update_warranty`
- **Annotations:** `{ title: "Update Appliance Warranty Details (Customer)", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Performs a partial update (PATCH) on an existing appliance warranty in the customer's digital locker. Only explicitly passed fields are updated; omitted fields are strictly preserved and never overwritten or cleared. Automatically recalculates expiration date and days remaining if dates or duration change. Returns WARRANTY_NOT_FOUND if warrantyId does not exist and FORBIDDEN if the record belongs to another user. WHEN TO USE: Use when an authenticated homeowner wants to edit, correct OCR scan errors, update model names, extend duration, or attach new document scans to an existing warranty. WHEN NOT TO USE: Do not use to register a new appliance (use register_warranty), permanently delete a warranty (use delete_warranty), browse stored warranties (use get_my_warranties), or upload raw files (use get_warranty_upload_ticket first). PREREQUISITES: Requires a valid warrantyId, typically obtained by first calling get_my_warranties.`
- **Inputs:** `warrantyId` *(required)*, `applianceName`, `category`, `purchaseDate`, `warrantyStartDate`, `warrantyDurationMonths`, `receiptStoragePath`, `invoiceStoragePath`, `warrantyCardStoragePath`, `notes`.

#### Tool 13: `delete_warranty`
- **Annotations:** `{ title: "Delete Appliance Warranty Record (Customer)", readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Permanently and irreversibly removes an appliance warranty record from the authenticated homeowner's digital locker. Destructive action that cannot be undone. Returns WARRANTY_NOT_FOUND if warrantyId does not exist and FORBIDDEN if the record belongs to another user. WHEN TO USE: Use only when the customer explicitly requests deleting an obsolete, duplicate, or expired warranty record. WHEN NOT TO USE: Do not use to modify fields (use update_warranty) or browse stored warranties (use get_my_warranties). PREREQUISITES: Requires a valid warrantyId from get_my_warranties and explicit user confirmation.`
- **Inputs:** `warrantyId` *(required)*.

#### Tool 14: `get_my_bookings`
- **Annotations:** `{ title: "Get My Home Repair Bookings & Leads (Customer)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Read-only query that retrieves all past, pending, active, and completed home repair service bookings for the authenticated homeowner. Returns an array of booking objects containing bookingId, trade, locality, taskDescription, status (pending, contacted, completed, cancelled), scheduledTime, and assigned professional profile details (name, rating, phone). Has no side effects. WHEN TO USE: Use when an authenticated customer asks to view, check, list, or track the status of their service bookings or scheduled repairs. WHEN NOT TO USE: Do not use to book a new service (use book_service_job), cancel a booking (use cancel_service_booking), reschedule a booking (use reschedule_service_booking), or submit a review (use submit_pro_review).`
- **Inputs:** `status` *(optional: `all`, `pending`, `contacted`, `completed`)*.

#### Tool 15: `book_service_job`
- **Annotations:** `{ title: "Book Service Professional (Customer Instant Dispatch)", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }`
- **Description:** `[Requires Customer OAuth Authentication] Creates a confirmed home repair booking in the system for the authenticated customer, automatically pulling their verified name and mobile number from their OAuth session profile. Dispatches the job to nearby verified professionals in the specified trade and locality. Returns the newly created bookingId, assigned technician details, and scheduled status. WHEN TO USE: Use when an authenticated homeowner wants to immediately book a verified carpenter, painter, plumber, or electrician. WHEN NOT TO USE: Do not use for guest/unauthenticated users (use request_service_callback), to cancel or change existing bookings (use cancel_service_booking or reschedule_service_booking), or to view existing bookings (use get_my_bookings). PREREQUISITES: Requires an active Customer OAuth session and customer locality and taskDescription. NEXT STEPS: Provide bookingId to the customer and call get_professional_contact_channel if they wish to call the assigned technician immediately.`
- **Inputs:** `trade` *(required)*, `locality` *(required)*, `taskDescription` *(required)*, `preferredTime` *(optional)*.

#### Tool 16: `cancel_service_booking`
- **Annotations:** `{ title: "Cancel Service Booking & Contact Professional (Customer)", readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Destructive action that marks an active service booking as cancelled in the database. Returns confirmation of cancellation along with the assigned professional's direct mobile phone number so the homeowner can call to inform them directly if they are already en route. Preserves booking history for auditing. Returns BOOKING_NOT_FOUND if the bookingId does not exist and FORBIDDEN if the booking belongs to another customer. WHEN TO USE: Use when an authenticated homeowner explicitly requests the cancellation of an active or pending service booking. WHEN NOT TO USE: Do not use if the homeowner only wants to change the date or time (use reschedule_service_booking instead), or to check booking details (use get_my_bookings). PREREQUISITES: Requires a valid bookingId from get_my_bookings and explicit customer confirmation.`
- **Inputs:** `bookingId` *(required)*, `reason` *(optional)*.

#### Tool 17: `reschedule_service_booking`
- **Annotations:** `{ title: "Reschedule Service Booking & Contact Professional (Customer)", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Updates the requested schedule (date and time window) for an active booking and provides the assigned professional's direct phone number so the customer can coordinate arrival time directly. Does not cancel or recreate the booking record. Returns BOOKING_NOT_FOUND if bookingId does not exist and FORBIDDEN if the booking belongs to another customer. WHEN TO USE: Use when an authenticated homeowner wants to postpone, advance, or change the service timing of an existing booking. WHEN NOT TO USE: Do not use to cancel a booking (use cancel_service_booking), book a new job (use book_service_job), or view booking status (use get_my_bookings). PREREQUISITES: Requires an existing bookingId and a new preferredTime string.`
- **Inputs:** `bookingId` *(required)*, `preferredTime` *(required)*, `notes` *(optional)*.

#### Tool 18: `get_professional_contact_channel`
- **Annotations:** `{ title: "Get Direct Professional Contact Channel (Phone-First Policy)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Read-only query that retrieves the direct mobile phone number and calling guidelines for the verified professional assigned to an active booking. Explains Carpenterwala's Phone-First policy: in-app chat is disabled because field technicians work on active job sites with high-voltage lines and power tools, requiring urgent communications to happen via direct telephone call. Has no side effects. WHEN TO USE: Use when an authenticated customer needs to speak directly with their assigned technician to provide gate access, discuss directions, or describe urgent repair specifics. WHEN NOT TO USE: Do not use to cancel a booking (use cancel_service_booking) or reschedule (use reschedule_service_booking). PREREQUISITES: Requires a valid bookingId with an assigned service professional.`
- **Inputs:** `bookingId` *(required)*.

#### Tool 19: `submit_pro_review`
- **Annotations:** `{ title: "Submit Review for Service Professional (Customer)", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }`
- **Description:** `[Requires Customer OAuth Authentication] Publishes a customer star rating (1 to 5) and written feedback for a service professional after job completion, updating the professional's aggregate rating and public review count. Requires either bookingId (from which proId is resolved automatically) or proId / proCode. Once submitted, reviews cannot be edited or duplicated for the same booking. Returns confirmation and updated pro rating summary. WHEN TO USE: Use only after a home repair job has been completed and the customer wants to leave feedback or rate the technician's workmanship. WHEN NOT TO USE: Do not use for pending or unfulfilled bookings, to lodge a complaint requiring cancellation (use cancel_service_booking), or to view past bookings (use get_my_bookings). PREREQUISITES: Requires a completed job bookingId or valid proId/proCode, a rating between 1 and 5, and reviewText.`
- **Inputs:** `rating` *(required)*, `reviewText` *(required)*, `bookingId` *(optional)*, `proId` *(optional)*, `proCode` *(optional)*, `authorName` *(optional)*.

---

### C. Authenticated Service Professional Tools (4 Tools — Scope: `pro`)

#### Tool 20: `get_my_assigned_jobs`
- **Annotations:** `{ title: "Get My Assigned Jobs & Customer Leads (Pro Portal)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Professional OAuth Authentication] Read-only query that retrieves customer leads and service requests dispatched to the authenticated service professional. Returns an array of job records with jobId, customerName, customerPhone, locality, taskDescription, status (pending, contacted, in_progress, completed, cancelled), and timestamp. Can be filtered by status. Has no state mutations. WHEN TO USE: Use when an onboarded, authenticated technician wants to check their lead inbox, view new customer assignments, or review past jobs. WHEN NOT TO USE: Do not use for customer bookings (use get_my_bookings), to update job progress (use update_job_status), or to check onboarding KYC status (use check_onboarding_status).`
- **Inputs:** `status` *(optional: `all`, `pending`, `contacted`, `completed`)*.

#### Tool 21: `update_job_status`
- **Annotations:** `{ title: "Update Assigned Job Status (Pro Portal)", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Professional OAuth Authentication] Updates the workflow state of an assigned job in the database (e.g. marking as contacted, in_progress, completed, or cancelled) with optional completion or follow-up notes. Automatically records the status timestamp. Returns JOB_NOT_FOUND if jobId does not exist and FORBIDDEN if the job is assigned to a different technician. WHEN TO USE: Use when an authenticated professional has phoned the customer (marking "contacted"), arrived on site (marking "in_progress"), or finished the repair (marking "completed"). WHEN NOT TO USE: Do not use to view leads (use get_my_assigned_jobs), toggle availability (use set_my_availability), or for customer cancellations (use cancel_service_booking). PREREQUISITES: Requires a valid jobId and one of the allowed status enums: "contacted", "in_progress", "completed", or "cancelled".`
- **Inputs:** `jobId` *(required)*, `status` *(required)*, `notes` *(optional)*.

#### Tool 22: `get_my_pro_dashboard`
- **Annotations:** `{ title: "Get Pro Profile & Performance Dashboard (Pro Portal)", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Professional OAuth Authentication] Read-only query that fetches the authenticated professional's complete profile, KYC verification badge status, aggregate rating (1-5 stars), total reviews, lifetime completed jobs, active lead count, and current availability status (acceptingLeads: true/false). Has no side effects. WHEN TO USE: Use when a technician wants to review their performance metrics, see what customers see on their public profile, or check their lead acceptance state. WHEN NOT TO USE: Do not use to inspect specific customer leads (use get_my_assigned_jobs), update job status (use update_job_status), or change availability (use set_my_availability).`
- **Inputs:** None *(authenticated via Bearer OAuth access token)*.

#### Tool 23: `set_my_availability`
- **Annotations:** `{ title: "Set Pro Availability / Lead Acceptance (Pro Portal)", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }`
- **Description:** `[Requires Professional OAuth Authentication] Toggles the authenticated technician's lead acceptance status in the database. When acceptingLeads is set to true, the technician becomes eligible to receive real-time customer leads in their locality; when false, lead dispatch is paused without affecting existing assigned jobs. Idempotent action. Returns the updated availability state. WHEN TO USE: Use when an authenticated service pro starts their working shift (setting acceptingLeads: true) or takes a break/ends their day (setting acceptingLeads: false). WHEN NOT TO USE: Do not use to update individual job progress (use update_job_status) or to check dashboard stats (use get_my_pro_dashboard). PREREQUISITES: Requires a boolean acceptingLeads parameter.`
- **Inputs:** `acceptingLeads` *(boolean, required)*.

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

### Pathway 1: Official OpenAI Developer Portal Plugin & MCP Directory Submission (`developers.openai.com`)

Per the official OpenAI Developer documentation ([developers.openai.com/plugins/deploy/submission](https://developers.openai.com/plugins/deploy/submission)), developers can deploy and publish plugins integrating **Remote MCP (Model Context Protocol) Servers** directly to ChatGPT and Codex using the portable **Agent Plugins** specification.

#### 1. Architecture & Security Requirements
- **Remote MCP Endpoint:** Public HTTPS endpoint running Streamable HTTP at `https://carpenterwala.com/api/mcp`.
- **OAuth 2.1 RFC 9728 Discovery:**
  - Protected Resource Metadata: `https://carpenterwala.com/.well-known/oauth-protected-resource`
  - Authorization Server Metadata: `https://carpenterwala.com/.well-known/oauth-authorization-server`
- **Supported Authentication Modes:** Mixed authentication (Public tools bypass auth; customer/pro tools require Bearer access tokens with PKCE).

#### 2. Agent Plugin Package Layout (`deploy/openai-plugin/`)
The plugin package is structured as a self-contained directory zipped directly without outer folder nesting:
```text
carpenterwala-openai-plugin.zip
├── plugin.json         # Root manifest conforming to agent-plugins.org schema
├── mcp.json            # Declares the remote HTTP MCP server endpoint
├── skills/             # Bundled ChatGPT workflows
│   ├── home-repair-diagnosis/
│   │   └── SKILL.md
│   ├── pro-onboarding/
│   │   └── SKILL.md
│   └── warranty-locker/
│       └── SKILL.md
└── assets/
    └── icon.svg        # Official vector branding icon
```

##### `plugin.json` Manifest:
```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "carpenterwala",
  "version": "1.1.0",
  "description": "Pan-India 0% commission home services and digital warranty locker for carpentry, painting, plumbing, and electrical repairs.",
  "author": {
    "name": "Sachidanand Singh",
    "email": "support@carpenterwala.com",
    "url": "https://carpenterwala.com"
  },
  "homepage": "https://carpenterwala.com",
  "repository": "https://github.com/Sachidanand01/carpenterwala",
  "license": "MIT",
  "icon": "./assets/icon.svg",
  "mcpServers": "./mcp.json",
  "skills": "./skills/",
  "extensions": {
    "com.openai": {
      "interface": {
        "displayName": "Carpenterwala",
        "shortDescription": "Home repairs & rate cards",
        "longDescription": "Verified Bangalore home repair labor rate cards, background-checked carpenters, painters, plumbers, and electricians with 0% platform commission, plus digital warranty locker.",
        "developerName": "Carpenterwala",
        "category": "Home & Lifestyle",
        "capabilities": ["Interactive"],
        "defaultPrompt": "Find verified carpenters near me or check standard Bangalore carpentry labor rates"
      }
    }
  }
}
```
> [!NOTE]
> OpenAI directory validation rules strictly enforce:
> - `displayName` ≤ 30 characters (`Carpenterwala` = 13 chars)
> - `shortDescription` ≤ 30 characters (`Home repairs & rate cards` = 25 chars)
> - Package `name` ≤ 64 characters (`carpenterwala` = 13 chars)

##### `mcp.json` Remote Server Mapping:
```json
{
  "mcpServers": {
    "carpenterwala": {
      "type": "http",
      "url": "https://carpenterwala.com/api/mcp"
    }
  }
}
```

#### 3. Step-by-Step Submission Process

1. **Verify Developer Identity:**
   - Log into the [OpenAI Platform](https://platform.openai.com).
   - Go to **Settings** → **Identity Verification** and verify your individual or business identity.
   - Ensure your account has the **Apps Management Write** or **Organization Owner** permission.

2. **Upload Plugin ZIP:**
   - Go to the **Plugins** section in the [OpenAI Developer Portal](https://developers.openai.com/plugins).
   - Click **Create plugin** / **Upload new or existing plugin**.
   - Select your verified developer identity.
   - Upload the pre-built archive: `deploy/carpenterwala-openai-plugin.zip`.

3. **Automated Validation & Draft Creation:**
   - The OpenAI system automatically runs validation checks against `plugin.json`, `mcp.json`, and tool schemas.
   - Resolves the draft detail page.

4. **Testing in Playground / ChatGPT:**
   - Connect and test the MCP tools (`get_service_rate_card`, `search_verified_pros`, `get_my_warranties`) via the testing interface.
   - Verify OAuth handshake prompts correctly for authenticated customer tools.

5. **Submit for Review & Publish:**
   - Click **Submit for Review**.
   - OpenAI reviews the plugin against store and safety guidelines.
   - Once approved, click **Publish** to make Carpenterwala live in the ChatGPT Plugin Directory.

---

### Pathway 2: OpenAI Responses API & Agents SDK Direct Integration
Clients, autonomous agents, and OpenAI API applications can also consume Carpenterwala directly via standard MCP JSON-RPC/SSE:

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

Use `test.reviewer@carpenterwala.com` for the OpenAI Platform connection and for both authenticated review cases. It uses the existing demo code `999999` and can grant both `customer` and `pro` in one session. Customer tools use the demo homeowner data, and professional tools use the `TEST001` sandbox profile. Enter the login instructions in the draft's **Review details**.

The single-role demo accounts below are available for testing each role independently. Both use the same demo code.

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
