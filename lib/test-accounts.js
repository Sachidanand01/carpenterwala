/**
 * Single source of truth for Carpenterwala sandbox test accounts
 * shared across OAuth MCP flows and website Customer / Pro portals.
 *
 * Isolation guarantees:
 * - test.customer@carpenterwala.com (9800000001) can sign in with OTP 999999,
 *   but is strictly sandboxed to Demo Pro Vikram Sharma (TEST001) and can NEVER
 *   book, alert, or review live technicians.
 * - test.pro@carpenterwala.com (9800000002 / TEST001) can sign in with OTP 999999,
 *   stays hidden from live public directory/bookings, and ONLY sees sandbox test leads.
 */

export const FIXED_TEST_OTP = '999999';

export const TEST_CUSTOMER = {
  email: 'test.customer@carpenterwala.com',
  phone: '9800000001',
  firstName: 'Aditi',
  lastName: 'Sharma',
  name: 'Aditi Sharma'
};

export const TEST_PRO = {
  email: 'test.pro@carpenterwala.com',
  phone: '9800000002',
  proCode: 'TEST001',
  name: 'Vikram Sharma'
};

function normalizeDigits(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

export function isTestCustomerIdentity({ email, phone } = {}) {
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  const cleanPhone = normalizeDigits(phone);
  return cleanEmail === TEST_CUSTOMER.email || cleanPhone === TEST_CUSTOMER.phone;
}

export function isTestProIdentity({ email, phone, proCode } = {}) {
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  const cleanPhone = normalizeDigits(phone);
  const cleanCode = proCode ? String(proCode).trim().toUpperCase() : '';
  return (
    cleanEmail === TEST_PRO.email ||
    cleanPhone === TEST_PRO.phone ||
    cleanCode === TEST_PRO.proCode
  );
}

export async function getTestProProfile(client) {
  if (!client) return null;
  const { data: byCode } = await client
    .from('profiles')
    .select('id, pro_code, slug, name, email, phone, trade, location, verified, is_test')
    .eq('pro_code', TEST_PRO.proCode)
    .maybeSingle();
  if (byCode) return byCode;

  const { data: byEmail } = await client
    .from('profiles')
    .select('id, pro_code, slug, name, email, phone, trade, location, verified, is_test')
    .eq('email', TEST_PRO.email)
    .maybeSingle();
  return byEmail || null;
}
