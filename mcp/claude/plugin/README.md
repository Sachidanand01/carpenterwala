# Carpenterwala

Carpenterwala is a 0% commission home-services marketplace in India. This plugin connects Claude to the Carpenterwala MCP server at `https://carpenterwala.com/api/mcp` so you can:

- Find verified carpenters, painters, electricians, plumbers, AC technicians, masons, welders and other home-service professionals.
- Get standard Bengaluru labor rates and calculate painting, water-leak and electricity estimates.
- Request a callback or book a verified professional, then cancel or reschedule that booking.
- Keep a digital locker of appliance warranties and receipts.
- Onboard new technicians, and let signed-in technicians manage the jobs sent to them.

Payments are never taken through this plugin. Customers pay technicians directly (cash, UPI or bank transfer). Carpenterwala holds no money and charges no fees.

## Sign-in and access

Public tools work without signing in. Customer tools and professional tools need you to sign in with your Carpenterwala account through OAuth 2.1 (email or mobile one-time code). When you sign in, Claude gets access only to your own Carpenterwala data, limited to your role: `customer` (your bookings and warranties) or `pro` (your assigned jobs and profile). You can revoke this at any time by disconnecting the connector in Claude.

## What the tools can do

### Tools that send, publish, delete, or change access

These tools change data or reach other people. Claude should confirm with you before using them.

| Tool | Who | What it does, in plain words |
|---|---|---|
| `create_professional_onboarding_session` | Anyone | **Creates** a pending sign-up for a technician (name, phone, email, trade, city) and returns a private upload link valid for 60 minutes. It does not send SMS or email and does not publish a profile yet. |
| `request_service_callback` | Signed-in customer | **Sends** your name, phone number, area and problem description to Carpenterwala as a verified callback request, so a verified professional can phone you back. |
| `book_service_job` | Signed-in customer | **Sends** a booking with your name, phone, area and job details to verified professionals in that trade, who may call you. |
| `mark_booking_cancelled` | Signed-in customer | **Cancels** one of your bookings (marks it cancelled; the history is kept). Cannot be undone from Claude. |
| `request_booking_reschedule` | Signed-in customer | **Changes** the requested date or time of one of your bookings. |
| `submit_pro_review` | Signed-in customer | **Publishes** a star rating and written review of a professional on their public profile. Reviews cannot be edited afterwards. |
| `register_warranty` | Signed-in customer | **Saves** a new appliance warranty record to your private locker. |
| `update_warranty` | Signed-in customer | **Changes** details of one of your saved warranties. |
| `delete_warranty` | Signed-in customer | **Permanently deletes** one of your warranty records. This cannot be undone. |
| `get_warranty_upload_ticket` | Signed-in customer | **Grants temporary access**: creates a private upload link (valid about 15 minutes) so a receipt photo can be stored in your warranty locker. |
| `update_job_status` | Signed-in professional | **Changes** the status of a job assigned to you (contacted, in progress, completed or cancelled). |
| `set_my_availability` | Signed-in professional | **Changes who can reach you**: turns on or off whether new customer bookings are sent to you. |

No tool makes or accepts payments, sends marketing messages, or changes another person's account.

### Read-only tools

These tools only look up information and change nothing.

| Tool | Who | What it does |
|---|---|---|
| `check_onboarding_status` | Anyone | Shows the progress of a technician sign-up using its `session_token`. |
| `search_verified_pros` | Anyone | Lists verified professionals by trade and area. |
| `get_service_rate_card` | Anyone | Shows standard labor prices. |
| `calculate_service_estimate` | Anyone | Calculates paint, water-leak or electricity estimates. |
| `get_direct_payment_guidance` | Anyone | Explains how payment works (direct to the technician, 0% commission). |
| `get_my_bookings` | Signed-in customer | Lists your bookings. |
| `get_my_warranties` | Signed-in customer | Lists your saved warranties. |
| `ocr_warranty_document` | Signed-in customer | Reads details from a receipt photo you provide (nothing is saved). |
| `get_professional_contact_channel` | Signed-in customer | Shows the phone number of the professional on your booking. |
| `get_my_assigned_jobs` | Signed-in professional | Lists jobs assigned to you. |
| `get_my_pro_dashboard` | Signed-in professional | Shows your profile, rating and availability. |

## Test accounts for reviewers

Sign in with OTP `999999`. These accounts are sandboxed: they only ever reach the demo professional (Vikram Sharma, `TEST001`) and never contact real technicians.

- Customer: `test.customer@carpenterwala.com`
- Professional: `test.pro@carpenterwala.com`

## Links

- Website: https://carpenterwala.com
- Privacy policy: https://carpenterwala.com/privacy
- Terms: https://carpenterwala.com/terms
- Support: contact@carpenterwala.com
