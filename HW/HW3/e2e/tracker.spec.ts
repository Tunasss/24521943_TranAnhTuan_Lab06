import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('HW3 Man Dan FC tracker passes streak-edge assertions, fan reaction validation, mobile reflow, and WCAG 2.2 AA', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      consoleErrors.push(`${msg.type()}: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(`pageerror: ${err.message}`);
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Man Dan FC');
  await expect(page.getByTestId('losing-streak-value')).toHaveText('5');
  await expect(page.getByTestId('relegation-rank')).toContainText('2nd Bottom');
  await expect(page.getByTestId('points-to-safety')).toHaveText('-6 pts');

  // Streak edge 1: Simulate another defeat -> streak increments 5 -> 6
  await page.getByRole('button', { name: 'Simulate Loss (0-2)' }).click();
  await expect(page.getByTestId('losing-streak-value')).toHaveText('6');

  // Streak edge 2: Simulate victory -> streak resets to 0 and points-to-safety drops to -3 pts
  await page.getByRole('button', { name: 'Simulate Win (2-0)' }).click();
  await expect(page.getByTestId('losing-streak-value')).toHaveText('0');
  await expect(page.getByTestId('points-to-safety')).toHaveText('-3 pts');

  // Fan reaction Zod validation and submission
  await page.getByLabel('Supporter name').fill('Anh Tuan');
  await page.getByLabel('Post-match reaction').fill('Finally snapped the losing run with a clean sheet!');
  await page.getByRole('button', { name: 'Post Fan Reaction' }).click();
  await expect(page.getByText('Finally snapped the losing run with a clean sheet!')).toBeVisible();

  // WCAG 2.2 AA Axe-Core check
  const accessibilityScan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(accessibilityScan.violations).toEqual([]);

  // Mobile 375px zero horizontal overflow check
  await page.setViewportSize({ width: 375, height: 720 });
  const layout = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);

  expect(consoleErrors).toEqual([]);
});
