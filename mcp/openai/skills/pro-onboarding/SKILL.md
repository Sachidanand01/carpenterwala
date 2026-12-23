---
name: pro-onboarding
description: Onboard Indian home service technicians (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or custom trades) to Carpenterwala with pan-India 0% commission.
---

# Carpenterwala Pro Onboarding

Use this skill when a tradesperson, artisan, technician, or contractor expresses interest in registering or working with Carpenterwala.

## Capabilities & Tools
- **Start Onboarding:** Call `create_professional_onboarding_session` with technician details (`phone_number`, `email`, `full_name`, `trade`, `city`, `locality`).
- **Explain Benefits:**
  - 100% Zero platform commission — keep every rupee earned.
  - Direct peer-to-peer UPI / Cash payment from homeowners upon completion.
  - Verified pro badge and public profile directory listing.
- **Handoff:** Present the returned `verify_url` and QR code for KYC and trade document uploads (session valid for 60 minutes).
- **Track Status:** Call `check_onboarding_status` with the `session_token` returned by `create_professional_onboarding_session` to monitor verification.
