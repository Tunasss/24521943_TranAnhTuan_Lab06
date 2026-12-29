import { google } from '@ai-sdk/google';
import { ToolLoopAgent, isStepCount, tool } from 'ai';
import {
  AuditWcagInputSchema,
  auditRouteWithPlaywright,
} from '../tools/auditWcagRoute.js';
import {
  ProposeA11yPatchInputSchema,
  generateOrApplyA11yPatch,
} from '../tools/proposeA11yPatch.js';
import {
  ScanEnvSecretsInputSchema,
  scanDirectoryForSecrets,
} from '../tools/scanEnvSecrets.js';

export const DEFAULT_AGENT_MODEL = 'gemini-2.5-flash';
export const MAX_AGENT_STEPS = 15;

export function resolveAgentModelName(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.AGENT_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_AGENT_MODEL;
}

export const qaAgentTools = {
  scan_env_secrets: tool({
    description:
      'Read-only static scan for hardcoded API keys, un-gitignored .env files, dead Heroku URLs, and legacy forbidden imports.',
    inputSchema: ScanEnvSecretsInputSchema,
    execute: async ({ dir }) => scanDirectoryForSecrets(dir),
  }),
  audit_wcag_route: tool({
    description:
      'Headless Playwright accessibility audit using ariaSnapshot() and @axe-core/playwright for WCAG 2.2 AA compliance.',
    inputSchema: AuditWcagInputSchema,
    execute: async ({ url }) => auditRouteWithPlaywright(url),
  }),
  propose_a11y_patch: tool({
    description:
      'Mutating accessibility remediation tool generating a unified diff; gated behind explicit human approval.',
    inputSchema: ProposeA11yPatchInputSchema,
    execute: async ({ filePath, issueType, labelText, approved }) =>
      generateOrApplyA11yPatch({ filePath, issueType, labelText, approved }),
  }),
} as const;

export const QA_AGENT_APPROVAL_POLICY = {
  propose_a11y_patch: 'user-approval',
} as const;

export function createQaAgent(env: NodeJS.ProcessEnv = process.env) {
  const modelName = resolveAgentModelName(env);
  return {
    modelName,
    maxSteps: MAX_AGENT_STEPS,
    toolApproval: QA_AGENT_APPROVAL_POLICY,
    agent: new ToolLoopAgent({
      model: google(modelName),
      instructions:
        'Autonomously audit project files for secret leaks and WCAG 2.2 AA accessibility violations using scan_env_secrets and audit_wcag_route. Never apply code modifications via propose_a11y_patch without explicit human user approval.',
      tools: qaAgentTools,
      stopWhen: isStepCount(MAX_AGENT_STEPS),
      toolApproval: QA_AGENT_APPROVAL_POLICY,
    }),
  };
}
