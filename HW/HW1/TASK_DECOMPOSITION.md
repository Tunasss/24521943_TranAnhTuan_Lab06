# Work Breakdown Structure: Homework 1

| ID | Task | Depends on | Acceptance check |
| --- | --- | --- | --- |
| 1.1 | Scaffold client and server | None | Type check passes in both packages |
| 1.2 | Post model and feed endpoint | 1.1 | GET returns newest posts first with lean queries |
| 1.3 | Firebase token guard | 1.2 | Missing or invalid bearer token returns 401 |
| 1.4 | Signing endpoint and upload guard | 1.3 | Bad MIME type or size over 5 MB returns 400; zero secret leakage |
| 1.5 | Create post and Pusher event | 1.4 | Asset verified on server; duplicate request ID returns 200 idempotently |
| 2.1 | Schemas and sign-in form | 1.1 | Native dialog, linked labels, and zero keystroke resubscription |
| 2.2 | Stories and post cards | 2.1 | Keyboard operability, semantic buttons, and aria-pressed work |
| 2.3 | Upload with progress | 1.5, 2.1 | Native FormData XHR progress bar, optimistic card, and error alerts |
| 2.4 | Pusher delta sync | 2.2 | Pure mergePost deduplication by _id and clientRequestId, clean teardown |
| 3.1 | Automated tests and documentation | All above | Vitest, Supertest, ESLint, build, and Playwright WCAG 2.2 AA pass |
