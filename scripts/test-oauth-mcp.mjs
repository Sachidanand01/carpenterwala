/**
 * Comprehensive verification suite for Carpenterwala OAuth 2.1 PKCE & Authenticated MCP Tools
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// 1. Load .env.local BEFORE importing modules that depend on Supabase environment variables
try {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        process.env[key] = val;
      }
    }
  }
} catch (e) {
  console.warn('Could not read .env.local:', e.message);
}

// 2. Dynamically import modules now that process.env is populated
const {
  verifyCodeChallenge,
  isValidRedirectUri,
  createAuthorizationCode,
  verifyAuthorizationCode,
  createOAuthAccessToken,
  verifyOAuthAccessToken
} = await import('../lib/oauth.js');
const { executeTool } = await import('../lib/mcp/tool-handlers.js');
const { MCP_TOOLS } = await import('../lib/mcp/tool-definitions.js');

let passed = 0;
let failed = 0;

function assert(condition, testName, detail = '') {
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
    failed++;
  }
}

async function runTests() {
  console.log('\n=== CARPENTERWALA OAUTH 2.1 & MCP TOOLS VERIFICATION ===\n');

  // Test 1: Redirect URI Validation
  console.log('1. Redirect URI Validation:');
  assert(isValidRedirectUri('https://chatgpt.com/api/v1/auth/callback'), 'Validates ChatGPT redirect URI');
  assert(isValidRedirectUri('https://claude.ai/oauth/callback'), 'Validates Claude.ai redirect URI');
  assert(isValidRedirectUri('https://claude.com/api/mcp/auth_callback'), 'Validates Claude.com redirect URI');
  assert(isValidRedirectUri('https://oauth-redirect.googleusercontent.com/r/carpenterwala-mcp'), 'Validates Google OAuth redirect URI');
  assert(isValidRedirectUri('https://oauth-redirect-sandbox.googleusercontent.com/r/carpenterwala-mcp'), 'Validates Google OAuth sandbox redirect URI');
  assert(isValidRedirectUri('https://antigravity.google/oauth-callback'), 'Validates Antigravity redirect URI');
  assert(isValidRedirectUri('http://localhost:3000/callback'), 'Validates localhost dev URI');
  assert(isValidRedirectUri('http://[::1]:3000/callback'), 'Validates IPv6 loopback dev URI');
  assert(isValidRedirectUri('https://carpenterwala.com/oauth/callback'), 'Validates Carpenterwala URI');
  assert(!isValidRedirectUri('https://evil.googleusercontent.com/callback'), 'Rejects arbitrary googleusercontent.com subdomain');
  assert(!isValidRedirectUri('https://oauth-redirect.googleusercontent.com.evil.com/callback'), 'Rejects spoofed Google OAuth domain');
  assert(!isValidRedirectUri('http://oauth-redirect.googleusercontent.com/r/test'), 'Rejects non-HTTPS Google OAuth redirect URI');
  assert(!isValidRedirectUri('https://malicious-site.com/callback'), 'Rejects unauthorized redirect URI');

  // Test 2: PKCE Verification (RFC 7636 S256 & plain)
  console.log('\n2. PKCE Verification (S256 & plain):');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

  assert(verifyCodeChallenge(codeVerifier, codeChallenge, 'S256'), 'Validates matching S256 code_verifier');
  assert(!verifyCodeChallenge('wrong_verifier', codeChallenge, 'S256'), 'Rejects non-matching S256 code_verifier');
  assert(verifyCodeChallenge('test_plain_123', 'test_plain_123', 'plain'), 'Validates plain code_verifier');
  assert(!verifyCodeChallenge('wrong_plain', 'test_plain_123', 'plain'), 'Rejects non-matching plain code_verifier');

  // Test 3: Authorization Code Lifecycle
  console.log('\n3. Authorization Code Lifecycle:');
  const authCode = createAuthorizationCode({
    phone: '9876543210',
    role: 'customer',
    clientId: 'chatgpt',
    redirectUri: 'https://chatgpt.com/api/v1/auth/callback',
    codeChallenge,
    codeChallengeMethod: 'S256',
    scopes: ['customer']
  });
  assert(typeof authCode === 'string' && authCode.length > 20, 'Issues encrypted authorization code string');

  const decryptedCode = verifyAuthorizationCode(authCode);
  assert(decryptedCode !== null, 'Successfully unpacks valid authorization code');
  assert(decryptedCode?.phone === '9876543210', 'Preserves phone number in authorization code');
  assert(decryptedCode?.role === 'customer', 'Preserves customer role');
  assert(decryptedCode?.codeChallenge === codeChallenge, 'Preserves code_challenge');
  assert(verifyAuthorizationCode('invalid_tampered_code') === null, 'Rejects invalid or tampered authorization code');

  // Test 4: Access Token Minting & Bearer Parsing
  console.log('\n4. OAuth 2.1 Access Token Verification:');
  const accessToken = createOAuthAccessToken({
    phone: '9876543210',
    role: 'customer',
    clientId: 'chatgpt',
    scopes: ['customer']
  });
  assert(typeof accessToken === 'string' && accessToken.length > 20, 'Issues encrypted access token');

  const tokenWithBearer = `Bearer ${accessToken}`;
  const verifiedToken = verifyOAuthAccessToken(tokenWithBearer);
  assert(verifiedToken !== null, 'Successfully verifies Bearer token header');
  assert(verifiedToken?.phone === '9876543210', 'Payload contains authenticated customer phone');
  assert(verifiedToken?.role === 'customer', 'Payload contains customer role');
  assert(verifyOAuthAccessToken('Bearer wrong_token') === null, 'Rejects forged Bearer token');
  assert(verifyOAuthAccessToken('') === null, 'Rejects empty token header');

  // Test 5: Tool Count and Schema Registry
  console.log('\n5. Tool Registry Integrity:');
  assert(MCP_TOOLS.length === 23, 'MCP_TOOLS registry contains exactly 23 tools', `Actual: ${MCP_TOOLS.length}`);

  const toolNames = MCP_TOOLS.map(t => t.name);
  const expectedTools = [
    'start_carpenterwala_onboarding',
    'check_onboarding_status',
    'search_verified_pros',
    'get_service_rate_card',
    'calculate_service_estimate',
    'request_service_callback',
    'get_my_warranties',
    'get_warranty_upload_ticket',
    'ocr_warranty_document',
    'register_warranty',
    'update_warranty',
    'delete_warranty',
    'get_my_bookings',
    'book_service_job',
    'cancel_service_booking',
    'reschedule_service_booking',
    'get_professional_contact_channel',
    'get_payment_and_invoice_policy',
    'submit_pro_review',
    'get_my_assigned_jobs',
    'update_job_status',
    'get_my_pro_dashboard',
    'set_my_availability'
  ];
  for (const name of expectedTools) {
    assert(toolNames.includes(name), `Registry includes tool "${name}"`);
  }

  // Test 5b: Per-tool auth declarations (OpenAI Apps SDK mixed auth)
  console.log('\n5b. Per-Tool Security Schemes:');
  for (const name of ['search_verified_pros', 'calculate_service_estimate', 'get_service_rate_card', 'check_onboarding_status', 'start_carpenterwala_onboarding']) {
    const tool = MCP_TOOLS.find(t => t.name === name);
    assert(tool?.securitySchemes?.[0]?.type === 'noauth', `${name} declares top-level noauth`);
    assert(tool?._meta?.securitySchemes?.[0]?.type === 'noauth', `${name} mirrors noauth in _meta`);
  }
  for (const [name, scope] of [['request_service_callback', 'customer'], ['get_my_warranties', 'customer'], ['book_service_job', 'customer'], ['get_my_assigned_jobs', 'pro']]) {
    const scheme = MCP_TOOLS.find(t => t.name === name)?.securitySchemes?.[0];
    assert(scheme?.type === 'oauth2' && scheme.scopes?.includes(scope), `${name} declares oauth2 (${scope})`);
  }

  // Test 6: Public Tools Execute Without Auth
  console.log('\n6. Public Tools Execution (No Auth Required):');
  const rateCardRes = await executeTool('get_service_rate_card', { serviceCategory: 'carpentry' }, { ip: '127.0.0.1' });
  assert(Boolean(rateCardRes.rates), 'get_service_rate_card succeeds without auth');
  assert(Array.isArray(rateCardRes.rates) && rateCardRes.rates.length > 0, 'Rate card returns labor rates');

  const estimateRes = await executeTool('calculate_service_estimate', {
    calculatorType: 'paint_cost',
    params: { carpetAreaSqFt: 1000 }
  }, { ip: '127.0.0.1' });
  assert(Boolean(estimateRes.calculator), 'calculate_service_estimate succeeds without auth');

  const searchRes = await executeTool('search_verified_pros', { trade: 'carpentry', limit: 3 }, { ip: '127.0.0.1', auth: null });
  assert(Array.isArray(searchRes.professionals), 'search_verified_pros succeeds without auth');

  let phoneOnlyRejected = false;
  try {
    await executeTool('check_onboarding_status', { phone_number: '9876543210' }, { ip: '127.0.0.1', auth: null });
  } catch (err) {
    phoneOnlyRejected = /session_token/i.test(err.message);
  }
  assert(phoneOnlyRejected, 'check_onboarding_status rejects bare phone_number lookup without session_token');

  // Test 7: Customer Tools Auth Gating
  console.log('\n7. Customer Tools Auth Gating:');
  const unauthCallback = await executeTool('request_service_callback', {
    customerName: 'Guest User',
    customerPhone: '9876543210',
    trade: 'carpentry',
    locality: 'Indiranagar',
    description: 'Door hinge repair'
  }, { ip: '127.0.0.1', auth: null });
  assert(unauthCallback.success === false, 'request_service_callback fails without auth');
  assert(unauthCallback.error === 'AUTH_REQUIRED', 'request_service_callback returns AUTH_REQUIRED');
  const unauthWarranties = await executeTool('get_my_warranties', {}, { ip: '127.0.0.1', auth: null });
  assert(unauthWarranties.success === false, 'get_my_warranties fails without auth');
  assert(unauthWarranties.error === 'AUTH_REQUIRED', 'get_my_warranties returns AUTH_REQUIRED');
  assert(Boolean(unauthWarranties.authorizationUrl), 'get_my_warranties provides authorizationUrl');

  const unauthBookings = await executeTool('get_my_bookings', {}, { ip: '127.0.0.1', auth: null });
  assert(unauthBookings.success === false, 'get_my_bookings fails without auth');
  assert(unauthBookings.error === 'AUTH_REQUIRED', 'get_my_bookings returns AUTH_REQUIRED');

  const unauthOcr = await executeTool('ocr_warranty_document', { imageBase64: 'test' }, { ip: '127.0.0.1', auth: null });
  assert(unauthOcr.success === false, 'ocr_warranty_document fails without auth');
  assert(unauthOcr.error === 'AUTH_REQUIRED', 'ocr_warranty_document returns AUTH_REQUIRED');

  // Customer Tool Execution With Valid Customer Token (phone with real test warranty: 6459509506)
  const customerAuth = { phone: '6459509506', role: 'customer' };
  const customerWarranties = await executeTool('get_my_warranties', {}, { ip: '127.0.0.1', auth: customerAuth });
  assert(customerWarranties.success === true, 'get_my_warranties succeeds with customer auth', JSON.stringify(customerWarranties));
  assert(Boolean(customerWarranties.user), 'get_my_warranties returns customer user');
  assert(Array.isArray(customerWarranties.warranties), 'get_my_warranties returns warranties array');

  // Customer Tool Execution With Valid EMAIL Token (contact@carpenterwala.com)
  const emailAuth = { email: 'contact@carpenterwala.com', role: 'customer' };
  const emailWarranties = await executeTool('get_my_warranties', {}, { ip: '127.0.0.1', auth: emailAuth });
  assert(emailWarranties.success === true, 'get_my_warranties succeeds with email auth', JSON.stringify(emailWarranties));
  assert(emailWarranties.user === 'contact@carpenterwala.com', 'get_my_warranties returns authenticated email');

  const customerBookings = await executeTool('get_my_bookings', {}, { ip: '127.0.0.1', auth: customerAuth });
  assert(customerBookings.success === true, 'get_my_bookings succeeds with customer auth', JSON.stringify(customerBookings));

  const customerOcr = await executeTool('ocr_warranty_document', { imageBase64: 'data:image/jpeg;base64,1234' }, { ip: '127.0.0.1', auth: customerAuth });
  assert(customerOcr.success === true, 'ocr_warranty_document succeeds with customer auth', JSON.stringify(customerOcr));
  assert(Boolean(customerOcr.extracted), 'ocr_warranty_document returns extracted fields');

  // Customer Direct Booking
  const bookingRes = await executeTool('book_service_job', {
    trade: 'carpentry',
    locality: 'Indiranagar',
    taskDescription: 'Modular wardrobe soft-close hinge replacement'
  }, { ip: '127.0.0.1', auth: customerAuth });
  assert(bookingRes.success === true, 'book_service_job creates booking with customer auth');
  assert(Boolean(bookingRes.bookingId), 'book_service_job returns bookingId');

  // Test 8: Pro Tools Auth & Role Gating
  console.log('\n8. Pro Tools Auth & Role Gating:');
  const unauthAssigned = await executeTool('get_my_assigned_jobs', {}, { ip: '127.0.0.1', auth: null });
  assert(unauthAssigned.success === false, 'get_my_assigned_jobs fails without auth');
  assert(unauthAssigned.error === 'AUTH_REQUIRED', 'get_my_assigned_jobs returns AUTH_REQUIRED');

  // Pro tool called with customer-only role
  const customerCallingProTool = await executeTool('get_my_assigned_jobs', {}, { ip: '127.0.0.1', auth: customerAuth });
  assert(customerCallingProTool.success === false, 'Pro tool rejects customer-only role');
  assert(customerCallingProTool.error === 'PRO_ROLE_REQUIRED', 'Pro tool returns PRO_ROLE_REQUIRED');

  // Pro tool called with verified pro in database (Syed Nowman, ID 9, CW-RSN3, phone 9901122941)
  const proAuth = { phone: '9901122941', role: 'pro', proId: 9 };

  // Customer tools called with pro-only role must be blocked with CUSTOMER_ROLE_REQUIRED
  const proCallingCustomerBookings = await executeTool('get_my_bookings', {}, { ip: '127.0.0.1', auth: proAuth });
  assert(proCallingCustomerBookings.success === false, 'Customer get_my_bookings rejects pro-only role');
  assert(proCallingCustomerBookings.error === 'CUSTOMER_ROLE_REQUIRED', 'Customer get_my_bookings returns CUSTOMER_ROLE_REQUIRED');
  assert(Array.isArray(proCallingCustomerBookings.suggestedTools) && proCallingCustomerBookings.suggestedTools.includes('get_my_assigned_jobs'), 'Suggests get_my_assigned_jobs when pro calls get_my_bookings');

  const proCallingCustomerWarranties = await executeTool('get_my_warranties', {}, { ip: '127.0.0.1', auth: proAuth });
  assert(proCallingCustomerWarranties.success === false, 'Customer get_my_warranties rejects pro-only role');
  assert(proCallingCustomerWarranties.error === 'CUSTOMER_ROLE_REQUIRED', 'Customer get_my_warranties returns CUSTOMER_ROLE_REQUIRED');

  const proAssigned = await executeTool('get_my_assigned_jobs', {}, { ip: '127.0.0.1', auth: proAuth });
  assert(proAssigned.success === true, 'get_my_assigned_jobs succeeds with pro auth', JSON.stringify(proAssigned));

  const proDashboard = await executeTool('get_my_pro_dashboard', {}, { ip: '127.0.0.1', auth: proAuth });
  assert(proDashboard.success === true, 'get_my_pro_dashboard succeeds with pro auth', JSON.stringify(proDashboard));
  assert(proDashboard.proCode === 'CW-RSN3', 'pro dashboard returns correct pro_code');

  // Pro Availability Toggle
  const availRes = await executeTool('set_my_availability', { accepting_leads: true }, { ip: '127.0.0.1', auth: proAuth });
  assert(availRes.success === true, 'set_my_availability succeeds with pro auth', JSON.stringify(availRes));
  assert(availRes.acceptingLeads === true, 'set_my_availability enables accepting_leads');

  // Summary
  console.log('\n========================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
