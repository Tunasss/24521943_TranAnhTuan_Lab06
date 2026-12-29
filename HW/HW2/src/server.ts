import { McpServer } from '@modelcontextprotocol/server';
import { registerAuditWcagRouteTool } from './tools/auditWcagRoute.js';
import { registerProposeA11yPatchTool } from './tools/proposeA11yPatch.js';
import { registerScanEnvSecretsTool } from './tools/scanEnvSecrets.js';

export const SERVER_INFO = {
  name: 'lab06-mcp-qa-agent',
  version: '2.0.0',
} as const;

/**
 * Factory creating a configured MCP Server v2 instance (Spec 2026-07-28)
 * with all three typed web-development QA tools registered via server.registerTool().
 */
export function createAuditMcpServer(): McpServer {
  const server = new McpServer(SERVER_INFO, {
    capabilities: {
      tools: {},
    },
  });

  registerScanEnvSecretsTool(server);
  registerAuditWcagRouteTool(server);
  registerProposeA11yPatchTool(server);

  return server;
}
