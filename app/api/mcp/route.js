import { NextResponse } from 'next/server.js';
import crypto from 'crypto';
import { MCP_TOOLS, PUBLIC_TOOL_NAMES } from '../../../lib/mcp/tool-definitions.js';
import { executeTool } from '../../../lib/mcp/tool-handlers.js';
import { MCP_RESOURCES, readResource, MCP_PROMPTS, getPrompt } from '../../../lib/mcp/resources-and-prompts.js';
import { checkWindowRateLimit, getClientIp, buildRateLimitHeaders } from '../../../lib/rate-limiter.js';
import { verifyOAuthAccessToken } from '../../../lib/oauth.js';
import { getToolHandlerName, MCP_TOOL_CATALOG, OPENAI_MCP_PATH, useCanonicalToolNames } from '../../../lib/mcp/tool-catalog.js';

export const SUPPORTED_PROTOCOL_VERSIONS = [
  '2024-11-05',
  '2025-03-26',
  '2025-06-18',
  '2025-11-25',
  '2026-07-28'
];

export const DEFAULT_PROTOCOL_VERSION = '2024-11-05';

export const SERVER_INFO = {
  name: 'carpenterwala-mcp-server',
  version: '1.1.0',
  description: 'Carpenterwala Pan-India Home Improvement Marketplace, Digital Warranty Locker & AI Pro Onboarding Remote MCP Server (0% Commission)'
};

export const SERVER_CAPABILITIES = {
  tools: { listChanged: false },
  resources: { subscribe: false, listChanged: false },
  prompts: { listChanged: false },
  logging: {}
};

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, HEAD, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Authorization, x-api-key, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID, X-Requested-With, OpenAI-Conversation-Id, OpenAI-Ephemeral-User-Id, X-OpenAI-Client-User-Agent',
  'Access-Control-Expose-Headers':
    'Content-Type, mcp-session-id, Mcp-Session-Id, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After',
  'Access-Control-Max-Age': '86400'
};

export function negotiateProtocolVersion(requestedVersion) {
  if (typeof requestedVersion === 'string' && SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)) {
    return requestedVersion;
  }
  return DEFAULT_PROTOCOL_VERSION;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: CORS_HEADERS
  });
}

export async function DELETE() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS
  });
}

function getClientContext(request) {
  const ip = getClientIp(request);
  const authHeader = request.headers.get('authorization') || '';
  const auth = verifyOAuthAccessToken(authHeader);

  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (host) {
    const defaultProto = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https';
    const proto = request.headers.get('x-forwarded-proto') || defaultProto;
    return { ip, origin: `${proto}://${host}`, auth };
  }

  try {
    const urlOrigin = new URL(request.url).origin;
    if (urlOrigin && urlOrigin !== 'null') {
      return { ip, origin: urlOrigin, auth };
    }
  } catch {
    // Fallback to default origin
  }

  return { ip, origin: process.env.NEXT_PUBLIC_SITE_URL || 'https://carpenterwala.com', auth };
}

function getSessionId(request) {
  return request.headers.get('mcp-session-id') || request.headers.get('Mcp-Session-Id') || crypto.randomUUID();
}

/**
 * Always returns the full canonical MCP tool catalog (all 23 tools) from `tools/list`
 * so MCP directory crawlers and connected clients (Claude, ChatGPT, Glama) observe a
 * stable tool surface matching `capabilities.tools.listChanged: false`.
 *
 * Role isolation is strictly enforced at runtime in `executeTool()` (returning
 * `PRO_ROLE_REQUIRED` / `CUSTOMER_ROLE_REQUIRED` without OAuth reconnect loops)
 * and guided via role-aware `initialize` instructions.
 */
export function getToolsForContext() {
  return MCP_TOOL_CATALOG;
}

/**
 * Builds role-aware MCP server instructions returned during `initialize`.
 */
const PUBLIC_TOOLS_NOTE = `Public tools never require sign-in and must be called directly without asking the user to connect or log in: ${PUBLIC_TOOL_NAMES.join(', ')}. Only request account connection when the user asks for something that needs a Customer or Pro tool.`;

function buildInitializeInstructions(auth) {
  return `${buildRoleInstructions(auth)} ${PUBLIC_TOOLS_NOTE}`;
}

function buildRoleInstructions(auth) {
  const role = auth?.role;
  if (role === 'customer') {
    return 'Authenticated session role: CUSTOMER. Use customer tools (get_my_bookings, book_service_job, request_service_callback, cancel_service_booking, reschedule_service_booking, get_professional_contact_channel, submit_pro_review, get_my_warranties, register_warranty, update_warranty, delete_warranty, ocr_warranty_document) and public tools. Never call Pro Portal tools (get_my_assigned_jobs, update_job_status, get_my_pro_dashboard, set_my_availability).';
  }
  if (role === 'pro') {
    return 'Authenticated session role: SERVICE PROFESSIONAL (PRO). Use Pro Portal tools (get_my_assigned_jobs, update_job_status, get_my_pro_dashboard, set_my_availability) and public tools. Never call Customer Portal tools (get_my_bookings, book_service_job, get_my_warranties, register_warranty, etc.).';
  }
  if (role === 'both') {
    return 'Authenticated session role: BOTH (Customer and Service Professional). Use Customer tools (e.g. get_my_bookings, get_my_warranties) when the user asks about personal home repairs or appliances, and Pro Portal tools (e.g. get_my_assigned_jobs, get_my_pro_dashboard) when they ask about assigned customer leads or technician availability.';
  }
  return 'No account is connected. Customer tools (get_my_bookings, get_my_warranties, etc.) require a Customer sign-in, and Pro Portal tools (get_my_assigned_jobs, update_job_status, get_my_pro_dashboard, set_my_availability) require a Service Professional sign-in.';
}

function buildToolAuthResult(result, scope, requestOrigin, isOpenAi) {
  const error = result.error === 'INSUFFICIENT_SCOPE' ? 'insufficient_scope' : 'invalid_token';
  const message = error === 'insufficient_scope' ? result.message : 'Connect your Carpenterwala account to continue.';
  const origin = process.env.NODE_ENV === 'production' ? 'https://carpenterwala.com' : requestOrigin;
  const metadata = `${origin}/.well-known/oauth-protected-resource${isOpenAi ? OPENAI_MCP_PATH : ''}`;

  return {
    content: [{ type: 'text', text: message }],
    structuredContent: result,
    isError: true,
    _meta: {
      'mcp/www_authenticate': [
        `Bearer resource_metadata="${metadata}", scope="${scope}", error="${error}", error_description="${message}"`
      ]
    }
  };
}

// GET /api/mcp — Server discovery or SSE stream
export async function GET(request) {
  const isOpenAi = new URL(request.url).pathname === OPENAI_MCP_PATH;
  const tools = getToolsForContext();
  const accept = request.headers.get('accept') || '';
  const sessionId = getSessionId(request);

  // If client requests Server-Sent Events (SSE)
  if (accept.includes('text/event-stream')) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        // Send initial endpoint announcement per MCP SSE transport specification
        const initData = JSON.stringify({
          type: 'endpoint',
          endpoint: isOpenAi ? OPENAI_MCP_PATH : '/api/mcp'
        });
        controller.enqueue(encoder.encode(`event: endpoint\ndata: ${initData}\n\n`));
      }
    });

    return new Response(stream, {
      headers: {
        ...CORS_HEADERS,
        'Mcp-Session-Id': sessionId,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive'
      }
    });
  }

  // Standard JSON discovery matching MCP Registry & directory specifications
  return NextResponse.json({
    status: 'online',
    protocol: 'model-context-protocol',
    protocolVersion: DEFAULT_PROTOCOL_VERSION,
    supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    server: SERVER_INFO,
    capabilities: SERVER_CAPABILITIES,
    documentation: 'https://carpenterwala.com/llms.txt',
    toolsCount: tools.length,
    resourcesCount: MCP_RESOURCES.length,
    promptsCount: MCP_PROMPTS.length,
    tools: tools.map(t => ({
      name: t.name,
      title: t.title,
      description: t.description
    })),
    resources: MCP_RESOURCES,
    prompts: MCP_PROMPTS
  }, {
    headers: {
      ...CORS_HEADERS,
      'Mcp-Session-Id': sessionId
    }
  });
}

// POST /api/mcp — JSON-RPC 2.0 Protocol Handler
export async function POST(request) {
  const isOpenAi = new URL(request.url).pathname === OPENAI_MCP_PATH;
  const context = getClientContext(request);
  const sessionId = getSessionId(request);
  const responseHeaders = {
    ...CORS_HEADERS,
    'Mcp-Session-Id': sessionId
  };

  // IP-based rate limit: Max 60 MCP JSON-RPC calls per hour per IP
  const ipRate = checkWindowRateLimit({
    key: `${isOpenAi ? 'openai-mcp-rpc-ip' : 'mcp-rpc-ip'}:${context.ip}`,
    maxAttempts: 60,
    windowMs: 60 * 60 * 1000
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32029,
          message: 'Rate limit exceeded: Too many MCP requests from this IP address. Please retry later.'
        }
      },
      {
        status: 429,
        headers: {
          ...responseHeaders,
          ...buildRateLimitHeaders(ipRate, 60)
        }
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error: Invalid JSON' }
    }, { status: 400, headers: responseHeaders });
  }

  // Handle single request or batch
  const handleSingleMessage = async (msg) => {
    if (!msg || typeof msg !== 'object') {
      return {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid Request' }
      };
    }

    const { id, method, params } = msg;

    // Handle MCP notifications (which have no id and start with "notifications/" or "initialized")
    if ((id === undefined || id === null) && typeof method === 'string' && (method.startsWith('notifications/') || method === 'initialized' || method === 'cancelled')) {
      return null;
    }

    // Support direct tool invocation shorthand: { tool: "...", arguments: {...} } or { name: "...", arguments: {...} }
    const effectiveMethod = method || (msg.tool || msg.name ? 'tools/call' : undefined);
    const effectiveParams =
      params ||
      (msg.tool || msg.name
        ? {
            name: msg.tool || msg.name,
            arguments: msg.arguments || msg.input || msg.params || {}
          }
        : {});
    const rpcId = id !== undefined ? id : 1;

    try {
      switch (effectiveMethod) {
        case 'initialize': {
          const clientProtocolVersion = effectiveParams?.protocolVersion;
          const negotiatedVersion = negotiateProtocolVersion(clientProtocolVersion);
          const instructions = useCanonicalToolNames(buildInitializeInstructions(context.auth));

          return {
            jsonrpc: '2.0',
            id: rpcId,
            result: {
              protocolVersion: negotiatedVersion,
              capabilities: SERVER_CAPABILITIES,
              serverInfo: SERVER_INFO,
              instructions
            }
          };
        }

        case 'ping': {
          return {
            jsonrpc: '2.0',
            id: rpcId,
            result: {}
          };
        }

        case 'tools/list': {
          return {
            jsonrpc: '2.0',
            id: rpcId,
            result: {
              tools: getToolsForContext()
            }
          };
        }

        case 'tools/call': {
          const toolName = effectiveParams?.name || effectiveParams?.tool;
          const toolArgs = effectiveParams?.arguments || effectiveParams?.input || {};

          if (!toolName) {
            return {
              jsonrpc: '2.0',
              id: rpcId,
              error: { code: -32602, message: 'Missing tool name in params' }
            };
          }

          try {
            const handlerName = getToolHandlerName(toolName);
            const toolResult = await executeTool(handlerName, toolArgs, context);
            if (toolResult?.error === 'AUTH_REQUIRED' || toolResult?.error === 'INSUFFICIENT_SCOPE') {
              const scope = MCP_TOOLS.find(({ name }) => name === handlerName)?.authScope;
              if (scope) {
                return { jsonrpc: '2.0', id: rpcId, result: buildToolAuthResult(toolResult, scope, context.origin, isOpenAi) };
              }
            }
            const contentBlocks = [
              {
                type: 'text',
                text: typeof toolResult === 'string' ? toolResult : JSON.stringify(toolResult, null, 2)
              }
            ];

            if (toolResult && typeof toolResult === 'object' && typeof toolResult.markdown === 'string') {
              contentBlocks.push({
                type: 'text',
                text: toolResult.markdown
              });
            }

            const isRoleMismatch =
              toolResult?.error === 'PRO_ROLE_REQUIRED' ||
              toolResult?.error === 'CUSTOMER_ROLE_REQUIRED';

            return {
              jsonrpc: '2.0',
              id: rpcId,
              result: {
                content: contentBlocks,
                structuredContent: typeof toolResult === 'object' && toolResult !== null ? toolResult : undefined,
                isError: isRoleMismatch
              }
            };
          } catch (toolErr) {
            return {
              jsonrpc: '2.0',
              id: rpcId,
              result: {
                content: [
                  {
                    type: 'text',
                    text: `Error executing tool "${toolName}": ${toolErr.message}`
                  }
                ],
                isError: true
              }
            };
          }
        }

        case 'resources/list': {
          return {
            jsonrpc: '2.0',
            id: rpcId,
            result: {
              resources: MCP_RESOURCES
            }
          };
        }

        case 'resources/read': {
          const uri = effectiveParams?.uri;
          if (!uri) {
            return {
              jsonrpc: '2.0',
              id: rpcId,
              error: { code: -32602, message: 'Missing uri parameter in resources/read' }
            };
          }

          try {
            const resourceResult = await readResource(uri, context);
            for (const content of resourceResult.contents) {
              if (typeof content.text === 'string') content.text = useCanonicalToolNames(content.text);
            }
            return {
              jsonrpc: '2.0',
              id: rpcId,
              result: resourceResult
            };
          } catch (resErr) {
            return {
              jsonrpc: '2.0',
              id: rpcId,
              error: { code: -32002, message: resErr.message || 'Resource not found' }
            };
          }
        }

        case 'prompts/list': {
          return {
            jsonrpc: '2.0',
            id: rpcId,
            result: {
              prompts: MCP_PROMPTS
            }
          };
        }

        case 'prompts/get': {
          const promptName = effectiveParams?.name;
          if (!promptName) {
            return {
              jsonrpc: '2.0',
              id: rpcId,
              error: { code: -32602, message: 'Missing name parameter in prompts/get' }
            };
          }

          try {
            const promptResult = getPrompt(promptName, effectiveParams?.arguments || {});
            for (const { content } of promptResult.messages) {
              if (typeof content.text === 'string') content.text = useCanonicalToolNames(content.text);
            }
            return {
              jsonrpc: '2.0',
              id: rpcId,
              result: promptResult
            };
          } catch (promptErr) {
            return {
              jsonrpc: '2.0',
              id: rpcId,
              error: { code: -32602, message: promptErr.message || 'Prompt not found' }
            };
          }
        }

        default: {
          return {
            jsonrpc: '2.0',
            id: rpcId,
            error: { code: -32601, message: `Method "${effectiveMethod}" not found` }
          };
        }
      }
    } catch (err) {
      console.error('MCP internal execution error:', err);
      return {
        jsonrpc: '2.0',
        id: rpcId,
        error: { code: -32603, message: 'Internal server error: ' + err.message }
      };
    }
  };

  if (Array.isArray(body)) {
    if (body.length > 10) {
      return NextResponse.json(
        {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32600, message: 'Batch limit exceeded: Maximum 10 requests allowed per batch.' }
        },
        { status: 400, headers: responseHeaders }
      );
    }
    const responses = (await Promise.all(body.map(handleSingleMessage))).filter(Boolean);
    return NextResponse.json(responses, { headers: responseHeaders });
  }

  const response = await handleSingleMessage(body);
  if (!response) {
    return new NextResponse(null, { status: 204, headers: responseHeaders });
  }

  return NextResponse.json(response, { headers: responseHeaders });
}
