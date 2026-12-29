# AGENTS.md — Homework 3: Man Dan FC Streak Tracker, CI/CD and Observability

Follow [project-rules.md](./project-rules.md) and the root repository [AGENTS.md](../../AGENTS.md) at all times.

## Technology Stack

- Frontend: React 19 (`createRoot`), TypeScript strict mode, Vite, Zod v4
- Observability: `@sentry/react` with `browserTracingIntegration()` and Real User Monitoring (RUM) Core Web Vitals tracking (`LCP` and `INP` in milliseconds; `CLS` dimensionless)
- Quality Gates: Vitest unit and streak-edge regression tests, ESLint, Playwright End-to-End (E2E) and `@axe-core/playwright` Web Content Accessibility Guidelines (WCAG) 2.2 Level AA suite, and GitHub Actions Continuous Integration (CI) on Node.js 24

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test
```
