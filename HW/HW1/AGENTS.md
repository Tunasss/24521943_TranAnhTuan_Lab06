# AGENTS.md — Homework 1: Media Social Platform

Follow [project-rules.md](./project-rules.md) and the root repository [AGENTS.md](../../AGENTS.md) at all times.

## Technology Stack

- Client (`client/`): React 19 (`createRoot`), TypeScript strict mode, Vite, Zod v4, Firebase v10+ Modular Software Development Kit (SDK), Pusher JS, Vitest, ESLint, Playwright, and `@axe-core/playwright`.
- Server (`server/`): Node.js 24, Express 5 native async handlers, Mongoose 8, Zod v4, Cloudinary v2 signing API, Firebase Admin SDK, Pusher server SDK, Multer >= 2.3.0 with synchronous magic-byte validation, Helmet, Cors, Vitest, and Supertest.

## Verification Commands

### Server

```bash
cd server
npm run typecheck
npm run lint
npm test
```

### Client

```bash
cd client
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test
```

## Security and Accessibility Boundaries

- Never expose `CLOUDINARY_API_SECRET` or `PUSHER_SECRET` to `client/`.
- All interactive controls must use native `<button type="button">` or `<dialog>` elements with visible focus outlines and Web Content Accessibility Guidelines (WCAG) 2.2 Level AA contrast and target sizes.
- All stories and sample posts must be clearly marked as illustrative community dossier fixtures.
