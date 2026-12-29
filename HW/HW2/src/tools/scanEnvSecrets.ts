import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

export interface SecretFinding {
  file: string;
  line: number;
  rule: string;
  severity: 'high' | 'medium';
  excerpt: string;
}

export interface ScanEnvSecretsOutput {
  scannedFiles: number;
  findingCount: number;
  clean: boolean;
  findings: SecretFinding[];
  [key: string]: unknown;
}

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
]);

const SCANNABLE_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.env',
  '.yml',
  '.yaml',
  '.html',
]);

interface SecretRule {
  name: string;
  severity: 'high' | 'medium';
  regex: RegExp;
}

const SECRET_RULES: readonly SecretRule[] = [
  {
    name: 'hardcoded-google-api-key',
    severity: 'high',
    regex: /AIza[0-9A-Za-z_-]{20,}/,
  },
  {
    name: 'hardcoded-aws-access-key',
    severity: 'high',
    regex: /AKIA[0-9A-Z]{16}/,
  },
  {
    name: 'hardcoded-github-token',
    severity: 'high',
    regex: /ghp_[0-9A-Za-z]{30,}/,
  },
  {
    name: 'hardcoded-cloudinary-secret',
    severity: 'high',
    regex: /CLOUDINARY_API_SECRET\s*[:=]\s*['"][^'"]{6,}['"]/,
  },
  {
    name: 'dead-heroku-url',
    severity: 'high',
    regex: /https?:\/\/[a-zA-Z0-9-]+\.herokuapp\.com/,
  },
  {
    name: 'deprecated-gridfs-or-reactdom-render',
    severity: 'medium',
    regex: /\b(gridfs-stream|multer-gridfs-storage|ReactDOM\.render)\b/,
  },
];

async function collectFiles(rootDir: string): Promise<string[]> {
  const results: string[] = [];
  const entries = await fs.readdir(rootDir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      const nested = await collectFiles(fullPath);
      results.push(...nested);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (
        entry.name === '.env' ||
        entry.name.startsWith('.env.') ||
        SCANNABLE_EXTENSIONS.has(ext)
      ) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

async function isEnvIgnoredByGitignore(targetDir: string): Promise<boolean> {
  try {
    const gitignorePath = path.join(targetDir, '.gitignore');
    const content = await fs.readFile(gitignorePath, 'utf8');
    return content
      .split(/\r?\n/)
      .some((line) => line.trim() === '.env' || line.trim() === '.env*');
  } catch {
    return false;
  }
}

export async function scanDirectoryForSecrets(
  targetDir: string,
): Promise<ScanEnvSecretsOutput> {
  const resolved = path.resolve(targetDir);
  const stat = await fs.stat(resolved);
  if (!stat.isDirectory()) {
    throw new Error(`Target path is not a directory: ${targetDir}`);
  }

  const files = await collectFiles(resolved);
  const findings: SecretFinding[] = [];
  const envIgnored = await isEnvIgnoredByGitignore(resolved);

  for (const filePath of files) {
    const relPath = path.relative(resolved, filePath).replace(/\\/g, '/');
    const baseName = path.basename(filePath);

    if (baseName === '.env' && !envIgnored) {
      findings.push({
        file: relPath,
        line: 1,
        rule: 'un-gitignored-env-file',
        severity: 'high',
        excerpt: '.env file present without .env rule in .gitignore',
      });
    }

    if (baseName === '.env.example') {
      continue;
    }

    const content = await fs.readFile(filePath, 'utf8');
    const lines = content.split(/\r?\n/);

    lines.forEach((lineText, idx) => {
      for (const rule of SECRET_RULES) {
        if (rule.regex.test(lineText)) {
          findings.push({
            file: relPath,
            line: idx + 1,
            rule: rule.name,
            severity: rule.severity,
            excerpt: lineText.trim().slice(0, 120),
          });
        }
      }
    });
  }

  return {
    scannedFiles: files.length,
    findingCount: findings.length,
    clean: findings.length === 0,
    findings,
  };
}

export const ScanEnvSecretsInputSchema = z.object({
  dir: z.string().min(1).describe('Absolute or relative directory path to scan for leaked secrets.'),
});

export const ScanEnvSecretsOutputSchema = z.object({
  scannedFiles: z.number().int().nonnegative(),
  findingCount: z.number().int().nonnegative(),
  clean: z.boolean(),
  findings: z.array(
    z.object({
      file: z.string(),
      line: z.number().int().positive(),
      rule: z.string(),
      severity: z.enum(['high', 'medium']),
      excerpt: z.string(),
    }),
  ),
});

export function registerScanEnvSecretsTool(server: McpServer): void {
  server.registerTool(
    'scan_env_secrets',
    {
      description:
        'Read-only static scanner inspecting project files for hardcoded API keys, un-gitignored .env files, dead Heroku URLs, and legacy banned imports.',
      inputSchema: ScanEnvSecretsInputSchema,
      outputSchema: ScanEnvSecretsOutputSchema,
      annotations: {
        readOnlyHint: true,
      },
    },
    async ({ dir }) => {
      console.error(`[mcp:scan_env_secrets] Scanning directory: ${dir}`);
      try {
        const report = await scanDirectoryForSecrets(dir);
        return {
          content: [{ type: 'text', text: JSON.stringify(report, null, 2) }],
          structuredContent: report,
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          isError: true,
          content: [{ type: 'text', text: `scan_env_secrets failed: ${message}` }],
        };
      }
    },
  );
}
