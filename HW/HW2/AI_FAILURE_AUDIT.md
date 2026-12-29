# AI Failure Audit: Homework 2

This audit logs real defects caught during automated verification of Homework 2 (`HW/HW2`), strictly separated from slide specification defects.

## Failure 1: Windows Path-Space Splitting and `DEP0190` in MCP `stdio` Integration Test

- Date: 2026-12-29
- Prompt issued: Write a Vitest integration test that spawns the Homework 2 Model Context Protocol (MCP) `stdio` server (`src/index.ts`), sends a JSON-RPC `initialize` frame on `stdin`, and verifies pure JSON-RPC framing on `stdout`.
- Faulty AI output:

```ts
const tsxBin = path.join(HW2_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const child = spawn(tsxBin, [path.join(HW2_ROOT, 'src', 'index.ts')], {
  cwd: HW2_ROOT,
  shell: process.platform === 'win32',
  stdio: ['pipe', 'pipe', 'pipe'],
});
```

- Root cause: Passing unquoted absolute Windows paths containing spaces (`Web Application Development`) to `child_process.spawn` with `shell: true` caused `cmd.exe` to split arguments on whitespace, timing out the JSON-RPC handshake and triggering Node.js security deprecation warning `DEP0190`.
- Verified manual fix (commit and test): Replaced `shell: true` with `spawn(process.execPath, [tsxCli, scriptPath], { shell: false })` pointing directly to `node_modules/tsx/dist/cli.mjs`. Verified with `npm test` confirming clean JSON-RPC `stdout` output and `stderr`-only diagnostics with zero deprecation warnings.

## Failure 2: Unified Diff Indentation Mismatch in Patch Verification Assertion

- Date: 2026-12-29
- Prompt issued: Verify `propose_a11y_patch` generates a standard unified diff transforming clickable `<div>` elements into `<button type="button">` without mutating disk before human approval.
- Faulty AI output: Asserted `expect(preview.unifiedDiff).toContain('+<button type="button"')` without accounting for original JSX indentation (`+      <button type="button" ...>`).
- Root cause: Preserving source indentation in unified diff hunks is required so patches apply cleanly with `git apply`; the literal string check omitted leading whitespace after the `+` hunk marker.
- Verified manual fix (commit and test): Updated the assertion in `HW/HW2/tests/mcp.test.ts` to `toMatch(/\+\s*<button type="button"/)` and verified both unapproved dry-run immutability and approved disk write pass in `npm test`.

## Specification defects

- **Lab 6 Slide 26 (`server.connect(transport)`):** Connecting `StdioServerTransport` manually via `server.connect()` serves only legacy 2025-era MCP openings. Homework 2 uses `serveStdio(() => createAuditMcpServer())` from `@modelcontextprotocol/server/stdio` for MCP Spec `2026-07-28`.
- **Lab 6 Slide 31 (`page.accessibility.snapshot()`):** That Application Programming Interface (API) was removed from Playwright. Homework 2 uses `page.locator('body').ariaSnapshot()` paired with `@axe-core/playwright`.
- **Lab 6 Slide 27 (`claude-3-5-sonnet-20241022` and `applyPatch` mismatch):** Homework 2 reads the model dynamically from `process.env.AGENT_MODEL` and aligns the `toolApproval` key strictly with `propose_a11y_patch` (`toolApproval: { propose_a11y_patch: 'user-approval' }`).
