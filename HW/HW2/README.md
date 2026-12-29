# Homework 2: Custom Web-Dev MCP Server v2 and Self-Healing QA Agent

Model Context Protocol (MCP) Server v2 (`@modelcontextprotocol/server`, Spec `2026-07-28`) and bounded Vercel AI Software Development Kit (SDK) 7 `ToolLoopAgent` built for web developers.

## Registered MCP Tools

1. `scan_env_secrets` (`readOnlyHint: true`): Static scanner inspecting project directories for hardcoded Google, Amazon Web Services (AWS), GitHub, and Cloudinary secrets, dead `*.herokuapp.com` Uniform Resource Locators (URLs), legacy banned imports (`gridfs-stream`, `ReactDOM.render`), and un-gitignored `.env` files.
2. `audit_wcag_route` (`readOnlyHint: true`): Headless Playwright accessibility auditor using modern `page.locator('body').ariaSnapshot()` (replacing the removed `page.accessibility.snapshot()`) paired with `@axe-core/playwright` Web Content Accessibility Guidelines (WCAG) 2.2 Level AA rules and clickable `<div>` detection.
3. `propose_a11y_patch` (`readOnlyHint: false`): Unified diff accessibility remediation tool that refuses to modify files unless explicit human approval is granted (`toolApproval: { propose_a11y_patch: 'user-approval' }`).

## Specification Defects Addressed

- **Slide 26 (`serveStdio`):** Uses `serveStdio(factory)` from `@modelcontextprotocol/server/stdio` so both `2026-07-28` and legacy `2025`-era MCP clients are handled cleanly, with all diagnostic logs directed strictly to `stderr`.
- **Slide 31 (`ariaSnapshot`):** Replaces removed `page.accessibility.snapshot()` with `page.locator('body').ariaSnapshot()` and `@axe-core/playwright`.
- **Slide 27 (`AGENT_MODEL` and `toolApproval` key):** Reads the model identifier from `process.env.AGENT_MODEL` instead of hardcoding `claude-3-5-sonnet-20241022`, and aligns the `toolApproval` key strictly with `propose_a11y_patch`.

## Verification Commands

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```
