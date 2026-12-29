# Lab 06: Media Social Architecture, AI Agents for Web Dev and 2026 Career Readiness

- **Student:** Tran Anh Tuan (`24521943`)
- **Course:** Web Application Development — University of Information Technology (UIT - VNUHCM), Smart Software System Team (S3T)
- **Repository:** [Tunasss/24521943_TranAnhTuan_Lab06](https://github.com/Tunasss/24521943_TranAnhTuan_Lab06)

## Homework Modules

| Folder | Slide Mapping | Focus |
| --- | --- | --- |
| [HW/HW1](./HW/HW1/README.md) | Homework 1 (Slides 19 and 30) | `#JusticeForHimassTanVuu` Media Social Platform: React 19 `createRoot`, TypeScript strict, Zod v4, Express 5, Mongoose 8, Cloudinary signed direct upload, Firebase v10+ modular auth, Pusher delta sync, Multer >= 2.5.0 magic-byte guard |
| [HW/HW2](./HW/HW2/README.md) | Homework 2 (Slides 20 and 31) | Custom Web-Dev Model Context Protocol (MCP) Server v2 (`@modelcontextprotocol/server`, Spec `2026-07-28`) with `scan_env_secrets`, `audit_wcag_route` (`ariaSnapshot()` + `@axe-core/playwright`), `propose_a11y_patch`, `serveStdio(factory)`, Streamable HTTP `127.0.0.1` + HTTP `403` Origin defense, and bounded AI SDK 7 `ToolLoopAgent` |
| [HW/HW3](./HW/HW3/README.md) | Homework 3 (Slides 21 and 32) | Man Dan FC Crisis and Relegation Streak Tracker: derived losing-streak engine, 2nd-from-bottom standings delta, fan reaction stories, Sentry React Real User Monitoring (RUM) with accurate Core Web Vitals units, and GitHub Actions Continuous Integration (CI) on Node.js 24 |

## Governance and Audit Artifacts

- Root [AGENTS.md](./AGENTS.md) following the Linux Foundation Agentic Artificial Intelligence Foundation (AAIF) standard, plus localized `AGENTS.md`, `project-rules.md`, `TASK_DECOMPOSITION.md`, and `AI_FAILURE_AUDIT.md` in each homework folder.
- Automated quality pipeline in [.github/workflows/ci.yml](./.github/workflows/ci.yml) verifying `typecheck`, `lint`, `vitest`, production `build`, and headless Playwright End-to-End (E2E) + Web Content Accessibility Guidelines (WCAG) 2.2 Level AA compliance.
- Consolidated failure log in [AI_FAILURE_AUDIT.md](./AI_FAILURE_AUDIT.md).

## Security Hygiene

- Zero `.env` files or service account credentials are committed. Every runtime package ships an empty `.env.example`.
- Zero `gridfs-stream`, `multer-gridfs-storage`, `ReactDOM.render`, Firebase v8 SDK, `any` annotations, or dead `*.herokuapp.com` endpoints exist in production code.
