# Homework 1: #JusticeForHimassTanVuu Media Social Platform

Full-stack React 19, TypeScript strict mode, Express 5, Mongoose 8, Cloudinary signed direct upload, Firebase v10+ modular authentication, and Pusher real-time delta synchronization platform.

## Architecture and Direct Signed Upload Flow

1. The authenticated client validates the selected image locally (`image/jpeg`, `image/png`, or `image/webp`, maximum 5 MB) and requests a short-lived upload signature from `POST /api/v2/media/sign` with a Firebase Bearer Identity (ID) token.
2. Express 5 verifies the token via Firebase Admin SDK, validates MIME type and declared byte size with Zod v4, and signs `{ timestamp, folder: "evidence-feed/<uid>", allowed_formats: "jpg,png,webp" }` using `cloudinary.utils.api_sign_request`. `CLOUDINARY_API_SECRET` never leaves the server.
3. The browser uploads the binary directly to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` using native `XMLHttpRequest` and native browser `FormData` (without setting `Content-Type` manually) to drive an accessible `<progress>` bar. Zero media payload enters Express Random Access Memory (RAM).
4. Upon Cloudinary confirmation, the client sends `{ caption, publicId, clientRequestId }` to `POST /api/v2/posts`. Express rejects any `publicId` outside `evidence-feed/<uid>/`, calls `cloudinary.api.resource(publicId)` to verify server-side byte size (`<= 5 MB`) and authoritative `secure_url`, persists the post in Mongoose 8 with a unique `clientRequestId` index (returning HTTP 200 idempotently on retry), and broadcasts a Pusher `"posts"` / `"inserted"` delta event.
5. Connected clients parse incoming Pusher payloads with `PostSchema.safeParse` and deduplicate via the pure `mergePost` function against both `_id` and `clientRequestId`.
6. For small avatar inspection requests (`POST /api/v2/avatars/verify`), the server demonstrates hardened Multer `>= 2.5.0` (mitigating `GHSA-qvfw-j98x-7q72`) with a synchronous `fileFilter` and hexadecimal magic-byte verification (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`).

## Local Setup

Copy `.env.example` to `.env` in both `server/` and `client/` and fill in your credentials. Never commit `.env`.

```bash
cd server
npm install
npm run typecheck
npm run lint
npm test
npm run dev
```

```bash
cd client
npm install
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test
```

## Known Limitations and Specification Notes

- **Cloudinary Signature Time-To-Live (TTL):** Cloudinary signed upload parameters enforce a fixed 1-hour server-side window governed by the signed `timestamp`. Unlike Amazon Simple Storage Service (S3) or Cloudflare R2 presigned `PUT` Uniform Resource Locators (URLs) where `expiresIn <= 300s` is configurable, returning a custom `ttl` JSON field does not alter Cloudinary signature expiry. This endpoint omits misleading `ttl` fields and validates uploaded asset size and folder ownership server-side on commit.
- **Multer Scope:** Primary feed media uses zero-RAM direct cloud upload rather than Express proxying. Multer `>= 2.5.0` is scoped strictly to `POST /api/v2/avatars/verify` to satisfy magic-byte security hardening.
- **Illustrative Fixtures:** All sample stories and feed posts are explicitly labeled as illustrative fictional community fixtures.
