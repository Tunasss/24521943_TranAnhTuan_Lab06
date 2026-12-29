# AI Failure Audit: Homework 1

This audit logs real defects caught during automated verification of Homework 1 (`HW/HW1`), strictly separated from slide specification defects.

## Failure 1: Missing `vite/client` Type Reference and `DOM` Library in Split TypeScript Configs

- Date: 2026-12-29
- Prompt issued: Scaffold strict React 19 Vite client (`tsconfig.app.json`, `tsconfig.node.json`) and Playwright End-to-End (E2E) test evaluating `document.documentElement.scrollWidth`.
- Faulty AI output:

```json
{
  "compilerOptions": {
    "lib": ["ES2023"]
  },
  "include": ["vite.config.ts", "playwright.config.ts", "e2e"]
}
```

And omitted `src/vite-env.d.ts`, producing `error TS2339: Property 'env' does not exist on type 'ImportMeta'` and `error TS2584: Cannot find name 'document'`.

- Root cause: Without `/// <reference types="vite/client" />`, TypeScript strict mode cannot resolve Vite's `import.meta.env` typing; without `"DOM"` in `tsconfig.node.json`, `page.evaluate()` browser callbacks inside `e2e/feed.spec.ts` fail type checking.
- Verified manual fix (commit and test): Added `HW/HW1/client/src/vite-env.d.ts` with `/// <reference types="vite/client" />` and added `"DOM"` to `lib` in `HW/HW1/client/tsconfig.node.json`. Verified with `npm run typecheck` (`tsc -b`, 0 errors) and `npm run build` passing cleanly.

## Failure 2: WCAG 2.1 SC 2.5.3 Label-in-Name Violation on Toggled `EvidencePostCard` Button

- Date: 2026-12-29
- Prompt issued: Build `EvidencePostCard` with accessible `<button type="button">` toggles (`aria-pressed` and `aria-label`) passing Web Content Accessibility Guidelines (WCAG) 2.2 Level AA via `@axe-core/playwright`.
- Faulty AI output:

```tsx
<button
  type="button"
  aria-pressed={verified}
  aria-label={`Verify evidence from ${post.username}`}
  onClick={handleVerify}
>
  {verified ? 'Evidence Verified' : 'Verify Evidence'}
</button>
```

- Root cause: After toggling `verified` to `true`, the visible button text changed to `"Evidence Verified"`, which was no longer a substring of the static `aria-label` (`"Verify evidence from S3T_TelemetryLab"`). `@axe-core/playwright` flagged `label-content-name-mismatch` (WCAG 2.1 Success Criterion 2.5.3, serious impact) because voice-control users speaking the visible text cannot activate the control.
- Verified manual fix (commit and test): Updated `HW/HW1/client/src/components/EvidencePostCard.tsx` so `aria-label` dynamically starts with the exact visible label text (`${verified ? 'Evidence Verified' : 'Verify Evidence'} from ${post.username}`), and applied the same rule to Like and Share buttons. Verified with `npx playwright test` (`e2e/feed.spec.ts`) achieving 0 Axe WCAG 2.2 AA violations.

## Specification defects

- **Lab 6 Slide 30 vs Exercise 1.2 (`ttl: 3600` vs `<= 300s`):** Cloudinary signed upload parameters enforce a fixed 1-hour expiry derived from `timestamp`; returning an arbitrary `ttl` field in JSON does not change expiry. Documented in `HW/HW1/README.md` and mitigated with server-side folder prefix enforcement and `cloudinary.api.resource()` size verification.
- **Rubric Multer Requirement vs Direct Upload Architecture:** Primary feed uploads bypass Express Random Access Memory (RAM) completely via Cloudinary direct upload; Multer `>= 2.5.0` with synchronous `fileFilter` and magic-byte sniffing is implemented separately on `POST /api/v2/avatars/verify`.
