import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const MOCK_POSTS = [
  {
    _id: 'mock-post-1',
    authorUid: 'uid-seed-1',
    username: 'S3T_TelemetryLab',
    caption: 'Illustrative Fixture #1: 60fps recoil telemetry timeline',
    mediaUrl: 'http://127.0.0.1:5173/assets/evidence-telemetry.svg',
    clientRequestId: '10000000-0000-4000-8000-000000000001',
    createdAt: '2026-12-29T12:30:00.000Z',
  },
  {
    _id: 'mock-post-2',
    authorUid: 'uid-seed-2',
    username: 'CommunityVerifier',
    caption: 'Illustrative Fixture #2: Handcam sync frame buffer checkpoint',
    mediaUrl: 'http://127.0.0.1:5173/assets/evidence-handcam.svg',
    clientRequestId: '10000000-0000-4000-8000-000000000002',
    createdAt: '2026-12-29T11:45:00.000Z',
  },
];

test('HW1 feed toggles aria-pressed, validates uploads, has zero console errors, and passes WCAG 2.2 AA', async ({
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

  await page.route('**/api/v2/posts', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_POSTS),
      });
      return;
    }

    const body = route.request().postDataJSON() as {
      caption: string;
      publicId: string;
      clientRequestId: string;
    };
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        _id: 'mock-post-new',
        authorUid: 'demo-reviewer',
        username: 'reviewer',
        caption: body.caption,
        mediaUrl: 'http://127.0.0.1:5173/assets/evidence-telemetry.svg',
        clientRequestId: body.clientRequestId,
        createdAt: new Date().toISOString(),
      }),
    });
  });

  await page.route('**/api/v2/media/sign', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        signature: 'signed-demo-sha1',
        timestamp: 1798530000,
        folder: 'evidence-feed/demo-reviewer',
        allowedFormats: 'jpg,png,webp',
        apiKey: 'demo-public-key',
        cloudName: 'demo-cloud',
      }),
    });
  });

  await page.route('https://api.cloudinary.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        public_id: 'evidence-feed/demo-reviewer/frame-99',
        secure_url: 'http://127.0.0.1:5173/assets/evidence-telemetry.svg',
      }),
    });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    '#JusticeForHimassTanVuu',
  );

  // Toggle aria-pressed on Verify Evidence button (accessible name updates to satisfy WCAG 2.5.3 Label in Name)
  const verifyBtn = page
    .getByRole('button', { name: /Verify Evidence from S3T_TelemetryLab/i })
    .first();
  await expect(verifyBtn).toHaveAttribute('aria-pressed', 'false');
  await verifyBtn.click();
  const verifiedBtn = page
    .getByRole('button', { name: /Evidence Verified from S3T_TelemetryLab/i })
    .first();
  await expect(verifiedBtn).toHaveAttribute('aria-pressed', 'true');

  // Open native <dialog> and sign in
  await page.getByRole('button', { name: /^Sign In$/ }).click();
  await page.getByLabel('Email address').fill('reviewer@uit.edu.vn');
  await page.getByLabel(/Password/i).fill('secure123');
  await page.locator('dialog button[type="submit"]').click();
  await expect(page.getByText(/Signed in:/i)).toBeVisible();

  // Reject disallowed PDF file client-side with role="alert"
  await page.getByLabel(/Evidence image/i).setInputFiles({
    name: 'bad.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4'),
  });
  await expect(page.getByRole('alert')).toContainText('Unsupported file type');

  // Upload valid PNG through signed direct upload pipeline
  await page.getByLabel(/Evidence caption/i).fill('Illustrative E2E signed upload proof');
  await page.getByLabel(/Evidence image/i).setInputFiles({
    name: 'proof.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]),
  });
  await page.getByRole('button', { name: 'Upload Verified Evidence' }).click();
  await expect(page.getByText('Illustrative E2E signed upload proof')).toBeVisible();

  // WCAG 2.2 AA Axe-Core check
  const accessibilityScanResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(accessibilityScanResults.violations).toEqual([]);

  // Mobile 375px zero horizontal overflow check
  await page.setViewportSize({ width: 375, height: 720 });
  const overflow = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

  expect(consoleErrors).toEqual([]);
});
