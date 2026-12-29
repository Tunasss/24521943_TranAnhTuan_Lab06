# Homework 3: Man Dan FC Streak Tracker, CI/CD and Observability

Career-ready React 19, TypeScript strict mode, Zod v4, Sentry Real User Monitoring (RUM), and GitHub Actions Continuous Integration (CI) capstone dashboard.

## Core Capabilities

- **Derived Consecutive Losing-Streak Engine:** Pure TypeScript domain logic (`src/domain/streak.ts`) calculates active losing streaks, season-worst streaks, and 2nd-from-bottom relegation table deltas from chronological match results with zero stale `useEffect` synchronization.
- **Sentry Real User Monitoring and Core Web Vitals:** Configured in `src/lib/observability.ts` using `@sentry/react` (`Sentry.browserTracingIntegration()`) and `web-vitals`. Fixes the Lab 6 Slide 32 unit defect by reporting Largest Contentful Paint (LCP) and Interaction to Next Paint (INP) in `'millisecond'` while reporting Cumulative Layout Shift (CLS) as strictly dimensionless (`'none'`).
- **GitHub Actions CI Quality Gate:** Root workflow `.github/workflows/ci.yml` runs on Node.js 24 (upgraded from Slide 32's Node 20 to satisfy AI SDK 7), enforcing `tsc`, ESLint, Vitest streak-edge regression tests, and headless Playwright End-to-End (E2E) + Axe-Core Web Content Accessibility Guidelines (WCAG) 2.2 Level AA gates on every push and pull request.

## Verification Commands

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test
```
