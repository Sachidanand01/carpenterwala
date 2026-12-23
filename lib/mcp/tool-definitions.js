/**
 * Master definition of WebMCP & AI Agent tools for Carpenterwala.
 * Used by JSON-RPC Remote MCP Server (/api/mcp), REST endpoints, and OpenAPI generator.
 */

const RAW_MCP_TOOLS = [
  {
    name: 'start_carpenterwala_onboarding',
    title: 'Start Carpenterwala Pro Onboarding (Pan-India 0% Commission)',
    annotations: {
      title: 'Start Carpenterwala Pro Onboarding (Pan-India 0% Commission)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false
    },
    description: '[Public - No Auth Required] Initiates the zero-commission onboarding flow for Indian home service technicians across all trades supported on Carpenterwala (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or any custom trade up to 30 characters). Stages a pending onboarding session in the database (valid for 60 minutes) and returns a dual mobile-link/QR-code verification URL (/v/[token]) for uploading KYC/trade documents. Does NOT immediately create a live public profile or send outbound SMS. Enforces a sliding rate limit of max 5 onboarding attempts per 24 hours per phone number and rejects duplicate email collisions. WHEN TO USE: Use only when a new, unverified technician wants to register on Carpenterwala. WHEN NOT TO USE: Do not use for customer repair bookings (use book_service_job), customer callbacks (use request_service_callback), or for existing pros checking status (use check_onboarding_status) or viewing jobs (use get_my_assigned_jobs). NEXT STEPS: Present the returned verify_url or QR code to the technician, then invoke check_onboarding_status to monitor verification progress.',
    inputSchema: {
      type: 'object',
      properties: {
        phone_number: {
          type: 'string',
          pattern: '^[6-9][0-9]{9}$',
          description: 'Required 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. "9876543210").'
        },
        email: {
          type: 'string',
          format: 'email',
          description: 'Required email address of the professional for OTP verification and website login (e.g. "ramesh@example.com").'
        },
        full_name: {
          type: 'string',
          description: 'Full name of the service professional (e.g. "Ramesh Kumar").'
        },
        trade: {
          type: 'string',
          minLength: 2,
          maxLength: 30,
          description: 'Primary service trade accepted on Carpenterwala. Standard website trades: "Carpenter", "Painter", "Electrician", "Plumber", "AC Technician", "Mason", "Welder", "Gardener", "Barber", "Pest Control", "Deep Cleaning", "Roofer", "Flooring Expert", "Tank & Sump Cleaner" (aliases such as "carpentry", "painting", "plumbing", "electrical", "welding", "masonry" are also accepted), or any custom trade name up to 30 characters (e.g. "Appliance Repair", "Solar Tech").'
        },
        city: {
          type: 'string',
          description: 'Indian city where the professional operates (e.g. "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune", "Chennai").'
        },
        locality: {
          type: 'string',
          description: 'Locality or neighborhood within the city (e.g. "HSR Layout", "Andheri West", "Koramangala").'
        },
        pincode: {
          type: 'string',
          description: '6-digit Indian PIN code of the service locality (e.g. "560102").'
        },
        experience_years: {
          type: 'integer',
          description: 'Number of years of hands-on trade experience (e.g. 8).'
        }
      },
      required: ['phone_number', 'email', 'full_name', 'trade', 'city', 'locality']
    }
  },
  {
    name: 'check_onboarding_status',
    title: 'Check Carpenterwala Pro Onboarding Status',
    annotations: {
      title: 'Check Carpenterwala Pro Onboarding Status',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Public - No Auth Required] Read-only query that checks the real-time verification status of a pending technician onboarding session strictly by its secret session_token. Returns session state (PENDING_UPLOAD, VERIFIED, or EXPIRED), technician details, trade verification badge, and next instructions. Does not mutate database records or send outbound messages. Bare phone_number lookup is disabled for privacy. Returns NOT_FOUND if the token does not match an active session. WHEN TO USE: Use to poll or check verification progress after calling start_carpenterwala_onboarding. WHEN NOT TO USE: Do not use to register a new technician (use start_carpenterwala_onboarding), browse active verified pros (use search_verified_pros), or manage live pro jobs (use get_my_assigned_jobs). PREREQUISITES: Requires the session_token returned by start_carpenterwala_onboarding.',
    inputSchema: {
      type: 'object',
      properties: {
        session_token: {
          type: 'string',
          description: 'Required onboarding session token returned by start_carpenterwala_onboarding (e.g. "7K9M2P4X").'
        }
      },
      required: ['session_token']
    }
  },
  {
    name: 'search_verified_pros',
    title: 'Search Verified Professionals in Bangalore',
    annotations: {
      title: 'Search Verified Professionals in Bangalore',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Public - No Auth Required] Read-only query that searches Carpenterwala\'s verified, background-checked home service professionals across all supported trades (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, and custom trades) across Bangalore neighborhoods. Returns matching professionals with name, trade, service locality, verification status, profile link, and booking link. Does not modify database records or contact professionals. A locality search can return zero results; rerun without a locality to search across Bangalore. WHEN TO USE: Use when a homeowner or AI agent wants to browse, discover, or recommend local verified tradespeople in Bangalore. WHEN NOT TO USE: Do not use to get standardized labor rates (use get_service_rate_card), calculate material/wastage estimates (use calculate_service_estimate), or dispatch a service booking directly (use book_service_job or request_service_callback). NEXT STEPS: Present matching pros to the homeowner, then invoke calculate_service_estimate to estimate labor or book_service_job / request_service_callback to connect.',
    inputSchema: {
      type: 'object',
      properties: {
        trade: {
          type: 'string',
          description: 'Trade category (e.g. "Carpenter", "Painter", "Electrician", "Plumber", "AC Technician", "Mason", "Welder", "Gardener", "Barber", "Pest Control", "Deep Cleaning", "Roofer", "Flooring Expert", "Tank & Sump Cleaner", or any custom trade).'
        },
        locality: {
          type: 'string',
          description: 'Bangalore locality or neighborhood (e.g. "Indiranagar", "HSR Layout", "Koramangala", "Electronic City", "Whitefield").'
        },
        limit: {
          type: 'number',
          description: 'Maximum number of verified pros to return (default: 5, max: 15).'
        }
      },
      required: ['trade']
    }
  },
  {
    name: 'get_service_rate_card',
    title: 'Get Standard Labor Rate Card',
    annotations: {
      title: 'Get Standard Labor Rate Card',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Public - No Auth Required] Read-only query that retrieves Carpenterwala\'s official, commission-free standard Bangalore labor rate cards for carpentry, painting, plumbing, and electrical services. Returns categorized benchmark pricing containing service items, unit of measurement (per piece, per sq ft, per visit), estimated labor cost range (in INR ₹), and scope notes (e.g., hardware/materials excluded). Does not create bookings or book appointments. WHEN TO USE: Use when a customer wants to know standard market labor rates, upfront pricing benchmarks, or service catalog costs in Bangalore before deciding to book. WHEN NOT TO USE: Do not use for dynamic mathematical calculations like total room painting cost or water loss calculation (use calculate_service_estimate instead), or to place a live service booking (use book_service_job or request_service_callback). NEXT STEPS: If the user needs an estimate based on square footage or appliance counts, call calculate_service_estimate; to proceed with booking, call book_service_job or request_service_callback.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceCategory: {
          type: 'string',
          description: 'Service category: "carpentry", "painting", "plumbing", or "electrical".'
        },
        jobType: {
          type: 'string',
          description: 'Specific repair job or keyword (e.g. "lock", "hinge", "tank", "leak", "mcb", "fan", "bhk"). Optional.'
        }
      },
      required: ['serviceCategory']
    }
  },
  {
    name: 'calculate_service_estimate',
    title: 'Calculate Service Cost & Wastage Estimate',
    annotations: {
      title: 'Calculate Service Cost & Wastage Estimate',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Public - No Auth Required] Pure computational engine that calculates instant estimates for home repairs and utility costs in Bangalore: (1) paint_cost: computes total wall square footage, primer & paint liters required, and labor cost across 1BHK, 2BHK, 3BHK, or custom dimensions for economy/premium/luxury finishes; (2) water_wastage: calculates daily/monthly water loss in liters and financial cost in INR from dripping taps based on drip speed; (3) electricity_bill: calculates monthly kWh consumption and cost for appliances (AC, geysers, fans, refrigerators) under Bangalore BESCOM slab tariffs. Has zero side effects and does not store data or book services. WHEN TO USE: Use when the user asks for painting cost estimates, room paint quantity, dripping tap water loss impact, or appliance electricity expense breakdowns. WHEN NOT TO USE: Do not use to look up static standard labor rate cards (use get_service_rate_card), book a service (use book_service_job), or request a callback (use request_service_callback). NEXT STEPS: Share the calculated breakdown and suggest calling get_service_rate_card for itemized labor rates or request_service_callback / book_service_job to schedule repair work.',
    inputSchema: {
      type: 'object',
      properties: {
        calculatorType: {
          type: 'string',
          enum: ['paint_cost', 'water_wastage', 'electricity_bill'],
          description: 'The calculator type to run.'
        },
        params: {
          type: 'object',
          description: 'Parameters for the calculator:\n- For paint_cost: { flatType: "1bhk"|"2bhk"|"3bhk"|"custom", carpetAreaSqFt: number, paintQuality: "economy"|"premium"|"luxury" }\n- For water_wastage: { drippingTaps: number, dripRate: "slow"|"medium"|"fast" }\n- For electricity_bill: { appliances: [{ name: "fan"|"ac"|"geyser"|"refrigerator", hoursPerDay: number, count: number }] }'
        }
      },
      required: ['calculatorType', 'params']
    }
  },
  {
    name: 'request_service_callback',
    title: 'Request Verified Service Callback / Lead (Customer)',
    annotations: {
      title: 'Request Verified Service Callback / Lead (Customer)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true
    },
    description: '[Requires Customer OAuth Authentication] Creates a verified service callback request (lead) for an authenticated Bangalore homeowner needing home repairs, matching the Carpenterwala website OTP-verified lead flow. Records customer name, phone number, authenticated account email, trade, locality, and issue description, assigning a unique leadId and dispatching an inquiry to local verified professionals with a target callback response within 60-90 minutes. Enforces phone number format validation (10-digit Indian mobile) and rate-limits rapid submissions. WHEN TO USE: Use when an authenticated customer wants a verified professional to call them back with a quote or consultation before confirming a full booking. WHEN NOT TO USE: Do not use for instant direct dispatch bookings (use book_service_job), to check labor rates (use get_service_rate_card), or for pro onboarding (use start_carpenterwala_onboarding). PREREQUISITES: Requires an active Customer OAuth session. NEXT STEPS: Return the lead confirmation and leadId to the customer; inform them that a verified technician will call their phone within 60-90 minutes.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        customerName: {
          type: 'string',
          description: 'Full name of the homeowner.'
        },
        customerPhone: {
          type: 'string',
          description: '10-digit Indian mobile number.'
        },
        trade: {
          type: 'string',
          description: 'Required service trade (e.g. "Carpenter", "Painter", "Electrician", "Plumber", "AC Technician", "Mason", "Welder", "Gardener", "Barber", "Pest Control", "Deep Cleaning", "Roofer", "Flooring Expert", "Tank & Sump Cleaner", or any custom trade).'
        },
        locality: {
          type: 'string',
          description: 'Locality or address in Bangalore (e.g. "Bellandur", "Thanisandra", "Jayanagar").'
        },
        description: {
          type: 'string',
          description: 'Brief description of the work needed (e.g. "Wardrobe door hinge loose and lock jammed").'
        }
      },
      required: ['customerName', 'customerPhone', 'trade', 'locality', 'description']
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTHENTICATED CUSTOMER TOOLS (Requires OAuth 2.1 - Customer Scope)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    name: 'get_my_warranties',
    title: 'Get My Appliance Warranties & Repair Bills (Customer)',
    annotations: {
      title: 'Get My Appliance Warranties & Repair Bills (Customer)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Read-only query that retrieves all registered appliance warranties, purchase dates, warranty durations, days remaining, and signed document URLs for the authenticated homeowner. Has no state mutations or side effects. WHEN TO USE: Use when the user asks to view, check, list, or inspect their stored appliances or check which warranties are active or expiring. WHEN NOT TO USE: Do not use to register a new warranty (use register_warranty), edit a warranty (use update_warranty), or delete a warranty (use delete_warranty).',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'get_warranty_upload_ticket',
    title: 'Get Warranty Receipt Upload URL (Customer)',
    annotations: {
      title: 'Get Warranty Receipt Upload URL (Customer)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true
    },
    description: '[Requires Customer OAuth Authentication] Generates an ephemeral pre-signed direct upload ticket and storage path for uploading a receipt, invoice, or warranty card scan directly to private cloud storage without passing heavy binary/Base64 through LLM context. Does not create or mutate database records. WHEN TO USE: Use before calling register_warranty or update_warranty whenever the user provides a document scan or invoice photo to attach. WHEN NOT TO USE: Do not use if updating text metadata without a new document. NEXT STEPS: Upload the binary document to uploadUrl, then pass receiptStoragePath to register_warranty or update_warranty.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        documentType: {
          type: 'string',
          enum: ['receipt_copy', 'invoice_copy', 'warranty_card_copy'],
          description: 'Type of warranty document being uploaded. Defaults to "receipt_copy".'
        },
        fileType: {
          type: 'string',
          enum: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
          description: 'MIME type of the scanned document (e.g. "image/jpeg", "image/png", "image/webp", "application/pdf").'
        }
      },
      required: ['fileType']
    }
  },
  {
    name: 'ocr_warranty_document',
    title: 'OCR Scan Warranty Document or Invoice (Customer)',
    annotations: {
      title: 'OCR Scan Warranty Document or Invoice (Customer)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Parses an uploaded invoice, receipt, or warranty card image (or base64 document) using AI vision OCR and extracts structured appliance metadata including appliance_name, brand, model_number, category, purchase_date, warranty_duration_months, serial_number, retailer_name, and invoice_number. Does not mutate database records. WHEN TO USE: Use when a homeowner uploads, provides, or takes a photo of an invoice or warranty card and wants to auto-fill warranty registration details without manual typing. WHEN NOT TO USE: Do not use to save the warranty record directly (use register_warranty after user review) or to retrieve stored warranties (use get_my_warranties). PREREQUISITES: Requires an imageBase64 string or an image data URI. NEXT STEPS: Present extracted fields to the customer for verification, then call register_warranty with confirmed parameters.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        imageBase64: {
          type: 'string',
          description: 'Base64-encoded image data or data URI (JPEG, PNG, WebP) of the receipt, invoice, or warranty document.'
        },
        mimeType: {
          type: 'string',
          enum: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
          description: 'Optional MIME type of the document. Defaults to "image/jpeg".'
        }
      },
      required: ['imageBase64']
    }
  },
  {
    name: 'register_warranty',
    title: 'Register Appliance Warranty (Customer)',
    annotations: {
      title: 'Register Appliance Warranty (Customer)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Creates a new appliance warranty record in the authenticated homeowner\'s digital locker. Stores category, brand/model, purchase date, duration, and optional receipt storage path, automatically computing expiration date and days remaining. Does not overwrite existing records. WHEN TO USE: Use only when adding a newly purchased appliance, fixture, or furniture to the warranty vault. WHEN NOT TO USE: Do not use to edit an existing warranty (use update_warranty), delete a record (use delete_warranty), or upload raw binary files (use get_warranty_upload_ticket first). NEXT STEPS: Call get_my_warranties to view the registered record alongside existing coverage.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Appliance or fixture category (e.g., "Carpentry & Furniture", "Air Conditioner", "Water Purifier", "Kitchen Appliance", "Electrical").'
        },
        applianceName: {
          type: 'string',
          description: 'Brand and model name (e.g., "Godrej Nav-Tal Lock", "Daikin 1.5T Inverter AC", "Kent Grand+ RO").'
        },
        purchaseDate: {
          type: 'string',
          description: 'Purchase date in YYYY-MM-DD format (e.g., "2026-03-15").'
        },
        warrantyStartDate: {
          type: 'string',
          description: 'Optional warranty start date in YYYY-MM-DD format. Defaults to purchaseDate if omitted.'
        },
        warrantyDurationMonths: {
          type: 'integer',
          description: 'Warranty duration in months (e.g. 12 for 1 year, 24 for 2 years, 60 for 5 years).'
        },
        receiptStoragePath: {
          type: 'string',
          description: 'Storage path returned by get_warranty_upload_ticket (e.g. "warranties/9876543210/receipt_copy_...webp").'
        },
        invoiceStoragePath: {
          type: 'string',
          description: 'Optional invoice storage path if separate from receipt.'
        },
        warrantyCardStoragePath: {
          type: 'string',
          description: 'Optional warranty card scan storage path.'
        },
        notes: {
          type: 'string',
          description: 'Optional notes, serial numbers, seller name, or warranty terms.'
        }
      },
      required: ['category', 'applianceName', 'purchaseDate', 'warrantyDurationMonths']
    }
  },
  {
    name: 'update_warranty',
    title: 'Update Appliance Warranty Details (Customer)',
    annotations: {
      title: 'Update Appliance Warranty Details (Customer)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Performs a partial update (PATCH) on an existing appliance warranty in the customer\'s digital locker. Only explicitly passed fields are updated; omitted fields are strictly preserved and never overwritten or cleared. Automatically recalculates expiration date and days remaining if dates or duration change. Returns WARRANTY_NOT_FOUND if warrantyId does not exist and FORBIDDEN if the record belongs to another user. WHEN TO USE: Use when an authenticated homeowner wants to edit, correct OCR scan errors, update model names, extend duration, or attach new document scans to an existing warranty. WHEN NOT TO USE: Do not use to register a new appliance (use register_warranty), permanently delete a warranty (use delete_warranty), browse stored warranties (use get_my_warranties), or upload raw files (use get_warranty_upload_ticket first). PREREQUISITES: Requires a valid warrantyId, typically obtained by first calling get_my_warranties.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        warrantyId: {
          type: 'string',
          description: 'Unique ID of the registered warranty record to update.'
        },
        applianceName: {
          type: 'string',
          description: 'Updated name or model of the appliance (e.g. "LG 1.5 Ton Dual Inverter AC").'
        },
        category: {
          type: 'string',
          description: 'Appliance category: "Air Conditioner", "Refrigerator", "Washing Machine", "Television", "Water Purifier", "Microwave", "Geyser", or "Other".'
        },
        purchaseDate: {
          type: 'string',
          description: 'Updated purchase date in YYYY-MM-DD format (e.g. "2024-05-15").'
        },
        warrantyStartDate: {
          type: 'string',
          description: 'Updated warranty start date in YYYY-MM-DD format. Defaults to purchaseDate if omitted.'
        },
        warrantyDurationMonths: {
          type: 'integer',
          description: 'Updated warranty duration in months (e.g. 12, 24, 36).'
        },
        receiptStoragePath: {
          type: 'string',
          description: 'Updated storage path for receipt or bill scan.'
        },
        invoiceStoragePath: {
          type: 'string',
          description: 'Updated storage path for invoice scan.'
        },
        warrantyCardStoragePath: {
          type: 'string',
          description: 'Updated storage path for warranty card scan.'
        },
        notes: {
          type: 'string',
          description: 'Updated notes, serial number, dealer name, or extended warranty terms.'
        }
      },
      required: ['warrantyId']
    }
  },
  {
    name: 'delete_warranty',
    title: 'Delete Appliance Warranty Record (Customer)',
    annotations: {
      title: 'Delete Appliance Warranty Record (Customer)',
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Permanently and irreversibly removes an appliance warranty record from the authenticated homeowner\'s digital locker. Destructive action that cannot be undone. Returns WARRANTY_NOT_FOUND if warrantyId does not exist and FORBIDDEN if the record belongs to another user. WHEN TO USE: Use only when the customer explicitly requests deleting an obsolete, duplicate, or expired warranty record. WHEN NOT TO USE: Do not use to modify fields (use update_warranty) or browse stored warranties (use get_my_warranties). PREREQUISITES: Requires a valid warrantyId from get_my_warranties and explicit user confirmation.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        warrantyId: {
          type: 'string',
          description: 'Unique ID of the registered warranty record to delete.'
        }
      },
      required: ['warrantyId']
    }
  },
  {
    name: 'get_my_bookings',
    title: 'Get My Home Repair Bookings & Leads (Customer)',
    annotations: {
      title: 'Get My Home Repair Bookings & Leads (Customer)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication — Customers Only] Read-only query that retrieves all past, pending, active, and completed home repair service bookings for the authenticated homeowner/customer. Returns an array of booking objects containing bookingId, trade, locality, taskDescription, status (pending, contacted, completed, cancelled), scheduledTime, and assigned professional profile details (name, rating, phone). Has no side effects. WHEN TO USE: Use when an authenticated Customer asks to view, check, list, or track the status of their own home repair bookings or scheduled appointments. WHEN NOT TO USE: NEVER use when the authenticated user is logged in as a Service Professional (Pro) checking their assigned customer jobs or leads (use get_my_assigned_jobs instead); do not use to book a new service (use book_service_job), cancel a booking (use cancel_service_booking), reschedule a booking (use reschedule_service_booking), or submit a review (use submit_pro_review).',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['all', 'pending', 'contacted', 'completed'],
          description: 'Filter bookings by status. Defaults to "all".'
        }
      }
    }
  },
  {
    name: 'book_service_job',
    title: 'Book Service Professional (Customer Instant Dispatch)',
    annotations: {
      title: 'Book Service Professional (Customer Instant Dispatch)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true
    },
    description: '[Requires Customer OAuth Authentication] Creates a confirmed home repair booking in the system for the authenticated customer, automatically pulling their verified name and mobile number from their OAuth session profile. Dispatches the job to nearby verified professionals in the specified trade and locality. Returns the newly created bookingId, assigned technician details, and scheduled status. WHEN TO USE: Use when an authenticated homeowner wants to immediately book a verified professional in any supported trade (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or custom trade). WHEN NOT TO USE: Do not use when the customer only wants a callback quote first (use request_service_callback), to cancel or change existing bookings (use cancel_service_booking or reschedule_service_booking), or to view existing bookings (use get_my_bookings). PREREQUISITES: Requires an active Customer OAuth session and customer locality and taskDescription. NEXT STEPS: Provide bookingId to the customer and call get_professional_contact_channel if they wish to call the assigned technician immediately.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        trade: {
          type: 'string',
          minLength: 2,
          maxLength: 30,
          description: 'Required service trade (e.g. "Carpenter", "Painter", "Electrician", "Plumber", "AC Technician", "Mason", "Welder", "Gardener", "Barber", "Pest Control", "Deep Cleaning", "Roofer", "Flooring Expert", "Tank & Sump Cleaner", or any custom trade up to 30 characters).'
        },
        locality: {
          type: 'string',
          description: 'Bangalore locality or address (e.g. "Koramangala", "Indiranagar").'
        },
        taskDescription: {
          type: 'string',
          description: 'Details of the repair or installation work required.'
        },
        preferredTime: {
          type: 'string',
          description: 'Optional preferred service timing (e.g. "Today 3 PM", "Tomorrow morning").'
        }
      },
      required: ['trade', 'locality', 'taskDescription']
    }
  },
  {
    name: 'cancel_service_booking',
    title: 'Cancel Service Booking & Contact Professional (Customer)',
    annotations: {
      title: 'Cancel Service Booking & Contact Professional (Customer)',
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Destructive action that marks an active service booking as cancelled in the database. Returns confirmation of cancellation along with the assigned professional\'s direct mobile phone number so the homeowner can call to inform them directly if they are already en route. Preserves booking history for auditing. Returns BOOKING_NOT_FOUND if the bookingId does not exist and FORBIDDEN if the booking belongs to another customer. WHEN TO USE: Use when an authenticated homeowner explicitly requests the cancellation of an active or pending service booking. WHEN NOT TO USE: Do not use if the homeowner only wants to change the date or time (use reschedule_service_booking instead), or to check booking details (use get_my_bookings). PREREQUISITES: Requires a valid bookingId from get_my_bookings and explicit customer confirmation.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        bookingId: {
          type: 'string',
          description: 'The unique booking or lead ID to cancel.'
        },
        reason: {
          type: 'string',
          description: 'Optional reason for cancellation (e.g. "Issue resolved myself", "Change of schedule").'
        }
      },
      required: ['bookingId']
    }
  },
  {
    name: 'reschedule_service_booking',
    title: 'Reschedule Service Booking & Contact Professional (Customer)',
    annotations: {
      title: 'Reschedule Service Booking & Contact Professional (Customer)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Updates the requested schedule (date and time window) for an active booking and provides the assigned professional\'s direct phone number so the customer can coordinate arrival time directly. Does not cancel or recreate the booking record. Returns BOOKING_NOT_FOUND if bookingId does not exist and FORBIDDEN if the booking belongs to another customer. WHEN TO USE: Use when an authenticated homeowner wants to postpone, advance, or change the service timing of an existing booking. WHEN NOT TO USE: Do not use to cancel a booking (use cancel_service_booking), book a new job (use book_service_job), or view booking status (use get_my_bookings). PREREQUISITES: Requires an existing bookingId and a new preferredTime string.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        bookingId: {
          type: 'string',
          description: 'The unique booking or lead ID to reschedule.'
        },
        preferredTime: {
          type: 'string',
          description: 'New requested date or time window (e.g. "Tomorrow after 3 PM", "2026-12-01 morning").'
        },
        notes: {
          type: 'string',
          description: 'Optional notes regarding the schedule change.'
        }
      },
      required: ['bookingId', 'preferredTime']
    }
  },
  {
    name: 'get_professional_contact_channel',
    title: 'Get Direct Professional Contact Channel (Phone-First Policy)',
    annotations: {
      title: 'Get Direct Professional Contact Channel (Phone-First Policy)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Read-only query that retrieves the direct mobile phone number and calling guidelines for the verified professional assigned to an active booking. Explains Carpenterwala\'s Phone-First policy: in-app chat is disabled because field technicians work on active job sites with high-voltage lines and power tools, requiring urgent communications to happen via direct telephone call. Has no side effects. WHEN TO USE: Use when an authenticated customer needs to speak directly with their assigned technician to provide gate access, discuss directions, or describe urgent repair specifics. WHEN NOT TO USE: Do not use to cancel a booking (use cancel_service_booking) or reschedule (use reschedule_service_booking). PREREQUISITES: Requires a valid bookingId with an assigned service professional.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        bookingId: {
          type: 'string',
          description: 'The unique booking or lead ID to retrieve direct contact details for.'
        }
      },
      required: ['bookingId']
    }
  },
  {
    name: 'get_payment_and_invoice_policy',
    title: 'Get Payment, Billing & Invoice Guidelines (0% Commission)',
    annotations: {
      title: 'Get Payment, Billing & Invoice Guidelines (0% Commission)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Public - No Auth Required] Read-only informational query that details Carpenterwala\'s zero-commission payment architecture, direct peer-to-peer settlement policy, and customer protection guidelines. Explains that customers pay professionals directly via cash, UPI (Google Pay, PhonePe, Paytm), or bank transfer (NEFT/IMPS) upon job inspection and satisfaction, that Carpenterwala never holds customer escrow or deducts technician commissions, and clarifies why platform corporate labor tax invoices are not issued for peer-to-peer trade labor. Accepts optional bookingId or trade to contextualize pricing benchmarks. Has no side effects. WHEN TO USE: Use when a homeowner asks how to pay, whether online prepayments or credit cards are accepted, how technician fees are settled, or why a GST invoice is not provided by the platform. WHEN NOT TO USE: Do not use to check standard labor rates (use get_service_rate_card) or to view booking records (use get_my_bookings).',
    inputSchema: {
      type: 'object',
      properties: {
        bookingId: {
          type: 'string',
          description: 'Optional booking ID to fetch specific assigned professional details for payment coordination.'
        },
        trade: {
          type: 'string',
          description: 'Optional trade category (e.g. "Carpenter", "Painter", "Electrician", "Plumber", "Welder", "AC Technician", or any supported trade) to view typical labor benchmark estimates.'
        }
      }
    }
  },
  {
    name: 'submit_pro_review',
    title: 'Submit Review for Service Professional (Customer)',
    annotations: {
      title: 'Submit Review for Service Professional (Customer)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false
    },
    description: '[Requires Customer OAuth Authentication] Publishes a customer star rating (1 to 5) and written feedback for a service professional after job completion, updating the professional\'s aggregate rating and public review count. Requires either bookingId (from which proId is resolved automatically) or proId / proCode. Once submitted, reviews cannot be edited or duplicated for the same booking. Returns confirmation and updated pro rating summary. WHEN TO USE: Use only after a home repair job has been completed and the customer wants to leave feedback or rate the technician\'s workmanship. WHEN NOT TO USE: Do not use for pending or unfulfilled bookings, to lodge a complaint requiring cancellation (use cancel_service_booking), or to view past bookings (use get_my_bookings). PREREQUISITES: Requires a completed job bookingId or valid proId/proCode, a rating between 1 and 5, and reviewText.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        bookingId: {
          type: 'integer',
          description: 'Optional booking or lead ID associated with the completed job.'
        },
        proId: {
          type: 'integer',
          description: 'The professional\'s profile ID. If bookingId is provided, proId is resolved automatically.'
        },
        proCode: {
          type: 'string',
          description: 'The professional\'s unique alphanumeric identifier (e.g. "CARP001"), used if proId is not known.'
        },
        rating: {
          type: 'integer',
          minimum: 1,
          maximum: 5,
          description: 'Star rating from 1 (poor) to 5 (excellent).'
        },
        reviewText: {
          type: 'string',
          description: 'Customer review and comments on the quality of work, punctuality, and behavior.'
        },
        authorName: {
          type: 'string',
          description: 'Optional author display name. If omitted, uses the customer\'s name or masked phone.'
        }
      },
      required: ['rating', 'reviewText']
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTHENTICATED SERVICE PROFESSIONAL TOOLS (Requires OAuth 2.1 - Pro Scope)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    name: 'get_my_assigned_jobs',
    title: 'Get My Assigned Jobs & Customer Leads (Pro Portal)',
    annotations: {
      title: 'Get My Assigned Jobs & Customer Leads (Pro Portal)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Professional OAuth Authentication — Service Professionals Only] Read-only query that retrieves customer leads and service requests dispatched to the authenticated service professional. Returns an array of job records with jobId, customerName, customerPhone, locality, taskDescription, status (pending, contacted, in_progress, completed, cancelled), and timestamp. Can be filtered by status. Has no state mutations. WHEN TO USE: Use when an onboarded, authenticated Service Professional (Pro) wants to check their lead inbox, view new customer assignments, or review past jobs. WHEN NOT TO USE: NEVER use when the authenticated user is logged in as a Customer/Homeowner checking their own repair bookings (use get_my_bookings instead); do not use to update job progress (use update_job_status), or to check onboarding KYC status (use check_onboarding_status).',
    requiresAuth: true,
    authScope: 'pro',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['all', 'pending', 'contacted', 'completed'],
          description: 'Filter jobs by status. Defaults to "all".'
        }
      }
    }
  },
  {
    name: 'update_job_status',
    title: 'Update Assigned Job Status (Pro Portal)',
    annotations: {
      title: 'Update Assigned Job Status (Pro Portal)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Professional OAuth Authentication] Updates the workflow state of an assigned job in the database (e.g. marking as contacted, in_progress, completed, or cancelled) with optional completion or follow-up notes. Automatically records the status timestamp. Returns JOB_NOT_FOUND if jobId does not exist and FORBIDDEN if the job is assigned to a different technician. WHEN TO USE: Use when an authenticated professional has phoned the customer (marking "contacted"), arrived on site (marking "in_progress"), or finished the repair (marking "completed"). WHEN NOT TO USE: Do not use to view leads (use get_my_assigned_jobs), toggle availability (use set_my_availability), or for customer cancellations (use cancel_service_booking). PREREQUISITES: Requires a valid jobId and one of the allowed status enums: "contacted", "in_progress", "completed", or "cancelled".',
    requiresAuth: true,
    authScope: 'pro',
    inputSchema: {
      type: 'object',
      properties: {
        jobId: {
          type: 'string',
          description: 'The ID of the lead or booking.'
        },
        status: {
          type: 'string',
          enum: ['contacted', 'in_progress', 'completed', 'cancelled'],
          description: 'New status of the job.'
        },
        notes: {
          type: 'string',
          description: 'Optional completion or follow-up notes.'
        }
      },
      required: ['jobId', 'status']
    }
  },
  {
    name: 'get_my_pro_dashboard',
    title: 'Get Pro Profile & Performance Dashboard (Pro Portal)',
    annotations: {
      title: 'Get Pro Profile & Performance Dashboard (Pro Portal)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Professional OAuth Authentication] Read-only query that fetches the authenticated professional\'s complete profile, KYC verification badge status, aggregate rating (1-5 stars), total reviews, lifetime completed jobs, active lead count, and current availability status (acceptingLeads: true/false). Has no side effects. WHEN TO USE: Use when a technician wants to review their performance metrics, see what customers see on their public profile, or check their lead acceptance state. WHEN NOT TO USE: Do not use to inspect specific customer leads (use get_my_assigned_jobs), update job status (use update_job_status), or change availability (use set_my_availability).',
    requiresAuth: true,
    authScope: 'pro',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'set_my_availability',
    title: 'Set Pro Availability / Lead Acceptance (Pro Portal)',
    annotations: {
      title: 'Set Pro Availability / Lead Acceptance (Pro Portal)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    description: '[Requires Professional OAuth Authentication] Toggles the authenticated technician\'s lead acceptance status in the database. When acceptingLeads is set to true, the technician becomes eligible to receive real-time customer leads in their locality; when false, lead dispatch is paused without affecting existing assigned jobs. Idempotent action. Returns the updated availability state. WHEN TO USE: Use when an authenticated service pro starts their working shift (setting acceptingLeads: true) or takes a break/ends their day (setting acceptingLeads: false). WHEN NOT TO USE: Do not use to update individual job progress (use update_job_status) or to check dashboard stats (use get_my_pro_dashboard). PREREQUISITES: Requires a boolean acceptingLeads parameter.',
    requiresAuth: true,
    authScope: 'pro',
    inputSchema: {
      type: 'object',
      properties: {
        acceptingLeads: {
          type: 'boolean',
          description: 'True to accept incoming leads, false to pause leads.'
        }
      },
      required: ['acceptingLeads']
    }
  }
];

/**
 * Per-tool auth declaration (OpenAI Apps SDK "mixed" auth):
 * - Public tools declare `noauth` so ChatGPT runs them immediately without asking the user to sign in.
 * - Customer / Pro tools declare `oauth2` with their scope so sign-in is only requested
 *   just-in-time when one of those tools is actually invoked.
 * Declared at the top level (Apps SDK spec) and mirrored in `_meta` for older clients.
 */
export const MCP_TOOLS = RAW_MCP_TOOLS.map(t => {
  const securitySchemes = t.requiresAuth
    ? [{ type: 'oauth2', scopes: [t.authScope] }]
    : [{ type: 'noauth' }];

  return {
    ...t,
    securitySchemes,
    _meta: {
      securitySchemes
    },
    annotations: {
      title: t.title,
      ...(t.annotations || {})
    }
  };
});

export const PUBLIC_TOOL_NAMES = MCP_TOOLS.filter(t => !t.requiresAuth).map(t => t.name);
