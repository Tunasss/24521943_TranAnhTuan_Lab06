import { spawn } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  MAX_AGENT_STEPS,
  QA_AGENT_APPROVAL_POLICY,
  createQaAgent,
  resolveAgentModelName,
} from '../src/agent/qaAgent.js';
import { createMcpHttpServer } from '../src/httpServer.js';
import { createAuditMcpServer } from '../src/server.js';
import { auditRouteWithPlaywright } from '../src/tools/auditWcagRoute.js';
import { generateOrApplyA11yPatch } from '../src/tools/proposeA11yPatch.js';
import { scanDirectoryForSecrets } from '../src/tools/scanEnvSecrets.js';

const HW2_ROOT = path.resolve(import.meta.dirname, '..');
const FIXTURES_DIR = path.join(HW2_ROOT, 'fixtures');

describe('HW2 Custom Web-Dev MCP Server v2 & Self-Healing QA Agent', () => {
  it('Tool 1 (scan_env_secrets) catches planted API keys, Heroku URLs, and un-gitignored .env files', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'hw2-secret-scan-'));
    try {
      await fs.copyFile(
        path.join(FIXTURES_DIR, 'leaked-secrets', 'badConfig.ts'),
        path.join(tmpDir, 'badConfig.ts'),
      );
      await fs.writeFile(path.join(tmpDir, '.env'), 'SECRET_TOKEN=demo_value\n', 'utf8');

      const report = await scanDirectoryForSecrets(tmpDir);
      expect(report.clean).toBe(false);
      const rules = report.findings.map((f) => f.rule);
      expect(rules).toContain('hardcoded-google-api-key');
      expect(rules).toContain('hardcoded-cloudinary-secret');
      expect(rules).toContain('dead-heroku-url');
      expect(rules).toContain('un-gitignored-env-file');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('Tool 2 (audit_wcag_route) inspects vulnerable HTML fixture via Playwright ariaSnapshot() and Axe-Core WCAG 2.2 AA', async () => {
    const fixtureUrl = pathToFileURL(path.join(FIXTURES_DIR, 'vulnerable-page.html')).href;
    const report = await auditRouteWithPlaywright(fixtureUrl);

    expect(report.violationCount).toBeGreaterThanOrEqual(4);
    expect(report.clickableDivCount).toBe(1);
    expect(report.ariaSnapshotExcerpt).toContain('heading');
    const ids = report.violations.map((v) => v.id);
    expect(ids).toContain('non-semantic-clickable-div');
    expect(ids).toContain('button-name');
    expect(ids).toContain('image-alt');
  }, 25_000);

  it('Tool 3 (propose_a11y_patch) generates unified diff, blocks unapproved disk writes, and applies when explicitly approved', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'hw2-patch-'));
    const targetFile = path.join(tmpDir, 'SampleBrokenCard.tsx');
    try {
      await fs.copyFile(path.join(FIXTURES_DIR, 'SampleBrokenCard.tsx'), targetFile);
      const original = await fs.readFile(targetFile, 'utf8');

      // Step 1: Unapproved invocation MUST NOT modify disk
      const preview = await generateOrApplyA11yPatch({
        filePath: targetFile,
        issueType: 'clickable-div',
        approved: false,
      });
      expect(preview.changed).toBe(true);
      expect(preview.applied).toBe(false);
      expect(preview.approvalRequired).toBe(true);
      expect(preview.unifiedDiff).toContain('--- a/SampleBrokenCard.tsx');
      expect(preview.unifiedDiff).toMatch(/\+\s*<button type="button"/);
      expect(await fs.readFile(targetFile, 'utf8')).toBe(original);

      // Step 2: Explicitly approved invocation writes semantic <button> patch
      const applied = await generateOrApplyA11yPatch({
        filePath: targetFile,
        issueType: 'clickable-div',
        approved: true,
      });
      expect(applied.applied).toBe(true);
      const updated = await fs.readFile(targetFile, 'utf8');
      expect(updated).toContain('<button type="button" className="post__option" onClick={onVerify}>');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('Stdio transport via serveStdio(factory) emits pure JSON-RPC on stdout with zero log pollution', async () => {
    const tsxCli = path.join(HW2_ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const child = spawn(process.execPath, [tsxCli, path.join(HW2_ROOT, 'src', 'index.ts')], {
      cwd: HW2_ROOT,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdoutData = '';
    let stderrData = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdoutData += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderrData += chunk.toString('utf8');
    });

    const initRequest = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'vitest-mcp-probe', version: '1.0.0' },
      },
    });
    child.stdin.write(`${initRequest}\n`);

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for stdio MCP response')), 10_000);
      child.stdout.on('data', () => {
        if (stdoutData.includes('"id":1')) {
          clearTimeout(timer);
          resolve();
        }
      });
    });

    child.stdin.end();
    child.kill();

    const nonEmptyLines = stdoutData
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    expect(nonEmptyLines.length).toBeGreaterThanOrEqual(1);
    for (const line of nonEmptyLines) {
      const parsed = JSON.parse(line) as { jsonrpc: string; id: number; result?: { serverInfo?: { name: string } } };
      expect(parsed.jsonrpc).toBe('2.0');
      if (parsed.id === 1) {
        expect(parsed.result?.serverInfo?.name).toBe('lab06-mcp-qa-agent');
      }
    }
    expect(stderrData).toContain('[mcp-stdio]');
  }, 15_000);

  it('Streamable HTTP transport binds strictly to 127.0.0.1 and rejects untrusted Origin with HTTP 403', async () => {
    const httpInstance = createMcpHttpServer({
      host: '127.0.0.1',
      port: 0,
      allowedOrigins: ['http://127.0.0.1:4100', 'http://localhost:5173'],
    });
    const bound = await httpInstance.listen();
    try {
      expect(bound.host).toBe('127.0.0.1');

      const healthRes = await fetch(`http://127.0.0.1:${bound.port}/health`);
      expect(healthRes.status).toBe(200);
      const healthBody = (await healthRes.json()) as { tools: string[] };
      expect(healthBody.tools).toEqual([
        'scan_env_secrets',
        'audit_wcag_route',
        'propose_a11y_patch',
      ]);

      const blockedRes = await fetch(`http://127.0.0.1:${bound.port}/mcp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil-dns-rebind.example',
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      });
      expect(blockedRes.status).toBe(403);
    } finally {
      await bound.close();
    }
  });

  it('Bounded ToolLoopAgent reads AGENT_MODEL from env, caps loop at 15 steps, and gates propose_a11y_patch with user-approval', () => {
    const server = createAuditMcpServer();
    expect(server).toBeDefined();

    expect(resolveAgentModelName({ AGENT_MODEL: 'gemini-2.5-pro' })).toBe('gemini-2.5-pro');
    expect(resolveAgentModelName({})).toBe('gemini-2.5-flash');

    const qa = createQaAgent({ AGENT_MODEL: 'gemini-2.5-flash' });
    expect(qa.maxSteps).toBe(15);
    expect(MAX_AGENT_STEPS).toBe(15);
    expect(qa.toolApproval).toEqual({ propose_a11y_patch: 'user-approval' });
    expect(QA_AGENT_APPROVAL_POLICY.propose_a11y_patch).toBe('user-approval');
    expect(qa.agent).toBeDefined();
  });
});
