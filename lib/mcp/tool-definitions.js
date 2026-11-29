/**
 * Master definition of WebMCP & AI Agent tools for Carpenterwala.
 * Used by JSON-RPC Remote MCP Server (/api/mcp), REST endpoints, and OpenAPI generator.
 */

const RAW_MCP_TOOLS = [
  {
    name: 'start_carpenterwala_onboarding',
    title: 'Start Carpenterwala Pro Onboarding (Pan-India 0% Commission)',
    description: 'Initiates the zero-commission onboarding flow for Indian home service technicians (carpenters, painters, plumbers, electricians). Stages a pending onboarding session in the database (valid for 60 minutes) and returns a dual mobile-link/QR-code verification URL (/v/[token]) for uploading KYC/trade documents. Does NOT immediately create a live public profile or send outbound SMS. Enforces a sliding rate limit of max 5 onboarding attempts per 24 hours per phone number and rejects duplicate email collisions. WHEN TO USE: Use only when a new, unverified technician wants to register on Carpenterwala. WHEN NOT TO USE: Do not use for customer repair bookings (use book_service_job), customer callbacks (use request_service_callback), or for existing pros checking status (use check_onboarding_status) or viewing jobs (use get_my_assigned_jobs). NEXT STEPS: Present the returned verify_url or QR code to the technician, then invoke check_onboarding_status to monitor verification progress.',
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
          enum: ['carpentry', 'painting', 'plumbing', 'electrical'],
          description: 'Primary service trade: "carpentry", "painting", "plumbing", or "electrical".'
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
    description: 'Polls the current onboarding session status (PENDING_UPLOAD, VERIFIED, or EXPIRED) by session_token or 10-digit Indian phone_number, and welcomes the professional once their profile is VERIFIED.',
    inputSchema: {
      type: 'object',
      properties: {
        session_token: {
          type: 'string',
          description: 'Short onboarding session token returned by start_carpenterwala_onboarding (e.g. "7K9M2P4X"). Optional if phone_number is provided.'
        },
        phone_number: {
          type: 'string',
          description: '10-digit Indian mobile number of the service professional (e.g. "9876543210"). Optional if session_token is provided.'
        }
      },
      required: []
    }
  },
  {
    name: 'search_verified_pros',
    title: 'Search Verified Professionals in Bangalore',
    description: 'Find verified, background-checked carpenters, painters, plumbers, or electricians across Bangalore neighborhoods with ratings, verified badges, and direct zero-commission profiles.',
    inputSchema: {
      type: 'object',
      properties: {
        trade: {
          type: 'string',
          description: 'Trade category: "carpentry", "painting", "plumbing", or "electrical".'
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
    description: 'Fetch transparent, standard Bangalore labor rate cards for carpentry, painting, plumbing, and electrical services with 0% platform commission guarantees.',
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
    description: 'Calculates instant estimates for painting square footage & paint liters, dripping tap water loss (litres & rupees), or home appliance electrical bill wastage in Bangalore.',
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
    title: 'Request Verified Service Callback / Lead',
    description: 'Submit a service lead for a Bangalore homeowner needing a carpenter, painter, plumber, or electrician. Directly dispatches the job inquiry to nearby verified professionals with 60-90 min response time.',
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
          description: 'Required service trade: "carpentry", "painting", "plumbing", "electrical".'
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
    description: '[Requires OAuth Authentication] Retrieves all registered appliance warranties, bills, and expiry dates for the authenticated homeowner.',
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
    description: '[Requires OAuth Authentication] Generates a secure pre-signed direct upload ticket for attaching a receipt, bill, or warranty card scan to your digital warranty locker without passing heavy Base64 data.',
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
    name: 'register_warranty',
    title: 'Register Appliance Warranty (Customer)',
    description: '[Requires OAuth Authentication] Registers a new appliance warranty in the customer\'s Carpenterwala digital vault with extracted bill details and storage path.',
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
    description: '[Requires OAuth Authentication] Updates or corrects appliance warranty information (e.g. correcting OCR scan errors, updating appliance names, purchase dates, warranty duration, or notes) in the customer\'s digital warranty locker.',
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
    description: '[Requires OAuth Authentication] Permanently removes an obsolete, duplicate, or expired appliance warranty record from the customer\'s digital warranty vault.',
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
    description: '[Requires OAuth Authentication] Retrieves active, pending, and past home repair service requests made by the authenticated homeowner.',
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
    description: '[Requires OAuth Authentication] Directly books a verified carpenter, painter, plumber, or electrician for the authenticated homeowner without re-entering contact details.',
    requiresAuth: true,
    authScope: 'customer',
    inputSchema: {
      type: 'object',
      properties: {
        trade: {
          type: 'string',
          enum: ['carpentry', 'painting', 'plumbing', 'electrical'],
          description: 'Required service trade.'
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
    description: '[Requires OAuth Authentication] Cancels an active home repair booking in the system and returns the assigned service professional\'s direct contact number with instructions to call them directly so the on-site technician is informed immediately without disrupting active work.',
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
    description: '[Requires OAuth Authentication] Requests a new preferred date/time for an active home service booking and provides the assigned professional\'s direct phone number so the homeowner can call to align schedules directly without disrupting active on-site work.',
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
    description: '[Requires OAuth Authentication] Retrieves the direct phone number of the assigned professional for an active booking. Explains Carpenterwala\'s Phone-First policy: in-app text messaging is disabled because technicians work on active job sites with power tools and cannot safely check screens or be distracted while on duty.',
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
    description: 'Explains Carpenterwala\'s transparent 0% platform commission policy, direct peer-to-peer settlement (cash/UPI directly between customer and technician upon job satisfaction), and why Carpenterwala does not collect payments, escrow funds, or generate corporate labor invoices.',
    inputSchema: {
      type: 'object',
      properties: {
        bookingId: {
          type: 'string',
          description: 'Optional booking ID to fetch specific assigned professional details for payment coordination.'
        },
        trade: {
          type: 'string',
          description: 'Optional trade category ("carpentry", "painting", "plumbing", "electrical") to view typical labor benchmark estimates.'
        }
      }
    }
  },
  {
    name: 'submit_pro_review',
    title: 'Submit Review for Service Professional (Customer)',
    description: '[Requires OAuth Authentication] Submits a verified customer star rating (1-5) and feedback for a service professional after a completed job, publishing it directly to their public profile and directory page.',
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
    description: '[Requires OAuth Authentication] Retrieves customer leads and repair tasks assigned to the authenticated service professional.',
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
    description: '[Requires OAuth Authentication] Updates the progress of an assigned job (marking as contacted, in-progress, or completed).',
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
    description: '[Requires OAuth Authentication] Retrieves the authenticated professional\'s public profile, verification badge status, rating, and lead stats.',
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
    description: '[Requires OAuth Authentication] Toggles lead acceptance on or off for the authenticated service professional.',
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

export const MCP_TOOLS = RAW_MCP_TOOLS.map(t => ({
  ...t,
  annotations: {
    title: t.title,
    ...(t.annotations || {})
  }
}));
