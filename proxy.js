import { NextResponse } from 'next/server';

// In-memory sliding window rate limiter for anti-scraping protection
// Tracks request timestamps per client IP for protected pro directory & profile routes
const scraperTracker = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 60 seconds
const MAX_REQUESTS_PER_WINDOW = 40; // Max 40 profile/directory views per minute per IP

// Periodically purge entries older than window
if (typeof setInterval !== 'undefined') {
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of scraperTracker.entries()) {
      const active = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
      if (active.length === 0) {
        scraperTracker.delete(ip);
      } else {
        scraperTracker.set(ip, active);
      }
    }
  }, 5 * 60 * 1000);
  if (cleanup.unref) cleanup.unref();
}

function checkScraperRateLimit(ip) {
  const now = Date.now();
  const timestamps = scraperTracker.get(ip) || [];
  const recent = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    return { limited: true, retryAfter: Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000) };
  }

  recent.push(now);
  scraperTracker.set(ip, recent);
  return { limited: false };
}

export function proxy(request) {
  const host = request.headers.get('host') || '';
  const proto = request.headers.get('x-forwarded-proto');
  // Security Hardening (F-06): Strict localhost matching, preventing Host: localhost.evil.com bypass
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const pathname = request.nextUrl.pathname;

  // 1. Origin Cloaking / Direct Access Protection
  // In production with ORIGIN_SECRET configured, require x-carpenterwala-origin-secret on all non-local requests
  const originSecret = process.env.ORIGIN_SECRET;
  if (process.env.NODE_ENV === 'production' && originSecret && !isLocal) {
    const incomingSecret = request.headers.get('x-carpenterwala-origin-secret');
    if (incomingSecret !== originSecret) {
      return new NextResponse('Access Denied: Direct origin requests are forbidden.', {
        status: 403,
        headers: { 'Content-Type': 'text/plain' },
      });
    }
  }

  // 2. Anti-Scraping Rate Limiting on Pro Profiles, Directory & Pro API routes
  const isProtectedPath = pathname.startsWith('/pro/') || 
                          pathname === '/find-a-professional' || 
                          pathname.startsWith('/api/pro/');

  if (isProtectedPath && !isLocal) {
    const clientIp = request.headers.get('cf-connecting-ip') || 
                     request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     '127.0.0.1';

    const check = checkScraperRateLimit(clientIp);
    if (check.limited) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests. Automated crawling is prohibited. Please slow down.' },
          { status: 429, headers: { 'Retry-After': String(check.retryAfter || 60) } }
        );
      }
      return new NextResponse(
        'Too Many Requests: High-frequency automated crawling detected. Please wait a minute and refresh.',
        {
          status: 429,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Retry-After': String(check.retryAfter || 60),
          },
        }
      );
    }
  }

  // 3. 301 Permanent Redirect for www to root domain
  if (host.startsWith('www.')) {
    const cleanHost = host.replace(/^www\./, '');
    const url = new URL(request.url);
    url.host = cleanHost;
    url.protocol = 'https:';
    return NextResponse.redirect(url.toString(), 301);
  }

  // 4. 301 Permanent Redirect for HTTP to HTTPS in production
  if (proto === 'http' && !isLocal) {
    const url = new URL(request.url);
    url.protocol = 'https:';
    return NextResponse.redirect(url.toString(), 301);
  }

  const response = NextResponse.next();

  // Ensure CORS headers for ChatGPT App Directory & Remote MCP clients on /api/mcp
  if (pathname.startsWith('/api/mcp')) {
    response.headers.set('Access-Control-Allow-Origin', '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, HEAD, OPTIONS');
    response.headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Accept, Authorization, x-api-key, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID, X-Requested-With, OpenAI-Conversation-Id, OpenAI-Ephemeral-User-Id, X-OpenAI-Client-User-Agent'
    );
    response.headers.set(
      'Access-Control-Expose-Headers',
      'Content-Type, mcp-session-id, Mcp-Session-Id, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After'
    );
    response.headers.set('Access-Control-Max-Age', '86400');
  }

  // Add security headers to all matched responses
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://pagead2.googlesyndication.com https://adservice.google.com https://*.google.com https://*.googletagmanager.com https://*.google-analytics.com https://connect.facebook.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://api.qrserver.com https://images.unsplash.com https://*.supabase.co https://*.googleusercontent.com https://lh3.googleusercontent.com https://pagead2.googlesyndication.com https://adservice.google.com https://*.doubleclick.net https://www.facebook.com https://*.googletagmanager.com https://*.google-analytics.com https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://*.basemaps.cartocdn.com https://basemaps.cartocdn.com; connect-src 'self' https://challenges.cloudflare.com https://*.supabase.co https://pagead2.googlesyndication.com https://adservice.google.com https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.adtrafficquality.google https://*.doubleclick.net https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://*.basemaps.cartocdn.com https://basemaps.cartocdn.com; frame-src 'self' blob: data: https://challenges.cloudflare.com https://*.supabase.co https://googleads.g.doubleclick.net https://*.google.com https://pagead2.googlesyndication.com https://adservice.google.com; object-src 'none';"
  );

  return response;
}

// Match all request paths including API routes, excluding static assets, public icons, and meta files
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.svg|favicon.svg|images|globe.svg|window.svg|next.svg|vercel.svg|robots.txt|sitemap.xml|ads.txt|llms.txt|security.txt|\\.well-known).*)',
  ],
};
