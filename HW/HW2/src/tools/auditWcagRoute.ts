import AxeBuilder from '@axe-core/playwright';
import type { McpServer } from '@modelcontextprotocol/server';
import { chromium } from 'playwright';
import { z } from 'zod';

export interface WcagViolationSummary {
  id: string;
  impact: string;
  description: string;
  nodesCount: number;
  sampleSelector: string;
}

export interface AuditWcagOutput {
  url: string;
  violationCount: number;
  clickableDivCount: number;
  ariaSnapshotExcerpt: string;
  violations: WcagViolationSummary[];
  [key: string]: unknown;
}

export async function auditRouteWithPlaywright(url: string): Promise<AuditWcagOutput> {
  const parsedUrl = new URL(url);
  if (!['http:', 'https:', 'file:'].includes(parsedUrl.protocol)) {
    throw new Error(`Unsupported URL protocol: ${parsedUrl.protocol}`);
  }

  const browser = await chromium.launch({
    headless: true,
    channel: process.env.CI ? undefined : 'chrome',
  });

  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(parsedUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 15_000 });

    // Use modern Playwright locator.ariaSnapshot() — page.accessibility.snapshot() was removed.
    const ariaSnapshot = await page.locator('body').ariaSnapshot();

    const clickableDivCount = await page.evaluate(() => {
      return document.querySelectorAll('div[onclick], span[onclick]').length;
    });

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    const violations: WcagViolationSummary[] = axeResults.violations.map((v) => ({
      id: v.id,
      impact: v.impact ?? 'moderate',
      description: v.description,
      nodesCount: v.nodes.length,
      sampleSelector: String(v.nodes[0]?.target?.[0] ?? 'body'),
    }));

    if (clickableDivCount > 0) {
      violations.push({
        id: 'non-semantic-clickable-div',
        impact: 'serious',
        description: 'Interactive clickable <div> elements must be semantic <button type="button"> controls.',
        nodesCount: clickableDivCount,
        sampleSelector: 'div[onclick]',
      });
    }

    return {
      url: parsedUrl.toString(),
      violationCount: violations.length,
      clickableDivCount,
      ariaSnapshotExcerpt: ariaSnapshot.slice(0, 600),
      violations,
    };
  } finally {
    await browser.close();
  }
}

export const AuditWcagInputSchema = z.object({
  url: z.url().describe('Target route URL (http://, https://, or file://) to audit for WCAG 2.2 AA violations.'),
});

export const AuditWcagOutputSchema = z.object({
  url: z.string(),
  violationCount: z.number().int().nonnegative(),
  clickableDivCount: z.number().int().nonnegative(),
  ariaSnapshotExcerpt: z.string(),
  violations: z.array(
    z.object({
      id: z.string(),
      impact: z.string(),
      description: z.string(),
      nodesCount: z.number().int().nonnegative(),
      sampleSelector: z.string(),
    }),
  ),
});

export function registerAuditWcagRouteTool(server: McpServer): void {
  server.registerTool(
    'audit_wcag_route',
    {
      description:
        'Headless Playwright audit using ariaSnapshot() and @axe-core/playwright to detect WCAG 2.2 AA accessibility violations and non-semantic clickable divs.',
      inputSchema: AuditWcagInputSchema,
      outputSchema: AuditWcagOutputSchema,
      annotations: {
        readOnlyHint: true,
      },
    },
    async ({ url }) => {
      console.error(`[mcp:audit_wcag_route] Auditing route: ${url}`);
      try {
        const report = await auditRouteWithPlaywright(url);
        return {
          content: [{ type: 'text', text: JSON.stringify(report, null, 2) }],
          structuredContent: report,
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          isError: true,
          content: [{ type: 'text', text: `audit_wcag_route failed: ${message}` }],
        };
      }
    },
  );
}
