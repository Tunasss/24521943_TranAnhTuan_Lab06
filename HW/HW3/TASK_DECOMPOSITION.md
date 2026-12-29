# Work Breakdown Structure: Homework 3

| ID | Task | Depends on | Acceptance check |
| --- | --- | --- | --- |
| 1.1 | Scaffold strict React 19 Vite project | None | Type check and lint pass on Node 24 |
| 1.2 | Streak and relegation standings domain logic | 1.1 | Pure calculations pass all streak-edge Vitest regressions |
| 1.3 | Sentry RUM and Core Web Vitals module | 1.1 | browserTracingIntegration configured; CLS unit is dimensionless |
| 2.1 | Accessible crisis tracker and standings UI | 1.2, 1.3 | WCAG 2.2 AA contrast, semantic table, text form badges, mobile 375px reflow |
| 2.2 | Fan reaction stories and live match logger | 2.1 | Zod validation, optimistic post, aria-live announcements |
| 3.1 | GitHub Actions CI, Playwright E2E and README | All above | CI YAML uses Node 24; Playwright E2E and Axe WCAG 2.2 AA pass with 0 violations |
