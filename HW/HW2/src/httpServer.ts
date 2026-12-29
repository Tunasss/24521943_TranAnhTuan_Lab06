import 'dotenv/config';
import * as http from 'node:http';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createAuditMcpServer } from './server.js';

export interface McpHttpServerOptions {
  port?: number;
  host?: string;
  allowedOrigins?: readonly string[];
}

const DEFAULT_ALLOWED_ORIGINS = [
  'http://127.0.0.1:4100',
  'http://localhost:4100',
  'http://localhost:5173',
];

async function readNodeRequestBody(req: http.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  return Buffer.concat(chunks);
}

export function createMcpHttpServer(options: McpHttpServerOptions = {}) {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? Number(process.env.MCP_HTTP_PORT ?? 4100);
  const allowedOrigins = new Set(options.allowedOrigins ?? DEFAULT_ALLOWED_ORIGINS);

  const handler = createMcpHandler(() => createAuditMcpServer());

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url ?? '/', `http://${host}:${port}`);

    if (reqUrl.pathname === '/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ok',
          protocol: 'MCP 2026-07-28',
          bindHost: host,
          tools: ['scan_env_secrets', 'audit_wcag_route', 'propose_a11y_patch'],
        }),
      );
      return;
    }

    if (reqUrl.pathname !== '/mcp') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not Found. Use POST /mcp or GET /health.' }));
      return;
    }

    // Strict Origin header defense against DNS rebinding (returns HTTP 403 Forbidden)
    const originHeader = req.headers.origin;
    if (originHeader && !allowedOrigins.has(originHeader)) {
      console.error(`[mcp-http] Blocked untrusted Origin header: ${originHeader}`);
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: 'Forbidden: untrusted Origin header rejected by MCP Streamable HTTP guardrail.',
          origin: originHeader,
        }),
      );
      return;
    }

    const body =
      req.method === 'POST' || req.method === 'PUT'
        ? await readNodeRequestBody(req)
        : undefined;

    const webHeaders = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') {
        webHeaders.set(key, value);
      } else if (Array.isArray(value)) {
        webHeaders.set(key, value.join(', '));
      }
    }

    const webReq = new Request(reqUrl.toString(), {
      method: req.method ?? 'POST',
      headers: webHeaders,
      body: body && body.length > 0 ? new Uint8Array(body) : undefined,
    });

    const webRes = await handler.fetch(webReq);
    const outHeaders: Record<string, string> = {};
    webRes.headers.forEach((value, key) => {
      outHeaders[key] = value;
    });
    res.writeHead(webRes.status, outHeaders);
    const responseBuffer = Buffer.from(await webRes.arrayBuffer());
    res.end(responseBuffer);
  });

  return {
    server,
    handler,
    listen: () =>
      new Promise<{ host: string; port: number; close: () => Promise<void> }>((resolve) => {
        // Strictly bind to 127.0.0.1 loopback interface
        server.listen(port, host, () => {
          const addr = server.address();
          const boundPort = typeof addr === 'object' && addr ? addr.port : port;
          console.error(`[mcp-http] Streamable HTTP MCP server listening on http://${host}:${boundPort}/mcp`);
          resolve({
            host,
            port: boundPort,
            close: async () => {
              await handler.close();
              await new Promise<void>((done) => server.close(() => done()));
            },
          });
        });
      }),
  };
}

const isDirectEntry =
  process.argv[1] &&
  (process.argv[1].endsWith('httpServer.ts') || process.argv[1].endsWith('httpServer.js'));

if (isDirectEntry) {
  const allowed = (process.env.MCP_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const instance = createMcpHttpServer({
    host: '127.0.0.1',
    allowedOrigins: allowed.length > 0 ? allowed : DEFAULT_ALLOWED_ORIGINS,
  });
  void instance.listen();
}
