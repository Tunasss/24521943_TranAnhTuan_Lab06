import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

export type A11yPatchIssueType =
  | 'clickable-div'
  | 'unlabeled-button'
  | 'missing-img-alt';

export interface ProposeA11yPatchOutput {
  filePath: string;
  issueType: A11yPatchIssueType;
  changed: boolean;
  applied: boolean;
  approvalRequired: boolean;
  summary: string;
  unifiedDiff: string;
  [key: string]: unknown;
}

function createSimpleUnifiedDiff(
  fileName: string,
  before: string,
  after: string,
): string {
  const beforeLines = before.split(/\r?\n/);
  const afterLines = after.split(/\r?\n/);
  const diffLines: string[] = [
    `--- a/${fileName}`,
    `+++ b/${fileName}`,
    `@@ -1,${beforeLines.length} +1,${afterLines.length} @@`,
  ];
  const maxLen = Math.max(beforeLines.length, afterLines.length);
  for (let i = 0; i < maxLen; i += 1) {
    const oldLine = beforeLines[i];
    const newLine = afterLines[i];
    if (oldLine === newLine && oldLine !== undefined) {
      diffLines.push(` ${oldLine}`);
    } else {
      if (oldLine !== undefined) diffLines.push(`-${oldLine}`);
      if (newLine !== undefined) diffLines.push(`+${newLine}`);
    }
  }
  return diffLines.join('\n');
}

function transformSourceForIssue(
  source: string,
  issueType: A11yPatchIssueType,
  labelText: string,
): string {
  if (issueType === 'clickable-div') {
    return source
      .replace(
        /<div([^>]*\sonClick=\{[^}]+\}[^>]*)>([\s\S]*?)<\/div>/g,
        '<button type="button"$1>$2</button>',
      )
      .replace(
        /<div([^>]*\sonclick="[^"]+"[^>]*)>([\s\S]*?)<\/div>/g,
        '<button type="button"$1>$2</button>',
      );
  }

  if (issueType === 'unlabeled-button') {
    return source.replace(
      /<button([^>]*)><\/button>/g,
      `<button$1 aria-label="${labelText}">${labelText}</button>`,
    );
  }

  // missing-img-alt
  return source.replace(/<img(?![^>]*\salt=)([^>]*)\/?>/g, `<img alt="${labelText}"$1/>`);
}

export async function generateOrApplyA11yPatch(params: {
  filePath: string;
  issueType: A11yPatchIssueType;
  labelText?: string;
  approved?: boolean;
}): Promise<ProposeA11yPatchOutput> {
  const resolved = path.resolve(params.filePath);
  const original = await fs.readFile(resolved, 'utf8');
  const label = params.labelText?.trim() || 'Accessible Action';
  const transformed = transformSourceForIssue(original, params.issueType, label);
  const changed = transformed !== original;
  const unifiedDiff = changed
    ? createSimpleUnifiedDiff(path.basename(resolved), original, transformed)
    : '';

  if (!changed) {
    return {
      filePath: resolved,
      issueType: params.issueType,
      changed: false,
      applied: false,
      approvalRequired: false,
      summary: `No matching "${params.issueType}" defect found in ${path.basename(resolved)}.`,
      unifiedDiff: '',
    };
  }

  if (params.approved !== true) {
    return {
      filePath: resolved,
      issueType: params.issueType,
      changed: true,
      applied: false,
      approvalRequired: true,
      summary:
        'Unified diff generated. Disk write BLOCKED pending explicit human approval (toolApproval: user-approval).',
      unifiedDiff,
    };
  }

  await fs.writeFile(resolved, transformed, 'utf8');
  return {
    filePath: resolved,
    issueType: params.issueType,
    changed: true,
    applied: true,
    approvalRequired: false,
    summary: `Approved accessibility patch applied to ${path.basename(resolved)}.`,
    unifiedDiff,
  };
}

export const ProposeA11yPatchInputSchema = z.object({
  filePath: z.string().min(1).describe('Path to the target component or HTML file.'),
  issueType: z.enum(['clickable-div', 'unlabeled-button', 'missing-img-alt']),
  labelText: z.string().optional().describe('Accessible name or alt text to inject.'),
  approved: z
    .boolean()
    .default(false)
    .describe('Must be true only after explicit human developer approval.'),
});

export const ProposeA11yPatchOutputSchema = z.object({
  filePath: z.string(),
  issueType: z.enum(['clickable-div', 'unlabeled-button', 'missing-img-alt']),
  changed: z.boolean(),
  applied: z.boolean(),
  approvalRequired: z.boolean(),
  summary: z.string(),
  unifiedDiff: z.string(),
});

export function registerProposeA11yPatchTool(server: McpServer): void {
  server.registerTool(
    'propose_a11y_patch',
    {
      description:
        'Mutating tool that generates a unified diff patch for WCAG 2.2 AA violations and blocks disk writes unless explicitly approved by a human developer.',
      inputSchema: ProposeA11yPatchInputSchema,
      outputSchema: ProposeA11yPatchOutputSchema,
      annotations: {
        readOnlyHint: false,
      },
    },
    async ({ filePath, issueType, labelText, approved }) => {
      console.error(
        `[mcp:propose_a11y_patch] file=${filePath} issue=${issueType} approved=${String(approved)}`,
      );
      try {
        const result = await generateOrApplyA11yPatch({
          filePath,
          issueType,
          labelText,
          approved,
        });
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          isError: true,
          content: [{ type: 'text', text: `propose_a11y_patch failed: ${message}` }],
        };
      }
    },
  );
}
