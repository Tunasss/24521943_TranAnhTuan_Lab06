# AI Failure Audit: Homework 3

This audit logs real defects caught during automated verification of Homework 3 (`HW/HW3`), strictly separated from slide specification defects.

## Failure 1: Unhandled `/favicon.ico` HTTP 404 Failing Zero-Console-Error Playwright Gate

- Date: 2026-12-29
- Prompt issued: Run headless Playwright End-to-End (E2E) tests against the Man Dan FC Crisis Tracker asserting streak-edge transitions, Web Content Accessibility Guidelines (WCAG) 2.2 Level AA compliance, mobile 375px reflow, and zero browser console errors or warnings.
- Faulty AI output: Generated `HW/HW3/index.html` without an icon link, causing Chromium to request `/favicon.ico` and log `error: Failed to load resource: the server responded with a status of 404 (Not Found)`, which failed `expect(consoleErrors).toEqual([])`.
- Root cause: Vite development servers return HTTP 404 for unconfigured `/favicon.ico` requests; strict zero-console-error quality gates catch missing static assets immediately.
- Verified manual fix (commit and test): Added an inline Scalable Vector Graphics (SVG) data Uniform Resource Identifier (URI) `<link rel="icon">` to `HW/HW3/index.html` (and `HW/HW1/client/index.html`). Verified with `npm run test:e2e` passing with 0 console errors, 0 console warnings, and 0 Axe WCAG 2.2 AA violations.

## Specification defects

- **Lab 6 Slide 32 (`node-version: 20`):** Vercel AI Software Development Kit (SDK) 7 in Homework 2 requires Node.js `>= 22`. Root `.github/workflows/ci.yml` standardizes all jobs on `node-version: 24`.
- **Lab 6 Slide 32 (`Sentry.setMeasurement(metric.name, metric.value, 'millisecond')` for CLS):** Cumulative Layout Shift (CLS) is a dimensionless ratio and must never be recorded in milliseconds. `HW/HW3/src/lib/observability.ts` uses `Sentry.browserTracingIntegration()` and maps `'CLS'` to `'none'` while mapping `'LCP'` and `'INP'` to `'millisecond'`, verified by `src/lib/observability.test.ts`.
