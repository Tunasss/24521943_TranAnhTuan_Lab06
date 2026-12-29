# Project Rules: Homework 2, Custom Web-Dev MCP Server and QA Agent

## AI may

- Implement one task from [TASK_DECOMPOSITION.md](./TASK_DECOMPOSITION.md) at a time.
- Propose TypeScript modules, fixtures, tests, and audit explanations for human review.

## AI must not

- Use legacy Model Context Protocol (MCP) v1 `server.tool()` or `SSEServerTransport`.
- Write diagnostic logs to `stdout` when running over `stdio` transport; all logs must go to `stderr`.
- Call removed Playwright `page.accessibility.snapshot()`; use `ariaSnapshot()` and `@axe-core/playwright`.
- Hardcode deprecated language model identifiers such as `claude-3-5-sonnet-20241022`; read the model from `AGENT_MODEL`.
- Execute `propose_a11y_patch` disk writes without explicit `toolApproval: { propose_a11y_patch: 'user-approval' }` confirmation.
- Use TypeScript `any` or commit real Application Programming Interface (API) keys.

## Definition of done

- Type check, linter, Vitest unit and integration tests, and Playwright accessibility tests pass.
- Streamable Hypertext Transfer Protocol (HTTP) transport binds strictly to `127.0.0.1` and returns HTTP 403 on untrusted `Origin` headers.
- Bounded agent loop enforces `stopWhen` at 15 steps and gates mutating tools behind human approval.
