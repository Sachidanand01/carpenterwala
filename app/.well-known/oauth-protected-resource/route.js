import { NextResponse } from 'next/server.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Cache-Control': 'public, max-age=3600'
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request) {
  return getProtectedResourceMetadata(request, '/api/mcp');
}

export function getProtectedResourceMetadata(request, resourcePath) {
  const host = request.headers.get('host') || 'carpenterwala.com';
  const proto = request.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  const baseUrl = process.env.NODE_ENV === 'production' ? 'https://carpenterwala.com' : `${proto}://${host}`;

  const metadata = {
    resource: `${baseUrl}${resourcePath}`,
    authorization_servers: [
      baseUrl
    ],
    scopes_supported: [
      'customer',
      'pro'
    ],
    bearer_methods_supported: [
      'header'
    ],
    resource_documentation: `${baseUrl}/llms.txt`
  };

  return NextResponse.json(metadata, { headers: CORS_HEADERS });
}
