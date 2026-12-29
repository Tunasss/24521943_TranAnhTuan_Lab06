# Work Breakdown Structure: Homework 2

| ID | Task | Depends on | Acceptance check |
| --- | --- | --- | --- |
| 1.1 | Scaffold strict TypeScript MCP package | None | Type check and lint pass on Node 24 |
| 1.2 | Implement scan_env_secrets tool | 1.1 | Detects planted API keys, Heroku URLs, and un-gitignored .env; readOnlyHint true |
| 1.3 | Implement audit_wcag_route tool | 1.1 | Uses Playwright ariaSnapshot and @axe-core/playwright against live fixture |
| 1.4 | Implement propose_a11y_patch tool | 1.1 | Generates unified diff and blocks unapproved disk writes; readOnlyHint false |
| 2.1 | Wire MCP v2 stdio and Streamable HTTP | 1.2, 1.3, 1.4 | Pure JSON-RPC stdout, stderr logs, 127.0.0.1 binding, HTTP 403 on bad Origin |
| 2.2 | Build bounded ToolLoopAgent controller | 2.1 | Reads AGENT_MODEL env var, enforces 15-step cap and propose_a11y_patch approval |
| 3.1 | Build interactive QA inspector and tests | 2.2 | All Vitest and Playwright verification checks pass with zero console errors |
