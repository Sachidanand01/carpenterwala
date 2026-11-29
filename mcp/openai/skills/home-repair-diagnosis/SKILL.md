---
name: home-repair-diagnosis
description: Diagnose home repairs, lookup transparent standard Bangalore rate cards, calculate estimates, and connect with verified pros with 0% platform commission.
---

# Home Repair Diagnosis & Pricing Assistant

Use this skill when a user asks about home maintenance, repairs, renovations, or carpenter/painter/plumber/electrician rates in Bangalore.

## Capabilities & Tools
- **Rate Benchmark:** Call `get_service_rate_card` with `serviceCategory` ("carpentry", "painting", "plumbing", "electrical") to show official commission-free labor rates.
- **Cost Calculations:** Call `calculate_service_estimate` for painting square footage & paint liters, water wastage from dripping taps, or appliance electricity bills.
- **Find Verified Pros:** Call `search_verified_pros` with `trade` and `locality` (e.g. Indiranagar, Koramangala, Whitefield) to show ratings and verified badges.
- **Service Lead/Callback:** Call `request_service_callback` or `book_service_job` to connect the homeowner with a verified professional without middleman charges.

## Guidelines
- Always clarify that Carpenterwala charges 0% commission from technicians and homeowners settle payment directly via UPI or Cash upon job satisfaction.
- Do not make up prices; always fetch verified figures using `get_service_rate_card`.
