# Chat Transcript Summary — Lab 06 Homework (HW1, HW2, HW3)

- **Student:** Tran Anh Tuan (`24521943`)
- **Course:** Web Application Development (UIT - VNUHCM, Smart Software System Team)
- **Repository:** [Tunasss/24521943_TranAnhTuan_Lab06](https://github.com/Tunasss/24521943_TranAnhTuan_Lab06)
- **Prompt Guide Reference:** [Lab 06 – Hướng dẫn 3 Homework (24521943) - Claude](https://claude.ai/chat/bb7f5582-226e-3a32-a655-d629e792b0c5?artifact=f6b33390-70ce-40f9-8c57-e0194d9ad86a#ee8ae6a7-d25e)
- **Date:** 2026-12-29

## Session Engineering Log

### Phase 1: Repository Governance and Slide Specification Audit
- Initialized Git repository on `main` with strict `.gitignore` preventing `.env`, service account JSON keys, `dist/`, and test outputs from being committed.
- Created root Linux Foundation Agentic Artificial Intelligence Foundation (AAIF) `AGENTS.md` and localized `AGENTS.md`, `project-rules.md`, and `TASK_DECOMPOSITION.md` for `HW/HW1`, `HW/HW2`, and `HW/HW3`.
- Resolved all documented Lab 6 slide discrepancies before coding: MCP `serveStdio(factory)` (Slide 26), Playwright `ariaSnapshot()` + `@axe-core/playwright` (Slide 31), `AGENT_MODEL` environment variable and `propose_a11y_patch` `toolApproval` key alignment (Slide 27), Cloudinary fixed 1-hour signature note (Slide 30), Node.js 24 CI runtime, and dimensionless Cumulative Layout Shift (CLS) reporting (Slide 32).

### Phase 2: Homework 1 — `#JusticeForHimassTanVuu` Media Social Platform
- Built Express 5 + Mongoose 8 API (`HW/HW1/server`) with Firebase Admin bearer verification, Zod v4 validation, Cloudinary signed direct upload (`POST /api/v2/media/sign`), server-side asset verification (`cloudinary.api.resource`), idempotent `clientRequestId` persistence, Pusher `"posts"`/`"inserted"` delta trigger, and Multer `>= 2.5.0` magic-byte guard (`POST /api/v2/avatars/verify`).
- Built React 19 `createRoot` + TypeScript strict client (`HW/HW1/client`) with Firebase v10+ modular authentication subscribed once (`useEffect(..., [])`), native `<dialog>` sign-in, keyboard-accessible `StoriesStrip`, `EvidencePostCard`, `XMLHttpRequest` + native `FormData` direct upload with `<progress>` and React 19 `useOptimistic`, and `usePusherDelta` pure `mergePost` deduplication.
- Caught and resolved two real defects logged in `AI_FAILURE_AUDIT.md`: missing `vite/client` ambient types / `DOM` lib in split `tsconfig`, and WCAG 2.1 SC 2.5.3 Label-in-Name mismatch caught by `@axe-core/playwright`.
- Verified: 9/9 Supertest server tests, 4/4 client unit tests, 0 secret hits in `client/dist`, 1/1 Playwright E2E + Axe WCAG 2.2 AA (`0` violations), mobile 375px `0` horizontal scroll.

### Phase 3: Homework 2 — Custom Web-Dev MCP Server v2 and QA Agent
- Implemented `@modelcontextprotocol/server` v2.6.0 (`Spec 2026-07-28`) exposing three typed tools registered via `server.registerTool()`: `scan_env_secrets` (`readOnlyHint: true`), `audit_wcag_route` (`readOnlyHint: true`, using Playwright `ariaSnapshot()` + `@axe-core/playwright`), and `propose_a11y_patch` (`readOnlyHint: false`, unified diff with strict human approval block).
- Wired `serveStdio(factory)` with strict `stderr` logging isolation, plus Streamable HTTP bound to `127.0.0.1` rejecting untrusted `Origin` headers with HTTP `403 Forbidden`.
- Built bounded Vercel AI SDK 7 `ToolLoopAgent` (`stopWhen: isStepCount(15)`, `AGENT_MODEL` env config, `toolApproval: { propose_a11y_patch: 'user-approval' }`).
- Caught and resolved two real defects logged in `AI_FAILURE_AUDIT.md`: Windows path-space splitting with `shell: true` (`DEP0190`) in stdio integration test and unified diff indentation assertion.
- Verified: `tsc --noEmit`, ESLint, `tsc` build, and 6/6 Vitest integration tests passing cleanly.

### Phase 4: Homework 3 — Man Dan FC Streak Tracker, CI/CD and Observability
- Implemented pure streak-edge and 2nd-from-bottom relegation table domain engine (`src/domain/streak.ts`) with Vitest regression tests (`5/5` passing).
- Instrumented `@sentry/react` (`browserTracingIntegration()`) and `web-vitals` with verified unit mapping (`'millisecond'` for LCP/INP, dimensionless `'none'` for CLS; `2/2` unit tests passing).
- Added `.github/workflows/ci.yml` targeting Node.js 24 across all three homeworks.
- Caught and resolved `/favicon.ico` HTTP 404 console error failing Playwright's strict zero-console-error gate.
- Verified: `tsc -b`, ESLint, 7/7 Vitest tests, production build, and Playwright E2E + Axe WCAG 2.2 AA (`0` violations, mobile 375px `0` overflow).

### Phase 5: Evidence Capture and Final PDF/DOCX Report
- Captured 10 high-DPI Chromium evidence screenshots across HW1, HW2, and HW3 and generated `24521943_Tran_Anh_Tuan_LAB06_HW.pdf` and `24521943_Tran_Anh_Tuan_LAB06_HW.docx`.
