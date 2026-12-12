import { getProtectedResourceMetadata } from '../../../route.js';
import { OPENAI_MCP_PATH } from '../../../../../../lib/mcp/tool-catalog.js';

export { OPTIONS } from '../../../route.js';

export function GET(request) {
  return getProtectedResourceMetadata(request, OPENAI_MCP_PATH);
}
