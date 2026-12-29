# Project Rules: Homework 3, Man Dan FC Streak Tracker, CI/CD and Observability

## AI may

- Implement one task from [TASK_DECOMPOSITION.md](./TASK_DECOMPOSITION.md) at a time.
- Propose typed domain logic, accessible React 19 components, Sentry telemetry wrappers, and regression tests for review.

## AI must not

- Use Node.js 20 in Continuous Integration (CI) workflows; standardize on Node.js 24.
- Report Cumulative Layout Shift (CLS) with `'millisecond'` units; CLS is dimensionless (`'none'`).
- Rely on color alone to distinguish wins, draws, losses, or relegation status (Web Content Accessibility Guidelines 1.4.1).
- Use `ReactDOM.render`, `any`, or unvalidated runtime inputs.
- Commit real Sentry Data Source Name (DSN) tokens or `.env` files.

## Definition of done

- Type check, linter, Vitest streak-edge regression tests, production build, and Playwright End-to-End (E2E) + Axe-Core WCAG 2.2 AA checks pass.
- Lighthouse Accessibility score is at least 95 and mobile 375px layout has zero horizontal scroll.
