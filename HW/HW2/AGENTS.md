# AGENTS.md — Homework 2: Custom Web-Dev MCP Server and QA Agent

Follow [project-rules.md](./project-rules.md) and the root repository [AGENTS.md](../../AGENTS.md) at all times.

## Technology Stack

- Runtime: Node.js 24, TypeScript strict mode (`"strict": true`, NodeNext ESM)
- Model Context Protocol (MCP): `@modelcontextprotocol/server` v2 (Spec `2026-07-28`) with Zod v4 `inputSchema` and `outputSchema`
- Browser Accessibility Auditing: Playwright (`ariaSnapshot()`) and `@axe-core/playwright` (Web Content Accessibility Guidelines 2.2 Level AA)
- Autonomous Quality Assurance (QA) Agent: Vercel AI Software Development Kit (`ai`) `ToolLoopAgent` with `AGENT_MODEL` environment configuration, bounded 15-step loop, and `toolApproval` human-in-the-loop gate

## Registered MCP Tools

| Tool Name | Read-Only Hint | Approval Policy | Responsibility |
| --- | --- | --- | --- |
| `scan_env_secrets` | `true` | Autonomous | Static scanner for leaked secrets, dead Heroku URLs, and un-gitignored `.env` files |
| `audit_wcag_route` | `true` | Autonomous | Headless Playwright `ariaSnapshot()` and Axe-Core WCAG 2.2 AA route audit |
| `propose_a11y_patch` | `false` | `user-approval` | Unified diff generator and gated accessibility patch applier |

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
