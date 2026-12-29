# Lab 06 Consolidated AI Failure Audit

This consolidated audit records genuine verification failures caught across Homework 1, Homework 2, and Homework 3, together with documented Lab 6 slide specification defects.

## Failure 1 (HW1): Missing `vite/client` Types and `DOM` Library in Split TypeScript Configs

- Date: 2026-12-29
- Prompt issued: Scaffold strict TypeScript React 19 client and Playwright E2E test suite.
- Faulty AI output: Omitted `src/vite-env.d.ts` and `"DOM"` from `tsconfig.node.json`, causing `TS2339` on `import.meta.env` and `TS2584` on `document` inside `page.evaluate`.
- Root cause: Split Vite project references (`tsconfig.app.json` and `tsconfig.node.json`) require explicit `vite/client` ambient types and `"DOM"` library declarations for browser-executed Playwright callbacks.
- Verified manual fix: Added `src/vite-env.d.ts` and `"DOM"` in `tsconfig.node.json` for both HW1 and HW3; verified with `tsc -b` (0 errors).

## Failure 2 (HW1): WCAG 2.1 SC 2.5.3 Label-in-Name Violation on Toggled Verify Button

- Date: 2026-12-29
- Prompt issued: Implement WCAG 2.2 AA `EvidencePostCard` toggle buttons with `aria-pressed` and `aria-label`.
- Faulty AI output: Kept static `aria-label="Verify evidence from ..."` while toggling visible text to `"Evidence Verified"`, failing `@axe-core/playwright` rule `label-content-name-mismatch`.
- Root cause: WCAG 2.1 SC 2.5.3 requires visible button text to appear verbatim inside the element's accessible name so speech-input users can target controls reliably.
- Verified manual fix: Synchronized `aria-label` dynamically with each button's toggled visible label in `HW/HW1/client/src/components/EvidencePostCard.tsx`; verified with Playwright + Axe WCAG 2.2 AA (0 violations).

## Failure 3 (HW2): Windows Path-Space Argument Splitting and `DEP0190` on MCP `stdio` Spawn

- Date: 2026-12-29
- Prompt issued: Spawn MCP v2 `stdio` server in Vitest and verify pure JSON-RPC `stdout` framing.
- Faulty AI output: Invoked `tsx.cmd` with `shell: true` inside a directory path containing spaces, splitting the script path and timing out the handshake.
- Root cause: `child_process.spawn` with `shell: true` concatenates unquoted arguments for `cmd.exe` and triggers Node.js `DEP0190`.
- Verified manual fix: Spawned `process.execPath` directly against `node_modules/tsx/dist/cli.mjs` with `shell: false`; verified clean JSON-RPC `stdout` and `stderr`-only logs in `HW/HW2/tests/mcp.test.ts`.

## Failure 4 (HW3): Unhandled `/favicon.ico` 404 Breaking Zero-Console-Error E2E Gate

- Date: 2026-12-29
- Prompt issued: Enforce zero browser console warnings and errors in Playwright E2E tests.
- Faulty AI output: Omitted a favicon declaration in `index.html`, producing a browser console 404 error on `/favicon.ico`.
- Root cause: Chromium automatically requests `/favicon.ico` when no `<link rel="icon">` exists, causing strict console monitors to fail.
- Verified manual fix: Embedded an inline SVG data URI favicon in `HW/HW1/client/index.html` and `HW/HW3/index.html`; verified 0 console errors in both Playwright E2E suites.

## Specification defects

| Lab 6 Slide Issue | Implemented Engineering Correction |
| --- | --- |
| Slide 26 wires `StdioServerTransport` with `server.connect` | HW2 uses `serveStdio(() => createAuditMcpServer())` for MCP Spec `2026-07-28` |
| Slide 31 calls removed `page.accessibility.snapshot()` | HW2 uses `page.locator('body').ariaSnapshot()` and `@axe-core/playwright` |
| Slide 27 hardcodes `claude-3-5-sonnet-20241022` and `applyPatch` | HW2 reads `process.env.AGENT_MODEL` and aligns `toolApproval` key to `propose_a11y_patch` |
| Slide 30 returns misleading `ttl: 3600` for Cloudinary | HW1 documents Cloudinary's fixed 1-hour signature window and verifies uploads server-side |
| Slide 32 specifies Node 20 and reports CLS in `'millisecond'` | Root CI uses Node 24; HW3 reports CLS with dimensionless `'none'` and lets `browserTracingIntegration()` measure Web Vitals |
