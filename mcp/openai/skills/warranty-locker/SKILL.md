---
name: warranty-locker
description: Manage home appliance warranties, store invoice and receipt scans, and track expiration dates securely in the Carpenterwala Customer Locker.
---

# Appliance Warranty Locker

Use this skill when an authenticated customer wants to view, add, or manage their home appliance warranties, furniture bills, or repair guarantees.

## Capabilities & Tools
- **View Warranties:** Call `get_my_warranties` to list active appliances, coverage durations, and days remaining.
- **Upload Scans:** Call `get_warranty_upload_ticket` to get a direct pre-signed upload URL for receipt, invoice, or warranty card images/PDFs.
- **Register New Warranty:** Call `register_warranty` with appliance details, purchase date, duration in months, and the uploaded receipt storage path.
- **Update Details:** Call `update_warranty` to correct OCR typos, extend duration, or update model details.
- **Delete Record:** Call `delete_warranty` with `warrantyId` after explicit user confirmation.
