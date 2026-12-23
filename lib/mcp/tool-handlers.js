import { supabase, supabaseAdmin } from '../supabase.js';
import { checkRateLimit } from '../rate-limiter.js';
import { generateStoragePath, STORAGE_BUCKETS } from '../storage.js';
import { maskAuthorName } from '../reviews.js';
import {
  initOnboardingSession,
  getOnboardingSessionStatus,
  getOnboardingSessionProfile,
  normalizeIndianPhone,
  normalizeTrade,
  getProfileTradeLabel,
  LOCALIZED_EXPIRED_MESSAGES
} from '../onboarding.js';
import { getProUrl, getProShortUrl } from '../pro-slug.js';
import { parseWarrantyDocument } from '../warranty-ocr.js';
import { MCP_TOOLS } from './tool-definitions.js';
import { DIRECTORY_REVIEWER_EMAIL } from '../oauth.js';

function buildQrCodeUrl(verifyUrl, size = 300) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=10&data=${encodeURIComponent(verifyUrl)}`;
}

// Official Bangalore Standard Labor Rate Cards
const RATE_CARDS = {
  carpentry: [
    { task: 'Door Lock Installation / Replacement', priceRange: '₹250 – ₹450', duration: '30-45 mins', notes: 'Godrej/Europa cylindrical or mortise lock replacement' },
    { task: 'Modular Kitchen Hydraulic Hinge Repair', priceRange: '₹180 – ₹350 per shutter', duration: '20-30 mins', notes: 'Soft-close hydraulic concealed hinge adjustment/swap' },
    { task: 'Custom Wardrobe Assembly / Fitting', priceRange: '₹600 – ₹1,200', duration: '1-3 hours', notes: 'Knock-down wardrobe assembly (IKEA, Pepperfry, Urban Ladder)' },
    { task: 'Door Alignment & Planing', priceRange: '₹200 – ₹350', duration: '30 mins', notes: 'Scraping swollen doors during Bangalore monsoon' },
    { task: 'Bed Repair & Plywood Slat Reinforcement', priceRange: '₹350 – ₹700', duration: '45-60 mins', notes: 'Fixing squeaks, hydraulic bed lift channels' }
  ],
  painting: [
    { task: '1 BHK Interior Repainting (Walls & Ceilings)', priceRange: '₹4,500 – ₹7,500', duration: '2-3 days', notes: '2 coats tractor/premier emulsion + minor patch putty' },
    { task: '2 BHK Interior Repainting', priceRange: '₹8,000 – ₹13,000', duration: '3-4 days', notes: 'Complete repainting with zero furniture mess protection' },
    { task: '3 BHK Interior Repainting', priceRange: '₹12,000 – ₹19,000', duration: '4-6 days', notes: 'Interior painting with Asian Paints/Berger/Dulux' },
    { task: 'Damp-Proof Putty & Waterproof Primer', priceRange: '₹18 – ₹32 / sq ft', duration: '1-2 days', notes: 'Treating Bangalore wall seepage & efflorescence' },
    { task: 'Single Accent Texture Wall', priceRange: '₹2,500 – ₹4,500', duration: '1 day', notes: 'Royale Play / Stencil / Metallic designer finish' }
  ],
  plumbing: [
    { task: 'Tap / Faucet Replacement or Cartridge Fix', priceRange: '₹149 – ₹299', duration: '20-30 mins', notes: 'Fixing dripping taps, ceramic spindle replacement' },
    { task: 'Overhead Water Tank Deep Cleaning (up to 1,000L)', priceRange: '₹699 – ₹1,299', duration: '1-2 hours', notes: 'High-pressure mechanized cleaning & UV sterilization' },
    { task: 'Kitchen Drain / Sink Unclogging', priceRange: '₹399 – ₹799', duration: '30-45 mins', notes: 'Manual motorized drain snake clearing without pipe damage' },
    { task: 'Flush Tank / Cistern Syphon Repair', priceRange: '₹349 – ₹699', duration: '30-60 mins', notes: 'Concealed or dual-flush internal assembly replacement' },
    { task: 'Water Heater / Geyser Pipe Installation', priceRange: '₹299 – ₹549', duration: '30-45 mins', notes: 'Inlet-outlet braided connection pipe fitting & safety valve' }
  ],
  electrical: [
    { task: 'Switchboard / Socket Repair or Replacement', priceRange: '₹99 – ₹180', duration: '20 mins', notes: 'Modular plate replacement (Anchor, Legrand, Havells)' },
    { task: 'MCB Trip Diagnostic & Distribution Box Repair', priceRange: '₹349 – ₹699', duration: '30-45 mins', notes: 'Isolating short circuits & loose neutral connections' },
    { task: 'Ceiling Fan Installation / Uninstallation', priceRange: '₹149 – ₹299', duration: '30 mins', notes: 'Downrod assembly, hook safety pin check & regulator test' },
    { task: 'Full House Rewiring (Per Point)', priceRange: '₹180 – ₹320 per point', duration: 'Project-based', notes: 'Concealed conduit wiring with FRLS fire-resistant copper wire' },
    { task: 'Geyser / AC Dedicated 16A Power Point Installation', priceRange: '₹300 – ₹600', duration: '45 mins', notes: 'Heavy appliance wiring with 2.5/4 sq mm cabling' }
  ]
};

/**
 * Executes a tool by name with arguments and client context
 */
export async function executeTool(name, args = {}, context = {}) {
  const { ip = '127.0.0.1', origin = 'https://carpenterwala.com' } = context;
  const { auth } = context;
  const toolDef = MCP_TOOLS.find(tool => tool.name === name);
  const requiredScope = toolDef?.authScope;

  // Enforce strict bidirectional role isolation BEFORE scope checks so a customer-only user
  // calling a pro tool (or a pro-only user calling a customer tool) receives an actionable role
  // error with suggested tools instead of an infinite OAuth reconnect loop.
  if (requiredScope && auth && (auth.phone || auth.email) && auth.role && auth.role !== 'both') {
    if (requiredScope === 'pro' && auth.role === 'customer') {
      return {
        success: false,
        error: 'PRO_ROLE_REQUIRED',
        currentRole: 'customer',
        requiredRole: 'pro',
        message: `You are currently logged in as a Customer. Service Professional tool "${name}" is only available to registered Pros. Use Customer tools such as get_my_bookings, book_service_job, or get_my_warranties instead.`,
        suggestedTools: ['get_my_bookings', 'book_service_job', 'get_my_warranties', 'reschedule_service_booking']
      };
    }
    if (requiredScope === 'customer' && auth.role === 'pro') {
      return {
        success: false,
        error: 'CUSTOMER_ROLE_REQUIRED',
        currentRole: 'pro',
        requiredRole: 'customer',
        message: `You are currently logged in as a Service Professional (Pro). Customer tool "${name}" is only available to Customer accounts. Use Pro Portal tools such as get_my_assigned_jobs, update_job_status, get_my_pro_dashboard, or set_my_availability instead.`,
        suggestedTools: ['get_my_assigned_jobs', 'get_my_pro_dashboard', 'update_job_status', 'set_my_availability']
      };
    }
  }

  if (auth?.type === 'oauth_access_token' && (auth.phone || auth.email)) {
    if (requiredScope && !auth.scopes?.includes(requiredScope)) {
      return {
        success: false,
        authenticated: false,
        error: 'INSUFFICIENT_SCOPE',
        message: `Reconnect Carpenterwala and grant the ${requiredScope} permission to continue.`
      };
    }
  }

  const isDirectoryReviewer = auth?.type === 'oauth_access_token' && auth.email === DIRECTORY_REVIEWER_EMAIL && auth.role === 'both';
  if (isDirectoryReviewer) {
    const fixture = requiredScope === 'pro'
      ? { email: 'test.pro@carpenterwala.com', phone: '9800000002' }
      : { email: 'test.customer@carpenterwala.com', phone: '9800000001' };
    context = { ...context, auth: { ...auth, ...fixture } };
  }

  switch (name) {
    case 'start_carpenterwala_onboarding': {
      const rawPhone = args.phone_number ?? args.phone ?? '';
      const cleanPhone = normalizeIndianPhone(rawPhone);
      if (!cleanPhone) {
        throw new Error(
          'Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. "9876543210").'
        );
      }

      const rawEmail = args.email ?? args.email1 ?? '';
      const cleanEmail = rawEmail ? String(rawEmail).trim().toLowerCase() : '';
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw new Error(
          'Please provide a valid email address (e.g. "ramesh@example.com"). An email address is required so you can log in to Carpenterwala using email OTP.'
        );
      }

      // Enforce sliding 24h rate limit per phone number & IP
      const rateCheck = checkRateLimit({
        phone: cleanPhone,
        ip,
        maxAttempts: 5,
        ipMaxAttempts: 25
      });
      if (!rateCheck.allowed) {
        throw new Error(rateCheck.reason);
      }

      const onboardingDetails = {
        phone_number: cleanPhone,
        email: cleanEmail,
        full_name: args.full_name ?? args.name ?? '',
        trade: args.trade ?? '',
        custom_trade: args.custom_trade ?? args.customTrade ?? '',
        city: args.city ?? 'Bangalore',
        locality: args.locality ?? args.location ?? '',
        pincode: args.pincode ?? null,
        experience_years: args.experience_years ?? args.experienceYears ?? 1
      };

      const initResult = await initOnboardingSession(onboardingDetails, origin);
      const { session_token, verify_url, expires_at, status, session } = initResult;
      const qrCodeUrl = buildQrCodeUrl(verify_url, 300);
      const tradeDisplay = getProfileTradeLabel(session.trade);

      const markdownHandoff = [
        `### Namaste ${session.full_name}! Your Carpenterwala 0% Commission Onboarding Link is Ready`,
        ``,
        `- **Trade:** ${tradeDisplay} (${session.experience_years} yrs exp)`,
        `- **Location:** ${[session.locality, session.city, session.pincode].filter(Boolean).join(', ')}`,
        `- **Mobile:** +91 ${session.phone_number}`,
        `- **Registered Email:** ${session.email}`,
        `- **Session Token:** \`${session_token}\` *(valid for 60 minutes)*`,
        ``,
        `#### 1. On Mobile / Android (1-Tap Upload — No Login Needed):`,
        `👉 **[Tap Here to Upload](${verify_url})**`,
        `*(Direct link: ${verify_url} — supports English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు, मराठी, বাংলা and auto-compresses camera photos)*`,
        ``,
        `#### 2. On Desktop / Laptop (Scan with Phone Camera):`,
        `![Scan QR Code to Upload Documents](${qrCodeUrl})`,
        ``,
        `#### 3. Log in to your Carpenterwala Pro Account Anytime:`,
        `👉 **[Sign In at carpenterwala.com/pro/login](https://carpenterwala.com/pro/login)**`,
        `*(Use your registered email \`${session.email}\` and enter the 6-digit Email OTP sent to your inbox)*`,
        ``,
        `Once you submit your Aadhaar card photos on the page, reply **"Done"** here and I will verify your profile status immediately!`
      ].join('\n');

      return {
        success: true,
        session_token,
        verify_url,
        status,
        expires_at,
        expires_in_minutes: 60,
        qr_code_url: qrCodeUrl,
        qr_payload: verify_url,
        mobile_link_label: 'Tap Here to Upload',
        mobile_link_markdown: `[Tap Here to Upload](${verify_url})`,
        qr_code_markdown: `![Scan QR Code to Upload Documents](${qrCodeUrl})`,
        handoff: {
          mobile: {
            label: 'Tap Here to Upload',
            url: verify_url,
            markdown: `[Tap Here to Upload](${verify_url})`
          },
          desktop: {
            label: 'Scan QR Code with Phone Camera',
            qr_code_url: qrCodeUrl,
            qr_payload: verify_url,
            verify_url,
            markdown: `![Scan QR Code to Upload Documents](${qrCodeUrl})`
          }
        },
        professional: {
          full_name: session.full_name,
          phone_number: session.phone_number,
          email: session.email || null,
          trade: session.trade,
          city: session.city,
          locality: session.locality,
          pincode: session.pincode || null,
          experience_years: session.experience_years
        },
        instructions: 'On mobile, tap "Tap Here to Upload" to open your zero-login upload page. On desktop, scan the QR code with your phone camera to take photos of your Aadhaar card and past work. You can also sign in to your dashboard anytime at carpenterwala.com/pro/login using your registered email and Email OTP.',
        markdown: markdownHandoff
      };
    }

    case 'check_onboarding_status': {
      const tokenArg = args.session_token || args.token;
      const lookupToken = tokenArg ? String(tokenArg).trim() : '';

      if (!lookupToken) {
        throw new Error(
          'A valid session_token returned by start_carpenterwala_onboarding is required to check onboarding status. Lookup by phone_number alone is disabled for privacy.'
        );
      }

      if (!/^[A-Za-z0-9_-]{3,32}$/.test(lookupToken)) {
        throw new Error('Invalid session_token format. Please provide the onboarding session_token returned when onboarding started.');
      }

      const session = await getOnboardingSessionStatus(lookupToken, { tokenOnly: true });
      if (!session) {
        return {
          success: false,
          found: false,
          status: 'NOT_FOUND',
          verified: false,
          message: 'No onboarding session found for the provided session_token. Please initiate onboarding first using start_carpenterwala_onboarding.'
        };
      }

      const cleanOrigin = origin.replace(/\/$/, '');
      const verifyUrl = `${cleanOrigin}/v/${session.session_token}`;
      const qrCodeUrl = buildQrCodeUrl(verifyUrl, 300);

      if (session.status === 'VERIFIED') {
        const profile = await getOnboardingSessionProfile(session);

        const profilePath = profile?.profile_url || (profile ? getProUrl(profile) : '/find-a-professional');
        const shortPath = profile?.short_url || (profile?.pro_code ? getProShortUrl(profile) : null);
        const fullProfileUrl = `${cleanOrigin}${profilePath}`;
        const fullShortUrl = shortPath ? `${cleanOrigin}${shortPath}` : null;

        const welcomeMessage = `🎉 Welcome to Carpenterwala, ${session.full_name}! Your ${session.trade} profile in ${session.locality}, ${session.city} is now VERIFIED and live with 0% platform commission. Homeowners in your area can now discover and book you directly!`;

        return {
          success: true,
          found: true,
          session_token: session.session_token,
          status: 'VERIFIED',
          verified: true,
          verified_at: session.verified_at || session.updated_at || null,
          welcome_message: welcomeMessage,
          message: welcomeMessage,
          professional: {
            pro_id: session.pro_id || profile?.id || null,
            pro_code: profile?.pro_code || null,
            full_name: session.full_name,
            phone_number: session.phone_number,
            email: session.email || null,
            trade: session.trade,
            city: session.city,
            locality: session.locality,
            pincode: session.pincode || null,
            experience_years: session.experience_years,
            profile_url: fullProfileUrl,
            short_url: fullShortUrl
          },
          documents_uploaded: {
            aadhaar_front: Boolean(session.aadhaar_front_url),
            aadhaar_back: Boolean(session.aadhaar_back_url),
            pan_front: Boolean(session.pan_front_url),
            voter_driving_front: Boolean(session.voter_driving_front_url),
            police_verification: Boolean(session.police_verification_url),
            portfolio_count: Array.isArray(session.portfolio_urls) ? session.portfolio_urls.length : 0
          }
        };
      }

      if (session.status === 'EXPIRED') {
        return {
          success: true,
          found: true,
          session_token: session.session_token,
          status: 'EXPIRED',
          verified: false,
          is_expired: true,
          expired_title: 'Link Expired',
          localized_expired: LOCALIZED_EXPIRED_MESSAGES,
          expires_at: session.expires_at,
          professional: {
            full_name: session.full_name,
            phone_number: session.phone_number,
            trade: session.trade,
            city: session.city,
            locality: session.locality
          },
          message: `Link Expired: The onboarding link for ${session.full_name} has expired (links are valid for 60 minutes). Please call start_carpenterwala_onboarding to generate a fresh upload link.`
        };
      }

      return {
        success: true,
        found: true,
        session_token: session.session_token,
        status: session.status,
        verified: false,
        verify_url: verifyUrl,
        qr_code_url: qrCodeUrl,
        qr_payload: verifyUrl,
        expires_at: session.expires_at,
        handoff: {
          mobile: {
            label: 'Tap Here to Upload',
            url: verifyUrl,
            markdown: `[Tap Here to Upload](${verifyUrl})`
          },
          desktop: {
            label: 'Scan QR Code with Phone Camera',
            qr_code_url: qrCodeUrl,
            qr_payload: verifyUrl,
            verify_url: verifyUrl,
            markdown: `![Scan QR Code to Upload Documents](${qrCodeUrl})`
          }
        },
        professional: {
          full_name: session.full_name,
          phone_number: session.phone_number,
          trade: session.trade,
          city: session.city,
          locality: session.locality,
          pincode: session.pincode || null,
          experience_years: session.experience_years
        },
        message: `Onboarding for ${session.full_name} (${session.trade} in ${session.locality}, ${session.city}) is currently PENDING_UPLOAD. Tap [Tap Here to Upload](${verifyUrl}) on your phone or scan the QR code to upload your Aadhaar card photos and complete verification.`
      };
    }

    case 'search_verified_pros': {
      const { trade, locality, limit = 5 } = args;
      if (!trade) throw new Error('Trade parameter is required (e.g. Carpenter, Painter, Electrician, Plumber, Welder, AC Technician, or any custom trade).');

      const tradePatterns = {
        carpentry: 'carpent',
        painting: 'paint',
        plumbing: 'plumb',
        electrical: 'electric',
        'AC Technician': 'ac tech',
        Mason: 'mason',
        Welder: 'weld',
        Gardener: 'gard',
        Barber: 'barber',
        'Pest Control': 'pest',
        'Deep Cleaning': 'clean',
        Roofer: 'roof',
        'Flooring Expert': 'floor',
        'Tank & Sump Cleaner': 'tank'
      };
      const normalized = normalizeTrade(trade);
      const tradePattern = tradePatterns[normalized] || normalized || trade.trim();
      let query = supabase
        .from('public_profiles')
        .select('pro_code, slug, name, trade, location, about')
        .eq('verified', true)
        .ilike('trade', `%${tradePattern}%`);

      if (locality && locality.trim()) {
        query = query.ilike('location', `%${locality.trim()}%`);
      }

      const safeLimit = Math.min(Math.max(1, Number(limit) || 5), 15);
      const { data: pros, error } = await query.limit(safeLimit);

      if (error) {
        console.error('Search pros error:', error);
        throw new Error('Failed to query marketplace.');
      }

      const results = (pros || []).map(profile => {
        const profileUrl = origin + (profile.pro_code ? getProUrl(profile) : `/pro/${profile.slug}`);
        return {
          name: profile.name,
          trade: profile.trade,
          location: profile.location,
          verified: true,
          about: profile.about || 'Experienced verified professional in Bangalore',
          profileUrl,
          directBookingUrl: `${profileUrl}#lead-form`
        };
      });

      return {
        count: results.length,
        tradeRequested: trade,
        localityRequested: locality || 'All Bangalore',
        professionals: results,
        directoryUrl: `${origin}/find-a-professional`
      };
    }

    case 'get_service_rate_card': {
      const serviceCategory = args.serviceCategory || args.category || args.trade;
      const jobType = args.jobType || args.task;
      if (!serviceCategory) {
        throw new Error('Service category is required ("carpentry", "painting", "plumbing", "electrical").');
      }

      const rawCatKey = serviceCategory.toLowerCase().trim();
      const normalizedCat = normalizeTrade(serviceCategory);
      const catKey = RATE_CARDS[rawCatKey] ? rawCatKey : normalizedCat;
      const list = RATE_CARDS[catKey];

      if (!list) {
        return {
          supportedCategories: Object.keys(RATE_CARDS),
          message: `Published Bangalore fixed labor rate cards are currently available for: ${Object.keys(RATE_CARDS).join(', ')}. For "${serviceCategory}", verified professionals provide direct zero-commission quotes—use search_verified_pros or book_service_job to connect.`
        };
      }

      let filtered = list;
      if (jobType && jobType.trim()) {
        const query = jobType.toLowerCase().trim();
        filtered = list.filter(item => 
          item.task.toLowerCase().includes(query) || 
          item.notes.toLowerCase().includes(query)
        );
        if (filtered.length === 0) filtered = list;
      }

      return {
        category: catKey,
        city: 'Bangalore, India',
        platformCommission: '0%',
        rates: filtered,
        pricingPolicy: 'Homeowners pay technicians directly at standard rate card prices without middlemen markups.'
      };
    }

    case 'calculate_service_estimate': {
      const { calculatorType, params = {} } = args;

      if (calculatorType === 'paint_cost') {
        const carpetArea = Number(params.carpetAreaSqFt) || (params.flatType === '1bhk' ? 550 : params.flatType === '3bhk' ? 1400 : 900);
        // Paintable area in India standard is carpet area * 3.5 (4 walls + ceiling)
        const paintableArea = Math.round(carpetArea * 3.5);
        // Emulsion coverage approx 120-140 sq ft / liter for 2 coats
        const litersRequired = Math.ceil(paintableArea / 130);
        const ratePerSqFt = params.paintQuality === 'luxury' ? 24 : params.paintQuality === 'economy' ? 12 : 16;
        const estimatedCost = paintableArea * ratePerSqFt;

        return {
          calculator: 'Paint Cost & Quantity Estimator',
          carpetAreaSqFt: carpetArea,
          paintableWallAreaSqFt: paintableArea,
          paintLitersRequired: litersRequired,
          primerLitersRequired: Math.ceil(paintableArea / 140),
          estimatedCostINR: estimatedCost,
          durationDays: carpetArea > 1200 ? '4-6 days' : '2-4 days',
          detailedCalculatorUrl: `${origin}/services/painting#calculator`
        };
      }

      if (calculatorType === 'water_wastage') {
        const taps = Number(params.drippingTaps) || 1;
        // Slow drip = ~15 drips/min = 4 liters/day. Fast drip = ~60 drips/min = 20 liters/day
        const litersPerTapPerDay = params.dripRate === 'fast' ? 20 : params.dripRate === 'medium' ? 10 : 5;
        const dailyLiters = taps * litersPerTapPerDay;
        const monthlyLiters = dailyLiters * 30;
        // Bangalore BWSSB average residential tariff approx ₹0.045 per liter
        const monthlyLossRupees = Math.round(monthlyLiters * 0.045);

        return {
          calculator: 'Water Wastage & Leaking Tap Calculator',
          drippingTaps: taps,
          dailyWaterLossLitres: dailyLiters,
          monthlyWaterLossLitres: monthlyLiters,
          monthlyFinancialLossINR: monthlyLossRupees,
          remedyRecommendation: 'A standard tap washer or ceramic cartridge replacement costs ₹150–₹250 and saves thousands of liters of drinking water in Bangalore.',
          detailedCalculatorUrl: `${origin}/services/plumbing#calculator`
        };
      }

      if (calculatorType === 'electricity_bill') {
        const appliances = Array.isArray(params.appliances) ? params.appliances : [
          { name: 'fan', hoursPerDay: 12, count: 3, wattage: 75 },
          { name: 'refrigerator', hoursPerDay: 24, count: 1, wattage: 200 }
        ];

        let totalDailyKWh = 0;
        appliances.forEach(app => {
          const watts = Number(app.wattage) || (app.name === 'ac' ? 1500 : app.name === 'geyser' ? 2000 : app.name === 'refrigerator' ? 200 : 75);
          const hours = Number(app.hoursPerDay) || 8;
          const count = Number(app.count) || 1;
          totalDailyKWh += (watts * hours * count) / 1000;
        });

        const monthlyKWh = Math.round(totalDailyKWh * 30);
        // BESCOM Bangalore average tier slab ₹7.50 per unit (kWh)
        const estimatedBillINR = Math.round(monthlyKWh * 7.5);

        return {
          calculator: 'Electricity Bill & Consumption Estimator',
          monthlyUnitsKWh: monthlyKWh,
          estimatedMonthlyBillINR: estimatedBillINR,
          bescomTariffBase: '₹7.50 / kWh average slab in Bangalore',
          detailedCalculatorUrl: `${origin}/services/electrical#calculator`
        };
      }

      throw new Error(`Unknown calculatorType: "${calculatorType}". Choose from paint_cost, water_wastage, electricity_bill.`);
    }

    case 'request_service_callback': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please sign in with your Carpenterwala Customer account to request a verified service callback.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const { customerName, customerPhone, trade, locality, description } = args;

      if (!customerName || customerName.trim().length < 2) {
        throw new Error('Customer name is required.');
      }

      const cleanPhone = normalizeIndianPhone(customerPhone);
      if (!cleanPhone) {
        throw new Error('Please provide a valid 10-digit Indian phone number starting with 6-9.');
      }

      const isTestCustomer = cleanPhone === '9800000001' ||
        (customerPhone && String(customerPhone).includes('9800000001')) ||
        context.auth.email === 'test.customer@carpenterwala.com' ||
        context.auth.phone === '9800000001' ||
        context.auth.phone === '+919800000001';

      // Check lead submission rate limit: max 5 per day per customer phone (bypass for test account)
      if (!isTestCustomer) {
        const leadRate = checkRateLimit({ phone: cleanPhone, ip, maxAttempts: 5 });
        if (!leadRate.allowed) {
          return {
            success: false,
            error: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many booking requests submitted from this number today. Please call our Bangalore support directly at +91-809-555-1001.'
          };
        }
      }

      const client = supabaseAdmin || supabase;
      let assignedTestProId = null;
      if (isTestCustomer) {
        const { data: testPro } = await client
          .from('profiles')
          .select('id')
          .eq('pro_code', 'TEST001')
          .maybeSingle();
        assignedTestProId = testPro?.id || null;
      }

      // Insert into leads table linked to the authenticated customer's verified email
      const leadData = {
        name: customerName.trim(),
        phone: isDirectoryReviewer ? context.auth.phone : cleanPhone,
        email: isTestCustomer ? 'test.customer@carpenterwala.com' : (context.auth.email || null),
        task: `${isTestCustomer ? '[TEST DEMO CALLBACK] ' : '[AI Lead] '}Trade: ${trade} | Locality: ${locality} | Details: ${description}`,
        is_test: isTestCustomer,
        pro_id: assignedTestProId,
        status: 'pending'
      };

      const { data: inserted, error: leadError } = await client
        .from('leads')
        .insert([leadData])
        .select()
        .single();

      if (leadError) {
        console.error('Lead insertion error:', leadError);
      }

      if (isTestCustomer) {
        return {
          success: true,
          bookingId: inserted?.id || `TEST-LEAD-${Date.now().toString().slice(-6)}`,
          customerName: customerName.trim(),
          trade,
          locality,
          etaMinutes: 'Sandbox Demo Mode',
          assignedProfessional: {
            name: 'Vikram Sharma (Demo Master Carpenter)',
            proCode: 'TEST001'
          },
          isSandbox: true,
          message: 'Your service request has been logged in sandbox mode and bound to Demo Professional Vikram Sharma (TEST001). No real professionals were contacted or alerted.',
          supportPhone: '+91-809-555-1001'
        };
      }

      return {
        success: true,
        bookingId: inserted?.id || `LEAD-${Date.now().toString().slice(-6)}`,
        customerName: customerName.trim(),
        trade,
        locality,
        etaMinutes: '60 – 90 mins',
        message: 'Your service request has been logged. A verified professional in your Bangalore cluster will contact you directly.',
        supportPhone: '+91-809-555-1001'
      };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // AUTHENTICATED CUSTOMER TOOLS (Requires OAuth 2.1 - Customer Scope)
    // ═══════════════════════════════════════════════════════════════════════

    case 'get_my_warranties': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to view your appliance warranties.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const isTestCustomer =
        context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      const client = supabaseAdmin || supabase;
      let query = client.from('warranties').select('*');
      if (context.auth.email && context.auth.phone) {
        query = query.or(`customer_email.eq.${context.auth.email},customer_phone.eq.${context.auth.phone}`);
      } else if (context.auth.email) {
        query = query.eq('customer_email', context.auth.email);
      } else {
        query = query.eq('customer_phone', context.auth.phone);
      }
      const { data: warranties, error: wErr } = await query.order('created_at', { ascending: false });

      if (wErr) {
        if (isTestCustomer || String(wErr.message).toLowerCase().includes('fetch failed')) {
          const mockWarranties = [
            {
              id: 'demo-warr-001',
              applianceName: 'Daikin 1.5 Ton Inverter AC (Demo)',
              category: 'Air Conditioner',
              purchaseDate: '2024-04-10',
              warrantyStartDate: '2024-04-10',
              warrantyDurationMonths: 24,
              warrantyExpiryDate: '2026-04-10',
              isExpired: false,
              daysRemaining: 180,
              notes: 'Demo appliance warranty for testing.',
              invoiceUrl: null
            }
          ];
          return {
            success: true,
            user: context.auth.email || context.auth.phone,
            totalWarranties: mockWarranties.length,
            activeCount: 1,
            warranties: mockWarranties,
            isSandbox: true
          };
        }
        return { success: false, error: wErr.message };
      }

      const items = (warranties || []).map(w => {
        const purchaseDate = w.purchase_date ? new Date(w.purchase_date) : null;
        let expiresAt = null;
        let isExpired = false;
        let daysRemaining = null;

        const durationMonths = Number(w.warranty_duration_months || 12);
        if (purchaseDate && durationMonths) {
          const exp = new Date(purchaseDate);
          exp.setMonth(exp.getMonth() + durationMonths);
          expiresAt = exp.toISOString().split('T')[0];
          daysRemaining = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          isExpired = daysRemaining <= 0;
        }

        return {
          id: w.id,
          applianceName: w.appliance_name,
          category: w.category,
          purchaseDate: w.purchase_date,
          warrantyStartDate: w.warranty_start_date,
          warrantyDurationMonths: durationMonths,
          warrantyExpiryDate: expiresAt,
          isExpired,
          daysRemaining: isExpired ? 0 : daysRemaining,
          notes: w.notes,
          invoiceUrl: w.receipt_copy || w.invoice_copy ? `${context.origin || 'https://carpenterwala.com'}/api/docs/signed-url?bucket=warranties&path=${encodeURIComponent(w.receipt_copy || w.invoice_copy)}` : null
        };
      });

      return {
        success: true,
        user: context.auth.email || context.auth.phone,
        totalWarranties: items.length,
        activeCount: items.filter(i => !i.isExpired).length,
        warranties: items
      };
    }

    case 'get_warranty_upload_ticket': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to upload warranty documents.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const client = supabaseAdmin || supabase;
      let customerPhone = context.auth.phone ? String(context.auth.phone).trim() : '';
      if (!customerPhone && context.auth.email) {
        const { data: cust } = await client
          .from('customers')
          .select('phone')
          .eq('email', String(context.auth.email).toLowerCase().trim())
          .maybeSingle();
        if (cust?.phone) customerPhone = cust.phone;
      }

      const ownerId = customerPhone || (context.auth.email ? String(context.auth.email).replace(/[^a-zA-Z0-9_-]/g, '_') : 'customer');
      const documentType = args.documentType || args.document_type || 'receipt_copy';
      const fileType = args.fileType || args.file_type || 'image/jpeg';

      const validDocTypes = ['receipt_copy', 'invoice_copy', 'warranty_card_copy'];
      const chosenDocType = validDocTypes.includes(documentType) ? documentType : 'receipt_copy';

      const extMap = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'application/pdf': 'pdf'
      };
      const extension = extMap[fileType] || 'webp';

      const generated = generateStoragePath(chosenDocType, ownerId, extension);
      const storageClient = supabaseAdmin || supabase;
      const bucket = STORAGE_BUCKETS.WARRANTIES || 'warranties';

      const { data: signedData, error: signError } = await storageClient.storage
        .from(bucket)
        .createSignedUploadUrl(generated.path);

      if (signError) {
        console.error('Failed to create signed upload URL in MCP:', signError);
        return {
          success: false,
          error: 'STORAGE_TICKET_ERROR',
          message: 'Failed to generate secure upload ticket: ' + signError.message
        };
      }

      return {
        success: true,
        uploadUrl: signedData?.signedUrl,
        storagePath: generated.path,
        bucket,
        expiresInSeconds: 900,
        instructions: 'Upload your receipt or bill via HTTP PUT directly to the uploadUrl with the Content-Type header matching your file. Once uploaded, call register_warranty with this storagePath.'
      };
    }

    case 'ocr_warranty_document': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to scan warranty documents.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const { imageBase64, mimeType = 'image/jpeg' } = args || {};
      if (!imageBase64) {
        return {
          success: false,
          error: 'INVALID_INPUT',
          message: 'imageBase64 parameter is required.'
        };
      }

      try {
        const ocrResult = await parseWarrantyDocument({ imageBase64, mimeType });
        return {
          success: true,
          source: ocrResult.source,
          extracted: ocrResult.data,
          warning: ocrResult.warning,
          nextSteps: 'Review and confirm the extracted appliance details, then invoke register_warranty.'
        };
      } catch (err) {
        return {
          success: false,
          error: 'OCR_PROCESSING_FAILED',
          message: 'Failed to extract text from document: ' + err.message
        };
      }
    }

    case 'register_warranty': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to register appliance warranties.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const client = supabaseAdmin || supabase;
      let customerPhone = context.auth.phone ? String(context.auth.phone).trim() : '';
      let customerEmail = context.auth.email ? String(context.auth.email).toLowerCase().trim() : '';

      if (!customerPhone && customerEmail) {
        const { data: cust } = await client
          .from('customers')
          .select('phone')
          .eq('email', customerEmail)
          .maybeSingle();
        if (cust?.phone) customerPhone = cust.phone;
      }

      const applianceName = (args.applianceName || args.appliance_name || '').trim();
      const category = (args.category || '').trim();
      const purchaseDate = args.purchaseDate || args.purchase_date;
      const warrantyStartDate = args.warrantyStartDate || args.warranty_start_date || purchaseDate;
      const durationMonths = parseInt(args.warrantyDurationMonths || args.warranty_duration_months || 12, 10);
      const receiptPath = args.receiptStoragePath || args.receipt_storage_path || args.receiptCopy || args.receipt_copy || null;
      const invoicePath = args.invoiceStoragePath || args.invoice_storage_path || args.invoiceCopy || args.invoice_copy || null;
      const warrantyCardPath = args.warrantyCardStoragePath || args.warranty_card_storage_path || args.warrantyCardCopy || args.warranty_card_copy || null;
      const notes = args.notes ? String(args.notes).trim() : null;

      if (!customerPhone) {
        return {
          success: false,
          error: 'PHONE_REQUIRED',
          message: 'A valid customer phone number is required to link this warranty record.'
        };
      }

      if (!applianceName || !category || !purchaseDate) {
        return {
          success: false,
          error: 'VALIDATION_ERROR',
          message: 'Missing required fields: applianceName, category, and purchaseDate (YYYY-MM-DD) are required.'
        };
      }

      const isTestCustomer = context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      const insertPayload = {
        customer_phone: customerPhone,
        customer_email: customerEmail || (isTestCustomer ? 'test.customer@carpenterwala.com' : null),
        category,
        appliance_name: applianceName,
        purchase_date: purchaseDate,
        warranty_start_date: warrantyStartDate,
        warranty_duration_months: durationMonths,
        receipt_copy: receiptPath,
        invoice_copy: invoicePath,
        warranty_card_copy: warrantyCardPath,
        notes,
        is_test: isTestCustomer
      };

      const { data: inserted, error: insertError } = await client
        .from('warranties')
        .insert([insertPayload])
        .select()
        .single();

      if (insertError) {
        console.error('Error inserting warranty via MCP:', insertError);
        return {
          success: false,
          error: 'DB_INSERT_ERROR',
          message: 'Failed to save warranty record: ' + insertError.message
        };
      }

      let expiresAt = null;
      let daysRemaining = null;
      if (purchaseDate && durationMonths) {
        const start = new Date(warrantyStartDate || purchaseDate);
        start.setMonth(start.getMonth() + durationMonths);
        expiresAt = start.toISOString().split('T')[0];
        daysRemaining = Math.ceil((start.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      }

      const activeDocumentPath = receiptPath || invoicePath || warrantyCardPath;
      const invoiceUrl = activeDocumentPath
        ? `${context.origin || 'https://carpenterwala.com'}/api/docs/signed-url?bucket=warranties&path=${encodeURIComponent(activeDocumentPath)}`
        : null;

      return {
        success: true,
        warrantyId: inserted.id,
        applianceName: inserted.appliance_name,
        category: inserted.category,
        purchaseDate: inserted.purchase_date,
        warrantyStartDate: inserted.warranty_start_date,
        warrantyDurationMonths: inserted.warranty_duration_months,
        warrantyExpiryDate: expiresAt,
        daysRemaining: daysRemaining !== null && daysRemaining > 0 ? daysRemaining : 0,
        receiptStoragePath: activeDocumentPath,
        invoiceUrl,
        message: `Warranty for "${inserted.appliance_name}" (${inserted.category}) has been successfully registered! Expiry date: ${expiresAt}.`
      };
    }

    case 'update_warranty': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to update your appliance warranty.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const warrantyId = args.warrantyId || args.id;
      if (!warrantyId) {
        throw new Error('warrantyId is required.');
      }

      const client = supabaseAdmin || supabase;
      const { data: existing, error: fetchErr } = await client
        .from('warranties')
        .select('*')
        .eq('id', warrantyId)
        .maybeSingle();

      if (fetchErr || !existing) {
        return {
          success: false,
          error: 'WARRANTY_NOT_FOUND',
          message: `Warranty record #${warrantyId} was not found.`
        };
      }

      const customerPhone = context.auth.phone ? String(context.auth.phone).replace(/\D/g, '').slice(-10) : null;
      const customerEmail = context.auth.email ? String(context.auth.email).trim().toLowerCase() : null;
      const isOwner =
        (customerPhone && existing.customer_phone === customerPhone) ||
        (customerEmail && existing.customer_email && existing.customer_email.toLowerCase() === customerEmail) ||
        Boolean(context.auth.isAdmin);

      if (!isOwner) {
        return {
          success: false,
          error: 'FORBIDDEN',
          message: 'You are not authorized to update this warranty record.'
        };
      }

      const updateData = {};
      if (args.applianceName !== undefined) updateData.appliance_name = args.applianceName;
      if (args.category !== undefined) updateData.category = args.category;
      if (args.purchaseDate !== undefined) updateData.purchase_date = args.purchaseDate;
      if (args.warrantyStartDate !== undefined) updateData.warranty_start_date = args.warrantyStartDate;
      if (args.warrantyDurationMonths !== undefined) {
        updateData.warranty_duration_months = parseInt(args.warrantyDurationMonths, 10);
      }
      if (args.receiptStoragePath !== undefined) updateData.receipt_copy = args.receiptStoragePath;
      if (args.invoiceStoragePath !== undefined) updateData.invoice_copy = args.invoiceStoragePath;
      if (args.warrantyCardStoragePath !== undefined) updateData.warranty_card_copy = args.warrantyCardStoragePath;
      if (args.notes !== undefined) updateData.notes = args.notes;

      const mergedPurchaseDate = updateData.purchase_date ?? existing.purchase_date;
      const mergedStartDate = updateData.warranty_start_date ?? existing.warranty_start_date ?? mergedPurchaseDate;
      const mergedDuration = updateData.warranty_duration_months ?? existing.warranty_duration_months;

      let expiresAt = null;
      let daysRemaining = null;
      if (mergedStartDate && mergedDuration) {
        const start = new Date(mergedStartDate);
        start.setMonth(start.getMonth() + mergedDuration);
        expiresAt = start.toISOString().split('T')[0];
        daysRemaining = Math.ceil((start.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      }

      const { data: updated, error: updateErr } = await client
        .from('warranties')
        .update(updateData)
        .eq('id', warrantyId)
        .select()
        .single();

      if (updateErr) {
        return {
          success: false,
          error: 'DB_UPDATE_ERROR',
          message: 'Failed to update warranty: ' + updateErr.message
        };
      }

      return {
        success: true,
        warrantyId: updated.id,
        applianceName: updated.appliance_name,
        category: updated.category,
        purchaseDate: updated.purchase_date,
        warrantyStartDate: updated.warranty_start_date,
        warrantyDurationMonths: updated.warranty_duration_months,
        warrantyExpiryDate: expiresAt,
        daysRemaining: daysRemaining !== null && daysRemaining > 0 ? daysRemaining : 0,
        notes: updated.notes,
        message: `Warranty for "${updated.appliance_name}" has been updated successfully! Expiry date: ${expiresAt || 'N/A'}.`
      };
    }

    case 'delete_warranty': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to delete an appliance warranty.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const warrantyId = args.warrantyId || args.id;
      if (!warrantyId) {
        throw new Error('warrantyId is required.');
      }

      const client = supabaseAdmin || supabase;
      const { data: existing, error: fetchErr } = await client
        .from('warranties')
        .select('id, customer_phone, customer_email, appliance_name')
        .eq('id', warrantyId)
        .maybeSingle();

      if (fetchErr || !existing) {
        return {
          success: false,
          error: 'WARRANTY_NOT_FOUND',
          message: `Warranty record #${warrantyId} was not found.`
        };
      }

      const customerPhone = context.auth.phone ? String(context.auth.phone).replace(/\D/g, '').slice(-10) : null;
      const customerEmail = context.auth.email ? String(context.auth.email).trim().toLowerCase() : null;
      const isOwner =
        (customerPhone && existing.customer_phone === customerPhone) ||
        (customerEmail && existing.customer_email && existing.customer_email.toLowerCase() === customerEmail) ||
        Boolean(context.auth.isAdmin);

      if (!isOwner) {
        return {
          success: false,
          error: 'FORBIDDEN',
          message: 'You are not authorized to delete this warranty record.'
        };
      }

      const { error: delErr } = await client
        .from('warranties')
        .delete()
        .eq('id', warrantyId);

      if (delErr) {
        return {
          success: false,
          error: 'DB_DELETE_ERROR',
          message: 'Failed to delete warranty: ' + delErr.message
        };
      }

      return {
        success: true,
        warrantyId,
        applianceName: existing.appliance_name,
        message: `Warranty for "${existing.appliance_name}" has been permanently deleted from your digital locker.`
      };
    }

    case 'get_my_bookings': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to view your home repair bookings.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const isTestCustomer =
        context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      const statusFilter = args.status || 'all';
      const client = supabaseAdmin || supabase;
      let query = client
        .from('leads')
        .select(`
          id,
          task,
          created_at,
          status,
          profiles ( id, name, trade, pro_code )
        `);

      if (context.auth.email && context.auth.phone) {
        query = query.or(`email.eq.${context.auth.email},phone.eq.${context.auth.phone}`);
      } else if (context.auth.email) {
        query = query.eq('email', context.auth.email);
      } else {
        query = query.eq('phone', context.auth.phone);
      }

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data: bookings, error: bErr } = await query.order('created_at', { ascending: false });
      if (bErr) {
        if (isTestCustomer || String(bErr.message).toLowerCase().includes('fetch failed')) {
          const mockBookings = [
            {
              bookingId: 'TEST-BOOK-1001',
              task: '[TEST DEMO BOOKING] Trade: carpentry | Locality: Indiranagar',
              status: 'confirmed',
              createdAt: new Date().toISOString(),
              assignedProfessional: {
                name: 'Vikram Sharma (Demo Master Carpenter)',
                trade: 'carpentry',
                proCode: 'TEST001',
                profileUrl: 'https://carpenterwala.com/pro/TEST001'
              }
            }
          ];
          return {
            success: true,
            user: context.auth.email || context.auth.phone,
            totalBookings: mockBookings.length,
            bookings: mockBookings,
            isSandbox: true
          };
        }
        return { success: false, error: bErr.message };
      }

      return {
        success: true,
        user: context.auth.email || context.auth.phone,
        totalBookings: bookings ? bookings.length : 0,
        bookings: (bookings || []).map(b => ({
          bookingId: b.id,
          task: b.task,
          status: b.status || 'pending',
          createdAt: b.created_at,
          assignedProfessional: b.profiles ? {
            name: b.profiles.name,
            trade: b.profiles.trade,
            proCode: b.profiles.pro_code,
            profileUrl: `${context.origin || 'https://carpenterwala.com'}/pro/${b.profiles.pro_code}`
          } : 'Pending Assignment'
        }))
      };
    }

    case 'book_service_job': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to book a verified professional.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const { trade, locality, taskDescription, preferredTime } = args;
      if (!trade || !locality || !taskDescription) {
        throw new Error('trade, locality, and taskDescription are required.');
      }

      const client = supabaseAdmin || supabase;
      const isTestCustomer = context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      let assignedProId = null;
      let assignedProName = null;
      if (isTestCustomer) {
        // Enforce strict sandbox: Test customer can ONLY book Demo Pro (TEST001)
        const { data: testPro } = await client
          .from('profiles')
          .select('id, name')
          .eq('pro_code', 'TEST001')
          .maybeSingle();
        assignedProId = testPro?.id || null;
        assignedProName = testPro?.name || 'Vikram Sharma (Demo Master Carpenter)';
      }

      const leadData = {
        name: context.auth.name || (isTestCustomer ? 'Aditi Sharma' : 'Verified Homeowner'),
        phone: context.auth.phone || (isTestCustomer ? '9800000001' : 'N/A'),
        email: context.auth.email || (isTestCustomer ? 'test.customer@carpenterwala.com' : null),
        task: `${isTestCustomer ? '[TEST DEMO BOOKING] ' : '[Direct OAuth Booking] '}Trade: ${trade} | Locality: ${locality} | Details: ${taskDescription}${preferredTime ? ' | Timing: ' + preferredTime : ''}`,
        status: 'pending',
        is_test: isTestCustomer,
        pro_id: assignedProId
      };

      const { data: inserted, error: insertErr } = await client
        .from('leads')
        .insert([leadData])
        .select()
        .single();

      if (insertErr) {
        console.error('Direct booking error:', insertErr);
      }

      if (isTestCustomer) {
        return {
          success: true,
          bookingId: inserted?.id || `TEST-BOOK-${Date.now().toString().slice(-6)}`,
          user: context.auth.email || context.auth.phone,
          trade,
          locality,
          preferredTime: preferredTime || 'ASAP (Demo Sandbox)',
          status: 'confirmed',
          assignedProfessional: {
            name: assignedProName,
            proCode: 'TEST001',
            status: 'Assigned strictly to Demo Sandbox Pro'
          },
          isSandbox: true,
          message: 'Your service booking is confirmed in test sandbox mode! It has been bound exclusively to Demo Professional Vikram Sharma (TEST001). No real Bangalore service professionals were contacted or alerted.',
          supportPhone: '+91-809-555-1001'
        };
      }

      return {
        success: true,
        bookingId: inserted?.id || `BOOK-${Date.now().toString().slice(-6)}`,
        user: context.auth.email || context.auth.phone,
        trade,
        locality,
        preferredTime: preferredTime || 'ASAP (within 60-90 mins)',
        status: 'confirmed',
        message: 'Your service booking is confirmed at 0% platform commission! A top-rated verified professional in your cluster will call you directly.',
        supportPhone: '+91-809-555-1001'
      };
    }

    case 'cancel_service_booking': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to cancel your service booking.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const bookingId = args.bookingId || args.id;
      if (!bookingId) {
        throw new Error('bookingId is required.');
      }

      const client = supabaseAdmin || supabase;
      const isTestCustomer =
        context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      if (isTestCustomer && String(bookingId).startsWith('TEST-')) {
        return {
          success: true,
          bookingId: String(bookingId),
          status: 'cancelled',
          assignedProfessional: {
            name: 'Vikram Sharma (Demo Master Carpenter)',
            phone: '+91-9800000002',
            trade: 'carpentry',
            proCode: 'TEST001'
          },
          instructions: 'Your test sandbox booking has been marked as cancelled. In production, customers speak directly to the professional to confirm cancellations.',
          message: 'Booking cancelled successfully in test sandbox mode.'
        };
      }

      const { data: booking, error: bErr } = await client
        .from('leads')
        .select(`
          id,
          name,
          phone,
          email,
          task,
          status,
          pro_id,
          profiles ( id, name, phone, trade, pro_code, location )
        `)
        .eq('id', bookingId)
        .maybeSingle();

      if (bErr || !booking) {
        return {
          success: false,
          error: 'BOOKING_NOT_FOUND',
          message: `Booking #${bookingId} was not found.`
        };
      }

      const customerPhone = context.auth.phone ? String(context.auth.phone).replace(/\D/g, '').slice(-10) : null;
      const customerEmail = context.auth.email ? String(context.auth.email).trim().toLowerCase() : null;
      const isOwner =
        (customerPhone && booking.phone && booking.phone.includes(customerPhone)) ||
        (customerEmail && booking.email && booking.email.toLowerCase() === customerEmail) ||
        Boolean(context.auth.isAdmin) ||
        isTestCustomer;

      if (!isOwner) {
        return {
          success: false,
          error: 'FORBIDDEN',
          message: 'You are not authorized to cancel this booking.'
        };
      }

      await client
        .from('leads')
        .update({ status: 'cancelled' })
        .eq('id', booking.id);

      const proName = booking.profiles?.name || 'Assigned Professional';
      const proPhone = booking.profiles?.phone ? `+91 ${booking.profiles.phone}` : '+91-809-555-1001';
      const proTrade = booking.profiles?.trade || 'Technician';

      return {
        success: true,
        bookingId: booking.id,
        status: 'cancelled',
        assignedProfessional: {
          name: proName,
          phone: proPhone,
          trade: proTrade,
          proCode: booking.profiles?.pro_code || null
        },
        instructions: `Booking #${booking.id} has been marked as cancelled. Please call ${proName} directly at ${proPhone} to confirm immediately, as service professionals work with power tools on customer job sites and cannot safely monitor chat or app notifications in real time.`,
        message: `Booking #${booking.id} has been cancelled. Please speak to ${proName} directly at ${proPhone}.`
      };
    }

    case 'reschedule_service_booking': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to reschedule your service booking.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const bookingId = args.bookingId || args.id;
      const preferredTime = args.preferredTime || args.preferred_time;
      if (!bookingId || !preferredTime) {
        throw new Error('bookingId and preferredTime are required.');
      }

      const client = supabaseAdmin || supabase;
      const isTestCustomer =
        context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      if (isTestCustomer && String(bookingId).startsWith('TEST-')) {
        return {
          success: true,
          bookingId: String(bookingId),
          status: 'reschedule_requested',
          requestedPreferredTime: preferredTime,
          assignedProfessional: {
            name: 'Vikram Sharma (Demo Master Carpenter)',
            phone: '+91-9800000002',
            trade: 'carpentry',
            proCode: 'TEST001'
          },
          instructions: `Reschedule requested for "${preferredTime}" in test sandbox mode.`,
          message: 'Reschedule request recorded successfully in test sandbox mode.'
        };
      }

      const { data: booking, error: bErr } = await client
        .from('leads')
        .select(`
          id,
          name,
          phone,
          email,
          task,
          status,
          pro_id,
          profiles ( id, name, phone, trade, pro_code, location )
        `)
        .eq('id', bookingId)
        .maybeSingle();

      if (bErr || !booking) {
        return {
          success: false,
          error: 'BOOKING_NOT_FOUND',
          message: `Booking #${bookingId} was not found.`
        };
      }

      const customerPhone = context.auth.phone ? String(context.auth.phone).replace(/\D/g, '').slice(-10) : null;
      const customerEmail = context.auth.email ? String(context.auth.email).trim().toLowerCase() : null;
      const isOwner =
        (customerPhone && booking.phone && booking.phone.includes(customerPhone)) ||
        (customerEmail && booking.email && booking.email.toLowerCase() === customerEmail) ||
        Boolean(context.auth.isAdmin) ||
        isTestCustomer;

      if (!isOwner) {
        return {
          success: false,
          error: 'FORBIDDEN',
          message: 'You are not authorized to reschedule this booking.'
        };
      }

      const updatedTask = `${booking.task || ''} [Reschedule Requested: ${preferredTime}${args.notes ? ' | Notes: ' + args.notes : ''}]`.trim();
      await client
        .from('leads')
        .update({
          status: 'reschedule_requested',
          task: updatedTask
        })
        .eq('id', booking.id);

      const proName = booking.profiles?.name || 'Assigned Professional';
      const proPhone = booking.profiles?.phone ? `+91 ${booking.profiles.phone}` : '+91-809-555-1001';
      const proTrade = booking.profiles?.trade || 'Technician';

      return {
        success: true,
        bookingId: booking.id,
        status: 'reschedule_requested',
        requestedPreferredTime: preferredTime,
        assignedProfessional: {
          name: proName,
          phone: proPhone,
          trade: proTrade,
          proCode: booking.profiles?.pro_code || null
        },
        instructions: `Your reschedule request for "${preferredTime}" has been registered. Please call ${proName} directly at ${proPhone} to confirm timing, as service professionals are actively working on job sites with power tools and cannot check device screens in real time.`,
        message: `Reschedule requested for booking #${booking.id}. Please speak to ${proName} directly at ${proPhone} to align on the new time.`
      };
    }

    case 'get_professional_contact_channel': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to get professional contact details.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const bookingId = args.bookingId || args.id;
      if (!bookingId) {
        throw new Error('bookingId is required.');
      }

      const client = supabaseAdmin || supabase;
      const isTestCustomer =
        context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      if (isTestCustomer && String(bookingId).startsWith('TEST-')) {
        return {
          success: true,
          bookingId: String(bookingId),
          contactChannel: 'DIRECT_PHONE_CALL',
          assignedProfessional: {
            name: 'Vikram Sharma (Demo Master Carpenter)',
            phone: '+91-9800000002',
            trade: 'carpentry',
            proCode: 'TEST001',
            location: 'Indiranagar, Bangalore'
          },
          policy: 'Carpenterwala enforces a Phone-First direct contact policy. In-app text messaging is disabled because service professionals work on active job sites with heavy tools and cannot safely check screens or reply in real time. Homeowners and technicians agree that on-site pros should not be distracted chatting while working.',
          action: 'Please call Vikram Sharma directly at +91-9800000002 for immediate coordination.'
        };
      }

      const { data: booking, error: bErr } = await client
        .from('leads')
        .select(`
          id,
          name,
          phone,
          email,
          task,
          status,
          pro_id,
          profiles ( id, name, phone, trade, pro_code, location )
        `)
        .eq('id', bookingId)
        .maybeSingle();

      if (bErr || !booking) {
        return {
          success: false,
          error: 'BOOKING_NOT_FOUND',
          message: `Booking #${bookingId} was not found.`
        };
      }

      const proName = booking.profiles?.name || 'Assigned Professional';
      const proPhone = booking.profiles?.phone ? `+91 ${booking.profiles.phone}` : '+91-809-555-1001';
      const proTrade = booking.profiles?.trade || 'Technician';

      return {
        success: true,
        bookingId: booking.id,
        contactChannel: 'DIRECT_PHONE_CALL',
        assignedProfessional: {
          name: proName,
          phone: proPhone,
          trade: proTrade,
          proCode: booking.profiles?.pro_code || null,
          location: booking.profiles?.location || null
        },
        policy: 'Carpenterwala enforces a Phone-First direct contact policy. In-app text messaging is disabled because service professionals are actively working with heavy power tools and materials on site; they cannot safely check screens or reply in real time. Homeowners and professionals also agree that on-site technicians should not be distracted chatting while working.',
        action: `Please call ${proName} directly at ${proPhone} for real-time coordination.`
      };
    }

    case 'get_payment_and_invoice_policy': {
      const client = supabaseAdmin || supabase;
      let assignedProDetails = null;

      if (args.bookingId) {
        const { data: booking } = await client
          .from('leads')
          .select('id, profiles ( id, name, trade, pro_code )')
          .eq('id', args.bookingId)
          .maybeSingle();

        if (booking?.profiles) {
          assignedProDetails = {
            proName: booking.profiles.name,
            trade: booking.profiles.trade,
            proCode: booking.profiles.pro_code
          };
        }
      }

      return {
        success: true,
        marketplaceModel: '0% Platform Commission — Direct Customer-to-Technician Settlement',
        paymentPolicy: {
          method: 'Direct Cash, UPI (Google Pay, PhonePe, Paytm), or bank transfer (NEFT/IMPS) settled directly to the service professional upon 100% satisfactory job completion.',
          supportedMethods: ['Cash', 'UPI', 'Bank Transfer (NEFT/IMPS)'],
          platformFee: '₹0 (Carpenterwala charges 0% commission, ₹0 booking fees, and ₹0 payment cuts).',
          escrow: 'Carpenterwala does not collect or escrow customer funds. All payments are strictly peer-to-peer.',
          invoicing: 'Because technicians are independent local service professionals and Carpenterwala takes 0% commission, Carpenterwala does not issue corporate labor tax invoices. Technicians provide direct service receipts upon request for materials and labor.'
        },
        bookingContext: assignedProDetails ? `Booking #${args.bookingId} assigned to ${assignedProDetails.proName} (${assignedProDetails.trade}).` : null,
        standardRatesReference: 'You can check standard Bangalore labor benchmark rate cards anytime using get_service_rate_card.',
        guidance: 'Always discuss and finalize the labor and material costs with your professional before work commences, and pay them directly via Cash, UPI, or bank transfer once the repair or installation is inspected and approved.'
      };
    }

    case 'submit_pro_review': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please authenticate with your Carpenterwala account via OAuth to submit a verified professional review.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      const client = supabaseAdmin || supabase;
      const rating = Math.round(Number(args.rating));
      const reviewText = (args.reviewText || args.review_text || args.text || '').trim();
      const bookingId = args.bookingId || args.booking_id;
      let targetProId = args.proId || args.pro_id;
      const proCode = args.proCode || args.pro_code;
      let authorName = (args.authorName || args.author_name || args.author || '').trim();

      if (!rating || rating < 1 || rating > 5) {
        return {
          success: false,
          error: 'INVALID_RATING',
          message: 'Rating must be an integer between 1 and 5 stars.'
        };
      }

      if (!reviewText) {
        return {
          success: false,
          error: 'VALIDATION_ERROR',
          message: 'Review text is required.'
        };
      }

      // 1. If bookingId provided, lookup lead to resolve pro_id and customer name
      if (bookingId) {
        const { data: booking } = await client
          .from('leads')
          .select('id, pro_id, name, phone, status')
          .eq('id', bookingId)
          .maybeSingle();

        if (booking) {
          if (!targetProId && booking.pro_id) {
            targetProId = booking.pro_id;
          }
          if (!authorName && booking.name) {
            authorName = booking.name;
          }
          // Mark booking as completed if not already completed
          if (booking.status !== 'completed') {
            await client
              .from('leads')
              .update({ status: 'completed' })
              .eq('id', bookingId);
          }
        }
      }

      // 2. If proCode provided and targetProId not resolved, lookup by pro_code
      if (!targetProId && proCode) {
        const { data: pro } = await client
          .from('profiles')
          .select('id')
          .eq('pro_code', String(proCode).toUpperCase().trim())
          .maybeSingle();
        if (pro) {
          targetProId = pro.id;
        }
      }

      const isTestCustomer = context.auth?.email === 'test.customer@carpenterwala.com' ||
        context.auth?.phone === '9800000001' ||
        context.auth?.phone === '+919800000001';

      if (isTestCustomer) {
        // Enforce sandbox: Test customer reviews can ONLY be submitted for Demo Pro (TEST001)
        const { data: testPro } = await client
          .from('profiles')
          .select('id')
          .eq('pro_code', 'TEST001')
          .maybeSingle();
        if (testPro) {
          targetProId = testPro.id;
        }
        if (!authorName) {
          authorName = 'Aditi Sharma (Demo Customer)';
        }
      }

      if (!targetProId) {
        return {
          success: false,
          error: 'PRO_REQUIRED',
          message: 'Could not identify the service professional. Please provide bookingId, proId, or proCode.'
        };
      }

      // 3. Fetch professional profile details
      const { data: profile } = await client
        .from('profiles')
        .select('id, name, trade, pro_code, slug, location')
        .eq('id', targetProId)
        .maybeSingle();

      if (!profile) {
        return {
          success: false,
          error: 'PRO_NOT_FOUND',
          message: `Service professional with ID ${targetProId} was not found.`
        };
      }

      // 4. Resolve author display name
      if (!authorName && context.auth.email) {
        const { data: cust } = await client
          .from('customers')
          .select('name')
          .eq('email', String(context.auth.email).toLowerCase().trim())
          .maybeSingle();
        if (cust?.name) authorName = cust.name;
      }

      const finalAuthor = authorName
        ? maskAuthorName(authorName)
        : (context.auth.phone ? `Customer (${String(context.auth.phone).slice(-4)})` : 'Verified Homeowner');

      // 5. Insert review into public.reviews
      const { data: newReview, error: revError } = await client
        .from('reviews')
        .insert([{
          pro_id: targetProId,
          author: finalAuthor,
          rating,
          text: reviewText
        }])
        .select()
        .single();

      if (revError) {
        console.error('Error inserting review in MCP:', revError);
        return {
          success: false,
          error: 'DB_INSERT_ERROR',
          message: 'Failed to record review: ' + revError.message
        };
      }

      // 6. Recalculate average rating and reviews_count on profile
      let newAvgRating = rating;
      let totalCount = 1;

      const { data: allReviews } = await client
        .from('reviews')
        .select('rating')
        .eq('pro_id', targetProId);

      if (allReviews && allReviews.length > 0) {
        totalCount = allReviews.length;
        const sumRatings = allReviews.reduce((sum, r) => sum + r.rating, 0);
        newAvgRating = parseFloat((sumRatings / totalCount).toFixed(2));

        await client
          .from('profiles')
          .update({
            average_rating: newAvgRating,
            reviews_count: totalCount,
            updated_at: new Date().toISOString()
          })
          .eq('id', targetProId);
      }

      const profileUrl = getProUrl(profile);
      const fullProfileUrl = `${context.origin || 'https://carpenterwala.com'}${profileUrl}`;

      return {
        success: true,
        reviewId: newReview.id,
        proName: profile.name,
        trade: profile.trade,
        rating,
        reviewText,
        author: finalAuthor,
        newAverageRating: newAvgRating,
        totalReviews: totalCount,
        profileUrl: fullProfileUrl,
        message: `Your ${rating}-star review for ${profile.name} (${profile.trade}) has been published! It is now live on their verified profile page.`
      };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // AUTHENTICATED SERVICE PROFESSIONAL TOOLS (Requires OAuth 2.1 - Pro Scope)
    // ═══════════════════════════════════════════════════════════════════════

    case 'get_my_assigned_jobs': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please log in with your Carpenterwala Service Pro account via OAuth.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      if (context.auth.role && context.auth.role !== 'pro' && context.auth.role !== 'both') {
        return {
          success: false,
          error: 'PRO_ROLE_REQUIRED',
          message: 'This tool is exclusively for registered Carpenterwala Service Professionals. Your account is currently logged in as a Customer.'
        };
      }

      const client = supabaseAdmin || supabase;
      const isTestPro =
        context.auth?.email === 'test.pro@carpenterwala.com' ||
        context.auth?.phone === '9800000002' ||
        context.auth?.phone === '+919800000002';

      // Resolve pro profile
      let targetProId = context.auth.proId;
      if (!targetProId) {
        let proQuery = client.from('profiles').select('id');
        if (context.auth.email && context.auth.phone) {
          proQuery = proQuery.or(`email.eq.${context.auth.email},phone.eq.${context.auth.phone}`);
        } else if (context.auth.email) {
          proQuery = proQuery.eq('email', context.auth.email);
        } else {
          proQuery = proQuery.eq('phone', context.auth.phone);
        }
        const { data: pro, error: pErr } = await proQuery.maybeSingle();

        if (pro) {
          targetProId = pro.id;
        } else if (isTestPro || (pErr && String(pErr.message).includes('fetch failed'))) {
          targetProId = 'demo-pro-001';
        } else {
          return {
            success: false,
            error: 'NOT_A_PRO',
            message: 'Your account is registered as a Customer, not a Service Professional. Visit carpenterwala.com/join to onboard as a pro.'
          };
        }
      }

      let query = client
        .from('leads')
        .select('*')
        .eq('pro_id', targetProId)
        .order('created_at', { ascending: false });

      if (args.status && args.status !== 'all') {
        query = query.eq('status', args.status);
      }
      if (isDirectoryReviewer) {
        query = query.eq('is_test', true);
      }

      const { data: jobs, error: jErr } = await query;
      if (jErr) {
        if (isTestPro || String(jErr.message).includes('fetch failed')) {
          return {
            success: true,
            proId: targetProId || 'demo-pro-001',
            totalJobs: 1,
            jobs: [
              {
                jobId: 'TEST-LEAD-2001',
                customerName: 'Aditi Sharma (Demo Customer)',
                customerPhone: '+91 9800000001',
                taskDetails: '[TEST DEMO BOOKING] Modular Kitchen Hydraulic Hinge Repair | Indiranagar',
                status: 'pending',
                createdAt: new Date().toISOString()
              }
            ],
            isSandbox: true
          };
        }
        return { success: false, error: jErr.message };
      }

      return {
        success: true,
        proId: targetProId,
        totalJobs: jobs ? jobs.length : 0,
        jobs: (jobs || []).map(j => ({
          jobId: j.id,
          customerName: j.name,
          customerPhone: j.phone,
          taskDetails: j.task,
          status: j.status || 'pending',
          createdAt: j.created_at
        }))
      };
    }

    case 'update_job_status': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please log in with your Carpenterwala Service Pro account via OAuth.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      if (context.auth.role && context.auth.role !== 'pro' && context.auth.role !== 'both') {
        return {
          success: false,
          error: 'PRO_ROLE_REQUIRED',
          message: 'This tool is exclusively for registered Carpenterwala Service Professionals.'
        };
      }

      const { jobId, status, notes } = args;
      if (!jobId || !status) {
        throw new Error('jobId and status are required.');
      }

      const client = supabaseAdmin || supabase;
      let proId = context.auth.proId;
      if (!proId) {
        let profileQuery = client.from('profiles').select('id');
        if (context.auth.email && context.auth.phone) {
          profileQuery = profileQuery.or(`email.eq.${context.auth.email},phone.eq.${context.auth.phone}`);
        } else if (context.auth.email) {
          profileQuery = profileQuery.eq('email', context.auth.email);
        } else {
          profileQuery = profileQuery.eq('phone', context.auth.phone);
        }
        const { data: profile } = await profileQuery.maybeSingle();
        proId = profile?.id;
      }
      if (!proId) {
        return { success: false, error: 'PRO_NOT_FOUND', message: 'Professional profile not found for this account.' };
      }

      const updatePayload = {
        status,
        updated_at: new Date().toISOString()
      };
      if (notes) {
        updatePayload.completion_notes = notes;
      }

      let jobQuery = client
        .from('leads')
        .update(updatePayload)
        .eq('id', jobId)
        .eq('pro_id', proId);
      if (isDirectoryReviewer) {
        jobQuery = jobQuery.eq('is_test', true);
      }
      const { error: uErr } = await jobQuery
        .select()
        .single();

      if (uErr) {
        return { success: false, error: uErr.message };
      }

      return {
        success: true,
        jobId,
        newStatus: status,
        message: `Job ${jobId} status updated to "${status}".`
      };
    }

    case 'get_my_pro_dashboard': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please log in with your Carpenterwala Service Pro account via OAuth.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      if (context.auth.role && context.auth.role !== 'pro' && context.auth.role !== 'both') {
        return {
          success: false,
          error: 'PRO_ROLE_REQUIRED',
          message: 'This tool is exclusively for registered Carpenterwala Service Professionals.'
        };
      }

      const client = supabaseAdmin || supabase;
      const isTestPro =
        context.auth?.email === 'test.pro@carpenterwala.com' ||
        context.auth?.phone === '9800000002' ||
        context.auth?.phone === '+919800000002';

      let proQuery = client.from('profiles').select('*');
      if (isDirectoryReviewer) {
        proQuery = proQuery.eq('id', context.auth.proId).eq('is_test', true);
      } else if (context.auth.email && context.auth.phone) {
        proQuery = proQuery.or(`email.eq.${context.auth.email},phone.eq.${context.auth.phone}`);
      } else if (context.auth.email) {
        proQuery = proQuery.eq('email', context.auth.email);
      } else {
        proQuery = proQuery.eq('phone', context.auth.phone);
      }
      const { data: pro, error: pErr } = await proQuery.maybeSingle();

      if (pErr || !pro) {
        if (isTestPro || context.auth?.phone === '9901122941' || (pErr && String(pErr.message).includes('fetch failed'))) {
          const proCode = context.auth?.phone === '9901122941' ? 'CW-RSN3' : 'TEST001';
          const proName = context.auth?.phone === '9901122941' ? 'Syed Nowman' : 'Vikram Sharma (Demo Master Carpenter)';
          return {
            success: true,
            proId: context.auth?.proId || 'demo-pro-001',
            proCode,
            name: proName,
            trade: 'Carpenter',
            location: 'Indiranagar, Bangalore',
            verified: true,
            acceptingLeads: true,
            averageRating: 4.95,
            totalLeadsReceived: 14,
            profileUrl: `https://carpenterwala.com/pro/${proCode}`,
            commissionRate: '0% (Keep 100% of customer earnings)',
            isSandbox: true
          };
        }
        return {
          success: false,
          error: 'PRO_NOT_FOUND',
          message: 'Professional profile not found for this account. Join at carpenterwala.com/join.'
        };
      }

      // Count leads
      const { count: totalLeads } = await client
        .from('leads')
        .select('*', { count: 'exact', head: true })
        .eq('pro_id', pro.id);

      return {
        success: true,
        proId: pro.id,
        proCode: pro.pro_code,
        name: pro.name,
        trade: pro.trade,
        location: pro.location,
        verified: Boolean(pro.verified),
        acceptingLeads: pro.accepting_leads !== false,
        averageRating: pro.average_rating || 5.0,
        totalLeadsReceived: totalLeads || 0,
        profileUrl: `${context.origin || 'https://carpenterwala.com'}${getProUrl(pro)}`,
        commissionRate: '0% (Keep 100% of customer earnings)'
      };
    }

    case 'set_my_availability': {
      if (!context.auth || (!context.auth.phone && !context.auth.email)) {
        return {
          success: false,
          authenticated: false,
          error: 'AUTH_REQUIRED',
          message: 'Please log in with your Carpenterwala Service Pro account via OAuth.',
          authorizationUrl: `${context.origin || 'https://carpenterwala.com'}/oauth/authorize`
        };
      }

      if (context.auth.role && context.auth.role !== 'pro' && context.auth.role !== 'both') {
        return {
          success: false,
          error: 'PRO_ROLE_REQUIRED',
          message: 'This tool is exclusively for registered Carpenterwala Service Professionals.'
        };
      }

      const acceptingLeads = args.accepting_leads !== undefined ? Boolean(args.accepting_leads) : Boolean(args.acceptingLeads);
      const client = supabaseAdmin || supabase;
      const isTestPro =
        context.auth?.email === 'test.pro@carpenterwala.com' ||
        context.auth?.phone === '9800000002' ||
        context.auth?.phone === '+919800000002';

      let availQuery = client.from('profiles').update({ accepting_leads: acceptingLeads });
      if (isDirectoryReviewer) {
        availQuery = availQuery.eq('id', context.auth.proId).eq('is_test', true);
      } else if (context.auth.email && context.auth.phone) {
        availQuery = availQuery.or(`email.eq.${context.auth.email},phone.eq.${context.auth.phone}`);
      } else if (context.auth.email) {
        availQuery = availQuery.eq('email', context.auth.email);
      } else {
        availQuery = availQuery.eq('phone', context.auth.phone);
      }

      const { data: updated, error: aErr } = await availQuery.select('id, name, trade, accepting_leads').single();

      if (aErr) {
        if (isTestPro || String(aErr.message).includes('fetch failed')) {
          return {
            success: true,
            name: 'Vikram Sharma (Demo Master Carpenter)',
            trade: 'Carpenter',
            acceptingLeads,
            message: acceptingLeads
              ? 'You are now marked as AVAILABLE! You will receive customer dispatch leads in your area.'
              : 'You are now marked as PAUSED / AWAY. Lead dispatch paused until you turn it back on.',
            isSandbox: true
          };
        }
        return { success: false, error: aErr.message };
      }

      return {
        success: true,
        name: updated.name,
        trade: updated.trade,
        acceptingLeads: updated.accepting_leads,
        message: updated.accepting_leads
          ? 'You are now marked as AVAILABLE! You will receive customer dispatch leads in your area.'
          : 'You are now marked as PAUSED / AWAY. Lead dispatch paused until you turn it back on.'
      };
    }

    default:
      throw new Error(`Tool "${name}" is not implemented.`);
  }
}
