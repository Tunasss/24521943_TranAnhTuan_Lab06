# AGENTS.md — Lab 06 Root Repository Rulebook

This repository follows the Linux Foundation Agentic Artificial Intelligence Foundation (AAIF) `AGENTS.md` standard for University of Information Technology (UIT) Smart Software System Team (S3T) Lab 06.

## Approved Technology Stack

- Runtime: Node.js 24 LTS with strict ECMAScript Modules (ESM)
- Frontend (Homework 1 and Homework 3): React 19 (`createRoot`), TypeScript strict mode (`"strict": true`), Vite, Zod v4 runtime validation, Web Content Accessibility Guidelines (WCAG) 2.2 Level AA
- Backend (Homework 1): Express 5 native async routing, Mongoose 8, Cloudinary signed direct uploads, Firebase v10+ modular authentication and Firebase Admin SDK bearer verification, Pusher real-time delta events, Multer >= 2.3.0 with synchronous magic-byte validation
- Developer Quality Assurance (QA) Agent (Homework 2): Model Context Protocol (MCP) Server v2 (`@modelcontextprotocol/server`, Spec `2026-07-28`), Zod v4, Playwright `ariaSnapshot()` with `@axe-core/playwright`, and Vercel AI SDK `ToolLoopAgent`
- Continuous Integration and Observability (Homework 3): GitHub Actions (Node 24), Vitest, Playwright End-to-End (E2E), and Sentry React (`@sentry/react`) Real User Monitoring (RUM) with Core Web Vitals

## Mandatory Verification Pipeline

Every package must pass all four automated quality gates before committing or merging:

1. Type safety: `npm run typecheck` (`tsc --noEmit` or `tsc -b`) with 0 errors
2. Static linting: `npm run lint` (ESLint) with 0 errors and 0 warnings
3. Unit and integration tests: `npm test` (Vitest)
4. End-to-End and accessibility tests: `npx playwright test` (Playwright + Axe-Core WCAG 2.2 AA)

## Strictly Forbidden Patterns

- Do not import `gridfs-stream` or `multer-gridfs-storage`.
- Do not invoke deprecated `ReactDOM.render` or legacy Firebase v8 namespaced APIs.
- Do not use TypeScript `any` or disable type checks (`@ts-ignore`, `@ts-nocheck`).
- Do not reference dead `*.herokuapp.com` endpoints.
- Do not bundle cloud storage API secrets into client code or commit `.env` files.
- Do not run mutating AI agent tools without explicit `toolApproval: 'user-approval'` and bounded `stopWhen` iteration limits.
- Do not write non-JSON-RPC diagnostics to `stdout` in MCP `stdio` servers; direct all logs strictly to `stderr`.

## Package Scoping Hierarchy

Each homework directory (`HW/HW1`, `HW/HW2`, `HW/HW3`) contains its own localized `AGENTS.md`, `project-rules.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md`, and `README.md`. Localized rules refine and take precedence for sub-package workflows.
