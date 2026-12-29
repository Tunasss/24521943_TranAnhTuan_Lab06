import 'dotenv/config';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createAuditMcpServer } from './server.js';

/**
 * MCP 2026-07-28 Stdio entry point.
 * Uses serveStdio(factory) so both 2026-07-28 and 2025-era MCP clients are served cleanly.
 * Strictly directs all diagnostic logs to stderr; stdout carries pure JSON-RPC frames only.
 */
console.error('[mcp-stdio] Starting lab06-mcp-qa-agent v2.0.0 via serveStdio(factory)');

serveStdio(() => createAuditMcpServer(), {
  onerror: (err) => {
    console.error(`[mcp-stdio:error] ${err.message}`);
  },
});
