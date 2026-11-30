import { NextResponse } from 'next/server';
import { parseWarrantyDocument } from '@/lib/warranty-ocr';
import { decryptToken } from '@/lib/crypto';
import { isValidAdminToken } from '@/lib/admin-auth';
import { checkWindowRateLimit, getClientIp, buildRateLimitHeaders } from '@/lib/rate-limiter';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
]);

// 6 MB Base64 character limit (~4.5 MB binary file) to prevent memory exhaustion DoS
const MAX_IMAGE_BASE64_LENGTH = 6 * 1024 * 1024;

function getAuthorizedCaller(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim() ||
                request.headers.get('x-customer-auth') ||
                new URL(request.url).searchParams.get('token');

  if (!token) return null;

  // 1. Admin token check
  if (isValidAdminToken(token)) {
    return { isAdmin: true, role: 'admin' };
  }

  // 2. Customer session or OAuth token check
  const decrypted = decryptToken(token);
  if (!decrypted) return null;
  if (decrypted.expiresAt && decrypted.expiresAt < Date.now()) return null;

  if (
    decrypted.type === 'customer_session' ||
    decrypted.type === 'customer_otp' ||
    (decrypted.type === 'oauth_access_token' && (decrypted.scopes?.includes('customer') || decrypted.role === 'customer'))
  ) {
    return decrypted;
  }

  return null;
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);

    // 1. Enforce Authentication (Customer or Admin)
    const auth = getAuthorizedCaller(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized: Valid customer or admin session required for OCR document scanning' },
        { status: 401 }
      );
    }

    // 2. Rate Limiting: Max 15 OCR scans per 15 minutes per IP/User to prevent AI quota exhaustion
    const callerId = auth.phone || auth.email || ip;
    const rateCheck = checkWindowRateLimit({
      key: `customer-ocr:${ip}:${callerId}`,
      maxAttempts: 15,
      windowMs: 15 * 60 * 1000
    });

    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many document OCR requests. Please wait a few minutes before scanning more receipts.' },
        { status: 429, headers: buildRateLimitHeaders(rateCheck, 15) }
      );
    }

    // 3. Request parsing & size validation
    const body = await request.json();
    const imageBase64 = body.imageBase64 || body.image;
    const rawMime = body.mimeType || body.fileType || 'image/jpeg';
    const mimeType = String(rawMime).toLowerCase().trim();

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json(
        { error: 'Image data (base64 string) is required for OCR extraction.' },
        { status: 400 }
      );
    }

    if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      return NextResponse.json(
        { error: 'Image file exceeds maximum allowable size of 4.5MB. Please upload a smaller image or compressed scan.' },
        { status: 413 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: `Unsupported MIME type "${mimeType}". Allowed formats: image/jpeg, image/png, image/webp, application/pdf.` },
        { status: 415 }
      );
    }

    // 4. Process Document OCR
    const result = await parseWarrantyDocument({ imageBase64, mimeType });
    return NextResponse.json(result, {
      headers: buildRateLimitHeaders(rateCheck, 15)
    });
  } catch (error) {
    console.error('Error in OCR extraction endpoint:', error);
    return NextResponse.json(
      { error: 'Failed to process document OCR: ' + error.message },
      { status: 500 }
    );
  }
}
