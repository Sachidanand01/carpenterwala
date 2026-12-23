import crypto from 'crypto';
import { encryptToken, decryptToken } from './crypto.js';

export const DIRECTORY_REVIEWER_EMAIL = 'test.reviewer@carpenterwala.com';

/**
 * OAuth 2.1 & PKCE Utilities for Carpenterwala Remote MCP Server
 * Conforms to RFC 7636 (PKCE), RFC 6749, and OAuth 2.1 draft.
 */

// Allowed HTTPS redirect URI domains (exact domain or subdomain)
const ALLOWED_HTTPS_DOMAINS = [
  'chatgpt.com',
  'openai.com',
  'claude.ai',
  'claude.com',
  'anthropic.com',
  'glama.ai',
  'arcade.dev',
  'arcade-ai.com',
  'smithery.ai',
  'cursor.com',
  'vscode.dev',
  'antigravity.google',
  'carpenterwala.com'
];

// Exact HTTPS redirect hostnames on shared/multi-tenant parent domains
// (intentionally excludes arbitrary *.googleusercontent.com subdomains)
const ALLOWED_EXACT_HTTPS_HOSTS = new Set([
  'oauth-redirect.googleusercontent.com',
  'oauth-redirect-sandbox.googleusercontent.com'
]);

const ALLOWED_LOCALHOST_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Validates whether the client's redirect URI matches authorized redirect origins
 */
export function isValidRedirectUri(uri) {
  if (!uri || typeof uri !== 'string') return false;
  try {
    const parsed = new URL(uri);
    if (parsed.username || parsed.password) return false;
    const hostname = parsed.hostname.toLowerCase();

    if (parsed.protocol === 'https:') {
      if (ALLOWED_EXACT_HTTPS_HOSTS.has(hostname)) {
        return true;
      }
      return ALLOWED_HTTPS_DOMAINS.some(
        domain => hostname === domain || hostname.endsWith(`.${domain}`)
      );
    }

    if (parsed.protocol === 'http:' && ALLOWED_LOCALHOST_HOSTS.has(hostname)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function safeStringCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Validates a PKCE code_verifier against a code_challenge (S256)
 */
export function verifyCodeChallenge(codeVerifier, codeChallenge, method = 'S256') {
  if (!codeVerifier || !codeChallenge) return false;
  
  if (method === 'S256') {
    const hash = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    return safeStringCompare(hash, codeChallenge);
  }

  if (method === 'plain') {
    return safeStringCompare(codeVerifier, codeChallenge);
  }

  return false;
}

/**
 * Mints an encrypted, tamper-proof Authorization Code (Valid for 10 minutes)
 */
export function createAuthorizationCode({
  phone = null,
  email = null,
  role,
  proId = null,
  clientId,
  redirectUri,
  codeChallenge,
  codeChallengeMethod = 'S256',
  scopes = ['customer']
}) {
  const payload = {
    type: 'oauth_code',
    phone,
    email,
    role,
    proId,
    clientId,
    redirectUri,
    codeChallenge,
    codeChallengeMethod,
    scopes,
    expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes TTL
  };

  return encryptToken(payload);
}

/**
 * Verifies and unpacks an Authorization Code
 */
export function verifyAuthorizationCode(code) {
  if (!code) return null;
  const decrypted = decryptToken(code);
  if (!decrypted || decrypted.type !== 'oauth_code') return null;
  if (decrypted.expiresAt && decrypted.expiresAt < Date.now()) return null;
  return decrypted;
}

/**
 * Issues an authenticated OAuth 2.1 Access Token (Valid for 30 days)
 */
export function createOAuthAccessToken({
  phone = null,
  email = null,
  role,
  proId = null,
  clientId,
  scopes = ['customer']
}) {
  const payload = {
    type: 'oauth_access_token',
    phone,
    email,
    role,
    proId,
    clientId,
    scopes,
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days TTL
  };

  return encryptToken(payload);
}

/**
 * Verifies an incoming OAuth 2.1 Bearer Token
 */
export function verifyOAuthAccessToken(token) {
  if (!token || typeof token !== 'string') return null;
  const clean = token.replace(/^Bearer\s+/i, '').trim();
  if (!clean) return null;

  const decrypted = decryptToken(clean);
  if (!decrypted) return null;

  if (decrypted.type !== 'oauth_access_token' && decrypted.type !== 'customer_session' && decrypted.type !== 'pro_session') {
    return null;
  }

  if (decrypted.expiresAt && decrypted.expiresAt < Date.now()) {
    return null;
  }

  return decrypted;
}
