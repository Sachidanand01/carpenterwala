/**
 * Complete Verification Test Suite for Carpenterwala Remote MCP Server v1.1.0
 * Verifies full compliance with Model Context Protocol (2024-11-05 through 2026-07-28).
 */

import fs from 'fs';
import path from 'path';

// 1. Populate environment variables from .env.local if available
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

// 2. Import modules
const {
  GET: mcpGet,
  POST: mcpPost,
  SUPPORTED_PROTOCOL_VERSIONS,
  DEFAULT_PROTOCOL_VERSION,
  SERVER_INFO,
  SERVER_CAPABILITIES
} = await import('../app/api/mcp/route.js');
const { MCP_RESOURCES, MCP_PROMPTS } = await import('../lib/mcp/resources-and-prompts.js');
const { MCP_TOOLS } = await import('../lib/mcp/tool-definitions.js');
const { createOAuthAccessToken } = await import('../lib/oauth.js');

let passed = 0;
let failed = 0;

function assert(condition, name, details = '') {
  if (condition) {
    console.log(`  ✅ [PASS] ${name}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${name} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

async function runSuite() {
  console.log('\n=== CARPENTERWALA MCP SERVER v1.1.0 COMPLIANCE SUITE ===\n');

  // Test 1: GET /api/mcp JSON Discovery
  console.log('1. Protocol & Server Discovery (GET /api/mcp):');
  const getReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });
  const getRes = await mcpGet(getReq);
  const discovery = await getRes.json();
  const sessionId = getRes.headers.get('mcp-session-id');

  assert(getRes.status === 200, 'GET discovery returns 200 OK');
  assert(discovery.status === 'online', 'Status is online');
  assert(discovery.protocolVersion === DEFAULT_PROTOCOL_VERSION, `Protocol version is ${DEFAULT_PROTOCOL_VERSION}`);
  assert(Array.isArray(discovery.supportedProtocolVersions) && discovery.supportedProtocolVersions.length === 5, 'Advertises 5 supported protocol versions');
  assert(discovery.server?.version === '1.1.0', 'Server version is 1.1.0');
  assert(discovery.toolsCount === 23, 'toolsCount is exactly 23');
  assert(discovery.resourcesCount === 4, 'resourcesCount is exactly 4');
  assert(discovery.promptsCount === 3, 'promptsCount is exactly 3');
  assert(discovery.capabilities?.resources !== undefined, 'Capabilities include resources');
  assert(discovery.capabilities?.prompts !== undefined, 'Capabilities include prompts');
  assert(Boolean(sessionId), 'Issues Mcp-Session-Id in response headers');

  // Test 2: GET /api/mcp SSE Stream Transport
  console.log('\n2. Server-Sent Events (SSE) Transport (GET with text/event-stream):');
  const sseReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'GET',
    headers: {
      Accept: 'text/event-stream',
      'Mcp-Session-Id': 'test-session-sse-123'
    }
  });
  const sseRes = await mcpGet(sseReq);
  assert(sseRes.status === 200, 'SSE endpoint returns 200 OK');
  assert(sseRes.headers.get('content-type')?.includes('text/event-stream'), 'Content-Type is text/event-stream');
  assert(sseRes.headers.get('mcp-session-id') === 'test-session-sse-123', 'Preserves incoming Mcp-Session-Id header');

  // Test 3: Dual-Era Protocol Negotiation (initialize)
  console.log('\n3. Dual-Era Protocol Negotiation (initialize):');
  const initReq1 = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 101,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05' }
    })
  });
  const initRes1 = await (await mcpPost(initReq1)).json();
  assert(initRes1.result?.protocolVersion === '2024-11-05', 'Negotiates legacy 2024-11-05 version');
  assert(initRes1.result?.serverInfo?.version === '1.1.0', 'Returns serverInfo version 1.1.0');

  const initReq2 = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 102,
      method: 'initialize',
      params: { protocolVersion: '2026-07-28' }
    })
  });
  const initRes2 = await (await mcpPost(initReq2)).json();
  assert(initRes2.result?.protocolVersion === '2026-07-28', 'Negotiates modern 2026-07-28 version');
  assert(initRes2.result?.capabilities?.resources !== undefined, 'Capabilities include resources in initialize');
  assert(initRes2.result?.capabilities?.prompts !== undefined, 'Capabilities include prompts in initialize');

  // Test 4: Notifications Handling
  console.log('\n4. Notifications Handling:');
  const notifReq1 = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'notifications/initialized'
    })
  });
  const notifRes1 = await mcpPost(notifReq1);
  assert(notifRes1.status === 204, 'notifications/initialized returns 204 No Content');

  const notifReq2 = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'initialized'
    })
  });
  const notifRes2 = await mcpPost(notifReq2);
  assert(notifRes2.status === 204, 'bare initialized notification returns 204 No Content');

  // Test 5: Ping
  console.log('\n5. Health Ping:');
  const pingReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 103,
      method: 'ping'
    })
  });
  const pingRes = await (await mcpPost(pingReq)).json();
  assert(pingRes.result !== undefined && Object.keys(pingRes.result).length === 0, 'ping returns empty result object');

  // Test 6: Tools (tools/list & tools/call)
  console.log('\n6. Tools Management:');
  const toolsReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 104,
      method: 'tools/list'
    })
  });
  const toolsRes = await (await mcpPost(toolsReq)).json();
  assert(toolsRes.result?.tools?.length === 23, 'tools/list returns all 23 registered tools');

  const callReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 105,
      method: 'tools/call',
      params: {
        name: 'get_service_rate_card',
        arguments: { trade: 'carpentry' }
      }
    })
  });
  const callRes = await (await mcpPost(callReq)).json();
  assert(callRes.result?.isError === false, 'tools/call returns isError: false');
  assert(Array.isArray(callRes.result?.content) && callRes.result.content.length > 0, 'tools/call returns text content array');
  assert(callRes.result?.structuredContent !== undefined, 'tools/call returns structuredContent');

  // Test 7: Resources (resources/list & resources/read)
  console.log('\n7. Resources Management:');
  const resListReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 106,
      method: 'resources/list'
    })
  });
  const resListRes = await (await mcpPost(resListReq)).json();
  assert(resListRes.result?.resources?.length === 4, 'resources/list returns 4 resources');

  const resReadReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 107,
      method: 'resources/read',
      params: { uri: 'carpenterwala://rates/bangalore-carpentry-rate-card' }
    })
  });
  const resReadRes = await (await mcpPost(resReadReq)).json();
  assert(Array.isArray(resReadRes.result?.contents) && resReadRes.result.contents.length > 0, 'resources/read returns contents');
  assert(resReadRes.result.contents[0].uri === 'carpenterwala://rates/bangalore-carpentry-rate-card', 'Resource URI matches');
  assert(resReadRes.result.contents[0].text.includes('Bangalore'), 'Resource content contains rate card data');

  // Test 8: Prompts (prompts/list & prompts/get)
  console.log('\n8. Prompts Management:');
  const promptListReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 108,
      method: 'prompts/list'
    })
  });
  const promptListRes = await (await mcpPost(promptListReq)).json();
  assert(promptListRes.result?.prompts?.length === 3, 'prompts/list returns 3 prompt workflows');

  const promptGetReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 109,
      method: 'prompts/get',
      params: {
        name: 'diagnose_home_repair',
        arguments: {
          issue_description: 'Wardrobe drawer slider stuck and making loud noise',
          room: 'Master Bedroom'
        }
      }
    })
  });
  const promptGetRes = await (await mcpPost(promptGetReq)).json();
  assert(Array.isArray(promptGetRes.result?.messages) && promptGetRes.result.messages.length > 0, 'prompts/get returns prompt messages');
  assert(promptGetRes.result.messages[0].content?.text?.includes('Wardrobe drawer slider stuck'), 'Prompt message contains user argument context');

  // Test 9: Standard Error Formats
  console.log('\n9. Standard JSON-RPC Error Handling:');
  const invalidMethodReq = new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 110,
      method: 'unsupported/method'
    })
  });
  const invalidMethodRes = await (await mcpPost(invalidMethodReq)).json();
  assert(invalidMethodRes.error?.code === -32601, 'Returns -32601 for unsupported method');

  // Test 10: Role-Based Tool Filtering & Cross-Role Isolation
  console.log('\n10. Role-Based Tool Filtering & Cross-Role Isolation:');
  const customerToken = createOAuthAccessToken({
    email: 'test.customer@carpenterwala.com',
    phone: '9800000001',
    role: 'customer',
    clientId: 'chatgpt',
    scopes: ['customer']
  });
  const proToken = createOAuthAccessToken({
    email: 'test.pro@carpenterwala.com',
    phone: '9800000002',
    role: 'pro',
    proId: 9,
    clientId: 'chatgpt',
    scopes: ['pro']
  });
  const bothToken = createOAuthAccessToken({
    email: 'dual@carpenterwala.com',
    phone: '9800000003',
    role: 'both',
    proId: 9,
    clientId: 'chatgpt',
    scopes: ['customer', 'pro']
  });

  // 10a. Customer tools/list exposes the full stable 23-tool catalog (runtime role enforcement blocks Pro tools)
  const custListRes = await (await mcpPost(new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 201, method: 'tools/list' })
  }))).json();
  const custToolNames = (custListRes.result?.tools || []).map(t => t.name);
  assert(custToolNames.length === 23, 'Customer tools/list returns all 23 declared tools', `Actual: ${custToolNames.length}`);
  assert(custToolNames.includes('get_my_bookings'), 'Customer tools/list includes get_my_bookings');
  assert(custToolNames.includes('get_my_assigned_jobs'), 'Customer tools/list declares get_my_assigned_jobs');
  assert(custToolNames.includes('set_my_availability'), 'Customer tools/list declares set_my_availability');

  // 10b. Pro tools/list exposes the full stable 23-tool catalog (runtime role enforcement blocks Customer tools)
  const proListRes = await (await mcpPost(new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${proToken}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 202, method: 'tools/list' })
  }))).json();
  const proToolNames = (proListRes.result?.tools || []).map(t => t.name);
  assert(proToolNames.length === 23, 'Pro tools/list returns all 23 declared tools', `Actual: ${proToolNames.length}`);
  assert(proToolNames.includes('get_my_assigned_jobs'), 'Pro tools/list includes get_my_assigned_jobs');
  assert(proToolNames.includes('get_my_bookings'), 'Pro tools/list declares get_my_bookings');
  assert(proToolNames.includes('get_my_warranties'), 'Pro tools/list declares get_my_warranties');

  // 10c. Dual-role ('both') tools/list exposes all 23 tools
  const bothListRes = await (await mcpPost(new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bothToken}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 203, method: 'tools/list' })
  }))).json();
  assert(bothListRes.result?.tools?.length === 23, 'Dual-role tools/list returns all 23 tools');

  // 10d. initialize returns role-specific instructions
  const proInitRes = await (await mcpPost(new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${proToken}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 204, method: 'initialize', params: { protocolVersion: '2025-11-25' } })
  }))).json();
  assert(proInitRes.result?.instructions?.includes('SERVICE PROFESSIONAL (PRO)'), 'initialize returns Pro role instructions for Pro token');

  // 10e. Cross-role runtime enforcement (Pro calling get_my_bookings -> CUSTOMER_ROLE_REQUIRED & isError: true)
  const proCallsCustRes = await (await mcpPost(new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${proToken}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 205, method: 'tools/call', params: { name: 'get_my_bookings', arguments: {} } })
  }))).json();
  assert(proCallsCustRes.result?.isError === true, 'Pro calling get_my_bookings returns isError: true');
  assert(proCallsCustRes.result?.structuredContent?.error === 'CUSTOMER_ROLE_REQUIRED', 'Pro calling get_my_bookings returns CUSTOMER_ROLE_REQUIRED');
  assert(!proCallsCustRes.result?._meta?.['mcp/www_authenticate'], 'Pro role mismatch does not trigger OAuth reconnect loop');

  // 10f. Cross-role runtime enforcement (Customer calling get_my_assigned_jobs -> PRO_ROLE_REQUIRED & isError: true)
  const custCallsProRes = await (await mcpPost(new Request('https://carpenterwala.com/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 206, method: 'tools/call', params: { name: 'get_my_assigned_jobs', arguments: {} } })
  }))).json();
  assert(custCallsProRes.result?.isError === true, 'Customer calling get_my_assigned_jobs returns isError: true');
  assert(custCallsProRes.result?.structuredContent?.error === 'PRO_ROLE_REQUIRED', 'Customer calling get_my_assigned_jobs returns PRO_ROLE_REQUIRED');
  assert(!custCallsProRes.result?._meta?.['mcp/www_authenticate'], 'Customer role mismatch does not trigger OAuth reconnect loop');

  console.log('\n========================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runSuite().catch(err => {
  console.error('Test suite uncaught error:', err);
  process.exit(1);
});
